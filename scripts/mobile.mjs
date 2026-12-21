import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
const platform = process.argv[2]
if (!['ios', 'android'].includes(platform)) throw Error('Choose ios or android.')
const cwd = 'apps/native'
if (!existsSync(cwd + '/gen/' + (platform === 'ios' ? 'apple' : platform))) {
  execFileSync(
    process.platform === 'win32' ? 'npm.cmd' : 'npm',
    ['run', 'native', '--', platform, 'init', '--ci'],
    { stdio: 'inherit', shell: process.platform === 'win32' },
  )
}
if (platform === 'android') {
  const path = cwd + '/gen/android/app/src/main/AndroidManifest.xml'
  let xml = readFileSync(path, 'utf8')
  for (const line of readFileSync(cwd + '/AndroidManifest.xml', 'utf8')
    .split('\n')
    .filter((l) => l.includes('<uses-'))) {
    if (!xml.includes(line.match(/android:name="([^"]+)"/)[1]))
      xml = xml.replace('</manifest>', line + '\n</manifest>')
  }
  writeFileSync(path, xml)
} else {
  const plist = cwd + '/gen/apple/siya_iOS/Info.plist'
  if (!existsSync(plist))
    throw Error(
      'Check the generated Apple target Info.plist and merge apps/native/Info.plist usage descriptions.',
    )
  for (const [name, text] of [
    ['NSCameraUsageDescription', 'Take a document photo.'],
    ['NSMicrophoneUsageDescription', 'Listen for optional offline commands.'],
    ['NSPhotoLibraryUsageDescription', 'Import selected photos.'],
  ]) {
    execFileSync('plutil', ['-replace', name, '-string', text, plist])
  }
}
