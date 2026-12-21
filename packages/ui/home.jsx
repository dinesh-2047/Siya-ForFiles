import { useState, useRef } from 'react'
import {
  ArrowUpRight,
  ArrowRight,
  ChevronDown,
  Plus,
  Orbit,
  Mic,
  MicOff,
  Files,
  Minimize2,
  Scissors,
  Repeat2,
  PenLine,
  Ellipsis,
  ScanText,
  RotateCw,
  Droplets,
  FileOutput,
  ScanLine,
  TextCursorInput,
  FolderCheck,
  PanelsTopLeft,
  ShieldCheck,
  Columns2,
  FileSearch,
  LockKeyhole,
  FileText,
  Search,
  Menu,
  Sparkles,
  Download,
  Settings,
  FolderOpen,
  Space,
} from 'lucide-react'
import { useApp, read, update, select, view, add } from '../session'
import { short } from '../engine/rules'
export const catalog = {
  'Merge PDF': [Files, 'Combine files', '#7144dc', '#ede6ff'],
  Compress: [Minimize2, 'Reduce file size', '#e66a24', '#ffeadb'],
  Split: [Scissors, 'Divide pages', '#008869', '#d8f6ed'],
  Convert: [Repeat2, 'Change format', '#3572d8', '#dfedff'],
  Sign: [PenLine, 'Add a signature', '#d94a80', '#ffe2ee'],
  OCR: [ScanText, 'Read text', '#94611c', '#fff2c9'],
  Organize: [PanelsTopLeft, 'Arrange pages'],
  Rotate: [RotateCw, 'Turn pages'],
  Watermark: [Droplets, 'Stamp and number'],
  'Extract pages': [FileOutput, 'Keep a range'],
  Scan: [ScanLine, 'Clean up photos'],
  Rename: [TextCursorInput, 'Name a batch'],
  'Application Pack': [FolderCheck, 'Check requirements'],
  Privacy: [ShieldCheck, 'Inspect metadata'],
  Compare: [Columns2, 'Overlay two PDFs'],
  'Blank pages': [FileSearch, 'Review faint marks'],
  More: [Ellipsis, 'More tools'],
}
export const tools = Object.keys(catalog).slice(0, -1)
export function choose() {
  const { bridge } = read()
  if (bridge) bridge.pick()
  else document.getElementById('files').click()
}
export async function sample() {
  const id = read().task.id,
    n = read().task.files.length
  const { sample } = await import('../engine/document')
  const f = await sample(n)
  add([f], id)
  if (read().task.id === id && !read().task.settings.tool) select('Merge PDF')
}
export function modal(dialog) {
  update({ dialog })
}
export function IconButton({ icon: Icon, label, ...rest }) {
  return (
    <button type="button" title={label} aria-label={label} {...rest}>
      <Icon size={18} />
    </button>
  )
}
export function Brand() {
  return (
    <button className="brand" aria-label="Open Siya notch" onClick={() => view('notch')}>
      <img width="35" height="40" alt="" src="/siya.svg" />
      Siya
    </button>
  )
}
export function Microphone({ hold = false }) {
  const pressing = useRef(false),
    timer = useRef(null)
  const handlers = hold
    ? {
        onPointerDown: (e) => {
          if (!off || !read().modelReady) return
          e.currentTarget.setPointerCapture(e.pointerId)
          timer.current = setTimeout(async () => {
            pressing.current = true
            const { listen } = await import('../voice')
            if (pressing.current) listen('hold')
          }, 260)
        },
        onPointerUp: () => {
          clearTimeout(timer.current)
          if (pressing.current) import('../voice').then((m) => m.finish())
        },
        onPointerCancel: () => {
          clearTimeout(timer.current)
          if (pressing.current) read().stopVoice?.()
          pressing.current = false
        },
      }
    : {}
  const { voice } = useApp(),
    off = ['Off', 'Unavailable'].includes(voice)
  return (
    <IconButton
      {...handlers}
      icon={off ? Mic : MicOff}
      label={off ? 'Voice setup' : 'Stop microphone'}
      className={off ? 'mic' : 'mic live'}
      onClick={() => {
        if (pressing.current) {
          pressing.current = false
          return
        }
        if (off) modal('Voice')
        else read().stopVoice?.()
      }}
    />
  )
}
export function Tab() {
  const { task, prefs, voice, view: v, dragging, desktop } = useApp()
  return (
    <div
      className={'tab ' + (dragging ? 'over ' : '') + (v === 'mini' ? 'badge' : '')}
      style={
        desktop
          ? {}
          : prefs.placement === 'Left'
            ? { left: 100 }
            : prefs.placement === 'Right'
              ? { left: 'auto', right: 12, transform: 'none' }
              : {}
      }
      onDragEnter={() => view('notch')}
    >
      <button aria-label="Expand Siya" onClick={() => view(v === 'mini' ? 'orbit' : 'notch')}>
        {v === 'mini' ? <Orbit /> : <img src="/siya.svg" alt="" />}
        <span>
          {task.job
            ? task.stage
            : task.result
              ? 'Ready'
              : task.files.length + ' file' + (task.files.length === 1 ? '' : 's')}
        </span>
      </button>
      <Microphone />
      {!desktop && (
        <button className="peek" onClick={choose}>
          <Plus size={14} />
          {task.settings.tool || 'Add files'} {voice.startsWith('Listening') ? ' • On' : ''}
        </button>
      )}
    </div>
  )
}
function Papers() {
  return (
    <svg className="papers" aria-hidden="true" viewBox="0 0 260 174" fill="none">
      <defs>
        <linearGradient id="base" x2=".25" y2="1">
          <stop stopColor="#b295ff" />
          <stop offset="1" stopColor="#6c48ed" />
        </linearGradient>
        <linearGradient id="fold" x1=".3" y1="0" x2=".55" y2="1">
          <stop stopColor="#c9b6ff" />
          <stop offset=".48" stopColor="#ae90ff" />
          <stop offset="1" stopColor="#8f65f5" />
        </linearGradient>
        <linearGradient id="sheet" x2=".2" y2="1">
          <stop stopColor="#fff" />
          <stop offset=".62" stopColor="#f8f6ff" />
          <stop offset="1" stopColor="#ccc5eb" />
        </linearGradient>
        <filter id="sh" x="-45%" y="-55%" width="190%" height="230%">
          <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#45258b" floodOpacity=".23" />
        </filter>
        <filter id="under" x="-60%" y="-200%" width="220%" height="500%">
          <feGaussianBlur stdDeviation="7" />
        </filter>
      </defs>
      <ellipse cx="130" cy="156" rx="72" ry="6" fill="#8154e7" opacity=".3" filter="url(#under)" />
      <path d="M47 54Q46 44 57 43H101L115 53H206Q216 53 214 66L201 141H58Z" fill="url(#base)" />
      <g className="sheet a">
        <g transform="rotate(-18 95 94)" filter="url(#sh)">
          <rect x="57" y="27" width="69" height="91" rx="8" fill="url(#sheet)" />
          <rect x="64" y="38" width="33" height="17" rx="4" fill="#fa686f" />
          <text x="80" y="50.5" textAnchor="middle" fill="white" fontSize="10.5" fontWeight="700">
            PDF
          </text>
          <path
            stroke="#dbd7e9"
            strokeWidth="3.5"
            strokeLinecap="round"
            d="M67 65h42m-42 8h36m-36 8h22"
          />
        </g>
      </g>
      <g className="sheet b">
        <g transform="rotate(5 133 80)" filter="url(#sh)">
          <path d="M104 9h47l20 20v79h-76V18q0-9 9-9" fill="url(#sheet)" />
          <path d="M151 9v14q0 6 6 6h14" fill="#d6c8ff" />
          <rect x="106" y="24" width="28" height="5" rx="2" fill="#9875f5" />
          <path
            d="M108 40h48m-48 9h35m-35 9h41m-41 9h30"
            stroke="#d8d4e7"
            strokeLinecap="round"
            strokeWidth="4"
          />
        </g>
      </g>
      <g className="sheet c">
        <g transform="rotate(18 173 83)" filter="url(#sh)">
          <rect x="148" y="30" width="69" height="81" rx="7" fill="url(#sheet)" />
          <rect x="155" y="37" width="55" height="43" rx="4" fill="#b2d8ff" />
          <circle cx="169" cy="48" r="5.5" fill="#fff6ca" />
          <path d="M155 72l14-13 16 12 11-14 14 8v13h-55" fill="#80aef3" />
          <path d="M155 77l36-26 19 12v17h-55" fill="#548ae2" />
        </g>
      </g>
      <g filter="url(#sh)">
        <path
          d="M43 80Q41 69 53 69H101Q107 69 111 75L117 81H206Q218 81 215 94L205 143Q203 155 190 155H70Q57 155 55 143Z"
          fill="url(#fold)"
          stroke="#e6dcff"
          strokeWidth="1.6"
        />
        <path
          d="M44 78Q44 70 54 70H100Q106 70 110 75L117 82H207Q215 82 215 91"
          stroke="white"
          strokeOpacity=".6"
          strokeWidth="2"
        />
        <g transform="translate(116 102) scale(.72)" fill="white">
          <path opacity=".65" d="M3 12 12 5l25 21-9 13L3 18Q1 15 3 12" />
          <path d="M3 12 11 3Q12 2 15 2h24L29 13H7Q2 13 3 17Q1 15 3 12M37 32 29 41Q28 42 25 42H1l10-11h22q5 0 4-5 2 3 0 6" />
        </g>
      </g>
    </svg>
  )
}
function Trails() {
  return (
    <svg viewBox="0 0 980 312" className="trails" fill="none" aria-hidden="true">
      <g stroke="#ab8bed" strokeDasharray="5 7" strokeWidth="1.65" strokeLinecap="round">
        <path d="M-10 219C55 224 162 155 118 124S104 235 250 137" />
        <path d="M742 184C902 251 908 126 855 150S867 244 986 182" />
      </g>
      <g transform="translate(226 125) rotate(-16)">
        <path d="M0 1L54 -9 21 29 17 11Z" fill="#b192ff" />
        <path d="M0 1L54 -9 17 11Z" fill="#dfd1ff" />
        <path d="M17 11L54 -9 23 15 21 29Z" fill="#7857d9" />
      </g>
      {[
        [330, 73, 12],
        [312, 88, 5],
        [680, 116, 15],
        [699, 97, 6],
        [249, 218, 8],
        [749, 58, 7],
      ].map(([x, y, r], i) => (
        <path
          key={x}
          className="spark"
          style={{ animationDelay: i * 0.35 + 's' }}
          transform={'translate(' + x + ' ' + y + ') scale(' + r / 10 + ')'}
          d="M0-11Q1-1 10 0Q1 1 0 11Q-1 1-10 0Q-1-1 0-11"
          fill={i % 3 === 0 ? '#9464ff' : '#c6aeff'}
        />
      ))}
    </svg>
  )
}
export function Directory({ all = false }) {
  const [query, set] = useState('')
  return (
    <section id={all ? 'tools' : 'popular'}>
      <div className="spread">
        <h2>{all ? 'All tools' : 'Popular tools'}</h2>
        {all ? (
          <label className="search">
            <Search size={18} />
            <input
              type="search"
              aria-label="Search tools"
              placeholder="Search tools"
              value={query}
              onChange={(e) => set(e.target.value)}
            />
          </label>
        ) : (
          <button className="link" onClick={() => modal('Tools')}>
            View all tools <ArrowRight size={17} />
          </button>
        )}
      </div>
      <div className="cards">
        {(all
          ? tools.filter((t) =>
              [t, catalog[t][1]].join(' ').toLowerCase().includes(query.toLowerCase()),
            )
          : tools.slice(0, 6)
        ).map((t) => {
          const [Icon, label, fg = '#7144dc', bg = '#eee9ff'] = catalog[t]
          return (
            <button
              key={t}
              onClick={() => {
                select(t)
                modal('')
              }}
            >
              <i style={{ background: bg, color: fg }}>
                <Icon size={26} strokeWidth={2} />
              </i>
              <b>{t}</b>
              <span>{label}</span>
            </button>
          )
        })}
      </div>
      {all && !documentMatches(query) && <p>No matching tool. Try “pages” or “text”.</p>}
    </section>
  )
}
const documentMatches = (q) =>
  tools.some((t) => [t, catalog[t][1]].join(' ').toLowerCase().includes(q.toLowerCase()))
