import { expect, test } from '@playwright/test'
import {
  newGame,
  open,
  openTab,
  playToGameOver,
  saveMove,
  seed,
  tile,
  v1Fixture,
} from './helpers.js'

test('a full game: moves, bonus, draws, end round, game over, undo', async ({
  page,
}) => {
  await open(page)
  await newGame(page, ['Ala', 'Ola'], '200')
  await expect(tile(page, 'Ala')).toContainText('0')

  // 15 + 70 (triple hexagon) - 5 for one drawn tile.
  await saveMove(page, 15, { bonus: 'Potrójny', drawn: 1 })
  await expect(tile(page, 'Ala')).toHaveAttribute(
    'aria-label',
    /^Ala, 80(\D|$)/,
  )

  // No move after 3 draws: -15 - 10, shown with U+2212.
  await saveMove(page, 'Brak ruchu', { drawn: 3 })
  await expect(tile(page, 'Ola')).toHaveAttribute(
    'aria-label',
    /^Ola, −25(\D|$)/,
  )

  await page.getByRole('button', { name: 'Cofnij' }).click()
  await expect(tile(page, 'Ola')).toHaveAttribute('aria-label', /^Ola, 0(\D|$)/)
  await expect(page.getByRole('button', { name: 'Ola, 0' })).toBeVisible()

  await openTab(page, 'Historia')
  await expect(page.getByText(/Kamień \+15/)).toBeVisible()
  await openTab(page, 'Gra')

  // End the round, then play on to the limit.
  await page.getByRole('button', { name: 'Koniec rundy' }).click()
  const dialog = page.getByRole('dialog', { name: 'Koniec rundy 1' })
  await dialog.getByRole('button', { name: 'Ala', exact: true }).click()
  await dialog.getByRole('textbox', { name: 'Ola' }).fill('10')
  await dialog.getByRole('button', { name: 'Zapisz', exact: true }).click()
  await expect(dialog).toBeHidden()
  await expect(tile(page, 'Ala')).toHaveAttribute(
    'aria-label',
    /^Ala, 115(\D|$)/,
  )

  await saveMove(page, 15, { bonus: 'Potrójny' })
  await saveMove(page, 0)
  await page.getByRole('button', { name: 'Koniec rundy' }).click()
  const second = page.getByRole('dialog', { name: 'Koniec rundy 2' })
  await second.getByRole('button', { name: 'Ola', exact: true }).click()
  await second.getByRole('textbox', { name: 'Ala' }).fill('1')
  await second.getByRole('button', { name: 'Zapisz', exact: true }).click()
  await expect(page.getByText('Wygrywa Ala')).toBeVisible()
  await page.getByRole('button', { name: 'Anuluj' }).click()
  await expect(page.getByText('Wygrywa Ala')).toBeHidden()
})

test('the game-over sheet offers a new game', async ({ page }) => {
  await open(page)
  await newGame(page, ['Ala', 'Ola', 'Ela'], '200')
  await playToGameOver(page, ['Ala', 'Ola', 'Ela'])
  const over = page.getByRole('dialog', { name: 'Koniec gry' })
  await over.getByRole('button', { name: 'Nowa gra' }).click()
  await expect(page.getByRole('dialog', { name: 'Nowa gra' })).toBeVisible()
})

test('swipe left on the turn panel saves the move', async ({
  page,
  hasTouch,
}) => {
  test.skip(!hasTouch, 'touch projects only')
  await open(page)
  await newGame(page, ['Ala', 'Ola'])
  await page.getByRole('button', { name: '12', exact: true }).click()
  const cdp = await page.context().newCDPSession(page)
  const drag = async (dx: number, dy: number) => {
    // A vertical drag scrolls the page: put the heading at a clear spot of the
    // viewport (below the top bar, above the dock) before each drag.
    await page.evaluate(
      `window.scrollBy(0, document.querySelector('.turn-heading').getBoundingClientRect().top - 150)`,
    )
    const heading = await page.locator('.turn-heading').boundingBox()
    expect(heading).not.toBeNull()
    const x = heading!.x + heading!.width / 2
    const y = heading!.y + heading!.height / 2
    const point = (px: number, py: number) => [
      { x: Math.round(px), y: Math.round(py) },
    ]
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: point(x, y),
    })
    for (let i = 1; i <= 6; i++) {
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: point(x + (dx * i) / 6, y + (dy * i) / 6),
      })
    }
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchEnd',
      touchPoints: [],
    })
  }
  // A short or mostly vertical drag never saves.
  await drag(-40, 0)
  await drag(-100, 120)
  await expect(tile(page, 'Ala')).toHaveAttribute('aria-label', /^Ala, 0(\D|$)/)
  // A clear left swipe saves.
  await drag(-150, 10)
  await expect(tile(page, 'Ala')).toHaveAttribute(
    'aria-label',
    /^Ala, 12(\D|$)/,
  )
})

