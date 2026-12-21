import { PDFDocument, PDFName, StandardFonts, rgb, degrees } from 'pdf-lib'
import { bytes, kind, range } from './rules'
import { render, encode } from './render'
import { pdfFile } from './fit'
import { correct } from './scan'
const ink = rgb(0.14, 0.12, 0.23)
export async function sample(index = 0) {
  const doc = await PDFDocument.create()
  const bold = await doc.embedFont(StandardFonts.HelveticaBold)
  const page = doc.addPage([595, 842])
  const text = (t, y, size = 14) => page.drawText(t, { x: 48, y, size, color: ink, font: bold })
  page.drawRectangle({ x: 0, y: 680, width: 595, height: 162, color: rgb(0.89, 0.85, 1) })
  text('SIYA   /   LOCAL SAMPLE', 795, 12)
  text(['Resume', 'Marksheets', 'No objection certificate'][index % 3], 721, 34)
  text('Alex Parker', 617, 24)
  text('Application documents   /   Sample ' + (index + 1), 581)
  for (let i = 0; i < 3; i++) {
    text(['Overview', 'Details', 'Notes'][i], 510 - i * 140, 17)
    for (let j = 0; j < 3; j++)
      page.drawRectangle({
        x: 48,
        y: 480 - i * 140 - j * 20,
        width: j === 2 ? 250 : 480,
        height: 6,
        color: rgb(0.88, 0.88, 0.93),
      })
  }
  return pdfFile(await doc.save(), 'Siya sample ' + (index + 1) + '.pdf')
}
export async function asDoc(file, s = {}) {
  const t = await kind(file)
  if (t === 'pdf') {
    const doc = await PDFDocument.load(await bytes(file), { updateMetadata: false })
    if (doc.isEncrypted) throw Error('Provide an unlocked document.')
    if (doc.getPageCount() > 1000) throw Error('Limit this task to 1,000 pages.')
    return doc
  }
  const doc = await PDFDocument.create()
  if (/\.(txt|md|csv|json)$/i.test(file.name)) {
    if (file.size > 500000) throw Error('Choose a smaller text document.')
    const font = await doc.embedFont(StandardFonts.Helvetica)
    let page,
      y = 0
    for (const line of (await file.text()).replaceAll('\t', '    ').split(/\r?\n/)) {
      for (const seg of line.match(/.{1,76}/gu) || ['']) {
        if (y < 48) {
          page = doc.addPage([612, 792])
          y = 740
        }
        page.drawText(seg, { font, x: 42, y, size: 11, maxWidth: 525, lineHeight: 15 })
        y -= 15 * Math.max(1, Math.ceil(font.widthOfTextAtSize(seg, 11) / 525))
      }
    }
  } else {
    let c = await render(file, 1, 4000)
    if (s.tool === 'Scan') c = correct(c, s)
    const image = await doc.embedPng(await bytes(await encode(c)))
    const scale = Math.min(1, 1440 / Math.max(c.width, c.height))
    const page = doc.addPage([c.width * scale, c.height * scale])
    page.drawImage(image, { width: page.getWidth(), height: page.getHeight() })
  }
  return doc
}
async function paint(doc, p, s, i) {
  const { x: left, y: bottom, width: w, height: h } = p.getCropBox()
  const rot = ((p.getRotation().angle % 360) + 360) % 360
  const [W, H] = rot % 180 ? [h, w] : [w, h]
  const point = (x, y) => ({
    x: left + { 0: x, 90: w - y, 180: w - x, 270: y }[rot],
    y: bottom + { 0: y, 90: x, 180: h - y, 270: h - x }[rot],
  })
  const options = { rotate: degrees(rot), color: ink }
  if (s.tool === 'Sign') {
    const x = (s.x * W) / 100,
      y = ((100 - s.y) * H) / 100
    const width = (W * s.width) / 100
    if (s.ink === 'Signature') {
      if (!s.signature) throw Error('Draw or import a visual signature first.')
      const img = await doc.embedPng(s.signature)
      const height = (width * img.height) / img.width
      p.drawImage(img, {
        ...point(
          Math.max(0, Math.min(x - width / 2, W - width)),
          Math.max(0, Math.min(y - height / 2, H - height)),
        ),
        width,
        height,
        rotate: options.rotate,
      })
    } else if (['Highlight', 'Box'].includes(s.ink)) {
      p.drawRectangle({
        ...point(x - width / 2, y - 10),
        width,
        height: 20,
        rotate: options.rotate,
        ...(s.ink === 'Box'
          ? { borderColor: ink, borderWidth: 2 }
          : { color: rgb(1, 0.83, 0), opacity: 0.4 }),
      })
    } else if (s.ink === 'Checkmark') {
      const a = point(x - 8, y),
        b = point(x - 2, y - 6),
        c = point(x + 9, y + 8)
      for (const [start, end] of [
        [a, b],
        [b, c],
      ])
        p.drawLine({ start, end, thickness: 2, color: ink })
    } else
      p.drawText(
        s.ink === 'Date' ? new Date().toISOString().slice(0, 10) : s.annotation || 'Initials',
        { ...point(x, y), ...options, size: +s.size },
      )
  }
  if (s.tool === 'Watermark' || (s.tool === 'Merge PDF' && s.mergeMark)) {
    if (s.tool === 'Merge PDF') s = { ...s, mark: s.mergeMark, waterImage: null }
    const img = s.waterImage && (await doc.embedPng(s.waterImage))
    for (const x of s.repeat ? [0.12, 0.43, 0.74] : [0.5])
      for (const y of s.repeat ? [0.15, 0.46, 0.77] : [0.5]) {
        const o = {
          ...point(W * x - (img ? W * 0.12 : s.mark.length * s.size * 0.23), H * y),
          opacity: s.opacity / 100,
          rotate: degrees(rot + +s.rotation),
        }
        if (img)
          p.drawImage(img, { ...o, width: W * 0.24, height: (W * 0.24 * img.height) / img.width })
        else p.drawText(s.mark, { ...o, size: +s.size, color: ink })
      }
  }
  if (s.number) p.drawText(String(i + 1), { ...options, ...point(W / 2, 20), size: 11 })
  if (s.header) p.drawText(s.header, { ...options, ...point(22, H - 24), size: 11 })
  if (s.footer) p.drawText(s.footer, { ...options, ...point(22, 20), size: 11 })
}
export async function combine(items, s, tick) {
  const docs = [],
    groups = []
  for (const { id, file } of items) {
    await tick('Reading pages')
    const doc = await asDoc(file, s)
    docs.push(doc)
    groups.push(
      range(s.ranges?.[id], doc.getPageCount()).map((n) => ({ source: docs.length - 1, n })),
    )
  }
  let pages = groups.flat()
  if (s.interleave)
    pages = Array.from({ length: Math.max(...groups.map((g) => g.length)) }, (_, i) =>
      groups.map((g) => g[i]).filter(Boolean),
    ).flat()
  if (s.reverse) pages.reverse()
  if (s.tool === 'Organize' && s.order)
    pages = s.order.map((n) => (n ? (pages[n - 1] ? { ...pages[n - 1] } : null) : { blank: true }))
  if (!pages.length || pages.length > 1000 || pages.some((p) => !p))
    throw Error('Check the page order and keep 1–1,000 pages.')
  const dest = await PDFDocument.create()
  for (let j = 0; j < docs.length; j++) {
    const group = pages.filter((p) => p.source === j)
    const copied = await dest.copyPages(
      docs[j],
      group.map((p) => p.n - 1),
    )
    group.forEach((p, i) => {
      p.copy = copied[i]
    })
  }
  const chosen = new Set(range(s.range, pages.length))
  for (const [i, item] of pages.entries()) {
    if (i % 12 === 0) await tick('Building page ' + (i + 1))
    let p = item.blank ? dest.addPage([595, 842]) : dest.addPage(item.copy)
    if (!chosen.has(i + 1)) continue
    if (s.tool === 'Rotate' || (s.tool === 'Scan' && s.turn))
      p.setRotation(degrees((p.getRotation().angle + (s.tool === 'Scan' ? 90 : +s.angle)) % 360))
    const { x, y, width: w, height: h } = p.getCropBox()
    const crop = s.tool === 'Organize' ? +s.crop || 0 : 0,
      m = +s.margin || 0
    if (crop < 0 || crop * 2 >= Math.min(w, h) || m < 0)
      throw Error('Check crop and margin values.')
    if (crop) p.setCropBox(x + crop, y + crop, w - 2 * crop, h - 2 * crop)
    if (s.paper !== 'Original' || m) {
      const [W, H] = { A4: [595, 842], Letter: [612, 792], Custom: [+s.w, +s.h] }[s.paper] || [
        w + 2 * m,
        h + 2 * m,
      ]
      if (!(W > 2 * m && H > 2 * m && W <= 14400 && H <= 14400))
        throw Error('Choose a valid page size in points.')
      const k = Math.min((W - 2 * m) / w, (H - 2 * m) / h)
      p.scaleContent(k, k)
      p.scaleAnnotations(k, k)
      p.translateContent((W - w * k) / 2 - x * k, (H - h * k) / 2 - y * k)
      p.setMediaBox(0, 0, W, H)
      p.setCropBox(0, 0, W, H)
    }
    await paint(dest, p, s, i)
  }
  return pdfFile(await dest.save(), s.output || 'Siya-' + s.tool.replaceAll(' ', '-') + '.pdf')
}
export async function split(file, s, tick) {
  const doc = await asDoc(file),
    n = doc.getPageCount()
  const part = async (ids, i) => {
    const d = await PDFDocument.create()
    for (const p of await d.copyPages(
      doc,
      ids.map((v) => v - 1),
    ))
      d.addPage(p)
    return pdfFile(await d.save(), 'Siya-part-' + i + '.pdf')
  }
  const all = range('', n)
  if (s.tool === 'Extract pages') return [await part(range(s.range, n), 1)]
  if (s.split === 'Maximum size') {
    if (!Number.isFinite(s.max)) throw Error('Set a maximum size first.')
    const files = []
    let pos = 0
    while (pos < n) {
      let low = 1,
        high = n - pos,
        best
      while (low <= high) {
        await tick('Measuring part ' + (files.length + 1))
        const len = Math.floor((low + high) / 2),
          f = await part(all.slice(pos, pos + len), files.length + 1)
        if (f.size <= s.max) {
          best = { len, f }
          low = len + 1
        } else high = len - 1
      }
      if (!best) throw Error('Page ' + (pos + 1) + ' alone exceeds the limit. Try Compress first.')
      files.push(best.f)
      pos += best.len
    }
    return files
  }
  const step = +s.every
  if (!Number.isInteger(step) || step < 1) throw Error('Choose a positive page interval.')
  const groups =
    s.split === 'Ranges'
      ? (s.range || '1-end').split(',').map((v) => range(v, n))
      : all.filter((_, i) => !(i % step)).map((_, i) => all.slice(i * step, (i + 1) * step))
  const files = []
  for (const group of groups) {
    await tick('Splitting pages')
    files.push(await part(group, files.length + 1))
  }
  return files
}
export async function strip(file) {
  const doc = await asDoc(file)
  doc.context.trailerInfo.Info = undefined
  doc.catalog.delete(PDFName.of('Metadata'))
  for (const p of doc.getPages()) p.node.delete(PDFName.of('Metadata'))
  return pdfFile(await doc.save(), 'Siya-clean.pdf')
}
