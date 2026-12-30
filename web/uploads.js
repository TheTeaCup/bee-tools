// Compare only same-day camera counters within a continuous Wi-Fi reporting window.
function uploadSummary(events) {
  const endpoint = typeof module === 'undefined' ? logEndpoint : require('./parse.js').logEndpoint
  const windowMs = 120000
  const result = { mode: null, activity: null, queues: {}, stats: null }
  let previous, lastReport, device, lastIncrease
  for (const event of events) {
    const { message, time } = event
    const date = time.slice(0, 10)
    const now = Date.parse(time.replace(' ', 'T') + 'Z')
    // Age evidence against the log timeline, even if mode reports stop.
    if (
      now - lastReport > windowMs ||
      (previous && (previous.date !== date || now - previous.now > windowMs))
    ) {
      previous = result.activity = result.stats = null
    }
    if (now - lastIncrease > windowMs) result.activity = null
    const path = endpoint(message)
    if (path === 'metadata/all') {
      // Count distinct files in one snapshot. Repeated polls include the same files.
      const queues = result.queues
      delete queues.inventory
      let rows
      try {
        rows = JSON.parse(message.slice(message.indexOf('[')))
      } catch {
        continue
      }
      if (!Array.isArray(rows) || !rows.length) continue
      const names = new Set()
      let frames = 0,
        skipped = 0
      for (const row of rows) {
        const match =
          typeof row?.path === 'string' && /^km_\d{8}_\d{6}_(\d+)_\d+\.json$/.exec(row.path)
        if (!match || Number(match[1]) !== row.size || !Number.isSafeInteger(row.size)) {
          skipped++
          continue
        }
        if (!names.has(row.path)) frames += row.size
        names.add(row.path)
      }
      if (names.size && Number.isSafeInteger(frames))
        queues.inventory = { time, frames, bundles: names.size, event, skipped }
      continue
    }
    const count = message.match(/^Found (\d+) (images?|videos?) to upload on dashcam\b/i)
    if (count) {
      result.queues[count[2].toLowerCase().startsWith('image') ? 'images' : 'videos'] = {
        count: Number(count[1]),
        time,
      }
      continue
    }
    if (!path || path === 'wificlient/status') continue
    let report
    try {
      report = JSON.parse(message.slice(message.indexOf('{')))
    } catch {
      continue
    }
    if (!report) continue
    if (report.deviceId) {
      if (device && device !== report.deviceId) {
        previous = lastReport = null
        Object.assign(result, { mode: null, activity: null, queues: {}, stats: null })
      }
      device = report.deviceId
    }
    const mode =
      report.uploadMode ||
      (path === 'config/uploadmode' && report.mode) ||
      report.message?.match?.(/^Upload mode set to (\w+)/i)?.[1]
    if (mode) {
      if (mode !== result.mode) {
        previous = null
        result.activity = result.stats = null
      }
      result.mode = mode
      lastReport = now
    }
    if (!report.uploadsToday || result.mode !== 'wifi' || now - lastReport > windowMs) continue
    const bytes = report.uploadsToday['beeUploadsByDay-' + date]
    const valid = Number.isSafeInteger(bytes) && bytes >= 0
    result.stats = { time, valid }
    if (!valid || (previous && bytes < previous.bytes)) result.activity = null
    if (valid && previous && bytes > previous.bytes) {
      lastIncrease = now
      result.activity = { bytes: bytes - previous.bytes, from: previous.time, time }
    }
    previous = valid ? { date, bytes, time, now } : null
  }
  return result
}
if (typeof module !== 'undefined') module.exports = uploadSummary
