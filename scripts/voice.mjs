import { execFileSync } from 'node:child_process'
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { unzipSync, gzipSync } from 'fflate'
const out = 'apps/web/public/runtime'
mkdirSync(out, { recursive: true })
const data = process.argv[2]
  ? readFileSync(process.argv[2])
  : execFileSync(
      'curl',
      ['-fsSL', 'https://alphacephei.com/vosk/models/vosk-model-small-en-us-0.15.zip'],
      { maxBuffer: 50e6 },
    )
if (
  createHash('sha256').update(data).digest('hex') !==
  '30f26242c4eb449f948e42cb302dd7a686cb29a3423a8367f99ff41780942498'
)
  throw Error('Unexpected Vosk archive')
// A deterministic ustar file makes local imports verifiable on every host.
const blocks = []
for (const [path, bytes] of Object.entries(unzipSync(data))) {
  const header = Buffer.alloc(512)
  header.write(path)
  const folder = path.endsWith('/')
  header.write(folder ? '0000755' : '0000644', 100)
  for (const at of [108, 116]) header.write('0000000', at)
  header.write(bytes.length.toString(8).padStart(11, '0'), 124)
  header.write('00000000000', 136)
  header.write('        ', 148)
  header.write(folder ? '5' : '0', 156)
  header.write('ustar\x0000', 257)
  header.write(
    header
      .reduce((a, b) => a + b, 0)
      .toString(8)
      .padStart(6, '0') + '\x00 ',
    148,
  )
  blocks.push(header, bytes, Buffer.alloc((512 - (bytes.length % 512)) % 512))
}
const tar = gzipSync(Buffer.concat([...blocks, Buffer.alloc(1024)]), { level: 6, mtime: 0 })
console.log(createHash('sha256').update(tar).digest('hex'))
writeFileSync(out + '/english.tar.gz', tar)
