import { expect, test } from '@playwright/test'
import { newGame, pageOverflow, saveMove, seed } from './helpers.js'

const SEED = seed(['Ala', 'Ola', 'Ela'])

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

test('the setup sheet fits a 360 px phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.goto('/triominos/')
  const dialog = page.getByRole('dialog', { name: 'Nowa gra' })
  await expect(dialog).toBeVisible()
  await page.getByRole('radio', { name: /^4\s*po/ }).click()
  const m = (await page.evaluate(`({
    scroll: document.querySelector('.kit-sheet').scrollWidth,
    client: document.querySelector('.kit-sheet').clientWidth,
    page: document.documentElement.scrollWidth,
    small: [...document.querySelectorAll('.kit-sheet button, .kit-sheet input')]
      .filter((e) => e.getBoundingClientRect().height < 44).length,
  })`)) as { scroll: number; client: number; page: number; small: number }
  expect(m.scroll).toBeLessThanOrEqual(m.client)
  expect(m.page).toBeLessThanOrEqual(360)
  expect(m.small).toBe(0)
})

test('the end-round sheet fits a 360 px phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.addInitScript((doc) => {
    localStorage.setItem('triominos/state', doc)
  }, SEED)
  await page.goto('/triominos/')
  await page.getByRole('button', { name: 'Koniec rundy' }).click()
  const dialog = page.getByRole('dialog', { name: 'Koniec rundy 1' })
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: /Blokada/ }).click()
  await expect(dialog.getByRole('textbox')).toHaveCount(3)
  const m = (await page.evaluate(`({
    scroll: document.querySelector('.kit-sheet').scrollWidth,
    client: document.querySelector('.kit-sheet').clientWidth,
    page: document.documentElement.scrollWidth,
    small: [...document.querySelectorAll('.kit-sheet button, .kit-sheet input')]
      .filter((e) => e.getBoundingClientRect().height < 44).length,
  })`)) as { scroll: number; client: number; page: number; small: number }
  expect(m.scroll).toBeLessThanOrEqual(m.client)
  expect(m.page).toBeLessThanOrEqual(360)
  expect(m.small).toBe(0)
})

/** A played game with long-ish names, opened on the given tab. */
function playedSeed(tab: string): string {
  const move = (
    playerId: string,
    tileSum: number,
    bonus: 0 | 40,
    drawn = 0,
  ) => ({
    kind: 'move',
    round: 1,
    playerId,
    turn: { placement: { kind: 'tile', tileSum, bonus }, drawn },
    points: tileSum + bonus - 5 * drawn,
  })
  return seed(
    ['Aleksandra Kowalewska-Nowak', 'Bartłomiej Wiśniewski', 'Cecylia'],
    tab,
    [move('p1', 12, 40), move('p2', 9, 0, 2), move('p3', 3, 0)],
  )
}

for (const [tab, heading] of [
  ['rank', 'Statystyki graczy'],
  ['settings', 'Zasady punktacji'],
] as const) {
  test(`the ${tab} tab fits a 360 px phone`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 })
    await page.addInitScript((doc) => {
      localStorage.setItem('triominos/state', doc)
    }, playedSeed(tab))
    await page.goto('/triominos/')
    await expect(page.getByText(heading)).toBeVisible()
    const m = (await page.evaluate(`({
      scroll: document.documentElement.scrollWidth,
      client: document.documentElement.clientWidth,
      small: [...document.querySelectorAll('.shell-main button, .shell-main input')]
        .filter((e) => e.getBoundingClientRect().height < 44).length,
    })`)) as { scroll: number; client: number; small: number }
    expect(m.scroll).toBeLessThanOrEqual(m.client)
    expect(m.small).toBe(0)
  })
}

const LONG = 'Maksymilian-Bartłomiej Wiśniewski'.slice(0, 30)

