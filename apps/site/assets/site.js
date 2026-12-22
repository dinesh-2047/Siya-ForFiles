const $ = (s) => document.querySelector(s)
function popup(trigger, panel, show) {
  const visible = () => trigger.getAttribute('aria-expanded') === 'true'
  const set = (v) => {
    trigger.setAttribute('aria-expanded', String(v))
    show(v)
  }
  trigger.addEventListener('click', () => set(!visible()))
  document.addEventListener('click', (e) => {
    if (!trigger.contains(e.target)) set(false)
  })
  document.addEventListener('focusin', (e) => {
    if (!trigger.contains(e.target) && !panel.contains(e.target)) set(false)
  })
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && visible()) {
      set(false)
      trigger.focus()
    }
  })
}
popup($('.menu'), $('#navigation'), (open) => $('#navigation').classList.toggle('open', open))
if ($('#systems')) {
  const trigger = $('#switch'),
    panel = $('#systems'),
    primary = $('#main-download')
  trigger.hidden = false
  popup(trigger, panel, (open) => {
    panel.hidden = !open
  })
  const ua = navigator.userAgent
  const system = /Android/i.test(ua)
    ? 'android'
    : /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)
      ? 'ios'
      : /Windows/.test(ua)
        ? 'windows'
        : /Macintosh/.test(ua)
          ? 'apple'
          : /Linux (?:x86_64|amd64)/i.test(ua)
            ? 'linux'
            : ''
  const link = system && panel.querySelector('[data-os="' + system + '"]')
  if (link) {
    const card = document.getElementById(system)
    primary.querySelector('span').textContent =
      'Download for ' + card.querySelector('h3').textContent
    if (system === 'apple') {
      primary.href = '#apple'
      primary.addEventListener('click', (e) => {
        e.preventDefault()
        e.stopPropagation()
        trigger.click()
        if (!panel.hidden) link.focus()
      })
    } else primary.href = link.href
  } else if (system === 'ios') {
    primary.href = '/docs#ios'
    primary.querySelector('span').textContent = 'iPhone & iPad setup'
  }
}
