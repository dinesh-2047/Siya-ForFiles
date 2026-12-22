import { test, expect } from '@playwright/test'
import { binaries, platforms, iosProject } from '../../apps/site/releases.mjs'
test('The public site only contains docs and downloads', async ({ page }) => {
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('requestfailed', (r) => errors.push(r.url()))
  await page.goto('/')
  await expect(page.getByRole('heading', { name: /Your files/ })).toBeVisible()
  await expect(page.locator('.cards article')).toHaveCount(4)
  for (const p of platforms)
    for (const [, file] of p.packages) {
      await expect(page.locator('.cards a[href="' + binaries + file + '"]')).toHaveCount(1)
    }
  await expect(page.locator('.project-link')).toHaveAttribute('href', iosProject)
  await page.getByRole('link', { name: 'Read docs' }).click()
  await expect(page.getByRole('heading', { name: 'Documentation' })).toBeVisible()
  await expect(page.locator('#install a[href="' + iosProject + '"]')).toBeVisible()
  await page.locator('aside [href="#merge"]').click()
  await expect(page).toHaveURL(/#merge$/)
  await page.getByRole('link', { name: 'Back to downloads' }).click()
  await expect(page).toHaveURL(/#downloads$/)
  await page.locator('summary').first().click()
  await expect(page.locator('details[open] p')).toBeVisible()
  await expect(page.locator('input,canvas,form,link[rel=manifest]')).toHaveCount(0)
  expect(
    await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length),
  ).toBe(0)
  expect(errors).toEqual([])
  for (const path of [
    '/runtime/english.tar.gz',
    '/runtime/pdf.worker.min.mjs',
    '/site.webmanifest',
    '/mic.js',
    '/app',
    '/studio',
  ]) {
    expect(
      await page.evaluate(async (p) => (await fetch(p, { method: 'HEAD' })).status, path),
    ).toBe(404)
  }
})
for (const [ua, os, width] of [
  ['Windows NT 10.0; Win64; x64', 'windows', 1440],
  ['Macintosh; Intel Mac OS X 13_0', 'apple', 1100],
  ['X11; Linux x86_64', 'linux', 860],
  ['Linux; Android 13', 'android', 390],
  ['iPhone; CPU iPhone OS 17', 'ios', 320],
]) {
  test(os + ' gets the right package or signing information', async ({ browser, baseURL }) => {
    const page = await browser.newPage({
      baseURL,
      userAgent: 'Mozilla/5.0 (' + ua + ') AppleWebKit/537.36',
      viewport: { width, height: 840 },
    })
    await page.goto('/')
    const cta = page.locator('#main-download')
    const popup = page.locator('#systems')
    if (os === 'ios') await expect(cta).toHaveAttribute('href', '/docs#ios')
    else if (os === 'apple') {
      await cta.click()
      await expect(popup).toBeVisible()
      await expect(popup.locator('[data-os=apple]')).toHaveCount(2)
      await page.keyboard.press('Escape')
    } else
      await expect(cta).toHaveAttribute(
        'href',
        binaries + platforms.find((p) => p.id === os).packages[0][1],
      )
    await page.locator('#switch').click()
    await expect(popup.locator('a[data-os]')).toHaveCount(5)
    await expect(popup.locator('[href="/docs#ios"]')).toBeVisible()
    await expect(popup).toBeVisible()
    expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(width)
    await page.keyboard.press('Escape')
    await expect(popup).toBeHidden()
    if (width < 780) await page.locator('.menu').click()
    await page.getByRole('link', { name: 'Documentation', exact: true }).click()
    await expect(page.locator('#install')).toBeVisible()
    await page.waitForLoadState('load')
    await page.evaluate(() => document.fonts.ready)
    expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(width)
    await page.close()
  })
}
