import { mkdirSync, cpSync } from 'node:fs'
import sharp from 'sharp'
const dir = 'apps/web/public/',
  out = dir + 'runtime/'
mkdirSync(out, { recursive: true })
for (const folder of ['cmaps', 'standard_fonts', 'wasm'])
  cpSync('node_modules/pdfjs-dist/' + folder, out + folder, { recursive: true })
for (const file of [
  'pdfjs-dist/build/pdf.worker.min.mjs',
  'tesseract.js/dist/worker.min.js',
  'tesseract.js-core/tesseract-core-lstm.wasm.js',
  'vosk-browser/dist/vosk.js',
  ...['eng', 'hin'].map(
    (lang) => '@tesseract.js-data/' + lang + '/4.0.0_best_int/' + lang + '.traineddata.gz',
  ),
])
  cpSync('node_modules/' + file, out + file.split('/').pop())
for (const size of [32, 192, 512]) {
  const inset = Math.floor(size * 0.18)
  await sharp({ create: { width: size, height: size, channels: 4, background: '#18161d' } })
    .composite([
      {
        input: await sharp(dir + 'siya.svg', { density: 1400 })
          .resize(size - 2 * inset)
          .png()
          .toBuffer(),
      },
    ])
    .png()
    .toFile(dir + size + '.png')
}
// Ship license texts with the offline distribution as well as the source inventory.
const { readFileSync, existsSync, writeFileSync } = await import('node:fs')
const manifest = JSON.parse(readFileSync('package-lock.json', 'utf8'))
let notices =
  'Siya — bundled JavaScript and local assets\nVosk browser, Vosk small US English 0.15 and Tesseract trained data use Apache-2.0.\n'
for (const [path, pkg] of Object.entries(manifest.packages)) {
  if (!path || pkg.dev || pkg.optional || !existsSync(path)) continue
  notices += '\n\n' + path + ' ' + pkg.version + ' ' + (pkg.license || 'see package') + '\n'
  for (const suffix of [
    'LICENSE',
    'LICENSE.md',
    'LICENSE.txt',
    'license',
    'license.md',
    'NOTICE',
  ]) {
    const file = path + '/' + suffix
    if (existsSync(file)) notices += readFileSync(file, 'utf8') + '\n'
  }
}
writeFileSync(out + 'NOTICE.txt', notices)
