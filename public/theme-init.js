/*
 * Arranque de tema: script externo y síncrono para evitar FOUC bajo CSP estricta
 * (sin scripts inline). Se ejecuta antes del primer pintado.
 */
;(function () {
  try {
    var stored = window.localStorage.getItem('theme')
    var system = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
    var theme = stored === 'light' || stored === 'dark' ? stored : system
    document.documentElement.setAttribute('data-theme', theme)
    document.documentElement.style.colorScheme = theme
  } catch (error) {
    void error
    document.documentElement.setAttribute('data-theme', 'light')
  }
})()
