import { OrbitDial } from './orbit'
import { useEffect, useRef, useState } from 'react'
import {
  GripHorizontal,
  Lock,
  LockOpen,
  Orbit,
  PanelsTopLeft,
  PanelTop,
  Settings,
  ChevronUp,
  Plus,
  ArrowUp,
  Undo2,
  Redo2,
  X,
  Minus,
  Layers,
  Eye,
  EyeOff,
  PanelLeftClose,
  PanelLeftOpen,
  FilePlus2,
  Mic,
} from 'lucide-react'
import {
  useApp,
  read,
  update,
  patch,
  view,
  command,
  select,
  undo,
  park,
  draft,
  reset,
  preferences,
  defaults,
  configure,
} from '../session'
import { fmt, total, short } from '../engine/rules'
import {
  Brand,
  IconButton,
  Microphone,
  sample,
  modal,
  tools,
  catalog,
  choose,
  Directory,
} from './home'
import { Controls } from './controls'
import { Tray, Viewer, PageImage } from './preview'
import { VoiceSetup } from '../voice/setup'

function Toolbar({ studio, orbit, drag }) {
  const { pin, task: t, desktop, bridge } = useApp()
  return (
    <div className="bar" data-surface="">
      {studio ? (
        <Brand />
      ) : (
        <button className="handle" aria-label="Move panel" onPointerDown={drag}>
          <img width="24" src="/siya.svg" alt="" />
          <GripHorizontal size={15} />
        </button>
      )}
      <span>
        {t.files.length} file{t.files.length === 1 ? '' : 's'}
      </span>
      <button aria-pressed={pin} onClick={() => update({ pin: !pin })}>
        {pin ? <Lock size={16} /> : <LockOpen size={16} />}
        {pin ? 'Unlock' : 'Lock'}
      </button>
      {!orbit && <IconButton label="Orbit" icon={Orbit} onClick={() => view('orbit')} />}
      {!studio && (
        <IconButton
          label={orbit ? 'Expand' : 'Studio'}
          icon={PanelsTopLeft}
          onClick={() => view('studio')}
        />
      )}
      {(orbit || studio) && (
        <IconButton label="Notch" icon={PanelTop} onClick={() => view('notch')} />
      )}
      <IconButton label="Settings" icon={Settings} onClick={() => modal('Quick access')} />
      {orbit && <IconButton label="Minimize" icon={Minus} onClick={() => view('mini')} />}
      <IconButton
        label={orbit || studio ? 'Close' : 'Collapse'}
        icon={orbit || studio ? X : ChevronUp}
        onClick={() => (desktop && orbit ? bridge.hide() : view('home'))}
      />
    </div>
  )
}
function ToolButtons({ list, cls = 'favorites' }) {
  const { task, more } = useApp()
  return (
    <div className={cls}>
      {list.map((tool) => {
        const [Icon] = catalog[tool]
        return (
          <button
            key={tool}
            aria-pressed={tool === 'More' ? !!more : task.settings.tool === tool}
            onClick={() => select(tool)}
          >
            <Icon size={21} />
            {tool}
          </button>
        )
      })}
    </div>
  )
}
function Commands() {
  const { command: text, task, voice, prefs } = useApp()
  return (
    <>
      <form
        className="command"
        onSubmit={(e) => {
          e.preventDefault()
          command(text)
        }}
      >
        <Microphone hold />
        <input
          aria-label="Local command"
          placeholder="Try “merge under 500 KB”"
          value={prefs.privacy ? '' : text}
          disabled={prefs.privacy}
          onChange={(e) => update({ command: e.target.value })}
        />
        <IconButton label="Run command" icon={ArrowUp} type="submit" />
      </form>
      {voice !== 'Off' && <button onClick={() => modal('Voice')}>{voice}</button>}
      {task.ask && !prefs.privacy && (
        <div className="warning">
          {task.ask.ask}
          {task.ask.answers?.map((a) => (
            <button key={a} onClick={() => command(a)}>
              {a}
            </button>
          ))}
        </div>
      )}
    </>
  )
}
function History() {
  const { task: t, prefs } = useApp()
  return (
    <div className="actions history">
      <IconButton label="Undo" icon={Undo2} disabled={!t.past.length} onClick={() => undo()} />
      <IconButton
        label="Redo"
        icon={Redo2}
        disabled={!t.future.length}
        onClick={() => undo(false)}
      />
      <IconButton
        label={prefs.privacy ? 'Reveal files' : 'Hide files'}
        icon={prefs.privacy ? Eye : EyeOff}
        onClick={() => preferences({ privacy: !prefs.privacy })}
      />
      <button onClick={() => modal('Sessions')}>
        <Layers size={16} />
        Sessions
      </button>
      <button onClick={reset}>New task</button>
    </div>
  )
}
function Studio() {
  const { task: t, parked, dragging } = useApp()
  const [hide, set] = useState(false)
  return (
    <div className={'studio ' + (dragging ? 'over' : '')}>
      <Toolbar studio />
      <div className="desk">
        <ToolButtons list={tools} cls="rail" />
        <section className="canvasArea">
          <div className="spread">
            <button onClick={() => set(!hide)}>
              {hide ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}Tray ·{' '}
              {short(total(t.files))}
            </button>
            <button className="primary" onClick={choose}>
              <Plus size={18} />
              Add files
            </button>
          </div>
          {!hide && <Tray />}
          {t.files.length ? (
            <Viewer studio />
          ) : (
            <div className="empty">
              <FilePlus2 size={42} />
              <h2>Drop files into Studio</h2>
              <p>Choose a tool or start with a sample.</p>
              <div className="actions">
                <button className="primary" onClick={choose}>
                  Add files
                </button>
                <button className="outline" onClick={sample}>
                  Try a sample
                </button>
              </div>
              <button onClick={() => modal('Sessions')}>
                Recent tasks ({parked.length}) & saved recipes
              </button>
            </div>
          )}
        </section>
        <aside>
          <Commands />
          <History />
          {!t.settings.tool && (
            <p className="muted">Choose a tool to get started. Drop more files anywhere.</p>
          )}
          <Controls studio />
        </aside>
      </div>
    </div>
  )
}
export function Workspace() {
  const { view: v, prefs, task: t, pin, pos, desktop, more, dragging, bridge } = useApp()
  const el = useRef(null),
    orbit = v === 'orbit',
    studio = v === 'studio'
  const [xy, set] = useState(null)
  useEffect(() => {
    if (!el.current || !orbit || !prefs.wheel) return
    const node = el.current
    const prevent = (e) => {
      if (e.ctrlKey) e.preventDefault()
    }
    node.addEventListener('wheel', prevent, { passive: false })
    return () => node.removeEventListener('wheel', prevent)
  }, [orbit, prefs.wheel])
  useEffect(() => {
    if (!el.current || (!t.result && !t.error)) return
    const scroller = el.current.querySelector('.inspector') || el.current.querySelector('.inside'),
      item = scroller.querySelector(t.error ? '[role=alert]' : '.result')
    if (item)
      scroller.scrollTop +=
        item.getBoundingClientRect().top - scroller.getBoundingClientRect().top - 20
  }, [t.result, t.error])
  const circle = orbit && !prefs.list
  useEffect(() => {
    if (!desktop || !bridge.layout) return
    const redraw = () => bridge.layout(v, !!(more || t.settings.tool || t.error), prefs.list)
    redraw()
  }, [desktop, bridge, v, more, t.settings.tool, t.error, prefs.list])
  useEffect(() => {
    if (studio || desktop) return
    const box = el.current
    function place() {
      const w = box.offsetWidth,
        h = box.offsetHeight
      const p = prefs.placement
      const [x, y] =
        pos && (orbit || p === 'Floating')
          ? pos
          : [
              p === 'Left' ? w / 2 : p === 'Right' ? innerWidth - w / 2 : innerWidth / 2,
              orbit || p === 'Floating' ? innerHeight / 2 : 0,
            ]
      set([
        Math.min(
          Math.max(0, innerWidth - w),
          Math.max(0, x - (circle && pos ? Math.min(216, w / 2) : w / 2)),
        ),
        Math.min(Math.max(0, innerHeight - h), Math.max(0, y - (circle && pos ? 274 : h / 2))),
      ])
    }
    const ro = new ResizeObserver(place)
    ro.observe(box)
    place()
    window.addEventListener('resize', place)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', place)
    }
  }, [studio, desktop, orbit, pos, prefs.placement, circle])
  useEffect(() => {
    if (desktop)
      bridge.pin(pin).catch(() => update({ notice: 'Pin unavailable in this environment.' }))
  }, [pin, desktop, bridge])
  useEffect(() => {
    if (
      !prefs.delay ||
      pin ||
      studio ||
      t.job ||
      t.error ||
      t.result ||
      t.settings.tool ||
      t.files.length
    )
      return
    const blur = () => {
      timer = setTimeout(() => {
        if (!document.hasFocus() && !read().dialog) view('home')
      }, prefs.delay * 1000)
    }
    const focus = () => clearTimeout(timer)
    let timer
    window.addEventListener('blur', blur)
    window.addEventListener('focus', focus)
    return () => {
      focus()
      window.removeEventListener('blur', blur)
      window.removeEventListener('focus', focus)
    }
  }, [prefs, pin, studio, t])
  if (studio) return <Studio />
  const drag = (e) => {
    if (pin) return
    if (desktop) return bridge.drag(e)
    const r = el.current.getBoundingClientRect(),
      dx = r.x + r.width / 2 - e.clientX,
      dy = r.y + r.height / 2 - e.clientY
    function move(e) {
      update({ pos: [e.clientX + dx, e.clientY + dy] })
      if (!orbit && read().prefs.placement !== 'Floating') preferences({ placement: 'Floating' })
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', () => window.removeEventListener('pointermove', move), {
      once: true,
    })
  }
  const fav = prefs.favorites
  return (
    <section
      ref={el}
      aria-label={orbit ? 'Orbit' : 'Siya notch'}
      className={
        'panel ' +
        prefs.theme +
        ' ' +
        (orbit ? 'orbit ' : '') +
        (circle ? 'arc ' : '') +
        (prefs.left || (orbit && pos?.[0] < 220) ? 'mirror ' : '') +
        (dragging ? 'over ' : '') +
        (xy?.[1] ? 'floatingPanel' : '')
      }
      style={{
        width: circle ? (more || t.settings.tool || t.error ? 790 : 432) : prefs.size,
        ...(!desktop && xy ? { left: xy[0], top: xy[1], transform: 'none' } : {}),
      }}
      onWheel={(e) => {
        if (orbit && prefs.wheel && e.ctrlKey) {
          const i = fav.indexOf(t.settings.tool)
          select(fav[(i + (e.deltaY > 0 ? 1 : -1) + fav.length) % fav.length])
        }
      }}
    >
      <Toolbar orbit={orbit} drag={drag} />
      <div className="inside">
        <div className="stack">
          {circle ? (
            <OrbitDial />
          ) : (
            <div className="dial">
              <ToolButtons list={fav} />
              <button className="add" onClick={choose}>
                <Plus size={20} />
                <b>Add files</b>
                <small>
                  {dragging
                    ? 'Release to add'
                    : t.files.length
                      ? fmt(total(t.files))
                      : 'or drop here'}
                </small>
              </button>
            </div>
          )}
          {circle && (
            <div className="orbitShelf" data-surface="">
              <Tray />
              <Commands />
              <History />
            </div>
          )}
          {!circle && (
            <>
              {more && <ToolButtons cls="moreTools" list={tools.filter((t) => !fav.includes(t))} />}
              <Tray />
              <Commands />
              <History />
              {(!t.files.length || t.files.some((f) => f.name.startsWith('Siya sample '))) && (
                <button className="muted" onClick={sample}>
                  {t.files.length ? 'Add another sample' : 'Try a sample'}
                </button>
              )}
            </>
          )}
        </div>
        {circle ? (
          (more || t.settings.tool || t.error || t.job || t.result) && (
            <div className="inspector" data-surface="">
              {more ? (
                <ToolButtons cls="moreTools" list={tools.filter((name) => !fav.includes(name))} />
              ) : (
                <Controls />
              )}
            </div>
          )
        ) : (
          <Controls />
        )}
      </div>
    </section>
  )
}
function SettingsPanel() {
  const { prefs: p, desktop, bridge } = useApp()
  const check = (key, label) => (
    <label className="control">
      <input
        type="checkbox"
        checked={!!p[key]}
        onChange={(e) => preferences({ [key]: e.target.checked })}
      />
      {label}
    </label>
  )
  const field = (key, label, opts) => (
    <label className="spread">
      {label}
      <select
        value={p[key]}
        onChange={(e) =>
          preferences({ [key]: typeof opts[0] === 'number' ? +e.target.value : e.target.value })
        }
      >
        {opts.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
    </label>
  )
  return (
    <div className="stack">
      <div className="row">
        <button className="primary" onClick={() => view('notch')}>
          Show Siya now
        </button>
        <button className="outline" onClick={() => view('orbit')}>
          Open Orbit
        </button>
      </div>
      <p>
        Tap Space twice on the page, outside a control. Ctrl or ⌘ + Shift + Space also opens Siya.
        Use Ctrl + middle click for Orbit.
      </p>
      <button
        className="outline"
        onClick={() => {
          modal('')
          setTimeout(() => document.activeElement?.blur())
          update({ notice: 'Test area active. Tap Space twice to open Siya.' })
        }}
      >
        Test double-space
      </button>
      <p className="muted">
        {desktop
          ? 'Global gestures require opt-in. Double-space always stays inside Siya.'
          : 'In a browser, gestures and pinning work on this page only. The desktop shell adds a tray and system shortcuts.'}
      </p>
      {check('enabled', 'Double-tap wake key inside Siya')}
      <label>
        Wake key (click, then press a key)
        <input
          readOnly
          value={p.wakeKey || 'Space'}
          onKeyDown={(e) => {
            if (['Tab', 'Escape'].includes(e.key)) return
            e.preventDefault()
            preferences({ wakeKey: e.code })
          }}
        />
      </label>
      <label>
        Tap interval · {p.interval} ms
        <input
          type="range"
          min="200"
          max="550"
          step="10"
          value={p.interval}
          onChange={(e) => preferences({ interval: +e.target.value })}
        />
      </label>
      {desktop &&
        read().displays &&
        field('display', 'Display', ['Use pointer', ...read().displays])}
      {field('placement', 'Placement', ['Center', 'Left', 'Right', 'Floating'])}
      {field('size', 'Notch width', [440, 480, 510, 520])}
      {field('delay', 'Collapse empty panel after blur (seconds, 0 off)', [0, 2, 5, 10])}
      {field('theme', 'Panel theme', ['Ink', 'Paper', 'Contrast'])}
      {check('motion', 'Motion')}
      {check('privacy', 'Hide names and previews')}
      {check('sound', 'Wake chime')}
      <button className="outline" onClick={() => modal('Voice')}>
        <Mic size={17} /> Microphone & Hey Siya
      </button>
      <details>
        <summary>Customize Orbit and controls</summary>
        {check('mouse', 'Ctrl + middle click')}
        {check('wheel', 'Ctrl + scroll to cycle Orbit tools')}
        {check('left', 'Left-handed layout')}
        {check('list', 'Use a list instead of an arc')}
        <small>Quick tools</small>
        {p.favorites.map((name, i) => (
          <label className="spread" key={i}>
            Position {i + 1}
            <select
              value={name}
              onChange={(e) => {
                const a = p.favorites.slice(),
                  j = a.indexOf(e.target.value)
                if (j >= 0) a[j] = name
                a[i] = e.target.value
                preferences({ favorites: a })
              }}
            >
              {Object.keys(catalog).map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
        ))}
      </details>
      {desktop && (
        <>
          <label>
            Global shortcut
            <input
              onKeyDown={(e) => {
                if (e.ctrlKey || e.metaKey || e.altKey) {
                  e.preventDefault()
                  if (!['Shift', 'Meta', 'Control', 'Alt'].includes(e.key))
                    preferences({
                      shortcut: [
                        e.ctrlKey || e.metaKey ? 'CommandOrControl' : '',
                        e.altKey ? 'Alt' : '',
                        e.shiftKey ? 'Shift' : '',
                        e.code,
                      ]
                        .filter(Boolean)
                        .join('+'),
                    })
                }
              }}
              aria-label="Global shortcut"
              value={p.shortcut}
              onChange={(e) => preferences({ shortcut: e.target.value })}
            />
          </label>
          <button onClick={() => bridge.shortcut(p.shortcut)}>Register shortcut</button>
          <button onClick={() => bridge.shortcut('')}>Disable shortcut</button>
          <button onClick={() => bridge.mouse(!p.globalMouse)}>
            {p.globalMouse ? 'Disable' : 'Enable'} Windows Ctrl + drag files / middle click
          </button>
          <button onClick={() => bridge.autostart()}>Toggle launch at login</button>
        </>
      )}
      <button
        onClick={() => {
          preferences({ placement: 'Center' })
          view('notch', { pos: null })
        }}
      >
        Reset window position
      </button>
      <button
        onClick={() => {
          preferences(defaults)
          if (desktop) {
            bridge.mouse(false)
            bridge.shortcut('')
          }
        }}
      >
        Reset controls
      </button>
      <button onClick={() => modal('Tutorial')}>Try the interactive tutorial</button>
    </div>
  )
}
function Sessions() {
  const { task: t, parked, prefs } = useApp()
  const [recipes, set] = useState(() => JSON.parse(localStorage.getItem('siya-recipes') || '[]'))
  return (
    <div className="stack">
      {t.previous && (
        <button
          onClick={() => {
            patch({ result: t.previous, index: 0, page: 1 })
            modal('')
          }}
        >
          View previous output
        </button>
      )}
      <button className="primary" onClick={() => park()}>
        Park tray & start another
      </button>
      {parked.map((k) => (
        <button className="outline" key={k.id} onClick={() => park(k.id)}>
          {k.files[0] && !prefs.privacy && <PageImage file={k.files[0].file} width={48} />}Task{' '}
          {k.id} · {k.files.length} files{' '}
          {k.result ? '· Result available' : k.job ? '· Working' : ''}
        </button>
      ))}
      <h3>Local draft</h3>
      <small>
        Save one set of inputs and settings on this device. Saving replaces the previous draft.
        Marks and results are excluded.
      </small>
      <div className="row">
        <button onClick={() => draft('save')}>Save draft</button>
        <button onClick={() => draft('load')}>Restore</button>
        <button onClick={() => draft('delete')}>Delete draft</button>
      </div>
      <h3>Saved recipes</h3>
      <button
        onClick={() => {
          const { signature, waterImage, ranges, order, assignments, reviewed, ...settings } =
            t.settings
          const label = prompt('Recipe name')
          if (!label) return
          const next = [...recipes, { label, settings }]
          localStorage.setItem('siya-recipes', JSON.stringify(next))
          set(next)
        }}
      >
        Save current tool and settings
      </button>
      {recipes.map(({ label, settings }, i) => (
        <button
          key={i}
          onClick={() => {
            configure(settings)
            modal('')
          }}
        >
          {label}
        </button>
      ))}
      <button
        onClick={() => {
          localStorage.removeItem('siya-recipes')
          set([])
        }}
      >
        Clear recipes
      </button>
    </div>
  )
}
export function Dialogs() {
  const { dialog: d, offline, desktop, install, notice } = useApp(),
    ref = useRef()
  useEffect(() => {
    if (d && !ref.current.open) ref.current.showModal()
    else if (!d) ref.current.close()
  }, [d])
  return (
    <dialog
      ref={ref}
      onCancel={() => modal('')}
      onClick={(e) => {
        if (e.target === ref.current) modal('')
      }}
      className={d === 'Tools' ? 'directory' : ''}
    >
      <div className="stack">
        <div className="spread">
          <h2>{d === 'Tools' ? 'Siya' : d}</h2>
          <IconButton icon={X} label="Dismiss" onClick={() => modal('')} />
        </div>
        {d === 'Tools' && <Directory all />}
        {d === 'Menu' && (
          <>
            <button onClick={() => view('orbit')}>Open Orbit</button>
            {['Tools', 'Quick access', 'Privacy'].map((t) => (
              <button key={t} onClick={() => modal(t)}>
                {t}
              </button>
            ))}
            <button
              onClick={() => {
                select('Application Pack')
                modal('')
              }}
            >
              Application Pack
            </button>
            <button onClick={() => view('studio')}>Open Studio</button>
          </>
        )}
        {d === 'Quick access' && <SettingsPanel />}
        {d === 'Sessions' && <Sessions />}
        {d === 'Voice' && <VoiceSetup />}
        {d === 'Tutorial' && (
          <>
            <p>
              Start with a sample PDF. Collapse the notch, click the page background and tap Space
              twice. Lock it, add another PDF and turn on Fit to size. Try 500 KB, then preview.
            </p>
            <button
              className="primary"
              onClick={() => {
                modal('')
                sample()
              }}
            >
              Try a sample
            </button>
            <button onClick={() => modal('')}>Skip</button>
          </>
        )}
        {d === 'Privacy' && (
          <>
            <h3>Processed on this device</h3>
            <p>
              Siya reads files in memory. There are no uploads, trackers or accounts. The tray
              clears when you leave unless you save a draft in Sessions. Saved copies and drafts
              remain on your device.
            </p>
            <p>
              Settings and saved recipes stay in local storage. Voice is off until you choose it.
              Audio is processed locally and never recorded to disk by Siya.
            </p>
            <h3>
              {desktop
                ? 'Bundled desktop tools'
                : offline
                  ? 'Web tools cached for offline use'
                  : 'Offline cache not ready'}
            </h3>
            <p>
              The web app works inside this tab. Installed desktop builds can float over other apps.
              On phones, keep Siya in the foreground for voice.
            </p>
            {install && <button onClick={() => install.prompt()}>Install Siya</button>}
            <button className="outline" onClick={() => modal('Quick access')}>
              Quick access settings
            </button>
          </>
        )}
        {notice && <button onClick={() => update({ notice: '' })}>{notice} ×</button>}
      </div>
    </dialog>
  )
}
