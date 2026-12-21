import { PDFDocument, PDFName, PDFRawStream, PDFNumber } from 'pdf-lib'
import { bytes, kind, range } from './rules'
import { encode, canvas, bitmap, inspect, reader, renderPage } from './render'
import { pack, unpack, bundle } from '../workers/archive'
export const pdfFile = (data, name = 'Siya.pdf') =>
  new File([data], name, { type: 'application/pdf' })
const key = PDFName.of
const plans = {
  'Keep editable': [[1, 1]],
  Balanced: [
    [0.9, 1],
    [0.78, 1],
    [0.72, 0.86],
    [0.62, 0.72],
    [0.54, 0.58],
  ],
  'Scanned document': [
    [0.88, 1],
    [0.8, 0.9],
    [0.7, 0.72],
    [0.62, 0.6],
    [0.58, 0.5],
  ],
  'Smallest readable': [
    [0.75, 0.85],
    [0.6, 0.65],
    [0.48, 0.52],
    [0.4, 0.4],
    [0.32, 0.32],
  ],
}
export const profiles = [...Object.keys(plans), 'Custom']
async function photo(file, t, q, scale) {
  const img = await bitmap(file)
  try {
    const c = canvas(Math.max(1, img.width * scale), Math.max(1, img.height * scale))
    const ctx = c.getContext('2d')
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(img, 0, 0, c.width, c.height)
    const blob = await encode(c, t, q)
    return new File([blob], file.name, { type: blob.type })
  } finally {
    img.close()
  }
}
async function optimizePDF(file, settings, q, scale, tick) {
  if (settings.flatten) {
    const orig = await reader(file),
      dest = await PDFDocument.create()
    try {
      for (let i = 1; i <= orig.numPages; i++) {
        await tick('Rendering scan • page ' + i)
        const box = (await orig.getPage(i)).getViewport({ scale: 1 })
        const c = await renderPage(orig, i, Math.min(box.width * 2.5, 2400) * scale)
        const jpg = await dest.embedJpg(await bytes(await encode(c, 'jpeg', q)))
        dest
          .addPage([box.width, box.height])
          .drawImage(jpg, { x: 0, y: 0, width: box.width, height: box.height })
      }
      return pdfFile(await dest.save(), file.name)
    } finally {
      await orig.destroy()
    }
  }
  const doc = await PDFDocument.load(await bytes(file), { updateMetadata: false })
  const protectedImages = new Set()
  if (settings.protect)
    for (const idx of range(settings.protect, doc.getPageCount())) {
      const dict = doc
        .getPage(idx - 1)
        .node.Resources()
        ?.lookup(key('XObject'))
      for (const [, ref] of dict?.entries() || []) protectedImages.add(String(ref))
    }
  for (const [ref, s] of doc.context.enumerateIndirectObjects()) {
    if (q === 1 || !(s instanceof PDFRawStream) || protectedImages.has(String(ref))) continue
    const get = (k) => s.dict.get(key(k))?.toString()
    if (
      get('Filter') !== '/DCTDecode' ||
      get('ColorSpace') !== '/DeviceRGB' ||
      get('Subtype') !== '/Image' ||
      ['Mask', 'SMask', 'Decode', 'DecodeParms'].some(get) ||
      s.contents.length < 2048
    )
      continue
    await tick('Optimizing embedded photos')
    const candidate = await photo(new Blob([s.contents], { type: 'image/jpeg' }), 'jpeg', q, scale)
    if (candidate.size >= s.contents.length) continue
    const { width, height } = await inspect(candidate)
    const dict = s.dict.clone()
    dict.set(key('Width'), PDFNumber.of(width))
    dict.set(key('Height'), PDFNumber.of(height))
    doc.context.assign(ref, PDFRawStream.of(dict, await bytes(candidate)))
  }
  return pdfFile(await doc.save({ useObjectStreams: true }), file.name)
}
async function office(file, q, signal) {
  const entries = await unpack(file, signal)
  const ext = file.name.toLowerCase().split('.').pop()
  const main = { docx: 'word/document.xml', xlsx: 'xl/workbook.xml', pptx: 'ppt/presentation.xml' }[
    ext
  ]
  const od = { odt: 'text', ods: 'spreadsheet', odp: 'presentation' }[ext]
  if (
    main
      ? !entries[main] || !entries['[Content_Types].xml'] || !entries['_rels/.rels']
      : !entries['content.xml'] ||
        !entries['META-INF/manifest.xml'] ||
        new TextDecoder().decode(entries.mimetype) !== 'application/vnd.oasis.opendocument.' + od
  )
    throw Error('Invalid Office package.')
  const out = Object.create(null)
  if (od) out.mimetype = [entries.mimetype, { level: 0 }]
  for (const [path, data] of Object.entries(entries)) {
    if (/_xmlsignatures|signatures\.xml/i.test(path))
      throw Error('Signed Office package. Keep the original.')
    if (od && path === 'mimetype') continue
    out[path] = data
    if (q < 1 && /^(word\/media|xl\/media|ppt\/media|Pictures)\/.*\.jpe?g$/i.test(path)) {
      const img = await photo(new Blob([data], { type: 'image/jpeg' }), 'jpeg', q, 1)
      if (img.size < data.length) out[path] = await bytes(img)
    }
  }
  const result = new File([await pack(out, signal)], file.name, { type: file.type })
  const check = await unpack(result, signal)
  for (const [path, val] of Object.entries(out)) {
    const b = Array.isArray(val) ? val[0] : val
    if (check[path]?.length !== b.length || b.some((x, i) => check[path][i] !== x))
      throw Error('Package validation failed.')
  }
  return result
}
/** Bounded trials from the source. Compare measured bytes only. */
export async function fit(file, s, tick, signal) {
  const t = await kind(file),
    isOffice = t === 'zip' && /\.(docx|xlsx|pptx|odt|odp|ods)$/i.test(file.name)
  if (!isOffice && !['pdf', 'jpeg', 'png', 'webp'].includes(t)) {
    if (!s.archive)
      throw Error('No same-format optimizer. Enable lossless ZIP to archive this file.')
    return bundle([file], signal, file.name + '.zip')
  }
  const info = await inspect(file)
  if (isOffice) await office(file, 1, signal)
  if (file.size <= s.max) return file
  if (t === 'pdf' && s.flatten && s.protect)
    throw Error('Turn off scan-style export to protect pages.')
  if (['png', 'webp'].includes(t)) {
    const data = new TextDecoder('latin1').decode(await bytes(file))
    if (data.includes('acTL') || data.includes('ANIM'))
      throw Error('Animated images cannot be reduced safely.')
  }
  const plan = plans[s.profile] || [[s.quality / 100, s.scale / 100]]
  let best = file
  for (const [q, scale] of plan) {
    await tick('Testing ' + Math.round(q * 100) + '% quality')
    if (q === 1 && t !== 'pdf' && !isOffice && s.profile === 'Keep editable') break
    const candidate = isOffice
      ? await office(file, q, signal)
      : t === 'pdf'
        ? await optimizePDF(file, s, q, scale, tick)
        : await photo(file, t, q, scale)
    if (candidate.size >= best.size) continue
    const after = await inspect(candidate)
    if (after.format !== t || after.pages !== info.pages)
      throw Error('Candidate verification failed.')
    best = candidate
    if (best.size <= s.max) break
  }
  return best
}
