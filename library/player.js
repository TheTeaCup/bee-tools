const $ = (id) => document.getElementById(id)
const video = document.querySelector('video')
const groups = new Map()
const dates = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' })
const clock = new Intl.DateTimeFormat(undefined, { timeStyle: 'medium' })
let clips = [],
  current = -1
function reset() {
  video.pause()
  video.removeAttribute('src')
  video.load()
  $('play').hidden = false
  $('error').textContent = ''
  current = -1
}
function select(i, play = false) {
  if (i < 0 || i >= clips.length) return
  reset()
  current = i
  const clip = clips[i]
  $('title').textContent = clip.date ? dates.format(clip.date) + ' · ' + clip.label : clip.label
  $('save').href = video.src = 'video/' + clip.name
  $('save').download = clip.name
  $('prev').disabled = i === 0
  $('next').disabled = i === clips.length - 1
  $('list').querySelector('[aria-current]')?.removeAttribute('aria-current')
  const row = $('list').children[clips.length - 1 - i]
  row.setAttribute('aria-current', 'true')
  const list = $('list')
  list.scrollTop = row.offsetTop - list.clientHeight / 2 + row.offsetHeight / 2
  if (play) start()
}
function start() {
  video.play().catch((e) => {
    if (e.name === 'NotAllowedError') $('play').hidden = false
  })
}
function showDay(selected) {
  clips = groups.get($('day').value)
  $('time').value = ''
  $('time').disabled = !clips[0].date
  $('count').textContent = clips.length.toLocaleString() + ' clips'
  const items = document.createDocumentFragment()
  for (let i = clips.length - 1; i >= 0; i--) {
    const button = document.createElement('button')
    button.textContent = clips[i].label
    button.onclick = () => select(i, true)
    items.append(button)
  }
  $('list').replaceChildren(items)
  const i = clips.findIndex((c) => c.name === selected)
  select(i < 0 ? clips.length - 1 : i)
}
async function refresh() {
  $('refresh').disabled = true
  $('status').textContent = 'Reading the recording index…'
  try {
    const r = await fetch('index.json', { cache: 'no-store' })
    if (!r.ok) throw Error()
    const files = await r.json()
    const selected = clips[current]?.name
    const day = $('day').value
    reset()
    groups.clear()
    $('day').replaceChildren()
    $('library').hidden = !files.length
    if (!files.length) {
      $('status').textContent =
        'No indexed MP4 clips. Check that your Bee is recording, then refresh.'
      return
    }
    for (const name of files.sort()) {
      const date = /^\d{13}\.mp4$/.test(name) ? new Date(Number(name.slice(0, 13))) : null
      const key = date ? dates.format(date) : 'Unknown date'
      if (!groups.has(key)) groups.set(key, [])
      groups.get(key).push({ name, date, label: date ? clock.format(date) : name })
    }
    const keys = [...groups.keys()].filter((k) => k !== 'Unknown date').reverse()
    if (groups.has('Unknown date')) keys.push('Unknown date')
    for (const k of keys) $('day').add(new Option(k, k))
    if (groups.has(day)) $('day').value = day
    $('status').textContent = files.length.toLocaleString() + ' indexed MP4 clips · Newest first'
    showDay(selected)
  } catch {
    $('status').textContent =
      'Couldn’t reach your Bee. Check the camera IP and Wi-Fi connection, then refresh.'
  } finally {
    $('refresh').disabled = false
  }
}
$('refresh').onclick = refresh
$('day').onchange = () => showDay()
$('time').onchange = () => {
  if (!$('time').value) return
  const [h, m] = $('time').value.split(':').map(Number)
  const target = new Date(clips[0].date).setHours(h, m, 0, 0)
  const i = clips.findIndex((c) => c.date >= target)
  select(i < 0 ? clips.length - 1 : i)
}
$('prev').onclick = () => select(current - 1, true)
$('next').onclick = () => select(current + 1, true)
$('play').onclick = start
video.onplay = () => {
  $('play').hidden = true
}
video.onended = () => {
  if ($('auto').checked) select(current + 1, true)
}
video.onerror = () => {
  if (!video.hasAttribute('src')) return
  $('error').textContent =
    'Clip unavailable or unsupported. Try saving the file, choosing another clip or refreshing the index.'
  $('play').hidden = true
}
refresh()
