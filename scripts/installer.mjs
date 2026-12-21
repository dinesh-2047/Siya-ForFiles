import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
const lines = []
function entries(folder) {
  for (const entry of fs.readdirSync(path.join('release/Siya-win32-x64', folder), {
    withFileTypes: true,
  })) {
    const name = path.join(folder, entry.name)
    if (entry.isDirectory()) entries(name)
    lines.push(
      (entry.isDirectory() ? 'RMDir' : 'Delete') +
        ' "$INSTDIR\\' +
        name.replaceAll('/', '\\') +
        '"',
    )
  }
}
entries('')
fs.writeFileSync('build/uninstall.nsh', lines.join('\n') + '\n')
execFileSync(process.env.MAKENSIS || 'makensis', ['scripts/installer.nsi'], {
  stdio: 'inherit',
})
