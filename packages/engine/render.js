import { kind, bytes } from './rules'
let pdfjs
/** Load a local byte buffer only. No scripting, external fonts or URL documents. */
export async function reader(file) {
  pdfjs ||= await import('pdfjs-dist/build/pdf.mjs')
  pdfjs.GlobalWorkerOptions.workerSrc = '/runtime/pdf.worker.min.mjs'
  const root = new URL('/runtime/', location.href).href
  const task = pdfjs.getDocument({
    data: await bytes(file),
    isEvalSupported: false,
    enableXfa: false,
    useWorkerFetch: true,
    cMapUrl: root + 'cmaps/',
    cMapPacked: true,
    standardFontDataUrl: root + 'standard_fonts/',
    wasmUrl: root + 'wasm/',
    verbosity: 0,
    maxImageSize: 40e6,
    stopAtErrors: true,
  })
  try {
    return await task.promise
  } catch (e) {
    await task.destroy()
    throw Error(
      e.name === 'PasswordException'
        ? 'Password protected. Provide an unlocked copy.'
        : 'Cannot read this PDF. Check for damage or protection.',
    )
  }
}
export function canvas(w, h) {
  if (!(w >= 1 && h >= 1) || w * h > 24e6 || Math.max(w, h) > 16384)
    throw Error('Image exceeds the local canvas limit.')
  const c = document.createElement('canvas')
  c.width = Math.round(w)
  c.height = Math.round(h)
  return c
}
export function encode(c, format = 'png', quality = 0.9) {
  return new Promise((resolve, reject) =>
    c.toBlob(
      (b) =>
        b?.type === 'image/' + format
          ? resolve(b)
          : reject(Error('Encoding unavailable for ' + format)),
      'image/' + format,
      quality,
    ),
  )
}
export async function bitmap(file) {
  const img = await createImageBitmap(file)
  if (img.width * img.height > 40e6) {
    img.close()
    throw Error('Use a smaller image (40 MP maximum).')
  }
  return img
}
export async function renderPage(doc, n, width) {
  const p = await doc.getPage(n)
  const box = p.getViewport({ scale: 1 })
  const v = p.getViewport({
    scale: Math.min(width / box.width, Math.sqrt(22e6 / box.width / box.height)),
  })
  const c = canvas(v.width, v.height)
  await p.render({ canvasContext: c.getContext('2d'), viewport: v }).promise
  p.cleanup()
  return c
}
export async function render(file, n = 1, width = 1024) {
  const t = await kind(file)
  if (t === 'pdf') {
    const doc = await reader(file)
    try {
      return await renderPage(doc, n, width)
    } finally {
      await doc.destroy()
    }
  }
  if (!['jpeg', 'png', 'webp'].includes(t) && !/^image\/(avif|bmp|heic|tiff)$/.test(file.type))
    throw Error('Preview available for PDF and supported images.')
  const img = await bitmap(file)
  try {
    const w = Math.min(img.width, width),
      c = canvas(w, (img.height * w) / img.width)
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
    return c
  } finally {
    img.close()
  }
}
export async function inspect(file) {
  const t = await kind(file)
  if (t === 'pdf') {
    const d = await reader(file)
    try {
      const { info } = await d.getMetadata()
      return {
        pages: d.numPages,
        format: t,
        title: info.Title,
        author: info.Author,
        creator: info.Creator,
        forms: info.IsAcroFormPresent || info.IsXFAPresent,
      }
    } finally {
      await d.destroy()
    }
  }
  if (['jpeg', 'png', 'webp'].includes(t)) {
    const img = await bitmap(file)
    const data = { format: t, width: img.width, height: img.height, pages: 1 }
    img.close()
    return data
  }
  return { format: t }
}
