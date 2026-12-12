// Resolve before hydration, including the very first visit and legacy preferences.
export const initTheme = `(() => {
  const root = document.documentElement
  const system = matchMedia('(prefers-color-scheme: dark)')
  const detect = () => system.matches ? 'dark' : 'light'
  const valid = value => ['light', 'dark', 'system'].includes(value)
  function apply(value) {
    root.dataset.preference = value
    root.dataset.theme = value === 'system' ? detect() : value
    window.dispatchEvent(new Event('theme'))
  }
  function save(value) {
    if (!valid(value)) return
    try {localStorage.setItem('theme',value)} catch {}
    apply(value)
  }
  let initial
  try {initial = localStorage.getItem('theme')} catch {}
  if (valid(initial)) apply(initial)
  else save(detect())
  system.addEventListener('change', () => {
    if (root.dataset.preference === 'system') apply('system')
  })
  window.addEventListener('storage', e => {
    if (e.key === 'theme' || e.key === null) apply(valid(e.newValue) ? e.newValue : detect())
  })
  window.addEventListener('choose-theme', e => save(e.detail))
})()`
