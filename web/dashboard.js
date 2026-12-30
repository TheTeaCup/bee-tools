function showDashboard(root, { events, errors }) {
  root.replaceChildren()
  const { activity, stats, mode, queues } = uploadSummary(events)
  const changes = []
  let network
  for (const { message, time } of events) {
    if (logEndpoint(message) !== 'lte-debug-info' || !message.includes('"isWiFiHealthy"')) continue
    let status
    try {
      status = JSON.parse(message.slice(message.indexOf('{')))
    } catch {
      continue
    }
    const { isWiFiHealthy: wifi, isInternetHealthy: internet, uploadMode } = status
    network = { time, wifi, internet, uploadMode }
    const prev = changes.at(-1)
    if (!prev || prev.wifi !== wifi || prev.internet !== internet || prev.uploadMode !== uploadMode)
      changes.push(network)
  }
  const grid = node(root, 'div', '', 'metrics')
  grid.setAttribute('role', 'region')
  grid.setAttribute('aria-label', 'Camera and upload summary')
  const icons = document.querySelectorAll('.preview .metric svg')
  function card(icon, title, value, caption, style = '') {
    const box = node(grid, icon === 3 ? 'button' : 'div', '', 'tile ' + style)
    const heading = node(box, 'span', title)
    const glyph = icons[icon].cloneNode(true)
    glyph.setAttribute('aria-hidden', 'true')
    heading.prepend(glyph)
    node(box, 'b', value)
    node(box, 'small', caption)
    return box
  }
  const modeName = (m) =>
    ({ app: 'Via phone', wifi: 'Direct Wi-Fi', lte: 'LTE' })[m] || 'Mode unknown'
  const state = (v) => (v === true ? 'Healthy' : v === false ? 'Unhealthy' : 'Unknown')
  card(
    1,
    'Wi-Fi uploads',
    activity ? 'Detected' : mode === 'app' ? 'Phone mode' : 'Unconfirmed',
    activity ? '+' + activity.bytes.toLocaleString() + ' bytes' : modeName(mode),
    'featured',
  )
  const inv = queues.inventory
  const estimate = inv && (!queues.images || inv.time > queues.images.time)
  card(
    2,
    estimate ? (inv.skipped ? 'Partial estimate' : 'Est. backlog') : 'Waiting',
    estimate ? inv.frames.toLocaleString() : (queues.images?.count.toLocaleString() ?? 'Unknown'),
    estimate
      ? inv.skipped
        ? 'Frames counted · ' +
          inv.skipped.toLocaleString() +
          (inv.skipped === 1 ? ' row skipped' : ' rows skipped')
        : 'Frames in ' + inv.bundles.toLocaleString() + (inv.bundles === 1 ? ' bundle' : ' bundles')
      : queues.images
        ? 'Images reported'
        : 'No image count',
  )
  card(
    0,
    'Wi-Fi',
    state(network?.wifi),
    'Internet · ' + state(network?.internet).toLowerCase(),
    network?.wifi === true ? 'good' : '',
  )
  const review = card(
    3,
    'Tagged errors',
    errors.length.toLocaleString(),
    'View errors ↓',
    errors.length ? 'warn' : '',
  )
  review.setAttribute('aria-controls', 'rows')
  review.onclick = () => {
    switchTab(1)
    buttons[1].focus({ preventScroll: true })
    document.querySelector('.logHead').scrollIntoView({ block: 'start' })
  }
  const note = node(root, 'div', '', 'evidence')
  note.setAttribute('role', 'region')
  note.setAttribute('aria-label', 'Analysis and supporting events')
  const explanation = activity
    ? 'Upload totals increased in Wi-Fi mode. The logs can’t confirm delivery of individual images.'
    : mode === 'app'
      ? 'The last reported upload mode sends images through your phone.'
      : stats && !stats.valid
        ? 'The camera’s daily upload total doesn’t match the log date. Wi-Fi uploads are unconfirmed.'
        : network?.internet === true
          ? 'The camera reported internet access, but the logs show no confirmed increase in Wi-Fi upload totals.'
          : 'The logs don’t contain enough evidence to confirm Wi-Fi uploads.'
  node(note, 'div', explanation)
  const details = node(note, 'details', '')
  node(details, 'summary', 'How I got these numbers')
  node(
    details,
    'p',
    'Bee Tools unpacks the archive on this device and sorts timestamped entries. The dashboard is a snapshot. A missing reading means unknown, not zero.',
  )
  function explain(title, text, terms) {
    const section = node(details, 'section', '')
    node(section, 'h3', title)
    node(section, 'p', text)
    for (const [term, label] of terms) {
      if (term && !events.some((e) => e.raw.includes(term))) continue
      const link = node(section, 'button', label + ' ↗')
      link.setAttribute('aria-label', label + ' — show matching log entries')
      link.setAttribute('aria-controls', 'rows')
      link.onclick = () => {
        switchTab(term ? 0 : 1)
        if (term) {
          $('query').value = term
          filter()
        }
        document.querySelector('.logHead').scrollIntoView({ block: 'start' })
        $('query').focus({ preventScroll: true })
      }
    }
  }
  explain(
    'Wi-Fi uploads',
    'I compare daily byte totals in Wi-Fi mode. Detected requires a recent increase with readings at most two minutes apart. The mode report and increase must both be within two minutes of the last log entry. This cannot verify individual image delivery.' +
      (activity
        ? ' The last increase was ' +
          activity.bytes.toLocaleString() +
          ' bytes between ' +
          activity.from +
          ' and ' +
          activity.time +
          '.'
        : stats
          ? ' Last totals checked at ' + stats.time + '.'
          : ''),
    [
      ['/upload-stats/', 'Upload totals'],
      ['"uploadMode"', 'Upload mode'],
    ],
  )
  const inventoryLabel = inv?.event.message.match(/^.*?\/metadata\/all/i)?.[0]
  explain(
    'Image backlog',
    estimate
      ? 'At ' +
          inv.time +
          ', the latest inventory listed ' +
          inv.bundles.toLocaleString() +
          (inv.bundles === 1 ? ' verified bundle.' : ' distinct verified bundles.') +
          ' I count each filename once when its frame count matches the size field. Some frames may be skipped.' +
          (inv.skipped
            ? ' This estimate is incomplete. I skipped ' +
              inv.skipped.toLocaleString() +
              ' invalid ' +
              (inv.skipped === 1 ? 'row.' : 'rows.')
            : '')
      : queues.images
        ? 'The camera reported a count directly at ' + queues.images.time + '.'
        : 'No usable frame inventory or explicit image count was found. Pending network requests and videos are counted separately.',
    [
      [inventoryLabel || '/metadata/all', 'Bundle inventories'],
      ['images to upload', 'Image counts'],
    ],
  )
  if (queues.videos)
    node(
      details,
      'p',
      'Separate video queue · ' + queues.videos.count + ' videos at ' + queues.videos.time + '.',
    )
  explain(
    'Connection history',
    'I read isWiFiHealthy and isInternetHealthy from the camera’s diagnostic reports. The timeline shows the first reading after each change in connection or upload mode. The IP comes from the last Wi-Fi client status and can change.',
    [
      ['lte-debug-info', 'Health reports'],
      ['/wifiClient/status', 'Wi-Fi status'],
    ],
  )
  explain(
    'Tagged errors',
    'Each entry tagged [error] counts once, including retries. A later success does not erase earlier errors. Untagged failures may appear in Events.',
    [['', 'Tagged errors']],
  )
  explain(
    'Firmware',
    'The installed version comes from the latest Bee API version or compatibility check. The app target comes from its recorded firmware URL and version. The public catalog is a separate snapshot.',
    [
      ['/api/1/info', 'Device info'],
      ['Firmware compatibility check', 'Compatibility'],
      ['Firmware URL:', 'App target'],
    ],
  )
  const split = node(root, 'div', '', 'diagnostics')
  const timeline = node(split, 'article', '', 'timeline')
  node(timeline, 'h3', 'Connection history').id = 'connectionTitle'
  timeline.setAttribute('aria-labelledby', 'connectionTitle')
  if (network) node(timeline, 'small', 'Last check · ' + network.time.slice(0, 19))
  else node(timeline, 'small', 'No connection checks found in this archive.')
  const poll = events.findLast(
    (e) =>
      logEndpoint(e.message) === 'wificlient/status' && e.message.includes('"wifiClientStatus"'),
  )
  if (poll) {
    try {
      const status = JSON.parse(poll.message.slice(poll.message.indexOf('{'))).wifiClientStatus
      const ip = status.wpaCliStatus?.ip_address
      if (status.connected && /^(?:\d{1,3}\.){3}\d{1,3}$/.test(ip)) {
        const local = node(timeline, 'details', '')
        node(local, 'summary', 'Last reported IP · ' + ip)
        node(
          local,
          'p',
          'Recorded ' +
            poll.time +
            '. Confirm the address still belongs to your Bee in your router before trying port 5000. See Tools & guides.',
        )
      }
    } catch {}
  }
  function change(parent, c) {
    const row = node(parent, 'div', '', c.internet === true ? 'change online' : 'change')
    node(row, 'b', modeName(c.uploadMode))
    node(row, 'time', c.time.slice(5, 19))
    node(
      row,
      'small',
      'Wi-Fi ' + state(c.wifi).toLowerCase() + ' · Internet ' + state(c.internet).toLowerCase(),
    )
  }
  const recent = changes.reverse()
  for (const c of recent.slice(0, 3)) change(timeline, c)
  if (recent.length > 3) {
    const older = node(timeline, 'details', '')
    node(older, 'summary', 'Earlier changes (' + (recent.length - 3) + ')')
    for (const c of recent.slice(3)) change(older, c)
  }
  showFirmware(split, events)
}
