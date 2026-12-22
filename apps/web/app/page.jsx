'use client'
import { OrbitBackdrop } from '../../../packages/ui/orbit'
import { dropped } from '../../../packages/quick-access/drop'
import { useEffect } from 'react'
import { Home, Tab } from '../../../packages/ui/home'
import { useApp, start, add, read, view, update } from '../../../packages/session'
import { gestures, excludes } from '../../../packages/quick-access/gestures'
import { Workspace, Dialogs } from '../../../packages/ui/workspace'
function init() {
  start()
  if (window.siyaDesktop || window.siyaAndroid || window.webkit?.messageHandlers?.siyaExport) {
    import('../../../packages/quick-access/offline').then((m) => m.init())
  } else if (window.__TAURI_INTERNALS__)
    import('../../../packages/quick-access/native').then((m) => m.init())
  else if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator) {
    navigator.serviceWorker
      .register('/sw.js')
      .then(() => navigator.storage?.persist?.())
      .then(() => navigator.serviceWorker.ready)
      .then(() => update({ offline: true }))
      .catch(() => update({ offline: false }))
  }
  const off = gestures(
    () => read().prefs,
    () => view(read().view === 'notch' && !read().pin ? 'home' : 'notch'),
  )
  const listeners = {
    beforeinstallprompt: (e) => {
      e.preventDefault()
      update({ install: e })
    },
    beforeunload: (e) => {
      if (!read().desktop && [read().task, ...read().parked].some((t) => t.files.length)) {
        e.preventDefault()
        e.returnValue = true
      }
    },
    pointerdown: (e) => {
      const { prefs } = read()
      if (
        e.ctrlKey &&
        e.button === 1 &&
        prefs.mouse &&
        !(read().desktop && prefs.globalMouse) &&
        !read().dialog
      ) {
        e.preventDefault()
        view('orbit', { pos: [e.clientX, e.clientY] })
      }
    },
    keydown: (e) => {
      const { dialog, pin, view: v, more, voice } = read()
      if (e.key === 'Escape') {
        if (dialog) return
        if (more) update({ more: false })
        else if (voice.startsWith('Listening')) read().stopVoice?.()
        else if (read().task.result) {
          const t = read().task
          update({ task: { ...t, result: null, previous: t.result } })
        } else if (!pin) view(v === 'studio' ? 'notch' : 'home')
      }
      if (
        (!read().desktop || !read().prefs.globalKey) &&
        e.code === 'Space' &&
        (e.ctrlKey || e.metaKey) &&
        e.shiftKey &&
        !dialog &&
        !e.repeat &&
        !e.composedPath().some((n) => n.matches?.(excludes))
      ) {
        e.preventDefault()
        view('notch')
      }
    },
    paste: (e) => {
      if (e.clipboardData.files.length && !read().dialog) add(e.clipboardData.files)
    },
    dragover: (e) => {
      e.preventDefault()
      const s = read()
      if (e.ctrlKey && e.dataTransfer.types.includes('Files') && s.view !== 'orbit' && !s.dialog)
        view('orbit', { pos: [e.clientX, e.clientY] })
      if (e.dataTransfer.types.includes('Files') && !read().dragging) update({ dragging: true })
    },
    dragleave: (e) => {
      if (!e.relatedTarget) update({ dragging: false })
    },
    drop: (e) => {
      e.preventDefault()
      update({ dragging: false })
      const id = read().task.id
      if (e.dataTransfer.files.length)
        dropped(e.dataTransfer)
          .then((files) => add(files, id))
          .catch(() => update({ notice: 'Folder unavailable. Pick up to 100 files directly.' }))
    },
    visibilitychange: () => {
      if (document.hidden && !read().desktop) read().stopVoice?.()
    },
    pagehide: () => read().stopVoice?.(),
  }
  for (const [k, f] of Object.entries(listeners))
    (k === 'visibilitychange' ? document : window).addEventListener(k, f)
  return () => {
    off()
    for (const [k, f] of Object.entries(listeners))
      (k === 'visibilitychange' ? document : window).removeEventListener(k, f)
  }
}
export default function Page() {
  const { view: v, prefs, notice, desktop } = useApp()
  useEffect(init, [])
  useEffect(() => {
    if (!notice) return
    const id = setTimeout(() => update({ notice: '' }), 6000)
    return () => clearTimeout(id)
  }, [notice])
  return (
    <div className={(prefs.motion ? '' : 'still ') + (desktop ? 'desktop' : '')}>
      <input
        hidden
        multiple
        id="files"
        type="file"
        onChange={(e) => {
          add(e.target.files)
          e.target.value = ''
        }}
      />
      {!desktop && v !== 'studio' && <Home />}
      {!desktop && <OrbitBackdrop />}
      {['home', 'mini'].includes(v) ? <Tab /> : <Workspace />}
      <Dialogs />
      {notice && (
        <button role="status" className="toast" onClick={() => update({ notice: '' })}>
          {notice} ×
        </button>
      )}
    </div>
  )
}
