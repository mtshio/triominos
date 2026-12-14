import { expect, test } from '@playwright/test'

/** A saved 3-player game (storage v2): the setup sheet is not needed. */
const SEED = JSON.stringify({
  version: 2,
  app: {
    game: {
      players: [
        { id: 'p1', name: 'Ala' },
        { id: 'p2', name: 'Ola' },
        { id: 'p3', name: 'Ela' },
      ],
      currentPlayerId: 'p1',
      limit: 400,
      round: 1,
      history: [],
      draft: { tileSum: null, bonus: 0, drawn: 0 },
      limitReachedThisRound: false,
    },
    ui: {
      tab: 'game',
      sheet: null,
      setup: {
        count: 3,
        names: ['Ala', 'Ola', 'Ela', ''],
        limit: 400,
        starter: 0,
      },
      endRound: null,
    },
  },
  past: [],
})

test('the game tab fits a 360 px phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.addInitScript((doc) => {
    localStorage.setItem('triominos/state', doc)
  }, SEED)
  await page.goto('/triominos/')
  const save = page.getByRole('button', { name: 'Zapisz ruch' })
  await expect(save).toBeVisible()
  const widths = await page.evaluate(`({
    scroll: document.documentElement.scrollWidth,
    client: document.documentElement.clientWidth,
  })`)
  const { scroll, client } = widths as { scroll: number; client: number }
  expect(scroll).toBeLessThanOrEqual(client)
  // No option label is clipped (the bonus control wraps instead).
  const clipped = await page.evaluate(
    `[...document.querySelectorAll('.kit-seg-opt, .sum')].filter(
      (e) => e.scrollWidth > e.clientWidth,
    ).length`,
  )
  expect(clipped).toBe(0)
  const box = await save.boundingBox()
  expect(box).not.toBeNull()
  expect(box!.x).toBeGreaterThanOrEqual(0)
  expect(box!.x + box!.width).toBeLessThanOrEqual(360)
  expect(box!.y + box!.height).toBeLessThanOrEqual(740)
})
