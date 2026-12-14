import { test } from '@playwright/test'
import { newGame, openTab, playToGameOver, saveMove } from './helpers.js'

// Screenshots only, no pixel assertions: CI uploads them as an artifact so
// the layouts can be looked at on every project, in light and dark.
const NAMES = ['Ala', 'Ola', 'Ela']

for (const scheme of ['light', 'dark'] as const) {
  test.describe(scheme, () => {
    test.use({ colorScheme: scheme })

    test(`every tab and sheet in ${scheme}`, async ({ page }, info) => {
      const shot = (name: string) =>
        page.screenshot({
          path: `test-results/screens/${info.project.name}-${scheme}-${name}.png`,
        })

      await page.goto('/triominos/')
      await shot('setup')
      await newGame(page, NAMES, '200')
      await shot('game-empty')
      await saveMove(page, 15, { bonus: 'Potrójny', drawn: 1 })
      await saveMove(page, 'Brak ruchu', { drawn: 3 })
      await page.getByRole('button', { name: '9', exact: true }).click()
      await shot('game')

      for (const [tab, name] of [
        ['Ranking', 'rank'],
        ['Historia', 'history'],
        ['Ustawienia', 'settings'],
      ] as const) {
        await openTab(page, tab)
        await shot(name)
      }
      await openTab(page, 'Gra')

      await page.getByRole('button', { name: 'Koniec rundy' }).click()
      const end = page.getByRole('dialog', { name: /^Koniec rundy/ })
      await shot('end-round')
      await end.getByRole('button', { name: 'Ala', exact: true }).click()
      await shot('end-round-racks')
      await end.getByRole('button', { name: 'Anuluj' }).click()

      await page.getByRole('button', { name: 'Nowa gra', exact: true }).click()
      await shot('setup-open')
      await page
        .getByRole('dialog', { name: 'Nowa gra' })
        .getByRole('button', { name: 'Anuluj' })
        .click()

      await newGame(page, NAMES, '200')
      await playToGameOver(page, NAMES)
      await shot('game-over')
    })
  })
}
