/** Capture file entries while the drop event is live, then traverse folders in order. */
export async function dropped(transfer) {
  const files = Array.from(transfer.files)
  const roots = Array.from(transfer.items || [], (item) => item.webkitGetAsEntry?.()).filter(
    Boolean,
  )
  if (!roots.some((r) => r.isDirectory)) return files
  const all = []
  let count = 0
  async function visit(entry, depth) {
    if (++count > 500 || depth > 12 || all.length >= 100)
      throw Error('Choose up to 100 files from smaller folders.')
    if (entry.isFile) all.push(await new Promise((ok, no) => entry.file(ok, no)))
    else if (entry.isDirectory) {
      const reader = entry.createReader()
      while (true) {
        const batch = await new Promise((ok, no) => reader.readEntries(ok, no))
        if (!batch.length) break
        for (const child of batch) await visit(child, depth + 1)
      }
    }
  }
  for (const root of roots) await visit(root, 0)
  return all
}
