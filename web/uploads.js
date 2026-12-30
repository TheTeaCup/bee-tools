// Compare only same-day camera counters within a continuous Wi-Fi reporting window.
function uploadSummary(events) {
  const result = { mode: null, activity: null, queues: {}, stats: null }
  let previous, lastReport, device
  for (const event of events) {
    const { message, time } = event
    if (/^(?:API call json|Parsed JSON) response for .*\/metadata\/all[:\s]/.test(message)) {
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
      let frames = 0
      for (const row of rows) {
        const match = /^km_\d{8}_\d{6}_(\d+)_\d+\.json$/.exec(row?.path)
        if (!match || Number(match[1]) !== row.size || !Number.isSafeInteger(row.size)) {
          frames = NaN
          break
        }
        if (!names.has(row.path)) frames += row.size
        names.add(row.path)
      }
      if (Number.isSafeInteger(frames))
        queues.inventory = { time, frames, bundles: names.size, event }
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
    if (
      !/^(?:Parsed JSON|API call json) response for .*\/(?:upload-stats\/\d+|lte-debug-info|info|config\/uploadMode)(?=[:\s])/.test(
        message,
      )
    )
      continue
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
    const mode = report.uploadMode || report.message?.match?.(/^Upload mode set to (\w+)/i)?.[1]
    const date = time.slice(0, 10)
    const now = Date.parse(time.replace(' ', 'T') + 'Z')
    if (mode) {
      if (mode !== result.mode || now - lastReport > 120000) {
        previous = null
        result.activity = result.stats = null
      }
      result.mode = mode
      lastReport = now
    }
    if (!report.uploadsToday || result.mode !== 'wifi' || now - lastReport > 120000) continue
    const bytes = report.uploadsToday['beeUploadsByDay-' + date]
    const valid = Number.isSafeInteger(bytes) && bytes >= 0
    result.stats = { time, valid }
    if (
      valid &&
      previous &&
      previous.date === date &&
      now - previous.now <= 120000 &&
      bytes > previous.bytes
    ) {
      result.activity = { bytes: bytes - previous.bytes, from: previous.time, time }
    }
    previous = valid ? { date, bytes, time, now } : null
  }
  return result
}
if (typeof module !== 'undefined') module.exports = uploadSummary
