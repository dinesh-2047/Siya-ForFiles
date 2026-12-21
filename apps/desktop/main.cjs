const {
  app,
  BrowserWindow,
  session,
  Menu,
  Tray,
  nativeImage,
  dialog,
  screen,
  powerMonitor,
  globalShortcut,
  ipcMain,
  shell,
} = require('electron')
const path = require('node:path')
const fs = require('node:fs/promises')
const { createReadStream } = require('node:fs')
const { Readable } = require('node:stream')
const { spawn } = require('node:child_process')
const { randomUUID } = require('node:crypto')
const base = 'https://siya.local',
  root = path.resolve(__dirname, 'web')
const mime = {
  html: 'text/html; charset=utf-8',
  css: 'text/css',
  js: 'text/javascript',
  mjs: 'text/javascript',
  json: 'application/json',
  webmanifest: 'application/manifest+json',
  svg: 'image/svg+xml',
  woff2: 'font/woff2',
  png: 'image/png',
  wasm: 'application/wasm',
  txt: 'text/plain',
}
const policy =
  "default-src 'self'; img-src 'self' blob: data:; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' blob:; style-src 'self' 'unsafe-inline'; worker-src 'self' blob:; connect-src 'self' blob:; object-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'"
let win,
  tray,
  helper,
  binding,
  quitting = false,
  pinned = false,
  mode = 'orbit',
  inspecting = false,
  list = false
let placement = 'Center',
  display,
  areas = [],
  through = false
const saved = new Map()
async function serve(req) {
  try {
    const url = new URL(req.url)
    if (req.method !== 'GET' || url.origin !== base) return new Response(null, { status: 403 })
    const name = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname.slice(1))
    if (name.includes('\\') || name.includes(':') || name.includes('\0')) throw Error()
    const file = path.resolve(root, name)
    if (!file.startsWith(root + path.sep)) throw Error()
    const stat = await fs.stat(file)
    if (!stat.isFile()) throw Error()
    return new Response(Readable.toWeb(createReadStream(file)), {
      headers: {
        'Content-Length': String(stat.size),
        'Content-Type': mime[path.extname(file).slice(1)] || 'application/octet-stream',
        'Content-Security-Policy':
          name === 'runtime/vosk.worker.js'
            ? policy.replace("'wasm-unsafe-eval'", "'unsafe-eval'")
            : policy,
      },
    })
  } catch {
    return new Response(null, { status: 404 })
  }
}
function action(v) {
  if (win && !win.isDestroyed()) win.webContents.send('siya-action', v)
}
const handle = (key, fn) =>
  ipcMain.handle('siya:' + key, (e, ...args) => {
    if (
      e.sender !== win.webContents ||
      e.senderFrame !== win.webContents.mainFrame ||
      new URL(e.senderFrame.url).origin !== base
    )
      throw Error('Access denied')
    return fn(...args)
  })
