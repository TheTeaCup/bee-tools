// Match the response header only. Never infer an endpoint from JSON content.
function logEndpoint(message) {
  const match =
    /^(?:API call json|Parsed JSON) response for (?:https?:\/\/[^/\s]+)?(?:\/api\/1)?\/(info|metadata\/all|upload-stats\/\d+|lte-debug-info|config\/uploadMode|wifiClient\/status)(?=[:\s])/i.exec(
      message,
    )
  return match?.[1].toLowerCase()
}

function parseFiles(files) {
  const events = [],
    sources = []
  const decoder = new TextDecoder('utf-8', { fatal: true })
  for (const [file, bytes] of Object.entries(files)) {
    let text,
      damaged = false
    try {
      text = decoder.decode(bytes)
    } catch (error) {
      if (!(error instanceof TypeError)) throw error
      text = new TextDecoder().decode(bytes)
      damaged = true
    }
    text = text.replace(/\r\n?/g, '\n')
    sources.push({ file, text, damaged })
    if (!/\.log$/i.test(file)) continue
    const header = /^(\d{4}-\d\d-\d\d \d\d:\d\d:\d\d\.\d{3}) (\S+) (?:\[([^\]\n]+)\] )?/gm
    let prev,
      start = 0
    function add(end) {
      if (!prev) return
      const raw = text.slice(start, end).replace(/\n$/, '')
      const message = raw.slice(prev[0].length)
      events.push({ file, time: prev[1], tag: prev[3] || 'Untagged', raw, message })
    }
    for (const match of text.matchAll(header)) {
      add(match.index)
      prev = match
      start = match.index
    }
    add(text.length)
  }
  if (!events.length) throw Error('No Bee log entries found.')
  events.sort((a, b) => a.time.localeCompare(b.time))
  return { events, sources }
}

function readZip(bytes, zip) {
  let total = 0,
    count = 0
  const files = zip.unzipSync(bytes, {
    filter(f) {
      if (!/\.(log|txt)$/i.test(f.name)) return false
      total += f.originalSize
      if (total > 60 * 1024 * 1024 || ++count > 200)
        throw Error('Archive exceeds the 60 MB or 200 file limit.')
      return true
    },
  })
  return parseFiles(files)
}
if (typeof module !== 'undefined') module.exports = { readZip, logEndpoint }
