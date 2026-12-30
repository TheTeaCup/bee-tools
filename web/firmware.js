const firmwareEndpoint =
  typeof module === 'undefined' ? logEndpoint : require('./parse.js').logEndpoint

function isDeviceInfo(message) {
  return firmwareEndpoint(message) === 'info'
}

function firmwareReport(events) {
  let installed, target, checked, device, lteReportedAt
  for (const { message, time } of events) {
    if (isDeviceInfo(message)) {
      try {
        const info = JSON.parse(message.slice(message.indexOf('{')))
        if (device && info.deviceId && device !== info.deviceId)
          installed = target = checked = lteReportedAt = undefined
        device = info.deviceId || device
        if (Object.hasOwn(info, 'isWifiDevice')) {
          lteReportedAt = info.isWifiDevice === false || info.isWifiDevice === 0 ? time : undefined
        }
        if (info.dashcam === 'bee' && /^\d+\.\d+\.\d+$/.test(info.api_version))
          installed = info.api_version
      } catch {}
    }
    const current = message.match(/^Firmware compatibility check: current=(\d+\.\d+\.\d+),/)
    if (current) installed = current[1]
    const file = message.match(
      /^Firmware URL: https:\/\/dashcam-firmware\.s3(?:\.us-west-2)?\.amazonaws\.com\/bee\/(20\d\d-\d\d-\d\d)_(\d+-\d+-\d+)\.raucb, target version: (\d+\.\d+\.\d+)$/,
    )
    if (file && file[2].replaceAll('-', '.') === file[3]) {
      target = { date: file[1], version: file[3] }
      checked = time
    }
  }
  return { installed, target, checked, lteReportedAt }
}

function showFirmware(parent, events) {
  const { installed, target, checked, lteReportedAt } = firmwareReport(events)
  const panel = node(parent, 'article', '', 'firmware')
  node(panel, 'h3', 'Bee firmware').id = 'firmwareTitle'
  panel.setAttribute('aria-labelledby', 'firmwareTitle')
  const versions = node(panel, 'div', '', 'versions')
  for (const [label, value] of [
    ['Installed', installed],
    ['App target', target?.version],
  ]) {
    const box = node(versions, 'div', '')
    node(box, 'small', label)
    node(box, 'strong', value || 'Unknown')
  }
  if (target) {
    if (installed)
      node(
        panel,
        'div',
        installed === target.version
          ? 'Matches the app target'
          : 'Installed version differs from the app target',
      )
    node(panel, 'small', 'Checked ' + checked + ' · Package dated ' + target.date)
  } else node(panel, 'small', 'No Bee firmware target found in this archive.')
  if (lteReportedAt) {
    const note = node(panel, 'div', '', 'modelNote')
    node(note, 'b', 'Wi-Fi-only Bee showing up as LTE?')
    node(
      note,
      'p',
      'At ' +
        lteReportedAt +
        ' the Bee reported isWifiDevice = false. That’s expected on LTE models. On a Wi-Fi-only Bee, a capitalization bug can cause the same reading. Upload mode is separate.',
    )
    const link = node(note, 'a', 'Read the bug report and check your Bee ↗')
    link.href = 'https://github.com/TheTeaCup/bee-tools/blob/main/docs/wifi-model.md'
    link.target = '_blank'
    link.rel = 'noopener noreferrer'
    node(note, 'small', 'I emailed Hivemapper to report this bug.')
  }
  buildCatalog(panel, installed)
}
function buildCatalog(panel, installed) {
  const history = node(panel, 'details', '')
  node(history, 'summary', 'Build history · ' + beeBuilds.length + ' packages')
  node(
    history,
    'small',
    'Public catalog snapshot by package date. Newer builds may be unavailable for your Bee.',
  )
  const search = node(history, 'input', '')
  search.type = 'search'
  search.placeholder = 'Find version or date'
  search.setAttribute('aria-label', 'Find firmware version or date')
  const rows = node(history, 'div', '', 'builds')
  function size(bytes) {
    return (bytes / 1e6).toFixed(1) + ' MB'
  }
  function render() {
    rows.replaceChildren()
    for (const [date, version, bytes] of [...beeBuilds].sort(
      (a, b) => b[0].localeCompare(a[0]) || b[1].localeCompare(a[1], 'en', { numeric: true }),
    )) {
      if (!(version + ' ' + date).includes(search.value.trim())) continue
      const row = node(rows, 'div', '', version === installed ? 'match' : '')
      for (const field of [version, date, size(bytes)]) node(row, 'span', field)
    }
    if (!rows.childElementCount) node(rows, 'small', 'No matching packages')
    rows.scrollTop = 0
  }
  history.ontoggle = () => {
    if (history.open) render()
  }
  search.oninput = render
}
if (typeof module !== 'undefined') module.exports = firmwareReport
