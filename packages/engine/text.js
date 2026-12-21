import { kind, range } from './rules'
import { reader, renderPage, render, inspect } from './render'
import { asDoc } from './document'
import { pdfFile } from './fit'
export async function ocrWorker(language) {
  const { createWorker } = await import('tesseract.js')
  const root = new URL('/runtime/', location.href).href
  return createWorker(language, 1, {
    langPath: root,
    workerPath: root + 'worker.min.js',
    corePath: root + 'tesseract-core-lstm.wasm.js',
    workerBlobURL: false,
    cacheMethod: 'none',
    errorHandler: () => {},
  })
}
export async function extract(file, max = 10) {
  if ((await kind(file)) !== 'pdf') return ''
  const doc = await reader(file)
  let text = ''
  try {
    for (let i = 1; i <= Math.min(doc.numPages, max); i++)
      text +=
        (await (await doc.getPage(i)).getTextContent()).items.map((o) => o.str).join(' ') + '\n'
  } finally {
    await doc.destroy()
  }
  return text.trim()
}
export async function analyze(files, s, tick, signal) {
  const [file] = files,
    warnings = [],
    outputs = [],
    details = [],
    chunks = []
  if (s.tool === 'Compare') {
    if (files.length !== 2 || (await kind(file)) !== 'pdf' || (await kind(files[1])) !== 'pdf')
      throw Error('Choose exactly two PDFs.')
    const a = await extract(file, 100),
      b = await extract(files[1], 100)
    const words = a.split(/\s+/)
    const changed = b.split(/\s+/).map((text, i) => ({ text, change: text !== words[i] }))
    return {
      warnings: [
        'Approximate word-by-word comparison of the first 100 pages. Use the divider in Studio for images.',
      ],
      outputs,
      details,
      changed,
      text: a + '\n→\n' + b,
    }
  }
  const doc = (await kind(file)) === 'pdf' ? await reader(file) : null
  let worker
  const close = () => worker?.terminate()
  signal.addEventListener('abort', close, { once: true })
  try {
    const searchable = s.tool === 'OCR' && s.searchable
    if (searchable && s.lang !== 'eng')
      throw Error('Searchable layers currently require English. Choose TXT for Hindi.')
    const dest = searchable ? await asDoc(file, s) : null
    for (const n of range(s.range, doc?.numPages || 1)) {
      await tick('Inspecting page ' + n)
      const page = doc && (await doc.getPage(n))
      if (s.tool === 'Blank pages') {
        const c = doc ? await renderPage(doc, n, 300) : await render(file, 1, 300)
        const data = c.getContext('2d').getImageData(0, 0, c.width, c.height).data
        let white = 0
        for (let j = 0; j < data.length; j += 4)
          if (Math.min(data[j], data[j + 1], data[j + 2]) > +(s.threshold || 242)) white++
        const pct = (400 * white) / data.length
        chunks.push(
          'Page ' +
            n +
            ' · ' +
            pct.toFixed(2) +
            '% light pixels' +
            (pct > 99.6 ? ' · Review as possibly blank' : ''),
        )
        continue
      }
      const text =
        page &&
        (await page.getTextContent()).items
          .map((o) => o.str)
          .join(' ')
          .trim()
      if (text) {
        chunks.push(text)
        continue
      }
      const c = doc ? await renderPage(doc, n, 1600) : await render(file, 1, 1900)
      await tick('Reading locally • page ' + n)
      worker ||= await ocrWorker(s.lang)
      signal.throwIfAborted()
      const { data } = await worker.recognize(c, {}, { text: true, blocks: !!dest })
      if (data.confidence < 70 || !data.text.trim())
        warnings.push('Review page ' + n + ' · OCR confidence ' + data.confidence + '%.')
      chunks.push(data.text)
      if (dest) {
        const p = dest.getPage(n - 1)
        if (p.getRotation().angle % 360) throw Error('Use unrotated pages for a searchable layer.')
        const box = p.getCropBox(),
          sx = box.width / c.width,
          sy = box.height / c.height
        for (const b of data.blocks || [])
          for (const par of b.paragraphs)
            for (const l of par.lines)
              for (const word of l.words) {
                const { x0, y0, y1 } = word.bbox
                p.drawText(word.text.replace(/[^\x20-\x7e]/g, ' '), {
                  opacity: 0,
                  x: box.x + x0 * sx,
                  y: box.y + box.height - y1 * sy,
                  size: Math.max(3, (y1 - y0) * sy),
                })
              }
      }
    }
    if (s.tool === 'Blank pages')
      warnings.push('Check faint stamps before removing pages in Organize. No pages were deleted.')
    if (dest) {
      const f = pdfFile(await dest.save(), 'Siya-searchable.pdf')
      if (!(await extract(f, 1000))) throw Error('No searchable layer detected. Try TXT export.')
      outputs.push(f)
      details.push(await inspect(f))
    }
    const text = chunks.join('\n\n')
    if (text.trim()) {
      outputs.push(new File([text], 'Siya-text.txt', { type: 'text/plain' }))
      details.push({ format: 'text' })
    }
    return { warnings, outputs, details, text }
  } finally {
    signal.removeEventListener('abort', close)
    close()
    await doc?.destroy()
  }
}
