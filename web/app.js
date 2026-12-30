const $ = (id) => document.getElementById(id)
function node(parent, type, text, style = '') {
  const child = document.createElement(type)
  child.textContent = text
  child.className = style
  parent.append(child)
  return child
}
let data, list, tab, offset, timer
const buttons = [...$('tabs').children]
function display(result, name, sample = false) {
  document.querySelector('.reportHead h2').textContent = sample
    ? 'Sample dashboard'
    : 'Bee dashboard'
  data = result
  $('analyze').textContent = 'Back to report ↑'
  $('home').hidden = true
  $('viewer').hidden = false
  $('notice').textContent = ''
  $('name').textContent = name
  const { events, sources } = data
  const damaged = sources.filter((source) => source.damaged).length
  $('encodingWarning').hidden = !damaged
  $('encodingWarning').textContent = damaged
    ? 'Invalid text in ' +
      damaged +
      (damaged === 1 ? ' file.' : ' files.') +
      ' Unreadable bytes were replaced with �. Some entries may be incomplete. Check the marked files in Files.'
    : ''
  data.errors = events.filter((e) => e.tag.toLowerCase() === 'error')
  $('stats').textContent =
    events.length.toLocaleString() +
    ' entries · ' +
    sources.length +
    ' files · ' +
    'Through ' +
    (events.at(-1).time.slice(0, 19) || 'unknown time')
  buttons[1].textContent = 'Errors (' + data.errors.length + ')'
  $('tag').replaceChildren(new Option('All tags', ''))
  for (const tag of [...new Set(events.map((e) => e.tag))].sort())
    $('tag').add(new Option(tag, tag))
  showDashboard($('health'), data)
  switchTab(0)
  $('reportTitle').focus({ preventScroll: true })
  window.scrollTo(0, 0)
  $('analysisStatus').textContent =
    (sample ? 'Sample report ready. ' : 'Analysis complete. ') +
    data.errors.length.toLocaleString() +
    ' tagged errors. ' +
    $('encodingWarning').textContent
}
function switchTab(index) {
  tab = index
  clearTimeout(timer)
  buttons.forEach((b, i) => {
    b.classList.toggle('active', i === tab)
    b.setAttribute('aria-pressed', String(i === tab))
    b.setAttribute('aria-controls', 'rows')
  })
  $('query').value = $('tag').value = ''
  $('tag').hidden = tab !== 0
  $('query').placeholder = tab === 2 ? 'Search filenames' : 'Search messages and JSON'
  $('query').setAttribute('aria-label', $('query').placeholder)
  filter()
}
function filter() {
  if (!data) return
  const q = $('query').value.toLowerCase(),
    tag = $('tag').value
  const source = [data.events, data.errors, data.sources][tab]
  list = source.filter(
    (e) => (!tag || e.tag === tag) && (!q || (e.raw ?? e.file).toLowerCase().includes(q)),
  )
  $('rows').replaceChildren()
  $('rows').scrollTop = 0
  if (tab === 1) {
    const counts = new Map()
    for (const e of list) {
      const label = e.message
        .split('\n')[0]
        .replace(/attempt \d+ failed/, 'attempt failed')
        .slice(0, 150)
      counts.set(label, (counts.get(label) || 0) + 1)
    }
    for (const [label, n] of [...counts].sort((a, b) => b[1] - a[1]).slice(0, 5))
      node($('rows'), 'article', n + ' × ' + label)
  }
  offset = 0
  more()
}
function more() {
  const end = Math.min(offset + 40, list.length)
  while (offset < end) {
    const e = list[list.length - 1 - offset++]
    const item = node($('rows'), 'details', '')
    const title = node(item, 'summary', '')
    node(
      title,
      'small',
      e.raw === undefined ? e.file + (e.damaged ? ' · Invalid text' : '') : e.time + ' · ' + e.tag,
      e.tag === 'error' ? 'error' : '',
    )
    if (e.message) node(title, 'div', e.message.slice(0, 150).split('\n')[0])
    item.ontoggle = () => {
      while (item.lastChild !== title) item.lastChild.remove()
      if (!item.open) return
      if (e.raw) node(item, 'small', e.file)
      const text = e.raw ?? e.text
      let start = 0
      const pre = node(item, 'pre', '')
      pre.tabIndex = 0
      const next = node(item, 'button', 'Read next section')
      function page() {
        pre.textContent = text.slice(start, start + 30000)
        pre.scrollTop = 0
        start += 30000
        next.hidden = start >= text.length
      }
      next.onclick = () => {
        page()
        pre.focus()
      }
      page()
    }
  }
  $('more').hidden = end === list.length
  $('more').textContent = 'Show more (' + Math.min(40, list.length - end) + ')'
  $('results').textContent =
    'Showing ' +
    end.toLocaleString() +
    ' of ' +
    list.length.toLocaleString() +
    (tab === 1 ? ' tagged errors' : tab === 2 ? ' files' : ' events')
}
buttons.forEach((button, i) => (button.onclick = () => switchTab(i)))
$('more').onclick = () => {
  const previous = $('rows').lastElementChild
  more()
  previous?.nextElementSibling?.querySelector('summary')?.focus()
}
$('query').oninput = () => {
  clearTimeout(timer)
  timer = setTimeout(filter, 200)
}
$('tag').onchange = filter
$('close').onclick = () => {
  history.replaceState(null, '', location.pathname)
  location.reload()
}
$('open').onclick = () => $('file').click()
$('file').onchange = async () => {
  const file = $('file').files[0]
  if (!file) return
  $('file').value = ''
  $('notice').textContent = 'Reading archive…'
  try {
    if (file.size > 30 * 1024 * 1024) throw Error('File exceeds 30 MB.')
    display(readZip(new Uint8Array(await file.arrayBuffer()), fflate), file.name)
  } catch (err) {
    $('notice').textContent =
      'Could not open this archive. Choose a Bee Maps .logs or .zip file. ' + err.message
  }
}
$('demo').onclick = () =>
  display(
    parseFiles({
      'sample.log': new TextEncoder().encode(
        [
          '2026-01-12 09:15:00.000 ⚪ [server] Parsed JSON response for /api/1/info {"isWifiDevice":false,"dashcam":"bee","api_version":"9.2.71"}',
          '2026-01-12 09:15:02.000 🌐 [error] Connection status check attempt 1 failed: Not associated with access point yet',
          '2026-01-12 09:15:05.000 🌐 [error] Connection status check attempt 2 failed: Not associated with access point yet',
          '2026-01-12 09:15:10.000 🌐 API call json response for /lte-debug-info {"isWiFiHealthy":true,"isInternetHealthy":true,"uploadMode":"wifi"}',
          '2026-01-12 09:15:10.010 ⚪ [server] Parsed JSON response for /upload-stats/1 {"uploadsToday":{"beeUploadsByDay-2026-01-12":10000}}',
          '2026-01-12 09:15:10.020 🌐 API call json response for /metadata/all [{"path":"km_20260112_090100_68_0.json","size":68},{"path":"km_20260112_090300_60_0.json","size":60}]',
          '2026-01-12 09:15:30.000 ⚪ [server] Parsed JSON response for /upload-stats/2 {"uploadsToday":{"beeUploadsByDay-2026-01-12":2010000}}',
          '2026-01-12 09:15:11.000 ⚪ [GatewayVideo] Found 8 videos to upload on dashcam',
        ].join('\n'),
      ),
    }),
    'Fictional data · Sample archive',
    true,
  )

$('analyze').onclick = () => {
  if ($('viewer').hidden) $('file').click()
  else {
    $('reportTitle').focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }
}
buildCatalog($('library'))
function openVideoGuide() {
  if (location.hash === '#video-library') $('video-library').open = true
}
window.addEventListener('hashchange', openVideoGuide)
document.querySelector('.videoLink').onclick = () => ($('video-library').open = true)
openVideoGuide()
for (const link of document.querySelectorAll('a[href="#privacy"]')) {
  link.onclick = () => ($('privacy').open = true)
}
