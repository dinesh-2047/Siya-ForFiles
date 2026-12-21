import { PDFDocument } from 'pdf-lib'
import { writeFileSync, mkdirSync } from 'node:fs'
import sharp from 'sharp'
mkdirSync('tests/fixtures', { recursive: true })
const data = Buffer.alloc(1200 * 1400 * 3)
let seed = 42
for (let i = 0; i < data.length; i++) {
  seed = (seed * 16807) % 2147483647
  data[i] = seed % 256
}
const jpg = await sharp(data, { raw: { width: 1200, height: 1400, channels: 3 } })
  .jpeg({ quality: 92 })
  .toBuffer()
for (const [name, count] of [
  ['A', 1],
  ['B', 1],
  ['C', 1],
  ['scan', 1],
  ['book', 100],
]) {
  const doc = await PDFDocument.create()
  for (let i = 0; i < count; i++) {
    const page = doc.addPage([540, 720])
    if (name === 'scan') {
      const img = await doc.embedJpg(jpg)
      page.drawImage(img, { width: 520, height: 600 })
    }
    page.drawText(name + ' document ' + (i + 1), { x: 30, y: 645, size: 32 })
  }
  writeFileSync('tests/fixtures/' + name + '.pdf', await doc.save())
}
await sharp(
  Buffer.from(
    '<svg width="900" height="330" xmlns="http://www.w3.org/2000/svg"><rect width="900" height="330" fill="white"/><text x="40" y="170" font-family="sans-serif" font-size="75">LOCAL DOCUMENT</text></svg>',
  ),
)
  .png()
  .toFile('tests/fixtures/ocr.png')
writeFileSync('tests/fixtures/photo.jpg', jpg)
