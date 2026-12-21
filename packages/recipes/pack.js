import { kind, unique, limit, fmt } from '../engine/rules'
import { inspect, bitmap, encode, canvas } from '../engine/render'
import { fit } from '../engine/fit'
import { combine } from '../engine/document'
export const example = [
  ['Resume', 'Dinesh_Resume.pdf', 200, 0, 0, 0, 2],
  ['Passport photo', 'Photo.jpg', 50, 20, 200, 230],
  ['Signature', 'Signature.jpg', 20, 10, 140, 60],
  ['Marksheets', 'Marksheets.pdf', 1000],
  ['NOC', 'NOC.pdf', 500],
].map(([label, name, kb, min = 0, w = 0, h = 0, pages = 0]) => ({
  label,
  name,
  kb,
  min,
  w,
  h,
  pages,
}))
export function parseRules(text) {
  return text
    .split('\n')
    .filter((s) => s.trim())
    .slice(0, 25)
    .map((line) => {
      const m = line.match(/(\d+(?:\.\d+)?)\s*(?:[-–]\s*(\d+(?:\.\d+)?)\s*)?(kb|mb)/i)
      const dims = line.match(/(\d+)\s*[x×]\s*(\d+)/i)
      const photo = /jpe?g/i.test(line)
      const label = line.split(/\d|:|,|\b(?:pdf|jpe?g)\b/i)[0].trim() || 'Document'
      const factor = m?.[3].toLowerCase() === 'mb' ? 1000 : 1
      const pages = line.match(/(\d+)\s*pages?/i)
      return {
        name: label + (photo ? '.jpg' : '.pdf'),
        label,
        kb: m ? +(m[2] || m[1]) * factor : 0,
        min: m?.[2] ? +m[1] * factor : 0,
        w: +dims?.[1] || 0,
        h: +dims?.[2] || 0,
        pages: +pages?.[1] || 0,
      }
    })
}
export function matches(rule, items, s) {
  const ids = s.assignments?.[rule.label]
  if (ids) return ids.map((id) => items.find((f) => f.id === id)).filter(Boolean)
  const token = rule.label.toLowerCase().split(' ').pop().replace(/s$/, '')
  return items.filter((f) => f.name.toLowerCase().includes(token))
}
export function crop(img, r) {
  const w = +r.w,
    h = +r.h
  if (!(w && h) || w * h > 8e6) throw Error('Check image dimensions.')
  const c = canvas(w, h),
    ctx = c.getContext('2d')
  ctx.fillStyle = 'white'
  ctx.fillRect(0, 0, w, h)
  const scale = (r.fill ? Math.max : Math.min)(w / img.width, h / img.height)
  const W = img.width * scale,
    H = img.height * scale
  ctx.drawImage(img, ((w - W) * (r.x ?? 50)) / 100, ((h - H) * (r.y ?? 50)) / 100, W, H)
  return c
}
async function photo(file, r, max) {
  const img = await bitmap(file)
  let c
  try {
    c = crop(img, r)
  } finally {
    img.close()
  }
  let best
  for (const q of [1, 0.96, 0.9, 0.84, 0.76, 0.65, 0.52, 0.38]) {
    const blob = await encode(c, 'jpeg', q)
    if (!best || blob.size < best.size) best = blob
    if (blob.size <= max) break
  }
  return new File([best], r.name, { type: 'image/jpeg' })
}
export async function prepare(items, s, tick, signal) {
  const rules = s.rules || example,
    outputs = [],
    warnings = [],
    details = [],
    status = []
  if (!rules.length) throw Error('Add a requirement first.')
  unique(rules)
  for (const r of rules) {
    await tick('Checking ' + r.label)
    const selected = matches(r, items, s),
      max = limit(r.kb)
    let reason = 'Verified'
    try {
      if (!r.label || !max || +r.min < 0 || +r.min > +r.kb)
        throw Error('Confirm a valid size range')
      if (!selected.length) throw Error('Missing')
      const image = /\.jpe?g$/i.test(r.name)
      if (!image && !/\.pdf$/i.test(r.name)) throw Error('Choose .pdf or .jpg')
      if (image && selected.length !== 1) throw Error('Select one image')
      const f = selected[0].file
      let result
      if (image) result = await photo(f, r, max)
      else {
        const single = selected.length === 1 && (await kind(f)) === 'pdf'
        const source = single
          ? f
          : await combine(selected, { tool: 'Application Pack', paper: 'Original' }, tick)
        const out = await fit(source, { max, profile: 'Balanced' }, tick, signal)
        result = new File([out], r.name, { type: 'application/pdf' })
      }
      const info = await inspect(result)
      if (info.format !== (image ? 'jpeg' : 'pdf')) throw Error('Wrong format')
      if (image && (info.width !== +r.w || info.height !== +r.h)) throw Error('Wrong dimensions')
      if (result.size > max) throw Error('Too large · ' + fmt(result.size))
      if (result.size < +r.min * 1000) throw Error('Below minimum · ' + fmt(result.size))
      if (+r.pages && info.pages > +r.pages) throw Error('Too many pages')
      if (!s.reviewed?.[r.label])
        throw Error('Needs review · confirm readability, content and order')
      outputs.push(result)
      details.push(info)
    } catch (e) {
      if (signal.aborted) throw e
      reason = e.message
      warnings.push(r.label + ' · ' + reason)
    }
    status.push(r.label + ' · ' + reason)
  }
  return { outputs, warnings, details, status, report: status.join('\n') }
}
