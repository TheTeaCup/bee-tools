;(() => {
  const key = 'bee-tools-theme'
  const root = document.documentElement
  const system = window.matchMedia('(prefers-color-scheme: dark)')
  let choice = 'system'
  try {
    const saved = localStorage.getItem(key)
    if (saved === 'light' || saved === 'dark') choice = saved
  } catch {
    // Storage can be blocked. The control still works for this page.
  }

  function applyTheme() {
    root.dataset.theme = choice === 'system' ? (system.matches ? 'dark' : 'light') : choice
  }

  applyTheme()
  system.addEventListener('change', applyTheme)
  document.addEventListener('DOMContentLoaded', () => {
    const select = document.getElementById('theme')
    select.value = choice
    select.onchange = () => {
      choice = select.value
      applyTheme()
      try {
        if (choice === 'system') localStorage.removeItem(key)
        else localStorage.setItem(key, choice)
      } catch {
        // Keep the current selection in memory.
      }
    }
  })
})()
