import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
const get = (p, name) => p.getByRole('button', { name, exact: true }).first()
const button = (p, name) => get(p, name).click()
async function drop(p, name) {
  const b64 = readFileSync('tests/fixtures/' + name + '.pdf').toString('base64')
  await p.evaluate(
    ({ name, b64 }) => {
      const dt = new DataTransfer()
      dt.items.add(
        new File([Uint8Array.from(atob(b64), (x) => x.charCodeAt(0))], name + '.pdf', {
          type: 'application/pdf',
        }),
      )
      window.dispatchEvent(new DragEvent('drop', { dataTransfer: dt }))
    },
    { b64, name },
  )
}
const dbl = async (p) => {
  await p.keyboard.press('Space')
  await p.waitForTimeout(240)
  await p.keyboard.press('Space')
}
test.beforeEach(async ({ page }) => {
  page.on('pageerror', (e) => console.error(e.message.slice(0, 300)))
  await page.goto('/')
  await page.waitForLoadState('networkidle')
})
for (const surface of ['orbit', 'notch'])
  for (const locked of [true, false])
    test(surface + ' merge ' + (locked ? 'locked' : 'unlocked'), async ({ page: p }) => {
      if (surface === 'orbit') {
        await p.keyboard.down('Control')
        await p.mouse.click(40, 85, { button: 'middle' })
        await p.keyboard.up('Control')
      } else await dbl(p)
      const panel = p.locator('.panel')
      if (locked) await button(panel, 'Lock')
      await button(panel, 'Merge PDF')
      await drop(p, 'A')
      await expect(panel.getByText('1 file · Add another')).toBeVisible()
      const chooser = p.waitForEvent('filechooser')
      await panel.locator('.add').click()
      await (await chooser).setFiles([])
      await drop(p, 'B')
      if (surface === 'notch') await button(panel, 'Orbit')
      await drop(p, 'C')
      await button(panel, 'Move file 3 earlier')
      await button(panel, 'Move file 2 earlier')
      await button(panel, 'Notch')
      if (locked) await expect(get(panel, 'Unlock')).toBeVisible()
      await panel.getByText('Fit to size', { exact: true }).click()
      const amount = panel.getByLabel('Maximum size', { exact: true })
      await amount.fill('500')
      await panel.getByLabel('Size slider').fill('450000')
      await expect(amount).toHaveValue('450')
      await amount.fill('500')
      await button(panel, 'Preview')
      await button(panel, 'Studio')
      await expect(p.getByText(/Preview ready/)).toBeVisible()
      await button(p, 'Notch')
      await button(panel, 'Merge & fit')
      await expect(panel.getByText(/3 pages/)).toBeVisible()
      const dl = p.waitForEvent('download')
      await button(panel, 'Save a copy')
      const data = readFileSync(await (await dl).path())
      expect(data.length).toBeLessThanOrEqual(500000)
      const js = await import('pdfjs-dist/legacy/build/pdf.mjs')
      const doc = await js.getDocument({ data: new Uint8Array(data), verbosity: 0 }).promise
      expect(doc.numPages).toBe(3)
      for (const [i, name] of ['C', 'A', 'B'].entries()) {
        const text = await (await doc.getPage(i + 1)).getTextContent()
        expect(text.items[0].str).toContain(name + ' document')
      }
      await doc.destroy()
    })
test('sample and scoped command', async ({ page: p }) => {
  await button(p, 'Try a sample')
  await expect(p.locator('.item')).toHaveCount(1)
  const input = p.getByLabel('Local command')
  await input.fill('make it 200')
  await input.press('Enter')
  await expect(p.getByText('200 KB or 200 MB?', { exact: false }).first()).toBeVisible()
  await input.fill('make it under 200 KB')
  await input.press('Enter')
  await expect(p.getByText(/Preview ready/)).toBeVisible()
})
