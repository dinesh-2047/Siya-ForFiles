import { cpSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import sharp from 'sharp'
const root = 'build/Siya-iOS/'
const dir = root + 'Assets.xcassets/'
const icon = dir + 'AppIcon.appiconset/'
mkdirSync(icon, { recursive: true })
const info = { author: 'xcode', version: 1 }
const images = [{ filename: 'AppIcon.png', idiom: 'universal', platform: 'ios', size: '1024x1024' }]
await sharp('apps/native/icons/ios/AppIcon-512@2x.png')
  .flatten({ background: '#18161d' })
  .png()
  .toFile(icon + 'AppIcon.png')
writeFileSync(dir + 'Contents.json', JSON.stringify({ info }))
writeFileSync(icon + 'Contents.json', JSON.stringify({ images, info }))
cpSync('apps/ios', root, { recursive: true })
cpSync('apps/web/out', root + 'web', { recursive: true })
const index = root + 'web/index.html'
// Allow the packaged document client to load its local workers and assets only.
const csp =
  "default-src 'self' siya:; connect-src 'self' siya: blob:; img-src 'self' siya: blob: data:; script-src 'self' siya: 'unsafe-inline' 'wasm-unsafe-eval' blob:; worker-src 'self' siya: blob:; style-src 'self' siya: 'unsafe-inline'; object-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'"
writeFileSync(
  index,
  readFileSync(index, 'utf8').replace(
    '<head>',
    `<head><meta http-equiv="Content-Security-Policy" content="${csp}">`,
  ),
)
console.log('Open ' + root + 'Siya.xcodeproj in Xcode')
