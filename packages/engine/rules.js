export const units = { KB: 1000, MB: 1000000, KiB: 1024, MiB: 1048576, bytes: 1 }
/** Convert a human upper bound to an inclusive whole-byte ceiling without floating point rounding. */
export function limit(amount, unit = 'KB', strict = false) {
  const value = String(amount).trim()
  if (!/^\d{1,12}(\.\d{1,12})?$/.test(value) || !Object.hasOwn(units, unit)) return 0
  const [a, b = ''] = value.split('.')
  const n = Number(
    (BigInt(a + b) * BigInt(units[unit]) - (strict ? 1n : 0n)) / 10n ** BigInt(b.length),
  )
  return n > 0 && n <= 2_000_000_000 ? n : 0
}
/** Comma separated, one-based page ranges. Preserve user order and repeats. */
export function range(text, count) {
  if (!count || count > 1000) throw Error('Use a document with 1–1,000 pages.')
  const result = []
  for (const part of (text?.trim() || '1-end').replace(/\s/g, '').split(',')) {
    const m = /^(\d+)(?:-(\d+|end))?$/.exec(part)
    if (!m) throw Error('Try a range like 1-3,5,8-end.')
    const from = +m[1],
      to = m[2] === 'end' ? count : +(m[2] || m[1])
    if (!from || from > to || to > count || to - from + result.length >= 1000)
      throw Error('Check your page numbers. This document has ' + count + ' pages.')
    for (let i = from; i <= to; i++) result.push(i)
  }
  return result
}
export function safe(name) {
  if (
    !name ||
    name.length > 180 ||
    /[<>:"/\\|?*\x00-\x1f]/.test(name) ||
    /[. ]$/.test(name) ||
    /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(name)
  )
    throw Error('Choose a valid file name without path characters.')
  return name
}
export function unique(list) {
  const names = list.map((f) => safe(f.name).toLowerCase())
  if (new Set(names).size !== names.length)
    throw Error('Duplicate output names. Add a counter or change the names.')
  return list
}
export function type(b) {
  const s = String.fromCharCode(...b.slice(0, 32))
  if (s.startsWith('%PDF-')) return 'pdf'
  if (b[0] === 255 && b[1] === 216 && b[2] === 255) return 'jpeg'
  if (s.startsWith('\x89PNG\r\n\x1a\n')) return 'png'
  if (s.startsWith('RIFF') && s.slice(8, 12) === 'WEBP') return 'webp'
  if (s.startsWith('PK\x03\x04')) return 'zip'
  return 'other'
}
export const bytes = async (file) => new Uint8Array(await file.arrayBuffer())
export const kind = async (file) => type(await bytes(file.slice(0, 32)))
export const fmt = (size) => size.toLocaleString('en-US') + ' bytes'
export const short = (size) =>
  size < 1000
    ? size + ' B'
    : size < 1e6
      ? +(size / 1000).toFixed(1) + ' KB'
      : +(size / 1e6).toFixed(2) + ' MB'
export const total = (files) => Array.from(files).reduce((n, file) => n + file.size, 0)