test('the history tab fits a 360 px phone with a long name', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.addInitScript((doc) => {
    localStorage.setItem('triominos/state', doc)
  }, playedSeed('history'))
  await page.goto('/triominos/')
  await expect(
    page.getByText('Aleksandra Kowalewska-Nowak').first(),
  ).toBeVisible()
  expect(await pageOverflow(page)).toBeLessThanOrEqual(0)
  // A single unbreakable 30-character name wraps inside its row.
  await page.evaluate(
    `document.querySelector('.history-who').firstChild.textContent = ${JSON.stringify('W'.repeat(30))} + ' '`,
  )
  expect(await pageOverflow(page)).toBeLessThanOrEqual(0)
})

test('a 30-character name truncates inside its tile', async ({ page }) => {
  expect(LONG).toHaveLength(30)
  await page.setViewportSize({ width: 360, height: 740 })
  await page.goto('/triominos/')
  await newGame(page, [LONG, 'Ola'])
  const metrics = () =>
    page.evaluate(`(() => {
      const t = document.querySelector('.tile')
      const n = t.querySelector('.name')
      return {
        tile: t.clientWidth,
        nameScroll: n.scrollWidth,
        nameClient: n.clientWidth,
        ellipsis: getComputedStyle(n).textOverflow,
      }
    })()`) as Promise<{
      tile: number
      nameScroll: number
      nameClient: number
      ellipsis: string
    }>
  const long = await metrics()
  expect(long.nameScroll).toBeGreaterThan(long.nameClient)
  expect(long.ellipsis).toBe('ellipsis')
  expect(await pageOverflow(page)).toBeLessThanOrEqual(0)
  await newGame(page, ['Ala', 'Ola'])
  const short = await metrics()
  expect(short.nameScroll).toBeLessThanOrEqual(short.nameClient)
  expect(long.tile).toBe(short.tile)
})

test('Zapisz ruch stays on screen after choosing a sum', async ({ page }) => {
  await page.goto('/triominos/')
  await newGame(page, ['Ala', 'Ola', 'Ela'])
  await page.getByRole('button', { name: '15', exact: true }).click()
  const box = await page
    .getByRole('button', { name: 'Zapisz ruch' })
    .boundingBox()
  const view = page.viewportSize()!
  expect(box).not.toBeNull()
  expect(box!.y).toBeGreaterThanOrEqual(0)
  expect(box!.y + box!.height).toBeLessThanOrEqual(view.height)
  expect(box!.x).toBeGreaterThanOrEqual(0)
  expect(box!.x + box!.width).toBeLessThanOrEqual(view.width)
})

test('desktop shows players and turn entry side by side', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop only')
  await page.goto('/triominos/')
  await newGame(page, ['Ala', 'Ola', 'Ela'])
  const m = (await page.evaluate(`(() => {
    const players = document.querySelector('.game-layout > div').getBoundingClientRect()
    const turn = document.querySelector('.turn').getBoundingClientRect()
    return { turnTop: turn.top, playersBottom: players.bottom, turnLeft: turn.left, playersRight: players.right }
  })()`)) as {
    turnTop: number
    playersBottom: number
    turnLeft: number
    playersRight: number
  }
  expect(m.turnTop).toBeLessThan(m.playersBottom)
  expect(m.turnLeft).toBeGreaterThanOrEqual(m.playersRight)
})

test('touch targets are at least 44 px', async ({ page }) => {
  await page.goto('/triominos/')
  await newGame(page, ['Ala', 'Ola', 'Ela'])
  await saveMove(page, 7)
  const small = (await page.evaluate(`[
    ...document.querySelectorAll('button, [role=radio]'),
  ]
    .map((e) => ({ e, r: e.getBoundingClientRect() }))
    .filter(({ r }) => r.width > 0 && (r.height < 44 || r.width < 44))
    .map(({ e, r }) => e.textContent + ' ' + Math.round(r.width) + 'x' + Math.round(r.height))`)) as string[]
  expect(small).toEqual([])
})
