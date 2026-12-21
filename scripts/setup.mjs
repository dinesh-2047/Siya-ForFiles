import { existsSync } from 'node:fs'
if (!existsSync('apps/web/public/runtime/english.tar.gz') && process.env.SIYA_NO_VOICE !== '1') {
  console.log('Preparing the optional local speech model (40 MB). Set SIYA_NO_VOICE=1 to omit it.')
  await import('./voice.mjs')
}
await import('./assets.mjs')
