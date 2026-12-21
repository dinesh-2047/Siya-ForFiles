const { contextBridge, ipcRenderer } = require('electron')
const invoke =
  (key) =>
  (...args) =>
    ipcRenderer.invoke('siya:' + key, ...args)
contextBridge.exposeInMainWorld('siyaDesktop', {
  platform: process.platform,
  english: invoke('english'),
  show: invoke('show'),
  layout: invoke('layout'),
  pin: invoke('pin'),
  hide: invoke('hide'),
  save: invoke('save'),
  reveal: invoke('reveal'),
  shortcut: invoke('shortcut'),
  mouse: invoke('mouse'),
  autostart: invoke('autostart'),
  displays: invoke('displays'),
  zones: invoke('zones'),
  onAction: (fn) => {
    ipcRenderer.on('siya-action', (_, action) => fn(action))
  },
})
