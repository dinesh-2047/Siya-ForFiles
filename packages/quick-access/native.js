import {
  getCurrentWindow,
  monitorFromPoint,
  currentMonitor,
  cursorPosition,
  PhysicalSize,
  PhysicalPosition,
  availableMonitors,
} from '@tauri-apps/api/window'
import { listen } from '@tauri-apps/api/event'
import { invoke } from '@tauri-apps/api/core'
import { open, save } from '@tauri-apps/plugin-dialog'
import { readFile, stat, open as openFile } from '@tauri-apps/plugin-fs'
import { enable, disable, isEnabled } from '@tauri-apps/plugin-autostart'
import { register, unregister, unregisterAll } from '@tauri-apps/plugin-global-shortcut'
import { revealItemInDir } from '@tauri-apps/plugin-opener'
import { update, read, view, add, preferences, patch } from '../session'
import { bytes, safe } from '../engine/rules'
const win = getCurrentWindow()
let binding, started
const notice = (notice) => update({ notice })
async function files(paths, id) {
  const incoming = []
  let sum = 0
  try {
    for (const path of paths) {
      const info = await stat(path)
      if (info.isDirectory || info.size > 80e6 || (sum += info.size) > 180e6) throw Error()
      incoming.push(new File([await readFile(path)], path.split(/[\\/]/).pop()))
    }
    add(incoming, id)
  } catch {
    notice('Choose individual readable files up to 80 MB each. Check file permissions.')
  }
}
const bridge = {
  async pick() {
    const id = read().task.id
    try {
      const paths = await open({ multiple: true })
      if (paths) await files(paths, id)
    } catch {
      notice('File picker unavailable. Drop files here instead.')
    }
  },
  async save(file) {
    const id = read().task.id,
      path = await save({ defaultPath: safe(file.name) })
    if (!path) return
    const handle = await openFile(path, { write: true, createNew: true })
    try {
      const data = await bytes(file)
      let pos = 0
      while (pos < data.length) {
        const n = await handle.write(data.subarray(pos, Math.min(data.length, pos + 1048576)))
        if (n <= 0) throw Error()
        pos += n
      }
    } finally {
      await handle.close()
    }
    const output = await readFile(path),
      expected = await bytes(file)
    if (output.length !== file.size || expected.some((v, i) => output[i] !== v)) throw Error()
    patch({ saved: path }, id)
  },
  reveal: revealItemInDir,
  pin: (value) => win.setAlwaysOnTop(value),
  drag: () => win.startDragging(),
  hide: () => win.hide(),
  async show(v) {
    await win.show()
    await win.unminimize()
    const { pin, prefs } = read()
    await win.setAlwaysOnTop(pin || v === 'home' || v === 'mini').catch(() => {})
    const pointer = await cursorPosition()
    const displays = await availableMonitors()
    const monitor =
      displays.find((d) => d.name === prefs.display) ||
      (await monitorFromPoint(pointer.x, pointer.y)) ||
      (await currentMonitor())
    if (!monitor) return
    const {
      workArea: { position: p, size: b },
      scaleFactor: k,
    } = monitor
    const compact = ['home', 'mini'].includes(v),
      orbit = v === 'orbit',
      studio = v === 'studio'
    const width = Math.min(
      b.width,
      Math.round((compact ? 168 : studio ? 1250 : orbit ? 760 : prefs.size) * k),
    )
    const height = Math.min(b.height, Math.round((compact ? 44 : studio ? 900 : 760) * k))
    let x = p.x + (b.width - width) / 2,
      y = p.y
    if (orbit) {
      x = pointer.x - width / 2
      y = pointer.y - height / 2
    } else if (studio || prefs.placement === 'Floating') y += (b.height - height) / 2
    else if (prefs.placement === 'Left') x = p.x
    else if (prefs.placement === 'Right') x = p.x + b.width - width
    await win.setSize(new PhysicalSize(width, height))
    await win.setPosition(
      new PhysicalPosition(
        Math.round(Math.max(p.x, Math.min(x, p.x + b.width - width))),
        Math.round(Math.max(p.y, Math.min(y, p.y + b.height - height))),
      ),
    )
    if (!compact) await win.setFocus()
  },
  async shortcut(chord) {
    if (binding === chord) return
    try {
      if (chord)
        await register(chord, (e) => {
          if (e.state === 'Pressed') view('notch')
        })
      if (binding) await unregister(binding)
      binding = chord
      preferences({ globalKey: !!chord, ...(chord ? { shortcut: chord } : {}) })
      notice(chord ? 'Global shortcut registered.' : 'Shortcut disabled.')
    } catch {
      preferences({ globalKey: !!binding, shortcut: binding || 'CommandOrControl+Shift+Space' })
      notice('Shortcut unavailable. Try a different chord or the tray icon.')
    }
  },
  async mouse(enabled) {
    try {
      if (await invoke('mouse_chord', { enabled })) preferences({ globalMouse: enabled })
      else notice('System mouse gesture requires Windows. Use the tray or shortcut.')
    } catch {
      notice('Gesture unavailable.')
    }
  },
  async autostart() {
    try {
      if (await isEnabled()) await disable()
      else await enable()
      notice((await isEnabled()) ? 'Launch at login enabled.' : 'Launch at login disabled.')
    } catch {
      notice('Launch at login unavailable.')
    }
  },
}
export async function init() {
  if (started) return
  started = true
  const mobile = /Android|iPhone|iPad/i.test(navigator.userAgent)
  update({ bridge, desktop: !mobile })
  if (mobile) {
    await win.onDragDropEvent(({ payload }) => {
      if (payload.type === 'drop') files(payload.paths, read().task.id)
    })
    return
  }
  await listen('siya-show', ({ payload }) => {
    if (payload === 'mute') read().stopVoice?.()
    else if (['orbit', 'notch', 'studio'].includes(payload)) view(payload)
  })
  await listen('siya-lock', () => {
    read().stopVoice?.()
    preferences({ privacy: true })
  })
  await win.onDragDropEvent(({ payload }) => {
    update({ dragging: payload.type === 'enter' || payload.type === 'over' })
    if (payload.type === 'drop') files(payload.paths, read().task.id)
  })
  await win.onScaleChanged(() => bridge.show(read().view))
  const { prefs } = read()
  if (prefs.globalMouse) bridge.mouse(true)
  if (prefs.globalKey) bridge.shortcut(prefs.shortcut)
  availableMonitors().then((ds) => update({ displays: ds.map((d) => d.name).filter(Boolean) }))
  window.addEventListener('beforeunload', () => unregisterAll())
  view('notch')
}
