import { useEffect, useRef, useState } from 'react'
import { useApp, configure, add, patch } from '../session'
import { example, matches, parseRules, crop } from '../recipes/pack'
import { bitmap, render } from '../engine/render'
export function Pack() {
  const { task: t, prefs } = useApp(),
    s = t.settings,
    rules = s.rules || example
  const [text, T] = useState('')
  const edit = (i, data) =>
    configure({ rules: rules.with(i, { ...rules[i], ...data }), reviewed: {} })
  const assign = (rule, items) =>
    configure({
      assignments: { ...s.assignments, [rule.label]: items.map((f) => f.id) },
      reviewed: {},
    })
  return (
    <>
      <b>Internship application</b>
      <small>
        Editable example. Confirm each rule against your portal. The limits apply separately.
      </small>
      <details>
        <summary>Import requirements</summary>
        <textarea
          rows="4"
          value={text}
          onChange={(e) => T(e.target.value)}
          placeholder="One per line, e.g. Resume PDF 200 KB"
        />
        <label className="field">
          Read screenshot locally
          <input
            type="file"
            accept="image/*"
            onChange={async (e) => {
              const file = e.target.files[0]
              if (!file) return
              let w
              try {
                const { ocrWorker } = await import('../engine/text')
                w = await ocrWorker('eng')
                T((await w.recognize(await render(file, 1, 1600))).data.text)
              } catch {
                patch({ error: 'Cannot read screenshot.' })
              } finally {
                w?.terminate()
              }
            }}
          />
        </label>
        <button
          disabled={!text.trim()}
          onClick={() => configure({ rules: parseRules(text), assignments: {}, reviewed: {} })}
        >
          Review parsed rules
        </button>
      </details>
      <label className="field">
        Add a folder
        <input type="file" multiple webkitdirectory="" onChange={(e) => add(e.target.files)} />
      </label>
      {rules.map((r, i) => {
        const files = matches(r, t.files, s),
          image = /\.jpe?g$/i.test(r.name)
        return (
          <details key={i}>
            <summary>
              {r.label} · {r.kb} KB
              <br />
              <small>
                {t.result?.status?.[i] ||
                  (!files.length ? 'Missing' : files.length + ' selected · Needs review')}
              </small>
            </summary>
            <div className="stack">
              <label className="field">
                Item
                <input value={r.label} onChange={(e) => edit(i, { label: e.target.value })} />
              </label>
              <label className="field">
                Output name
                <input value={r.name} onChange={(e) => edit(i, { name: e.target.value })} />
              </label>
              <div className="pair">
                {Object.entries({
                  kb: 'Maximum KB',
                  min: 'Minimum KB',
                  ...(image ? { w: 'Width', h: 'Height' } : { pages: 'Max pages (0 off)' }),
                }).map(([key, label]) => (
                  <label key={key} className="field">
                    {label}
                    <input
                      type="number"
                      value={r[key]}
                      min="0"
                      onChange={(e) => edit(i, { [key]: e.target.value })}
                    />
                  </label>
                ))}
              </div>
              <small>Select inputs in order</small>
              {t.files.map((f, j) => (
                <label className="control" key={f.id}>
                  <input
                    type="checkbox"
                    checked={files.includes(f)}
                    onChange={() =>
                      assign(r, files.includes(f) ? files.filter((k) => k !== f) : [...files, f])
                    }
                  />
                  {files.includes(f) ? files.indexOf(f) + 1 + '. ' : ''}
                  {prefs.privacy ? 'File ' + (j + 1) : f.name}
                </label>
              ))}
              {image && files[0] && !prefs.privacy && (
                <>
                  <CropFrame file={files[0].file} rule={r} />
                  {!/signature/i.test(r.label) && (
                    <>
                      <label className="control">
                        <input
                          type="checkbox"
                          checked={!!r.fill}
                          onChange={(e) => edit(i, { fill: e.target.checked })}
                        />
                        Crop to fill
                      </label>
                      {['x', 'y'].map((k) => (
                        <label key={k}>
                          Position {k}
                          <input
                            type="range"
                            value={r[k] ?? 50}
                            onChange={(e) => edit(i, { [k]: +e.target.value })}
                          />
                        </label>
                      ))}
                    </>
                  )}
                </>
              )}
              <label className="control">
                <input
                  type="checkbox"
                  checked={!!s.reviewed?.[r.label]}
                  disabled={!files.length}
                  onChange={(e) =>
                    configure({ reviewed: { ...s.reviewed, [r.label]: e.target.checked } })
                  }
                />
                I checked the rules, order and readability
              </label>
              <button onClick={() => configure({ rules: rules.filter((_, j) => i !== j) })}>
                Remove requirement
              </button>
            </div>
          </details>
        )
      })}
      <button
        onClick={() =>
          configure({
            rules: [
              ...rules,
              {
                ...example[0],
                label: 'Item ' + (rules.length + 1),
                name: 'Item' + (rules.length + 1) + '.pdf',
              },
            ],
          })
        }
      >
        + Requirement
      </button>
      <button
        onClick={() =>
          configure({
            rules: [{ label: 'Combined', name: 'Application.pdf', kb: 500, min: 0, pages: 0 }],
            assignments: { Combined: t.files.map((f) => f.id) },
            reviewed: {},
          })
        }
      >
        One combined PDF · 500 KB total
      </button>
      <button onClick={() => configure({ rules: example, assignments: {}, reviewed: {} })}>
        Reset internship example
      </button>
    </>
  )
}
function CropFrame({ file, rule }) {
  const ref = useRef()
  useEffect(() => {
    let live = true
    bitmap(file)
      .then((img) => {
        try {
          if (live) ref.current.replaceChildren(crop(img, rule))
        } finally {
          img.close()
        }
      })
      .catch(() => {})
    return () => {
      live = false
    }
  }, [file, rule])
  return <div className="cropFrame" ref={ref} />
}