test('Enter saves on desktop', async ({ page, hasTouch }) => {
  test.skip(hasTouch, 'desktop only')
  await open(page)
  await newGame(page, ['Ala', 'Ola'])
  await page.getByRole('button', { name: '9', exact: true }).click()
  await page.evaluate('document.activeElement.blur()')
  await page.keyboard.press('Enter')
  await expect(tile(page, 'Ala')).toHaveAttribute('aria-label', /^Ala, 9(\D|$)/)
})

test('state survives a reload', async ({ page }) => {
  await open(page)
  await newGame(page, ['Ala', 'Ola'], '300')
  await saveMove(page, 11, { bonus: 'Most' })
  await expect(tile(page, 'Ala')).toHaveAttribute(
    'aria-label',
    /^Ala, 51(\D|$)/,
  )
  await page.reload()
  await expect(tile(page, 'Ala')).toHaveAttribute(
    'aria-label',
    /^Ala, 51(\D|$)/,
  )
  await expect(page.getByText('Gracze · gra do 300 pkt')).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('a v1 saved game is migrated and shown', async ({ page }) => {
  const v1 = v1Fixture('v1-after-round')
  await page.addInitScript((doc) => {
    localStorage.setItem('triominos-licznik-v1', doc)
  }, v1)
  await page.goto('/triominos/')
  await expect(tile(page, 'Ania')).toHaveAttribute(
    'aria-label',
    /^Ania, 164(\D|$)/,
  )
  await expect(tile(page, 'Bartek')).toHaveAttribute(
    'aria-label',
    /^Bartek, 9(\D|$)/,
  )
  await expect(tile(page, 'Celina')).toHaveAttribute(
    'aria-label',
    /^Celina, −25(\D|$)/,
  )
  await expect(page.getByText('Gracze · gra do 400 pkt')).toBeVisible()
})

test('a 3-player game shows ranking and records', async ({ page }) => {
  await page.addInitScript(
    (doc) => {
      localStorage.setItem('triominos/state', doc)
    },
    seed(['Ala', 'Ola', 'Ela']),
  )
  await page.goto('/triominos/')
  await saveMove(page, 14)
  await openTab(page, 'Ranking')
  await expect(page.getByText('Statystyki graczy')).toBeVisible()
  await openTab(page, 'Ustawienia')
  await expect(page.getByText('Zasady punktacji')).toBeVisible()
})

test.describe('dark mode', () => {
  test.use({ colorScheme: 'dark' })
  test('dark mode renders', async ({ page }) => {
    await page.goto('/triominos/')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    const bg = await page.evaluate(
      'getComputedStyle(document.body).backgroundColor',
    )
    expect(bg).toBe('rgb(11, 16, 34)')
  })
})

test.describe('with motion on', () => {
  test.use({ reducedMotion: 'no-preference' })

  test('undo right after two quick saves settles on the stored score', async ({
    page,
    hasTouch,
  }, info) => {
    test.skip(info.project.name !== 'desktop' || hasTouch, 'desktop only')
    await open(page)
    await newGame(page, ['Ala', 'Ola'])
    await saveMove(page, 15)
    await saveMove(page, 10)
    // Both counters are still counting; undo Ola's save at once.
    await page.getByRole('button', { name: 'Cofnij' }).click()
    const counter = (name: string) => tile(page, name).locator('.sc')
    await expect(tile(page, 'Ola')).toHaveAttribute(
      'aria-label',
      /^Ola, 0(\D|$)/,
    )
    // The visible text, not only the stored value, ends on the stored score.
    await expect(counter('Ola')).toHaveText('0')
    await expect(counter('Ala')).toHaveText('15')
    await expect(tile(page, 'Ala')).toHaveAttribute(
      'aria-label',
      /^Ala, 15(\D|$)/,
    )
  })
})
