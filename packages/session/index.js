import { useSyncExternalStore } from 'react'
import { get, set, del } from 'idb-keyval'
import { limit, total } from '../engine/rules'
import { parse } from '../commands'
export const defaults = {
  enabled: true,
  interval: 320,
  placement: 'Center',
  theme: 'Ink',
  left: false,
  list: false,
  wheel: true,
  motion: true,
  privacy: false,
  sound: false,
  shortcut: 'CommandOrControl+Shift+Space',
  mouse: true,
  wakeKey: 'Space',
  globalMouse: false,
  globalKey: false,
  size: 510,
  delay: 0,
  favorites: ['Merge PDF', 'Compress', 'Split', 'Convert', 'Sign', 'More'],
}
export const initial = {
  tool: '',
  amount: '500',
  unit: 'KB',
  profile: 'Balanced',
  scope: 'Each file',
  quality: 75,
  scale: 90,
  format: 'PDF',
  angle: 90,
  opacity: 35,
  x: 50,
  y: 70,
  width: 24,
  pattern: 'Siya_{n}_{name}',
  split: 'Ranges',
  every: 1,
  lang: 'eng',
  paper: 'Original',
  mark: 'DRAFT',
  color: 'Original',
  ink: 'Signature',
  size: 24,
  rotation: 0,
  margin: 0,
  crop: 0,
}
let seq = 0
const fresh = () => ({
  id: ++seq,
  files: [],
  past: [],
  future: [],
  settings: { ...initial },
  page: 1,
  index: 0,
})
let state = {
  task: fresh(),
  parked: [],
  view: 'home',
  pin: false,
  prefs: defaults,
  dialog: '',
  voice: 'Off',
  command: '',
  ready: false,
}
const server = state
const subs = new Set()
export const read = () => state
export const useApp = () =>
  useSyncExternalStore(
    (fn) => {
      subs.add(fn)
      return () => subs.delete(fn)
    },
    read,
    () => server,
  )
