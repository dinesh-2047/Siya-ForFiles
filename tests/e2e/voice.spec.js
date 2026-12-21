import { test, expect } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'
import fs from 'node:fs'
const wav = resolve('tests/fixtures/wake.wav')
test.skip(
  !fs.existsSync('apps/web/public/runtime/english.tar.gz'),
  'Run npm run voice to include the verified model',
)
test.beforeAll(() =>
  execFileSync('ffmpeg', [
    '-loglevel',
    'error',
    '-f',
    'lavfi',
    '-i',
    'flite=text=hey see ya:voice=slt',
    '-af',
    'adelay=1300:all=1,apad=pad_dur=35',
    '-ar',
    '48000',
    '-y',
    wav,
  ]),
)
test('Vosk partial recognition opens the empty notch and survives silence', async ({
  playwright,
  baseURL,
}) => {
  test.setTimeout(95000)
  const b = await playwright.chromium.launch({
    executablePath: fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined,
    args: [
      '--use-fake-device-for-media-stream',
      '--use-fake-ui-for-media-stream',
      '--use-file-for-fake-audio-capture=' + wav + '%noloop',
    ],
  })
  try {
    const p = await b.newPage()
    p.on('pageerror', (e) => console.error(e.message))
    await p.goto(baseURL, { waitUntil: 'networkidle' })
    await p.getByRole('button', { name: 'Voice setup' }).click()
    await p.getByText(/Install offline English/).click()
    const start = p.getByRole('button', { name: 'Enable Hey Siya' })
    await expect(start).toBeEnabled({ timeout: 20000 })
    if (process.env.OFFLINE) {
      await p.evaluate(() => navigator.serviceWorker.ready.then(() => true))
      await p.context().setOffline(true)
    }
    const now = Date.now()
    await start.click()
    await expect(p.locator('dialog')).not.toBeVisible({ timeout: 30000 })
    const panel = p.locator('.panel')
    await expect(panel).toBeVisible({ timeout: 30000 })
    console.log(
      'Install complete to visible notch, including initial model load and audio pre-roll (ms)',
      Date.now() - now,
    )
    for (const name of [
      'Merge PDF',
      'Compress',
      'Split',
      'Convert',
      'Sign',
      'More',
      'Lock',
      'Collapse',
    ])
      await expect(panel.getByRole('button', { name, exact: true })).toBeVisible()
    await expect(panel.getByText('Listening for a command', { exact: true })).toBeVisible()
    await p.waitForTimeout(10000)
    await expect(panel.getByText('Listening for Hey Siya', { exact: true })).toBeVisible()
    await panel.getByRole('button', { name: 'Compress', exact: true }).click()
    await expect(panel.getByLabel('Maximum size', { exact: true })).toBeVisible()
    await panel.getByRole('button', { name: 'Stop microphone' }).click()
  } finally {
    await b.close()
  }
})
test('unrelated speech, wake in a locked tray, then spoken command', async ({
  playwright,
  baseURL,
}) => {
  test.setTimeout(95000)
  const path = resolve('tests/fixtures/command.wav')
  execFileSync('ffmpeg', [
    '-loglevel',
    'error',
    '-f',
    'lavfi',
    '-i',
    'flite=text=hello friend:voice=slt,adelay=700:all=1[a];flite=text=hey see ya:voice=slt,adelay=4400:all=1[b];flite=text=open studio:voice=slt,adelay=6800:all=1[c];[a][b][c]amix=inputs=3:normalize=0,apad=pad_dur=15',
    '-ar',
    '48000',
    '-y',
    path,
  ])
  const b = await playwright.chromium.launch({
    executablePath: fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined,
    args: [
      '--use-fake-device-for-media-stream',
      '--use-fake-ui-for-media-stream',
      '--use-file-for-fake-audio-capture=' + path + '%noloop',
    ],
  })
  try {
    const p = await b.newPage()
    await p.goto(baseURL, { waitUntil: 'networkidle' })
    await p.locator('#files').setInputFiles('tests/fixtures/A.pdf')
    const panel = p.locator('.panel')
    for (const name of ['Lock', 'Compress'])
      await panel.getByRole('button', { name, exact: true }).first().click()
    await panel.getByLabel('Maximum size', { exact: true }).fill('200')
    await panel.getByRole('button', { name: 'Collapse' }).click()
    await p.getByRole('button', { name: 'Voice setup' }).click()
    await p.getByText(/Install offline English/).click()
    const start = p.getByRole('button', { name: 'Enable Hey Siya' })
    await expect(start).toBeEnabled({ timeout: 25000 })
    if (process.env.OFFLINE) {
      await p.evaluate(() => navigator.serviceWorker.ready.then(() => true))
      await p.context().setOffline(true)
    }
    await start.click()
    await expect(p.locator('dialog')).not.toBeVisible({ timeout: 30000 })
    const when = Date.now()
    await p.waitForTimeout(3300)
    await expect(panel).toHaveCount(0)
    await expect(panel).toBeVisible()
    console.log('Wake onset to visible panel (synthetic input, ms)', Date.now() - when - 4400)
    await expect(panel.getByLabel('Maximum size', { exact: true })).toHaveValue('200')
    await expect(panel.getByRole('button', { name: 'Unlock' })).toBeVisible()
    await expect(p.locator('.studio')).toBeVisible({ timeout: 11500 })
    await expect(p.locator('.item')).toHaveCount(1)
  } finally {
    await b.close()
  }
})
