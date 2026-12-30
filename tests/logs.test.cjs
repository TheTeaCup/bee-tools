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