export function update(patch) {
  state = { ...state, ...patch }
  subs.forEach((fn) => fn())
}
export function preferences(changes) {
  const prefs = { ...state.prefs, ...changes }
  update({ prefs })
  try {
    localStorage.setItem('siya-prefs', JSON.stringify(prefs))
  } catch {
    update({ notice: 'Settings available for this session only.' })
  }
}
export function start() {
  try {
    update({
      prefs: { ...defaults, ...JSON.parse(localStorage.getItem('siya-prefs')) },
      ready: true,
    })
  } catch {
    update({ ready: true })
  }
}
export function view(v, extra = {}) {
  update({ view: v, dialog: '', ...extra })
  if (state.desktop)
    state.bridge
      .show(v)
      .catch(() => update({ notice: 'Window positioning is limited on this display.' }))
}
export function patch(changes, id = state.task.id) {
  if (state.task.id === id) update({ task: { ...state.task, ...changes } })
  else update({ parked: state.parked.map((t) => (t.id === id ? { ...t, ...changes } : t)) })
}
const snapshot = ({ files, settings }) => ({ files, settings })
export function cancel(id = state.task.id) {
  const t = [state.task, ...state.parked].find((t) => t.id === id)
  t?.job?.controller.abort()
  patch({ job: null }, id)
}
function change(data, history = {}) {
  const t = state.task
  if (data.files) data.settings = { ...t.settings, order: undefined, reviewed: {} }
  if (t.result?.final && !t.saved) patch({ previous: t.result })
  if (t.job) cancel()
  patch({
    result: null,
    saved: null,
    error: '',
    ask: null,
    index: 0,
    page: 1,
    past: [...t.past.slice(-19), snapshot(t)],
    future: [],
    ...data,
    ...history,
  })
}
export function undo(back = true) {
  const t = state.task,
    from = back ? 'past' : 'future',
    to = back ? 'future' : 'past'
  if (t[from].length)
    change(t[from].at(-1), { [from]: t[from].slice(0, -1), [to]: [...t[to], snapshot(t)] })
}
export function configure(settings) {
  const current = state.task.settings
  const switched = settings.tool && current.tool !== settings.tool
  const shared = [
    'amount',
    'unit',
    'strict',
    'profile',
    'quality',
    'scale',
    'ranges',
    'signature',
    'assignments',
    'rules',
    'order',
    'pattern',
  ]
  const base = switched
    ? { ...initial, ...Object.fromEntries(shared.map((k) => [k, current[k]])) }
    : current
  change({ settings: { ...base, ...settings } })
}
export function select(tool, opts = {}) {
  if (tool === 'More') {
    update({ more: !state.more })
    return
  }
  if (state.task.settings.tool !== tool || Object.keys(opts).length)
    configure({
      tool,
      scope: tool === 'Merge PDF' ? 'One merged PDF' : 'Each file',
      fit: tool === 'Compress',
      range: '',
      ...opts,
    })
  update({ more: false })
  if (state.view === 'home' || state.view === 'mini') view('notch')
  if (tool === 'Application Pack') view('studio')
}
export function add(files, id = state.task.id) {
  const t = [state.task, ...state.parked].find((t) => t.id === id)
  if (!files.length || !t) return
  if (
    t.files.length + files.length > 100 ||
    total(t.files) + total(files) > 180e6 ||
    Array.from(files).some((f) => !f.size || f.size > 80e6)
  )
    return patch(
      { error: 'Select nonempty files up to 80 MB each, 100 files and 180 MB total.' },
      id,
    )
  const next = [
    ...t.files,
    ...Array.from(files, (file) => ({
      file,
      id: crypto.randomUUID?.() ?? crypto.getRandomValues(new Uint32Array(4)).join('-'),
      size: file.size,
      name: file.name,
    })),
  ]
  if (id !== state.task.id) {
    cancel(id)
    patch({ files: next, result: null }, id)
    return
  }
  change({ files: next })
  if (['home', 'mini'].includes(state.view)) view(state.view === 'mini' ? 'orbit' : 'notch')
}
export function reorder(a, b) {
  const files = state.task.files.slice()
  if (!files[a] || !files[b]) return
  files.splice(b, 0, ...files.splice(a, 1))
  change({ files })
}
export function remove(id) {
  change({ files: state.task.files.filter((f) => f.id !== id) })
}
export function park(id) {
  const { task, parked } = state
  update({
    task: parked.find((t) => t.id === id) || fresh(),
    parked: [...parked.filter((t) => t.id !== id), task],
    dialog: '',
    command: '',
    more: false,
  })
}
export function reset() {
  if (
    (state.task.files.length || state.task.result) &&
    !confirm('Start a new task and discard this tray and any unsaved results?')
  )
    return
  cancel()
  update({ task: fresh(), dialog: '', more: false, command: '' })
}
export async function draft(action) {
  try {
    if (action === 'save') {
      const { settings, files } = state.task
      const { signature, waterImage, ...options } = settings
      await set('siya-draft', { files, settings: options })
      update({ notice: 'Input draft saved locally. Signatures and output copies excluded.' })
    } else if (action === 'load') {
      const data = await get('siya-draft')
      if (!data) throw Error()
      park()
      patch(data)
    } else {
      await del('siya-draft')
      update({ notice: 'Local draft removed.' })
    }
  } catch {
    update({ notice: 'Draft unavailable. Check storage access and free space.' })
  }
}
/** Job identity, independent of which surface or task is visible. */
export async function run(final = false) {
  const t = state.task,
    s = t.settings
  if (!t.files.length || t.job) return
  const max = s.fit ? limit(s.amount, s.unit, s.strict) : Infinity
  if (!max || (s.minimum && (+s.minimum > max || +s.minimum < 0)))
    return patch({ error: 'Check the maximum and minimum sizes.' })
  const job = { controller: new AbortController(), stage: 'Reading files', paused: false }
  const signal = job.controller.signal
  const started = performance.now()
  const tick = async (stage) => {
    signal.throwIfAborted()
    patch({ stage }, t.id)
    do {
      await new Promise((r) => setTimeout(r, job.paused ? 125 : 0))
      signal.throwIfAborted()
    } while (job.paused)
  }
  patch({
    job,
    stage: job.stage,
    error: '',
    result: null,
    saved: null,
    ...(t.result?.final ? { previous: t.result } : {}),
  })
  try {
    const { processFiles } = await import('../engine/index')
    const result = await processFiles(t.files, { ...s, max }, tick, signal)
    signal.throwIfAborted()
    patch(
      {
        job: null,
        result: { ...result, final, elapsed: (performance.now() - started) / 1000 },
        page: 1,
        index: 0,
      },
      t.id,
    )
  } catch (e) {
    if (!signal.aborted)
      patch({ job: null, error: e.message || 'Could not process this file.' }, t.id)
  }
}
export function command(text, confidence) {
  const { task: t } = state
  const c = parse(text, t, confidence)
  update({ command: state.prefs.privacy ? '' : text })
  patch({ ask: c.ask ? c : null })
  if (c.ask) return
  if (c.view) view(c.view)
  if (c.pin !== undefined) update({ pin: c.pin })
  if (c.move) reorder(t.files.length - 1, 0)
  if (c.cancel) cancel()
  if (c.settings) configure(c.settings)
  if (c.preview && t.files.length && (!c.settings.tool.startsWith('Merge') || t.files.length > 1))
    run()
}
