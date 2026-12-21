import { update, read, view, preferences, patch } from '../session'
import { bytes, safe } from '../engine/rules'

const notice = (notice) => update({ notice })
const pick = () => document.getElementById('files').click()

async function appleSave(file) {
  const bridge = window.webkit.messageHandlers.siyaExport
  await bridge.postMessage({ action: 'begin', name: safe(file.name), size: file.size })
  try {
    for (let i = 0; i < file.size; i += 49152) {
      const chunk = new Uint8Array(await file.slice(i, i + 49152).arrayBuffer())
      await bridge.postMessage({ action: 'append', data: btoa(String.fromCharCode(...chunk)) })
    }
    await bridge.postMessage({ action: 'finish' })
  } catch (error) {
    await bridge.postMessage({ action: 'cancel' })
    throw error
  }
}

async function androidSave(file) {
  const api = window.siyaAndroid
  if (!api.begin(safe(file.name), file.type || 'application/octet-stream')) throw Error()
  try {
    for (let i = 0; i < file.size; i += 49152) {
      const data = new Uint8Array(await file.slice(i, i + 49152).arrayBuffer())
      if (!api.append(btoa(String.fromCharCode(...data)))) throw Error()
    }
    if (!api.finish()) throw Error()
  } catch (error) {
    api.discard()
    throw error
  }
}

function trackSurfaces(api) {
  let previous = ''
  function refresh() {
    if (document.hidden || read().view !== 'orbit') return
    const areas = document.querySelector('dialog[open]')
      ? [{ x: 0, y: 0, w: innerWidth, h: innerHeight }]
      : Array.from(document.querySelectorAll('[data-surface],.toast'), (node) => {
          const { x, y, width: w, height: h } = node.getBoundingClientRect()
          return { x, y, w, h, circle: node.classList.contains('wheel') }
        })
    const value = JSON.stringify(areas)
    if (value !== previous) {
      previous = value
      api.zones(areas)
    }
  }
  const timer = setInterval(refresh, 80)
  window.addEventListener('pagehide', () => clearInterval(timer), { once: true })
}
let started = false
export function init() {
  if (started) return
  started = true
  const api = window.siyaDesktop
  if (!api) {
    window.siyaPause = () => read().stopVoice?.()
    update({ bridge: { pick, save: window.siyaAndroid ? androidSave : appleSave }, offline: true })
    view('orbit')
    return
  }
  const bridge = {
    pick,
    reveal: api.reveal,
    pin: api.pin,
    hide: api.hide,
    layout: api.layout,
    drag: () => {}, // Native drag regions are defined in orbit.css.
    show: (v) => api.show(v, read().prefs.placement, read().prefs.display),
    async save(file) {
      const id = read().task.id
      const token = await api.save(safe(file.name), await bytes(file))
      if (token) patch({ saved: token }, id)
    },
    async shortcut(chord) {
      if (await api.shortcut(chord).catch(() => false)) {
        preferences({ globalKey: !!chord, ...(chord ? { shortcut: chord } : {}) })
        notice(chord ? 'Global shortcut registered.' : 'Shortcut disabled.')
      } else notice('Shortcut unavailable. Try another chord or use the tray.')
    },
    async mouse(active) {
      if (await api.mouse(active).catch(() => false)) preferences({ globalMouse: active })
      else notice('System mouse gesture requires Windows. Use the tray or shortcut.')
    },
    async autostart() {
      const enabled = await api.autostart().catch(() => null)
      notice(
        enabled === null
          ? 'Launch at login unavailable.'
          : enabled
            ? 'Launch at login enabled.'
            : 'Launch at login disabled.',
      )
    },
  }
  update({ desktop: true, bridge, offline: true })
  api.onAction((v) => {
    if (v === 'lock' || v === 'mute') read().stopVoice?.()
    if (v === 'lock') preferences({ privacy: true })
    if (['orbit', 'studio', 'notch'].includes(v)) view(v)
  })
  api.displays().then((displays) => update({ displays }))
  trackSurfaces(api)
  const { prefs } = read()
  if (prefs.globalMouse) bridge.mouse(true)
  if (prefs.globalKey) bridge.shortcut(prefs.shortcut)
  view('orbit')
}
