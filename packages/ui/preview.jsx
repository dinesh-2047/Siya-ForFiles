import { useEffect, useRef, useState } from 'react'
import {
  File,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  ArrowLeft,
  ArrowRight,
  X,
  ShieldCheck,
  TriangleAlert,
  Copy,
  Download,
} from 'lucide-react'
import { read, useApp, update, view, configure, patch, reorder, remove } from '../session'
import { render, inspect } from '../engine/render'
import { total, fmt, short } from '../engine/rules'
import { IconButton } from './home'
export function PageImage({ file, page = 1, width = 108, style }) {
  const ref = useRef(null)
  const [fail, error] = useState('')
  useEffect(() => {
    let stale = false
    const node = ref.current
    if (!node || !file) return
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return
      io.disconnect()
      render(file, page, width)
        .then((c) => {
          if (!stale) {
            node.width = c.width
            node.height = c.height
            node.getContext('2d').drawImage(c, 0, 0)
          }
        })
        .catch((e) => {
          if (!stale) error(e.message)
        })
    })
    io.observe(node)
    return () => {
      stale = true
      io.disconnect()
    }
  }, [file, page, width])
  return fail ? (
    width < 300 ? (
      <File size={25} />
    ) : (
      <p>{fail}</p>
    )
  ) : (
    <canvas ref={ref} style={style} aria-label={'Page ' + page} />
  )
}
export function Tray({ vertical = false }) {
  const { task: t, prefs } = useApp(),
    files = t.files
  return files.length ? (
    <div
      className={'tray ' + (vertical ? 'verticalTray' : '')}
      onWheel={(e) => {
        if (!vertical) e.currentTarget.scrollLeft += e.deltaY
      }}
    >
      {files.map(({ file, name, size, id }, i) => (
        <div
          className={'item ' + (i === t.index ? 'active' : '')}
          key={id}
          draggable
          onDragStart={(e) => e.dataTransfer.setData('siya/item', String(i))}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            const idx = e.dataTransfer.getData('siya/item')
            if (idx !== '') reorder(+idx, i)
          }}
        >
          <button
            title={prefs.privacy ? 'File ' + (i + 1) : name}
            className="itemSelect"
            onClick={() => patch({ index: i, page: 1 })}
          >
            {prefs.privacy ? <File /> : <PageImage file={file} />}
            <span>
              <b>{prefs.privacy ? 'Hidden' : name}</b>
              <small>
                {i + 1} · {short(size)}
              </small>
            </span>
          </button>
          <div className="actions">
            <IconButton
              icon={ArrowLeft}
              disabled={!i}
              label={'Move file ' + (i + 1) + ' earlier'}
              onClick={() => reorder(i, i - 1)}
            />
            <IconButton
              icon={ArrowRight}
              disabled={i === files.length - 1}
              label={'Move file ' + (i + 1) + ' later'}
              onClick={() => reorder(i, i + 1)}
            />
            <IconButton label={'Remove file ' + (i + 1)} icon={X} onClick={() => remove(id)} />
          </div>
        </div>
      ))}
    </div>
  ) : null
}
export function Viewer({ studio = false }) {
  const { task: t, prefs } = useApp(),
    { page, result: r, index, settings: s } = t
  const [zoom, Z] = useState(100),
    [divide, D] = useState(100),
    [info, I] = useState({}),
    [pageOffset, O] = useState(0)
  const list = r?.outputs?.length ? r.outputs : t.files.map((i) => i.file)
  const file = list[index] || list[0],
    before = r?.originals?.[index] || r?.originals?.[0] || (s.tool === 'Compare' && list[1])
  const compare =
    file &&
    before &&
    ['pdf', 'jpg', 'jpeg', 'png', 'webp'].includes(file.name.toLowerCase().split('.').pop())
  useEffect(() => {
    let dead = false
    if (file)
      inspect(file)
        .then((data) => {
          if (!dead) I(data)
        })
        .catch(() => {
          if (!dead) I({})
        })
    return () => {
      dead = true
    }
  }, [file])
  if (!file) return null
  if (prefs.privacy) return <p>Private mode · Preview hidden</p>
  const count = info.pages || 1
  return (
    <div className="viewer">
      <div className="row">
        {list.length > 1 && (
          <select
            aria-label="Displayed file"
            value={list.indexOf(file)}
            onChange={(e) => patch({ index: +e.target.value, page: 1 })}
          >
            {list.map((f, i) => (
              <option key={i} value={i}>
                {f.name}
              </option>
            ))}
          </select>
        )}
        <IconButton
          icon={ChevronLeft}
          label="Previous page"
          disabled={page <= 1}
          onClick={() => patch({ page: page - 1 })}
        />
        <span>
          {page} / {count}
        </span>
        <IconButton
          icon={ChevronRight}
          label="Next page"
          disabled={page >= count}
          onClick={() => patch({ page: page + 1 })}
        />
        <IconButton icon={ZoomOut} label="Zoom out" onClick={() => Z(Math.max(40, zoom - 25))} />
        {zoom}%
        <IconButton icon={ZoomIn} label="Zoom in" onClick={() => Z(Math.min(400, zoom + 25))} />
      </div>
      {compare && (
        <div className="row">
          <small>Before</small>
          <input
            aria-label="Compare before and after"
            type="range"
            value={divide}
            onChange={(e) => D(+e.target.value)}
            style={{ width: '45%' }}
          />
          <small>After</small>
          {s.tool === 'Compare' && (
            <label>
              Offset{' '}
              <input
                style={{ width: 70 }}
                type="number"
                value={pageOffset}
                onChange={(e) => O(+e.target.value)}
              />
            </label>
          )}
        </div>
      )}
      <div className="viewport">
        <div
          className="paper"
          style={{ width: zoom + '%' }}
          onClick={(e) => {
            if (s.tool === 'Sign' && studio) {
              const rect = e.currentTarget.getBoundingClientRect()
              configure({
                x: Math.round(((e.clientX - rect.left) * 100) / rect.width),
                y: Math.round(((e.clientY - rect.top) * 100) / rect.height),
                range: String(page),
              })
              patch({ page })
            }
          }}
        >
          <PageImage
            key={file.name + page + index + !!r}
            file={file}
            page={page}
            width={studio ? 1900 : 1024}
          />
          {compare && divide < 100 && (
            <PageImage
              key={'before' + page + pageOffset}
              file={before}
              page={Math.max(1, page + pageOffset)}
              width={studio ? 1900 : 1024}
              style={{ position: 'absolute', inset: 0, clipPath: 'inset(0 0 0 ' + divide + '%)' }}
            />
          )}
          {s.tool === 'Sign' && !r && studio && (
            <span className="cross" style={{ top: s.y + '%', left: s.x + '%' }}>
              ⊕
            </span>
          )}
        </div>
      </div>
      {s.tool === 'Privacy' && (
        <p className="muted">
          {info.title || 'Untitled'} · Author {info.author || 'unknown'} · Creator{' '}
          {info.creator || 'unknown'}
        </p>
      )}
    </div>
  )
}
export async function save(file) {
  const { bridge } = read()
  try {
    if (bridge) return await bridge.save(file)
    const url = URL.createObjectURL(file)
    const a = document.createElement('a')
    a.href = url
    a.download = file.name
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 60000)
  } catch {
    update({ notice: 'Could not save. Choose a new name and check storage permissions.' })
  }
}
export function Result({ studio }) {
  const { task: t, prefs } = useApp(),
    r = t.result
  if (!r) return null
  const before = total(t.files),
    after = total(r.outputs),
    bad = r.warnings.length > 0
  return (
    <div className="stack result">
      <strong className={bad ? 'warning' : 'verified'} role="status">
        {bad ? <TriangleAlert size={17} /> : <ShieldCheck size={17} />}
        {bad ? 'Needs review' : r.final ? 'Ready to save' : 'Preview ready'} ·{' '}
        {r.elapsed.toFixed(2)} s
      </strong>
      {r.warnings.map((w, i) => (
        <p className="warning" key={i}>
          {w}
        </p>
      ))}
      {after > 0 && (
        <small>
          {short(before)} → {short(after)} ·{' '}
          {Math.abs(((before - after) * 100) / before).toFixed(1)}%{' '}
          {before >= after ? 'smaller' : 'larger'}
        </small>
      )}
      {r.outputs.map((file, i) => (
        <div className="spread output" key={i}>
          <div>
            <b>{prefs.privacy ? 'File ' + (i + 1) : file.name}</b>
            <p>
              {fmt(file.size)}{' '}
              {r.details[i]?.width
                ? '· ' + r.details[i].width + ' × ' + r.details[i].height
                : r.details[i]?.pages
                  ? '· ' + r.details[i].pages + (r.details[i].pages === 1 ? ' page' : ' pages')
                  : ''}
            </p>
          </div>
          {r.final && (
            <button
              className="primary"
              onClick={() => {
                if (!bad || confirm('Save a copy with the shown warnings?')) save(file)
              }}
            >
              <Download size={16} />
              Save a copy
            </button>
          )}
        </div>
      ))}
      {r.text && !prefs.privacy && (
        <>
          <textarea rows="7" aria-label="Recognized text" value={r.text} readOnly />
          <button
            onClick={() =>
              navigator.clipboard
                .writeText(r.text)
                .catch(() => update({ notice: 'Select and copy the text manually.' }))
            }
          >
            <Copy size={16} /> Copy text
          </button>
        </>
      )}
      {r.changed && !prefs.privacy && (
        <p>{r.changed.map((w, i) => (w.change ? <mark key={i}>{w.text} </mark> : w.text + ' '))}</p>
      )}
      {!studio && r.outputs.length > 0 && r.details[0]?.pages && <Viewer />}
      {r.final && r.outputs.length > 1 && (
        <button
          className="outline"
          onClick={async () => {
            try {
              if (!bad || confirm('Download available items despite warnings?'))
                await save(await (await import('../workers/archive')).bundle(r.outputs))
            } catch (e) {
              update({ notice: e.message })
            }
          }}
        >
          Save ZIP
        </button>
      )}
      {r.final &&
        r.outputs.length > 0 &&
        typeof navigator !== 'undefined' &&
        navigator.canShare?.({ files: r.outputs }) && (
          <button onClick={() => navigator.share({ files: r.outputs }).catch(() => {})}>
            Share copies
          </button>
        )}
      {r.report && (
        <button onClick={() => save(new File([r.report], 'Siya-report.txt'))}>
          Save report separately
        </button>
      )}
      {r.final &&
        r.outputs.length > 1 &&
        typeof window !== 'undefined' &&
        window.showDirectoryPicker && (
          <button
            onClick={async () => {
              try {
                const dir = await window.showDirectoryPicker({ mode: 'readwrite' })
                for (const f of r.outputs) {
                  let exists = false
                  try {
                    await dir.getFileHandle(f.name)
                    exists = true
                  } catch (e) {
                    if (e.name !== 'NotFoundError') throw e
                  }
                  if (exists) throw Error('Choose an empty folder to avoid overwriting files.')
                }
                for (const f of r.outputs) {
                  const h = await dir.getFileHandle(f.name, { create: true }),
                    w = await h.createWritable()
                  await w.write(f)
                  await w.close()
                  if ((await h.getFile()).size !== f.size)
                    throw Error('Could not verify saved file.')
                }
                update({ notice: 'Saved copies to folder.' })
              } catch (e) {
                if (e.name !== 'AbortError') update({ notice: e.message })
              }
            }}
          >
            Save to folder
          </button>
        )}
      {t.saved && <button onClick={() => read().bridge?.reveal(t.saved)}>Show in folder</button>}
      {!studio && (
        <button onClick={() => view('studio')}>
          Inspect in Studio <ArrowRight size={16} />
        </button>
      )}
    </div>
  )
}
