import { packager } from '@electron/packager'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { rmSync, cpSync, existsSync, mkdirSync, mkdtempSync } from 'node:fs'
const [platform = process.platform, arch = process.arch] = process.argv.slice(2)
if (!existsSync('apps/web/out/index.html')) throw Error('Run npm run build:app first.')
mkdirSync('build', { recursive: true })
if (platform === 'win32') {
  execFileSync(
    process.env.MINGW_CC || (process.platform === 'win32' ? 'gcc' : 'x86_64-w64-mingw32-gcc'),
    ['-Os', '-s', 'apps/desktop/gesture.c', '-o', 'build/siya-gesture.exe', '-luser32'],
  )
}
const src = mkdtempSync('build/desktop-')
try {
  cpSync('apps/desktop', src, { recursive: true })
  cpSync('apps/web/out', src + '/web', { recursive: true })
  await packager({
    dir: src,
    platform,
    arch,
    out: 'release',
    overwrite: true,
    electronVersion: '45.8.2',
    electronZipDir: process.env.ELECTRON_ZIP_DIR,
    prune: false,
    extraResource: platform === 'win32' ? [path.resolve('build/siya-gesture.exe')] : undefined,
    extendInfo: {
      NSMicrophoneUsageDescription: 'Use the microphone for optional offline voice commands.',
    },
    asar: true,
    appBundleId: 'app.siya.forfiles',
    appVersion: '0.2.0',
    appCategoryType: 'public.app-category.productivity',
    icon: path.resolve('apps/native/icons/icon'),
    name: 'Siya',
    appCopyright: 'Siya contributors',
    executableName: platform === 'linux' ? 'siya' : 'Siya',
  })
} finally {
  rmSync(src, { recursive: true, force: true })
}
