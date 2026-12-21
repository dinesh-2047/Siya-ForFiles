import { useEffect, useRef, useState } from 'react'
import { Camera, ArrowUpRight, LoaderCircle } from 'lucide-react'
import { useApp, view, patch, configure, run, cancel, add } from '../session'
import { limit, units, fmt } from '../engine/rules'
import { inspect, render } from '../engine/render'
import { Result, PageImage } from './preview'
import { Pack } from './pack'
export function Field({ name, label, options, type = 'text', ...props }) {
  const {
    task: { settings: s },
  } = useApp()
  const ctrl = {
    'aria-label': label,
    value: s[name] ?? '',
    onChange: (e) => configure({ [name]: e.target.value }),
    ...props,
  }
  return (
    <label className="field">
      <span>{label}</span>
      {options ? (
        <select {...ctrl}>
          {options.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      ) : (
        <input type={type} {...ctrl} />
      )}
    </label>
  )
}
export function Check({ name, children }) {
  const {
    task: { settings: s },
  } = useApp()
  return (
    <label className="control">
      <input
        type="checkbox"
        checked={!!s[name]}
        onChange={(e) => configure({ [name]: e.target.checked })}
      />
      {children}
    </label>
  )
}
const profiles = ['Keep editable', 'Balanced', 'Scanned document', 'Smallest readable', 'Custom']
function Fit() {
  const {
      task: { settings: s },
    } = useApp(),
    max = limit(s.amount, s.unit, s.strict)
  const [presets, set] = useState([])
  useEffect(() => {
    try {
      set(JSON.parse(localStorage.getItem('siya-presets') || '[]'))
    } catch {
      set([])
    }
  }, [])
  return (
    <>
      {s.tool === 'Compress' ? (
        <>
          <h3>Fit to size</h3>
          <Field
            name="scope"
            label="Apply to"
            options={['Each file', 'One merged PDF', 'Entire ZIP']}
          />
        </>
      ) : (
        <Check name="fit">Fit to size</Check>
      )}
      {s.fit && (
        <div className="fit">
          <div className="pair">
            <Field
              name="amount"
              label="Maximum size"
              type="number"
              min="0"
              step="any"
              inputMode="decimal"
            />
            <Field name="unit" label="Unit" options={Object.keys(units)} />
          </div>
          <input
            type="range"
            aria-label="Size slider"
            value={limit(s.amount, s.unit) || 1}
            step={s.unit === 'bytes' ? 1 : s.unit === 'KB' ? 1000 : s.unit === 'KiB' ? 1024 : 10000}
            min="0"
            max={Math.max((s.unit.startsWith('M') ? 5 : 1000) * units[s.unit], max)}
            onChange={(e) =>
              configure({ amount: String(Math.max(1, +e.target.value) / units[s.unit]) })
            }
          />
          <small className={max ? '' : 'warning'}>
            {max ? 'Maximum ' + fmt(max) : 'Enter a positive size up to 2 GB.'}
          </small>
          <div className="chips">
            {[20, 50, 100, 200, 500, 1000, 2000, 5000, ...presets].map((n, i) => (
              <button
                key={i}
                onClick={() =>
                  configure({
                    amount: String(n >= 1000 ? n / 1000 : n),
                    unit: n >= 1000 ? 'MB' : 'KB',
                  })
                }
              >
                {n >= 1000 ? n / 1000 + ' MB' : n + ' KB'}
              </button>
            ))}
          </div>
          <Field name="profile" label="Quality" options={profiles} />
          <small>
            {s.profile === 'Keep editable'
              ? 'Preserve images and avoid flattening.'
              : 'Photo quality and dimensions may be reduced. Check small text.'}
          </small>
          {s.profile === 'Custom' && (
            <div className="pair">
              <Field
                name="quality"
                type="range"
                min="20"
                max="100"
                label={'Quality ' + s.quality + '%'}
              />
              <Field
                name="scale"
                label={'Scale ' + s.scale + '%'}
                type="range"
                min="20"
                max="100"
              />
            </div>
          )}
          <details>
            <summary>Advanced limits</summary>
            <Check name="strict">Strictly below the limit</Check>
            <Field name="minimum" label="Minimum bytes" type="number" min="0" />
            <Field name="protect" label="Protect PDF page images" placeholder="1,3-5" />
            <Check name="flatten">Allow scan-style PDF export</Check>
            <small>Removes selectable text, forms, links and accessibility tags.</small>
            {s.tool === 'Compress' && <Check name="archive">Allow ZIP for other formats</Check>}
            <button
              disabled={!max}
              onClick={() => {
                const next = [...presets, limit(s.amount, s.unit) / 1000]
                localStorage.setItem('siya-presets', JSON.stringify(next))
                set(next)
              }}
            >
              Save size preset
            </button>
          </details>
        </div>
      )}
    </>
  )
}
function Ink({ water = false }) {
  const {
      task: { settings: s },
    } = useApp(),
    ref = useRef(),
    draw = useRef(false)
  const field = water ? 'waterImage' : 'signature'
  const handle = (e) => {
    const el = ref.current,
      r = el.getBoundingClientRect(),
      ctx = el.getContext('2d')
    const x = ((e.clientX - r.left) * el.width) / r.width,
      y = ((e.clientY - r.top) * el.height) / r.height
    if (e.type === 'pointerdown') {
      el.setPointerCapture(e.pointerId)
      draw.current = true
      ctx.beginPath()
      ctx.moveTo(x, y)
    }
    if (draw.current) {
      ctx.strokeStyle = '#192445'
      ctx.lineWidth = 4
      ctx.lineCap = 'round'
      ctx.lineTo(x, y)
      ctx.stroke()
    }
    if (e.type === 'pointerup') {
      draw.current = false
      configure({ signature: el.toDataURL() })
    }
  }
  return (
    <>
      {!water && (
        <>
          <canvas
            aria-label="Draw your signature"
            className="ink"
            width="600"
            height="190"
            ref={ref}
            onPointerDown={handle}
            onPointerMove={handle}
            onPointerUp={handle}
          />
          <small>Draw above or choose an image below. Visual marks only.</small>
        </>
      )}
      <input
        type="file"
        aria-label={'Import ' + field}
        accept="image/png,image/jpeg,image/webp"
        onChange={async (e) => {
          const f = e.target.files[0]
          if (!f) return
          try {
            configure({ [field]: (await render(f, 1, 1000)).toDataURL() })
          } catch {
            patch({ error: 'Choose a PNG or JPEG.' })
          }
        }}
      />
      {s[field] && (
        <div className="spread">
          <img
            style={{ background: 'white', maxHeight: 58, maxWidth: '60%' }}
            src={s[field]}
            alt="Selected mark"
          />
          <button
            onClick={() => {
              ref.current?.getContext('2d').clearRect(0, 0, 600, 190)
              configure({ [field]: null })
            }}
          >
            Clear mark
          </button>
        </div>
      )}
    </>
  )
}
function Organize() {
  const {
    task: { files, settings: s },
    prefs,
  } = useApp()
  const [pages, P] = useState([]),
    [picked, K] = useState([])
  useEffect(() => {
    let stale = false
    async function load() {
      const p = []
      for (const { file } of files) {
        const d = await inspect(file)
        for (let i = 1; i <= d.pages; i++) p.push({ file, n: i })
      }
      if (!stale) P(p)
    }
    load().catch(() => P([]))
    return () => {
      stale = true
    }
  }, [files])
  const order = s.order || pages.map((_, i) => i + 1)
  function move(i, j) {
    const a = order.slice()
    a.splice(j, 0, ...a.splice(i, 1))
    configure({ order: a })
    K([j])
  }
  return (
    <>
      <small>Choose pages or drag to reorder.</small>
      <div className="pages">
        {order.map((n, i) => (
          <button
            key={i}
            draggable
            onDragStart={(e) => e.dataTransfer.setData('siya/page', String(i))}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              const v = e.dataTransfer.getData('siya/page')
              if (v !== '') move(+v, i)
            }}
            aria-pressed={picked.includes(i)}
            onClick={() => K(picked.includes(i) ? picked.filter((a) => a !== i) : [...picked, i])}
          >
            {n && !prefs.privacy && pages[n - 1] && (
              <PageImage key={n} file={pages[n - 1].file} page={pages[n - 1].n} />
            )}{' '}
            {n || 'Blank'}
          </button>
        ))}
      </div>
      <div className="actions">
        <button
          disabled={picked.length !== 1 || !picked[0]}
          onClick={() => move(picked[0], picked[0] - 1)}
        >
          Earlier
        </button>
        <button
          disabled={picked.length !== 1 || picked[0] === order.length - 1}
          onClick={() => move(picked[0], picked[0] + 1)}
        >
          Later
        </button>
        <button onClick={() => configure({ order: [...order, 0] })}>+ Blank</button>
        <button
          disabled={!picked.length}
          onClick={() => {
            configure({ order: order.flatMap((n, i) => (picked.includes(i) ? [n, n] : [n])) })
            K([])
          }}
        >
          Duplicate
        </button>
        <button
          disabled={!picked.length}
          onClick={() => {
            if (confirm('Remove selected pages from the copy?')) {
              configure({ order: order.filter((_, i) => !picked.includes(i)) })
              K([])
            }
          }}
        >
          Delete
        </button>
      </div>
      <Field name="crop" label="Crop all edges (pt)" type="number" />
    </>
  )
}
function Scan() {
  const { task: t } = useApp(),
    s = t.settings
  return (
    <>
      <label className="control">
        <Camera />
        Take photo
        <input
          type="file"
          capture="environment"
          accept="image/*"
          onChange={(e) => add(e.target.files)}
        />
      </label>
      <Field
        name="color"
        label="Clean up"
        options={['Original', 'Grayscale', 'Black & white', 'Clean shadows']}
      />
      <Check name="turn">Rotate by 90°</Check>
      <button
        disabled={!t.files.length}
        className="outline"
        onClick={async () => {
          try {
            const { detect } = await import('../engine/scan')
            configure({ corners: detect(await render(t.files[0].file, 1, 800)) })
          } catch {
            patch({ error: 'Use a photo for boundary detection.' })
          }
        }}
      >
        Detect corners
      </button>
      {s.corners && (
        <details open>
          <summary>Review corners for all photos</summary>
          {s.corners.map((n, i) => (
            <label className="control" key={i}>
              {['TL', 'TR', 'BR', 'BL'][Math.floor(i / 2)]} {i % 2 ? 'Y' : 'X'}
              <input
                aria-label={'Corner ' + i}
                type="range"
                value={n}
                onChange={(e) => configure({ corners: s.corners.with(i, +e.target.value) })}
              />
              {n}%
            </label>
          ))}
        </details>
      )}
    </>
  )
}
export function Controls({ studio }) {
  const { task: t, prefs } = useApp(),
    { settings: s, files, job } = t,
    tool = s.tool
  const enough = files.length >= (tool === 'Merge PDF' || tool === 'Compare' ? 2 : 1)
  const canFit = ['Compress', 'Merge PDF', 'Scan', 'Convert', 'Split', 'Watermark'].includes(tool)
  return (
    <div className="stack controls">
      {t.error && (
        <p role="alert" className="warning">
          {t.error}
        </p>
      )}
      {tool && (
        <>
          <div className="spread">
            <h3>{tool}</h3>
            {!studio && (
              <button onClick={() => view('studio')}>
                Studio <ArrowUpRight size={15} />
              </button>
            )}
          </div>
          {canFit && <Fit />}
          {tool === 'Merge PDF' && (
            <>
              <small>
                {files.length === 1
                  ? '1 file · Add another'
                  : files.length
                    ? 'PDFs and images in tray order'
                    : 'Add at least two PDFs or images.'}
              </small>
              <details>
                <summary>Order and page ranges</summary>
                <Check name="reverse">Reverse pages</Check>
                <Check name="interleave">Interleave documents</Check>
                {files.map(({ id, name }, i) => (
                  <label key={id} className="field">
                    {prefs.privacy ? 'File ' + (i + 1) : name}
                    <input
                      value={s.ranges?.[id] || ''}
                      placeholder="1-3,5,8-end"
                      onChange={(e) => configure({ ranges: { ...s.ranges, [id]: e.target.value } })}
                    />
                  </label>
                ))}
              </details>
            </>
          )}
          {tool === 'Application Pack' && <Pack />}
          {tool === 'Organize' && <Organize />}
          {tool === 'Scan' && <Scan />}
          {['Merge PDF', 'Organize', 'Scan'].includes(tool) && (
            <details>
              <summary>Paper size and margins</summary>
              <Field name="paper" label="Paper" options={['Original', 'A4', 'Letter', 'Custom']} />
              {s.paper === 'Custom' && (
                <div className="pair">
                  <Field name="w" label="Width (pt)" type="number" />
                  <Field name="h" label="Height (pt)" type="number" />
                </div>
              )}
              <Field name="margin" type="number" label="Margin (pt)" />
            </details>
          )}
          {tool === 'Split' && (
            <>
              <Field
                name="split"
                label="Split by"
                options={['Ranges', 'Every N pages', 'Maximum size']}
                onChange={(e) =>
                  configure({ split: e.target.value, fit: e.target.value === 'Maximum size' })
                }
              />
              {s.split === 'Every N pages' && (
                <Field name="every" label="Pages per part" type="number" min="1" />
              )}
            </>
          )}
          {((tool === 'Split' && s.split === 'Ranges') ||
            ['Extract pages', 'Rotate', 'Sign', 'Watermark', 'OCR'].includes(tool) ||
            (tool === 'Convert' && s.format !== 'PDF')) && (
            <Field
              label="Page ranges"
              name="range"
              placeholder={tool === 'Split' ? '1-3,4-end' : 'All pages'}
            />
          )}
          {tool === 'Convert' && (
            <>
              <Field
                name="format"
                label="Output format"
                options={['PDF', 'PNG', 'JPEG', 'WebP', 'Long PNG']}
              />
              <small>
                {s.format === 'PDF'
                  ? 'From images, PDF, TXT and Markdown. Export Office files to PDF in their editor first.'
                  : 'From PDF pages or images. Check quality and any transparency changes.'}
              </small>
            </>
          )}
          {tool === 'OCR' && (
            <>
              <Field name="lang" label="Local language" options={['eng', 'hin', 'eng+hin']} />
              <Check name="searchable">Searchable PDF (English scans)</Check>
            </>
          )}
          {tool === 'Blank pages' && (
            <Field
              name="threshold"
              label="White threshold"
              type="range"
              min="200"
              max="255"
              value={s.threshold || 242}
            />
          )}
          {tool === 'Rotate' && (
            <Field name="angle" label="Clockwise degrees" options={['90', '180', '270']} />
          )}
          {tool === 'Privacy' && (
            <small>
              Removes standard document information and catalog metadata. Hidden objects may remain.
              This does not redact content.
            </small>
          )}
          {tool === 'Rename' && (
            <>
              <Field name="pattern" label="Copy name pattern" />
              <small>{'{n} · {name} · {pages} · {date}'}</small>
            </>
          )}
          {tool === 'Sign' && (
            <>
              <Field
                name="ink"
                label="Mark"
                options={['Signature', 'Initials', 'Date', 'Text', 'Highlight', 'Box', 'Checkmark']}
              />
              {s.ink === 'Signature' ? (
                <Ink />
              ) : (
                ['Initials', 'Text'].includes(s.ink) && (
                  <Field name="annotation" label="Your text" />
                )
              )}
              <div className="pair">
                <Field name="x" label={'Across ' + s.x + '%'} type="range" />
                <Field name="y" label={'Down ' + s.y + '%'} type="range" />
              </div>
              <Field name="width" type="range" min="5" max="80" label="Mark width" />
              {studio ? (
                <small>Click on the page to position the mark.</small>
              ) : (
                <button onClick={() => view('studio')}>Place in Studio</button>
              )}
            </>
          )}
          {['Merge PDF', 'Watermark'].includes(tool) && (
            <details open={tool === 'Watermark'}>
              <summary>Watermark and numbering</summary>
              <Field
                name="mark"
                label="Watermark text"
                value={tool === 'Merge PDF' ? s.mergeMark || '' : s.mark}
                onChange={(e) =>
                  configure({ [tool === 'Merge PDF' ? 'mergeMark' : 'mark']: e.target.value })
                }
              />
              {tool === 'Watermark' && <Ink water />}
              <Field name="rotation" type="number" label="Angle" />
              <Field name="opacity" type="range" label="Opacity" />
              <Check name="repeat">Repeat pattern</Check>
              <Check name="number">Page numbers</Check>
              <Field name="header" label="Header" />
              <Field name="footer" label="Footer" />
            </details>
          )}
          {tool !== 'Application Pack' && (
            <small>
              Edits can invalidate digital signatures. Check forms, links and attachments.
            </small>
          )}
          {!job && (
            <div className="row run">
              <button disabled={!enough} className="outline" onClick={() => run()}>
                Preview
              </button>
              <button
                className="primary"
                disabled={!enough}
                onClick={() => {
                  if (tool !== 'Sign' || confirm('Apply this visual mark to a new copy?')) run(true)
                }}
              >
                {tool === 'Merge PDF' && s.fit
                  ? 'Merge & fit'
                  : tool === 'Application Pack'
                    ? 'Prepare all'
                    : tool === 'Privacy'
                      ? 'Strip metadata'
                      : tool}
              </button>
            </div>
          )}
        </>
      )}
      {job && (
        <div className="row" role="status">
          <LoaderCircle className="spin" />
          {job.paused ? 'Paused' : t.stage}
          <button
            onClick={() => {
              job.paused = !job.paused
              patch({ job })
            }}
          >
            {job.paused ? 'Resume' : 'Pause'}
          </button>
          <button onClick={() => cancel()}>Cancel</button>
        </div>
      )}
      <Result studio={studio} />
    </div>
  )
}
