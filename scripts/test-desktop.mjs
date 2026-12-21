import { _electron as electron, expect } from '@playwright/test'
import { mkdtemp, readFile } from 'node:fs/promises'
import path from 'node:path'
import { PDFDocument } from 'pdf-lib'
const home = path.resolve(await mkdtemp('build/test-'))
const dest = home + '/joined.pdf'
const app = await electron.launch({
  executablePath: path.resolve('release/Siya-linux-x64/siya'),
  args: [
    '--no-sandbox',
    '--disable-gpu',
    '--use-fake-device-for-media-stream',
    '--use-fake-ui-for-media-stream',
    '--use-file-for-fake-audio-capture=' + path.resolve('tests/fixtures/wake.wav') + '%noloop',
    '--user-data-dir=' + home,
  ],
  env: { ...process.env, HOME: home, XDG_CONFIG_HOME: home },
  timeout: 15000,
})
try {
  const page = await app.firstWindow()
  page.setDefaultTimeout(9000)
  page.on('pageerror', (e) => console.error(e.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') console.log(msg.text().slice(0, 250))
  })
  page.on('requestfailed', (r) => console.log(r.url(), r.failure()))
  await page.context().setOffline(true)
  await page.reload()
  const click = (name) => page.getByRole('button', { name, exact: true }).first().click()
  await expect(page.locator('.desktop .wheel')).toBeVisible()
  await page.screenshot({ path: home + '/orbit.png', omitBackground: true })
  console.log('Orbit loaded offline', home)
  await click('Lock')
  await click('Merge PDF')
  await page
    .locator('#files')
    .setInputFiles(['A', 'B', 'C'].map((name) => 'tests/fixtures/' + name + '.pdf'))
  await expect(page.locator('.item')).toHaveCount(3)
  await expect(page.locator('.nucleus small')).toContainText('3 pages')
  await page.screenshot({ path: home + '/files.png', omitBackground: true })
  await page.locator('.run .primary').click()
  await expect(page.getByText(/Ready to save/)).toBeVisible({ timeout: 15000 })
  await click('Expand')
  await expect(page.getByRole('button', { name: 'Unlock' })).toBeVisible()
  await app.evaluate(({ dialog }, filePath) => {
    dialog.showSaveDialog = async () => ({ canceled: false, filePath })
  }, dest)
  await click('Save a copy')
  await expect(page.getByText('Show in folder')).toBeVisible()
  const pdf = await PDFDocument.load(await readFile(dest))
  expect(pdf.getPageCount()).toBe(3)
  console.log('Saved and reopened three pages offline')
  await click('Notch')
  await click('Voice setup')
  await page.getByText(/Install offline English/).click()
  await page.getByRole('button', { name: 'Enable Hey Siya' }).click()
  await expect(page.getByText('Listening for a command', { exact: true })).toBeVisible({
    timeout: 30000,
  })
  await click('Stop microphone')
  console.log('Offline desktop wake passed')
} finally {
  await app.close()
}
