import { expect, test } from '@playwright/test'

test('shows the app title', async ({ page }) => {
  await page.goto('/triominos/')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Triominos')
})

test('loads the self-hosted font with Polish letters', async ({ page }) => {
  const external: string[] = []
  page.on('request', (r) => {
    if (/fonts\.(googleapis|gstatic)\.com/.test(r.url())) external.push(r.url())
  })
  await page.goto('/triominos/')
  await page.evaluate('document.fonts.ready')
  // Faces load lazily per unicode-range; the h1 only needs the latin file.
  await page.evaluate(
    `document.fonts.load('700 30px "Baloo 2"', 'ąćęłńóśźżĄĆĘŁŃÓŚŹŻ')`,
  )
  const loaded = await page.evaluate(
    `document.fonts.check('700 30px "Baloo 2"', 'ąćęłńóśźżĄĆĘŁŃÓŚŹŻ')`,
  )
  expect(loaded).toBe(true)
  expect(external).toEqual([])
})
