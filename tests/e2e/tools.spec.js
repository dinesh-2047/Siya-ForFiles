import { test, expect } from '@playwright/test'
const btn = (p, name) => p.getByRole('button', { name, exact: true }).first()
const click = (p, name) => btn(p, name).click()
const files = (p, ...names) =>
  p.locator('#files').setInputFiles(names.map((n) => 'tests/fixtures/' + n))
test.beforeEach(async ({ page: p }) => {
  p.on('pageerror', (e) => console.error(e.message))
  await p.goto('/', { waitUntil: 'networkidle' })
})
test('shortcut respects releases, repeats, input and intervals', async ({ page: p }) => {
  const panel = p.locator('.panel')
  await p.keyboard.down('Space')
  await p.keyboard.down('Space')
  await p.keyboard.up('Space')
  await expect(panel).toHaveCount(0)
  await p.keyboard.press('Space')
  await p.waitForTimeout(600)
  await p.keyboard.press('Space')
  await expect(panel).toHaveCount(0)
  await p.keyboard.press('A')
  await p.keyboard.press('Space')
  await expect(panel).toHaveCount(0)
  await btn(p, 'Add files').focus()
  await p.keyboard.press('Space')
  await p.keyboard.press('Space')
  await expect(panel).toHaveCount(0)
  await click(p, 'Expand Siya')
  const c = p.getByLabel('Local command')
  await c.fill('A')
  await c.press('Space')
  await c.press('Space')
  await expect(c).toHaveValue('A  ')
  await expect(panel).toBeVisible()
})
test('real scan is smaller, tiny limit fails and settings invalidate results', async ({
  page: p,
}) => {
  await files(p, 'scan.pdf')
  const panel = p.locator('.panel')
  await click(panel, 'Compress')
  await panel.getByLabel('Maximum size', { exact: true }).fill('500')
  await click(panel, 'Preview')
  await expect(panel.getByText(/Preview ready/)).toBeVisible()
  console.log('JPEG PDF', await panel.locator('.output').innerText())
  await panel.getByLabel('Maximum size', { exact: true }).fill('1')
  await expect(panel.locator('.result')).toHaveCount(0)
  await click(panel, 'Preview')
  await expect(panel.getByText(/Target not reached/)).toBeVisible()
})
test('parked preview does not leak into another task', async ({ page: p }) => {
  await files(p, 'scan.pdf')
  const panel = p.locator('.panel')
  await click(panel, 'Compress')
  await click(panel, 'Preview')
  await click(panel, 'Sessions')
  await click(p, 'Park tray & start another')
  await files(p, 'B.pdf')
  await expect(panel.locator('.result')).toHaveCount(0)
  await click(panel, 'Sessions')
  await p
    .locator('dialog button')
    .filter({ hasText: /Task \d/ })
    .click()
  await expect(panel.getByText(/Preview ready/)).toBeVisible()
})
test('100 pages and size based split failure', async ({ page: p }) => {
  await files(p, 'book.pdf')
  const panel = p.locator('.panel')
  await click(panel, 'Split')
  await panel.getByLabel('Page ranges').fill('1-2,3-end')
  await click(panel, 'Preview')
  await expect(panel.getByText(/98 pages/)).toBeVisible()
  await panel.getByLabel('Split by').selectOption('Maximum size')
  await panel.getByLabel('Maximum size', { exact: true }).fill('0.1')
  await click(panel, 'Preview')
  await expect(panel.getByText(/alone exceeds/)).toBeVisible()
})
test('missing items cannot verify a pack', async ({ page: p }) => {
  await click(p, 'Application Pack')
  await files(p, 'A.pdf')
  await click(p, 'Prepare all')
  await expect(p.locator('.result').getByText(/Marksheets · Missing/)).toBeVisible()
  await expect(p.locator('.result .verified')).toHaveCount(0)
})
test('offline shell, local OCR, signing, merge and exports', async ({ page: p }) => {
  test.skip(!process.env.OFFLINE, 'Requires production service worker')
  const requests = []
  p.on('request', (r) => {
    if (/^https?:/.test(r.url())) requests.push(r.url())
  })
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true))
  await p.context().setOffline(true)
  await p.reload({ waitUntil: 'networkidle' })
  await files(p, 'ocr.png')
  const panel = p.locator('.panel')
  await click(panel, 'More')
  await click(panel, 'OCR')
  await click(panel, 'Preview')
  await expect(panel.getByLabel('Recognized text')).toHaveValue(/LOCAL DOCUMENT/i, {
    timeout: 30000,
  })
  await click(panel, 'Sign')
  await panel.getByRole('combobox', { name: 'Mark', exact: true }).selectOption('Date')
  await click(panel, 'Preview')
  await expect(panel.getByText(/Preview ready/)).toBeVisible()
  await files(p, 'A.pdf')
  await click(panel, 'Merge PDF')
  await panel.locator('.run .primary').click()
  await expect(panel.getByText(/2 pages/)).toBeVisible()
  const download = p.waitForEvent('download')
  await click(panel, 'Save a copy')
  expect((await download).suggestedFilename()).toMatch(/pdf$/)
  expect(requests.filter((url) => !url.startsWith(p.url()) || /ocr\.png|A\.pdf/.test(url))).toEqual(
    [],
  )
})
test('320px and desktop quick surfaces keep the six buttons and lock reachable', async ({
  page: p,
}) => {
  for (const [width, height] of [
    [320, 640],
    [390, 844],
    [768, 1024],
    [1440, 960],
    [844, 390],
  ]) {
    await p.setViewportSize({ width, height })
    await click(p, 'Expand Siya')
    const panel = p.locator('.panel')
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
      await expect(btn(panel, name)).toBeInViewport()
    expect(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await click(panel, 'Collapse')
  }
})
test('voice off by default, denied mic and wrong model have working fallbacks', async ({
  page: p,
}) => {
  await p.evaluate(() => {
    window.micRequests = 0
    navigator.mediaDevices.getUserMedia = () => {
      window.micRequests++
      return Promise.reject(new DOMException('Permission denied', 'NotAllowedError'))
    }
  })
  await files(p, 'A.pdf')
  await expect(p.locator('.panel')).toBeVisible()
  expect(await p.evaluate(() => window.micRequests)).toBe(0)
  await click(p.locator('.panel'), 'Voice setup')
  await p.locator('dialog input[type=file]').setInputFiles('tests/fixtures/A.pdf')
  await expect(p.getByText(/Unrecognized pack/)).toBeVisible()
  await p.getByText(/Test microphone/).click()
  await expect(p.locator('dialog').getByText(/Microphone permission denied/)).toBeVisible()
  await click(p, 'Dismiss')
  await click(p.locator('.panel'), 'Compress')
  await expect(p.getByLabel('Size slider')).toBeVisible()
})
test('rotate, watermark, image conversion, rename and damaged PDF rejection', async ({
  page: p,
}) => {
  await files(p, 'A.pdf')
  const panel = p.locator('.panel')
  for (const name of ['Rotate', 'Watermark', 'Convert', 'Rename']) {
    if (name !== 'Convert') await click(panel, 'More')
    await click(panel, name)
    if (name === 'Convert')
      await panel.getByRole('combobox', { name: 'Output format' }).selectOption('PNG')
    await click(panel, 'Preview')
    await expect(panel.getByText(/Preview ready/)).toBeVisible()
    if (name === 'Convert') await expect(panel.locator('.output')).toContainText('.png')
    if (name === 'Rename') await expect(panel.locator('.output')).toContainText('Siya_01_A.pdf')
  }
  await p
    .locator('#files')
    .setInputFiles({
      name: 'broken.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('%PDF-1.7\ninvalid'),
    })
  await click(panel, 'Merge PDF')
  await click(panel, 'Preview')
  await expect(panel.getByRole('alert')).toBeVisible()
  await expect(panel.locator('.result')).toHaveCount(0)
})
