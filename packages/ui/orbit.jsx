import { useEffect, useRef, useState } from 'react'
import { Plus, FolderOpen } from 'lucide-react'
import { select, useApp, view } from '../session'
import { total, short } from '../engine/rules'
import { inspect } from '../engine/render'
import { catalog, choose } from './home'
import { PageImage } from './preview'

const colors = ['#c5abff', '#ffb583', '#7de1bf', '#97c3ff', '#ff9dc8', '#dfdaf1']
const point = (radius, angle) => [
  200 + radius * Math.sin((angle * Math.PI) / 180),
  200 - radius * Math.cos((angle * Math.PI) / 180),
]
// Rounded annular sectors with independent hit areas and upright labels.
function sector(i) {
  const angle = i * 60,
    a = angle - 29,
    b = angle + 29
  const p = (r, t) => point(r, t).join(' ')
  return (
    'M' +
    p(194, a + 4) +
    ' A194 194 0 0 1 ' +
    p(194, b - 4) +
    ' Q' +
    p(194, b) +
    ' ' +
    p(181, b) +
    ' L' +
    p(107, b) +
    ' Q' +
    p(96, b) +
    ' ' +
    p(96, b - 6) +
    ' A96 96 0 0 0 ' +
    p(96, a + 6) +
    ' Q' +
    p(96, a) +
    ' ' +
    p(107, a) +
    ' L' +
    p(181, a) +
    ' Q' +
    p(194, a) +
    ' ' +
    p(194, a + 4) +
    ' Z'
  )
}
export function OrbitDial() {
  const { task: t, prefs, more, dragging } = useApp()
  const [pages, setPages] = useState(null)
  const [hover, highlight] = useState('')
  const refs = useRef([])
  useEffect(() => {
    let active = true
    setPages(null)
    async function count() {
      let n = 0
      for (const f of t.files) {
        if (!active) return
        const info = await inspect(f.file)
        if (!info.pages) return
        n += info.pages
      }
      if (active) setPages(n)
    }
    if (t.files.length) count().catch(() => {})
    return () => {
      active = false
    }
  }, [t.files])
  const files = t.files.length
  const fav = prefs.left ? [...prefs.favorites].reverse() : prefs.favorites
  return (
    <div className={'wheel ' + (dragging ? 'collect' : '')} data-surface="">
      <svg className="rim" viewBox="0 0 400 400" aria-label="Orbit tools" role="group">
        {fav.map((name, i) => {
          const [Icon] = catalog[name],
            [x, y] = point(145, i * 60),
            selected = name === 'More' ? !!more : t.settings.tool === name
          return (
            <g
              key={name}
              role="button"
              aria-label={name}
              aria-pressed={selected}
              tabIndex={0}
              ref={(node) => {
                refs.current[i] = node
              }}
              className={'segment ' + (hover === name ? 'hot' : '')}
              style={{ '--tint': colors[i], '--i': i }}
              onClick={() => select(name)}
              onPointerEnter={() => highlight(name)}
              onPointerLeave={() => highlight('')}
              onKeyDown={(e) => {
                if (['Enter', ' '].includes(e.key)) {
                  e.preventDefault()
                  if (!e.repeat) select(name)
                }
                if (e.key.startsWith('Arrow')) {
                  e.preventDefault()
                  refs.current[
                    (i + (['ArrowRight', 'ArrowDown'].includes(e.key) ? 1 : 5)) % 6
                  ].focus()
                }
              }}
              onDragOver={(e) => {
                e.preventDefault()
                highlight(name)
              }}
              onDragLeave={() => highlight('')}
              onDrop={() => highlight('')}
            >
              <path d={sector(i)} />
              <g className="wedgeLabel" transform={'translate(' + x + ' ' + y + ')'}>
                <Icon x="-13" y="-24" width="26" height="26" strokeWidth={1.85} />
                <text textAnchor="middle" y="23" fontSize={name.length > 11 ? 11 : 14}>
                  {name}
                </text>
              </g>
            </g>
          )
        })}
      </svg>
      <button className="add nucleus" onClick={choose} aria-label="Add files">
        {files && !prefs.privacy ? (
          <PageImage key={t.files[0].id} file={t.files[0].file} width={100} />
        ) : (
          <span className="folderOrb">
            <FolderOpen size={31} strokeWidth={1.7} />
          </span>
        )}
        <b>
          {dragging
            ? 'Drop to add'
            : files
              ? files + (files === 1 ? ' file' : ' files')
              : 'Drop files here'}
        </b>
        {files > 0 && (
          <small>
            {pages ? pages + (pages === 1 ? ' page' : ' pages') + ' · ' : ''}
            {short(total(t.files))}
          </small>
        )}
        <span className="coreAdd">
          <Plus size={15} /> Add files
        </span>
      </button>
    </div>
  )
}
export function OrbitBackdrop() {
  const { view: v, pin } = useApp()
  return v === 'orbit' ? (
    <div
      aria-hidden="true"
      className="orbitBackdrop"
      onClick={() => {
        if (!pin) view('home')
      }}
    />
  ) : null
}
