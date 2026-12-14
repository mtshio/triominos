import { expect, test } from '@playwright/test'

test('shows the app title', async ({ page }) => {
  await page.goto('/triominos/')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Triominos')
})