function ignore(value) {
  if (value === through) return
  win.setIgnoreMouseEvents(value)
  through = value
}
function size(move) {
  const cursor = screen.getCursorScreenPoint(),
    old = win.getBounds()
  const d =
    screen.getAllDisplays().find((d) => d.label === display) ||
    (move ? screen.getDisplayNearestPoint(cursor) : screen.getDisplayMatching(old))
  const r = d.workArea,
    compact = mode === 'home' || mode === 'mini',
    studio = mode === 'studio',
    orbit = mode === 'orbit'
  const width = Math.min(
    r.width,
    compact ? 190 : studio ? 1220 : orbit && !list ? (inspecting ? 790 : 432) : 510,
  )
  const height = Math.min(r.height, compact ? 46 : studio ? 890 : orbit ? 765 : 744)
  let x = old.x,
    y = old.y
  if (move) {
    x = r.x + (r.width - width) / 2
    y = r.y
    if (orbit) {
      x = cursor.x - 216
      y = cursor.y - 274
    } else if (studio || placement === 'Floating') y += (r.height - height) / 2
    else if (placement === 'Left') x = r.x
    else if (placement === 'Right') x = r.x + r.width - width
  }
  ignore(false)
  win.setBounds({
    x: Math.round(Math.max(r.x, Math.min(r.x + r.width - width, x))),
    y: Math.round(Math.max(r.y, Math.min(r.y + r.height - height, y))),
    width,
    height,
  })
  win.setAlwaysOnTop(pinned || compact, 'floating')
}
function show(v, place, target) {
  if (!['home', 'mini', 'studio', 'notch', 'orbit'].includes(v)) return
  const stay = pinned && mode === v && win.isVisible()
  mode = v
  placement = place
  display = target
  size(!stay)
  if (win.isMinimized()) win.restore()
  win.show()
  if (!stay) win.focus()
}
function stopHelper() {
  const child = helper
  helper = null
  child?.kill()
}
async function start() {
  const ses = session.defaultSession
  ses.webRequest.onBeforeRequest(
    { urls: ['http://*/*', 'https://*/*', 'ws://*/*', 'wss://*/*'] },
    (e, reply) => reply({ cancel: new URL(e.url).origin !== base }),
  )
  await ses.protocol.handle('https', serve)
  const audio = (wc, p) =>
    wc === win?.webContents && p === 'media' && wc.getURL().startsWith(base + '/')
  ses.setPermissionCheckHandler((wc, p, origin, info) => audio(wc, p) && info.mediaType !== 'video')
  ses.setPermissionRequestHandler((wc, p, reply, info) =>
    reply(audio(wc, p) && info.mediaTypes?.length === 1 && info.mediaTypes[0] === 'audio'),
  )
  ses.on('will-download', (e) => e.preventDefault())
  const icon = nativeImage.createFromPath(path.join(root, '192.png'))
  win = new BrowserWindow({
    show: false,
    width: 432,
    height: 740,
    title: 'Siya',
    icon,
    frame: false,
    transparent: true,
    hasShadow: false,
    minimizable: true,
    resizable: process.platform === 'win32',
    backgroundColor: '#00000000',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      webSecurity: true,
      backgroundThrottling: false,
      devTools: !app.isPackaged,
    },
  })
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  win.webContents.on('will-navigate', (e) => e.preventDefault())
  win.on('close', (e) => {
    if (!quitting) {
      e.preventDefault()
      win.hide()
    }
  })
  handle('show', show)
  handle('english', () => fs.readFile(path.join(root, 'runtime', 'english.tar.gz')))
  handle('layout', (v, hasTools, useList) => {
    inspecting = !!hasTools
    list = !!useList
    if (mode === v) size(false)
  })
  handle('displays', () =>
    screen
      .getAllDisplays()
      .map((m) => m.label)
      .filter(Boolean),
  )
  handle('zones', (boxes) => {
    areas = boxes.slice(0, 12)
  })
  // Use screen coordinates even while the transparent window ignores mouse events.
  const timer = setInterval(() => {
    if (!win.isVisible()) return
    if (mode !== 'orbit' || list || !areas.length) {
      ignore(false)
      return
    }
    const pt = screen.getCursorScreenPoint(),
      rect = win.getContentBounds()
    const x = pt.x - rect.x,
      y = pt.y - rect.y
    ignore(
      !areas.some((b) =>
        b.circle
          ? Math.hypot(x - b.x - b.w / 2, y - b.y - b.h / 2) <= b.w / 2 + 2
          : x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h,
      ),
    )
  }, 32)
  handle('pin', (v) => {
    pinned = !!v
    win.setAlwaysOnTop(pinned, 'floating')
  })
  handle('hide', () => win.hide())
  handle('save', async (name, data) => {
    if (
      typeof name !== 'string' ||
      !name ||
      name !== path.basename(name) ||
      /[<>:"/\\|?*\x00-\x1f]/.test(name) ||
      !(data instanceof Uint8Array) ||
      data.length > 220e6
    )
      throw Error('Invalid output')
    const result = await dialog.showSaveDialog(win, { title: 'Save a new copy', defaultPath: name })
    if (result.canceled || !result.filePath) return null
    const file = result.filePath
    const f = await fs.open(file, 'wx', 0o600)
    try {
      await f.writeFile(data)
      await f.sync()
    } finally {
      await f.close()
    }
    if (!(await fs.readFile(file)).equals(data)) throw Error('Output verification failed')
    const id = randomUUID()
    saved.set(id, file)
    return id
  })
  handle('reveal', (id) => {
    if (saved.has(id)) shell.showItemInFolder(saved.get(id))
  })
  handle('autostart', () => {
    if (process.platform === 'linux') return null
    app.setLoginItemSettings({ openAtLogin: !app.getLoginItemSettings().openAtLogin })
    return app.getLoginItemSettings().openAtLogin
  })
  handle('shortcut', (key) => {
    if (key === binding) return true
    if (!key) {
      globalShortcut.unregisterAll()
      binding = null
      return true
    }
    if (
      typeof key !== 'string' ||
      key.length > 90 ||
      !/(Ctrl|Control|Alt|Command|Super)/i.test(key)
    )
      return false
    const chord = key.replace(/Key([A-Z])$/, '$1').replace(/Digit([0-9])$/, '$1')
    if (chord === binding) return true
    if (!globalShortcut.register(chord, () => action('notch'))) return false
    if (binding) globalShortcut.unregister(binding)
    binding = chord
    return true
  })
  handle('mouse', async (active) => {
    stopHelper()
    if (process.platform !== 'win32') return false
    if (!active) return true
    helper = spawn(path.join(process.resourcesPath, 'siya-gesture.exe'), [], {
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'ignore'],
    })
    helper.stdout.on('data', (data) => {
      if (data.includes(79)) action('orbit')
    })
    return new Promise((ok) => {
      helper.once('spawn', () => ok(true))
      helper.once('error', () => ok(false))
    })
  })
  screen.on('display-removed', () => size(true))
  screen.on('display-metrics-changed', () => size(false))
  for (const name of ['lock-screen', 'suspend'])
    powerMonitor.on(name, () => {
      action('lock')
      win.hide()
    })
  app.on('before-quit', () => {
    quitting = true
    clearInterval(timer)
    stopHelper()
    globalShortcut.unregisterAll()
  })
  const menu = [
    ['Open Orbit', 'orbit'],
    ['Open notch', 'notch'],
    ['Open Studio', 'studio'],
    ['Stop microphone', 'mute'],
  ].map(([label, v]) => ({ label, click: () => action(v) }))
  menu.push({ type: 'separator' }, { label: 'Quit Siya', click: () => app.quit() })
  tray = new Tray(icon.resize({ width: 20, height: 20 }))
  tray.setToolTip('Siya — For your files.')
  tray.setContextMenu(Menu.buildFromTemplate(menu))
  tray.on('click', () => action('notch'))
  Menu.setApplicationMenu(
    process.platform === 'darwin'
      ? Menu.buildFromTemplate([{ role: 'appMenu' }, { role: 'editMenu' }])
      : null,
  )
  app.on('activate', () => action('orbit'))
  app.on('second-instance', () => action('orbit'))
  await win.loadURL(base + '/')
}
app.setName('Siya')
app.commandLine.appendSwitch('disable-background-networking')
if (app.requestSingleInstanceLock()) app.whenReady().then(start)
else app.quit()
