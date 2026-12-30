const lenses = {
  color: [
    'CAM_A · Color',
    'IMX412',
    '4K sensor mode',
    'Captures the color view of the road. The firmware sets a 4K input mode. Saved MP4 clips may use a different resolution.',
  ],
  left: [
    'CAM_B · Left',
    'OV9282',
    '800p monochrome',
    'Captures the scene from the left. Comparing where a feature appears in the two monochrome views can help estimate its distance.',
  ],
  right: [
    'CAM_C · Right',
    'OV9282',
    '800p monochrome',
    'Provides the second view for stereo depth. The firmware configures both monochrome cameras to use the same frame rate as the color camera.',
  ],
}
const buttons = document.querySelectorAll('[data-lens]')
for (const button of buttons)
  button.onclick = () => {
    for (const other of buttons) other.setAttribute('aria-pressed', String(other === button))
    const values = lenses[button.dataset.lens]
    ;['socket', 'sensor', 'resolution', 'role'].forEach(
      (id, i) => (document.getElementById(id).textContent = values[i]),
    )
  }
const catalog = [
  [
    'ObjectDetectionUS',
    7,
    'US',
    'Stop signs, traffic lights, speed signs, parking rules and turn restrictions',
  ],
  [
    'highlandUs',
    12,
    'US',
    'Roadwork cones, barrels, barricades, railroad crossings and low clearance signs',
  ],
  ['laneDetection', 1, '', 'Lane detection'],
  [
    'privacy',
    1,
    '',
    'Face, person, license plate, car, bus, truck, motorcycle and bicycle detection labels',
  ],
  ['classifySpeedLimit', 0, '', 'Speed limit recognition'],
  ['classifySpeedTypeUS', 2, 'US', 'Speed sign types'],
  ['classifyHighwaySignType', 0, '', 'Highway sign types'],
  ['classifyOnRed', 0, '', 'Rules for turning on red'],
  ['classifyTurnRule', 1, '', 'Turn rules'],
  ['ObjectDetectionEU', 6, 'EU', 'Road object detection'],
  ['highlandEu', 8, 'EU', 'Regional object detection'],
  ['classifySpeedLimitEU', 2, 'EU', 'Speed limit recognition'],
  ['classifySpeedSignEuWarning', 0, 'EU', 'Speed warning signs'],
  ['classifySpeedTypeEU', 4, 'EU', 'Speed sign types'],
  ['classifyTurnRuleEU', 0, 'EU', 'Turn rules'],
  ['sceneEmbedding', 1, '', 'Scene representation across three model files'],
  ['aux', 0, '', 'Auxiliary model. Exact role unverified.'],
  ['hereClassifier', 1, '', 'Classifier. Exact role unverified.'],
]
const search = document.getElementById('search')
const region = document.getElementById('region')
for (const control of [search, region]) control.setAttribute('aria-controls', 'models')
for (const button of buttons) button.setAttribute('aria-controls', 'lensReading')
function render() {
  const list = document.getElementById('models')
  list.replaceChildren()
  const q = search.value.trim().toLowerCase()
  for (const [name, version, area, description] of catalog) {
    const label = area || 'Unspecified'
    if (region.value && region.value !== label) continue
    if (!(name + ' ' + description).toLowerCase().includes(q)) continue
    const row = document.createElement('article')
    row.setAttribute('aria-label', name)
    for (const [tag, text] of [
      ['h3', name],
      ['small', label + ' · v' + version],
      ['div', description],
    ]) {
      const el = document.createElement(tag)
      el.textContent = text
      row.append(el)
    }
    list.append(row)
  }
  document.getElementById('total').textContent = list.childElementCount
    ? list.childElementCount + ' of ' + catalog.length + ' model definitions'
    : 'No matches. Try a different keyword or region.'
}
search.oninput = region.onchange = render
render()
