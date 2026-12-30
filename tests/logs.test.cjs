const test = require('node:test')
const assert = require('node:assert/strict')
const zip = require('../web/umd/index.js')
const { readZip } = require('../web/parse.js')
const firmwareReport = require('../web/firmware.js')
const uploadSummary = require('../web/uploads.js')
const header = '2026-01-12 09:15:00.000 ⚪ [server] '

function parse(text) {
  return readZip(zip.zipSync({ 'bee.log': zip.strToU8(text) }), zip)
}

test('ignore preambles while preserving the original file and continuation lines', () => {
  const text = 'banner\n' + header + 'hello\ncontinued'
  const { events, sources } = parse(text)
  assert.equal(events.length, 1)
  assert.equal(events[0].message, 'hello\ncontinued')
  assert.equal(sources[0].text, text)
  assert.throws(() => parse('banner'), /No Bee log entries/)
})

test('recognize both device info prefixes and ignore unrelated paths', () => {
  for (const prefix of ['API call json', 'Parsed JSON']) {
    const event = {
      message: prefix + ' response for /api/1/info: {"dashcam":"bee","api_version":"9.2.77"}',
    }
    assert.equal(firmwareReport([event]).installed, '9.2.77')
    assert.equal(
      firmwareReport([{ message: event.message.replace('/info', '/info-extra') }]).installed,
      undefined,
    )
  }
})

test('keep inventory evidence when a different message has the same timestamp', () => {
  const { events } = parse(
    header +
      'API call json response for /metadata/all [{"path":"km_20260112_090000_12_0.json","size":12}]\n' +
      header +
      'GET: /metadata/all',
  )
  const inv = uploadSummary(events).queues.inventory
  assert.equal(inv.frames, 12)
  assert.equal(inv.event, events[0])
})

test('corrupt bytes in one file do not discard valid entries in either file', () => {
  const files = {
    'damaged.log': Buffer.concat([Buffer.from([255]), Buffer.from('\n' + header + 'still here')]),
    'good.log': Buffer.from(header + 'intact'),
    'notes.txt': Buffer.from([254]),
  }
  const result = readZip(zip.zipSync(files), zip)
  assert.deepEqual(
    result.events.map((e) => e.message),
    ['still here', 'intact'],
  )
  assert.deepEqual(
    result.sources.filter((s) => s.damaged).map((s) => s.file),
    ['damaged.log', 'notes.txt'],
  )
})

function response(time, path, body) {
  return {
    time: '2026-01-12 ' + time + '.000',
    message: 'API call json response for ' + path + ': ' + JSON.stringify(body),
  }
}
const inventory = (rows) => response('09:00:00', '/metadata/all', rows)
const good = { path: 'km_20260112_090000_12_0.json', size: 12 }
test('partial inventory counts distinct verified bundles and reports rejected rows', () => {
  const rows = [null, good, good, { ...good, size: 100 }, { path: [good.path], size: 12 }]
  const inv = uploadSummary([inventory(rows)]).queues.inventory
  assert.equal(inv.frames, 12)
  assert.equal(inv.bundles, 1)
  assert.equal(inv.skipped, 3)
})
test('invalid or empty latest snapshot cannot masquerade as zero or revive an old count', () => {
  for (const rows of [[], [null], ['bad']]) {
    assert.equal(uploadSummary([inventory([good]), inventory(rows)]).queues.inventory, undefined)
  }
})
const wifi = (time) => response(time, '/api/1/info', { uploadMode: 'wifi' })
const stats = (time, n) =>
  response(time, '/upload-stats/1', { uploadsToday: { 'beeUploadsByDay-2026-01-12': n } })
const active = [wifi('09:00:00'), stats('09:00:00', 1), stats('09:00:20', 5)]
test('expire stale activity even when no new mode report arrives', () => {
  for (const message of ['unrelated event', 'API call json response for /upload-stats/3 {}']) {
    const result = uploadSummary([...active, { time: '2026-01-12 09:02:01.000', message }])
    assert.equal(result.activity, null)
    assert.equal(result.stats, null)
  }
})
test('respect two-minute boundary, then require a fresh baseline after a gap', () => {
  assert.equal(uploadSummary([...active, stats('09:02:00', 8)]).activity.bytes, 3)
  const resumed = [...active, wifi('09:05:00'), stats('09:05:01', 11)]
  assert.equal(uploadSummary(resumed).activity, null)
  assert.equal(uploadSummary([...resumed, stats('09:05:02', 13)]).activity.bytes, 2)
})
test('mode reports alone cannot keep an old transfer active', () => {
  const result = uploadSummary([...active, wifi('09:02:00'), wifi('09:02:21')])
  assert.equal(result.activity, null)
})
test('recognize response variations without matching text in a payload', () => {
  const e = wifi('09:00:00')
  e.message =
    'Parsed JSON response for http://192.168.50.10:5000/api/1/info: {"uploadMode":"wifi","dashcam":"bee","api_version":"9.2.77"}'
  assert.equal(firmwareReport([e]).installed, '9.2.77')
  assert.equal(uploadSummary([e]).mode, 'wifi')
  assert.equal(uploadSummary([{ ...e, message: 'ignored ' + e.message }]).mode, null)
})

test('a mode change, counter reset or day boundary clears transfer evidence', () => {
  for (const event of [
    response('09:00:21', '/api/1/config/uploadMode', { mode: 'app' }),
    stats('09:00:21', 0),
    { time: '2026-01-13 00:00:00.000', message: 'new day' },
  ])
    assert.equal(uploadSummary([...active, event]).activity, null)
})

test('LTE notice follows the latest hardware flag for the current camera only', () => {
  const info = (time, body) => response(time, '/api/1/info', body)
  const lte = info('09:00:00', { deviceId: 'a', isWifiDevice: false, uploadMode: 'wifi' })
  assert.equal(firmwareReport([lte]).lteReportedAt, lte.time)
  const zero = info('09:00:02', { isWifiDevice: 0 })
  assert.equal(firmwareReport([zero]).lteReportedAt, zero.time)
  for (const body of [{ isWifiDevice: true }, { deviceId: 'b' }]) {
    assert.equal(firmwareReport([lte, info('09:01:00', body)]).lteReportedAt, undefined)
  }
  assert.equal(firmwareReport([info('09:02:00', { uploadMode: 'lte' })]).lteReportedAt, undefined)
})
