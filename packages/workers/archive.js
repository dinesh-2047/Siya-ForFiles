import { zip, unzip } from 'fflate'
import { bytes, unique } from '../engine/rules'

function job(start, signal) {
  return new Promise((resolve, reject) => {
    signal?.throwIfAborted()
    const cancel = () => {
      terminate()
      reject(signal.reason)
    }
    const terminate = start((e, r) => {
      signal?.removeEventListener('abort', cancel)
      if (e) reject(Error('Cannot process this archive.'))
      else resolve(r)
    })
    signal?.addEventListener('abort', cancel, { once: true })
  })
}
export async function unpack(file, signal) {
  const data = await bytes(file)
  let size = 0,
    count = 0,
    bad = false
  const seen = new Set()
  const result = await job(
    (cb) =>
      unzip(
        data,
        {
          filter(f) {
            size += f.originalSize
            if (
              !Number.isSafeInteger(size) ||
              size > 120e6 ||
              ++count > 3000 ||
              /^(\/|[a-z]:)|(^|[\\/])\.\.([\\/]|$)/i.test(f.name) ||
              seen.has(f.name)
            )
              bad = true
            seen.add(f.name)
            return !bad
          },
        },
        cb,
      ),
    signal,
  )
  if (bad) throw Error('Unsafe or oversized archive.')
  return result
}
export const pack = (entries, signal) => job((cb) => zip(entries, { level: 9 }, cb), signal)
export async function bundle(files, signal, name = 'Siya.zip') {
  const entries = Object.create(null)
  for (const f of unique(files)) entries[f.name] = await bytes(f)
  const out = new File([await pack(entries, signal)], name, { type: 'application/zip' })
  const check = await unpack(out, signal)
  for (const [k, v] of Object.entries(entries))
    if (check[k]?.length !== v.length || v.some((b, i) => b !== check[k][i]))
      throw Error('Archive check failed.')
  return out
}