export function Home() {
  const { task, dragging, install } = useApp()
  const n = task.files.length
  return (
    <>
      <header className="top">
        <nav>
          <Brand />
          <button onClick={() => modal('Tools')}>
            Tools <ChevronDown size={15} />
          </button>
          <button onClick={() => select('Application Pack')}>Application Pack</button>
        </nav>
        <nav>
          <button onClick={() => modal('Quick access')}>Quick access</button>
          <button onClick={() => modal('Privacy')}>Privacy</button>
          <button className="dark" onClick={() => view('studio')}>
            Open Studio <ArrowUpRight size={17} />
          </button>
          <IconButton className="mobile" icon={Menu} label="Menu" onClick={() => modal('Menu')} />
        </nav>
      </header>
      <main>
        <section className="hero">
          <h1>
            Siya <span>—</span> <em>For your files.</em>
          </h1>
          <p>Merge, resize and prepare documents on your device.</p>
          <div className={'drop ' + (dragging ? 'dragging' : '')} onDoubleClick={choose}>
            <Trails />
            <Papers />
            <h2>
              {dragging
                ? 'Release to add files'
                : n
                  ? n + ' file' + (n === 1 ? '' : 's') + ' in your tray'
                  : 'Drop your files here'}
            </h2>
            <div className="row">
              <button className="primary" onClick={choose}>
                <Plus size={20} />
                Add files
              </button>
              <button className="outline" onClick={n ? () => view('notch') : sample}>
                {n ? <FolderOpen size={18} /> : <FileText size={18} />}
                {n ? 'Open tray' : 'Try a sample'}
              </button>
            </div>
            <p>
              <LockKeyhole size={14} />
              {n ? short(task.files.reduce((a, f) => a + f.size, 0)) + ' · ' : ''}Your files stay on
              this device
            </p>
          </div>
          <div className="launchers">
            <button className="hint" onClick={() => view('notch')}>
              <span>Tap</span>
              <kbd>
                <Space size={16} /> Space
              </kbd>{' '}
              twice to open the notch <ArrowUpRight size={15} />
            </button>
            <button className="openDial" onClick={() => view('orbit')}>
              <Orbit size={18} />
              Open Orbit
            </button>
          </div>
        </section>
        <Directory />
        <section className="recipes">
          <h2>Quick recipes</h2>
          <div>
            {[
              ['Resume under 200 KB', 'Compress', { amount: '200', strict: true }],
              ['Combine marksheets', 'Merge PDF', { fit: true, amount: '1', unit: 'MB' }],
              ['Prepare an application', 'Application Pack', {}],
            ].map(([label, t, opts]) => (
              <button key={label} onClick={() => select(t, opts)}>
                <Sparkles size={20} />
                {label}
                <ArrowUpRight size={16} />
              </button>
            ))}
          </div>
        </section>
        <footer>
          <Brand />
          <button onClick={() => modal('Privacy')}>
            <ShieldCheck size={17} />
            Privacy & offline
          </button>
          <button onClick={() => view('orbit')}>
            <Orbit size={17} />
            Orbit
          </button>
          <button onClick={() => modal('Quick access')}>
            <Settings size={17} />
            Settings
          </button>
          {install && (
            <button onClick={() => install.prompt()}>
              <Download size={17} />
              Install
            </button>
          )}
        </footer>
      </main>
    </>
  )
}
