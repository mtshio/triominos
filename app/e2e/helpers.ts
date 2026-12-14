import { expect, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'

export const APP_URL = '/triominos/'

/** Opens the app. */
export async function open(page: Page): Promise<void> {
  await page.goto(APP_URL)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
}

/**
 * Starts a game through the setup sheet. The sheet is already open on a first
 * visit; otherwise it is opened from the top bar.
 */
export async function newGame(
  page: Page,
  names: string[],
  limit?: string,
): Promise<void> {
  const dialog = page.getByRole('dialog', { name: 'Nowa gra' })
  if (!(await dialog.isVisible())) {
    await page.getByRole('button', { name: 'Nowa gra', exact: true }).click()
  }
  await expect(dialog).toBeVisible()
  await dialog
    .getByRole('radio', { name: new RegExp(`^${names.length}\\s*po`) })
    .click()
  for (const [i, name] of names.entries()) {
    await dialog.getByPlaceholder(`Gracz ${i + 1}`).fill(name)
  }
  if (limit !== undefined) {
    await dialog.getByRole('radio', { name: limit, exact: true }).click()
  }
  await dialog.getByRole('button', { name: 'Zacznij' }).click()
  await expect(dialog).toBeHidden()
}

/** Picks the draft and presses "Zapisz ruch". */
export async function saveMove(
  page: Page,
  sum: number | 'Brak ruchu',
  opts: { bonus?: string; drawn?: number } = {},
): Promise<void> {
  await page
    .getByRole('button', {
      name: typeof sum === 'number' ? String(sum) : sum,
      exact: true,
    })
    .click()
  if (opts.bonus) {
    await page
      .getByRole('radio', { name: new RegExp(`^${opts.bonus}`) })
      .click()
  }
  if (opts.drawn) {
    await page
      .getByRole('radiogroup', { name: 'Dobrane kamienie' })
      .getByRole('radio', { name: new RegExp(`^${opts.drawn}(\\s|$)`) })
      .click()
  }
  await page.getByRole('button', { name: 'Zapisz ruch' }).click()
}

export async function openTab(page: Page, tab: string): Promise<void> {
  await page.getByRole('navigation').getByRole('button', { name: tab }).click()
}

/** The tile of a player (its accessible label starts with the name). */
export function tile(page: Page, name: string) {
  return page.getByRole('button', { name: new RegExp(`^${name},`) })
}

/** Reads a fixture of the v1 migration tests. */
export function v1Fixture(name: string): string {
  return readFileSync(`src/storage/fixtures/${name}.json`, 'utf8')
}

/** Page and element widths used by the layout checks. */
export async function pageOverflow(page: Page): Promise<number> {
  return (await page.evaluate(
    'document.documentElement.scrollWidth - document.documentElement.clientWidth',
  )) as number
}

/** A saved 3-player game (storage v2), so the setup sheet is skipped. */
export function seed(
  names: string[],
  tab = 'game',
  history: unknown[] = [],
): string {
  return JSON.stringify({
    version: 2,
    app: {
      game: {
        players: names.map((name, i) => ({ id: `p${i + 1}`, name })),
        currentPlayerId: 'p1',
        limit: 400,
        round: 1,
        history,
        draft: { tileSum: null, bonus: 0, drawn: 0 },
        limitReachedThisRound: false,
      },
      ui: {
        tab,
        sheet: null,
        setup: {
          count: names.length,
          names: [...names, '', '', ''].slice(0, 4),
          limit: 400,
          starter: 0,
        },
        endRound: null,
      },
    },
    past: [],
  })
}

/**
 * Plays a game started with limit 200 until the end of round 3 makes the first
 * player the winner: they score 85 each turn, the others 0. Leaves the
 * game-over sheet open.
 */
export async function playToGameOver(
  page: Page,
  names: string[],
): Promise<void> {
  for (let round = 0; round < 3; round++) {
    for (const [i] of names.entries()) {
      await saveMove(
        page,
        i === 0 ? 15 : 0,
        i === 0 ? { bonus: 'Potrójny' } : {},
      )
    }
  }
  await page.getByRole('button', { name: 'Koniec rundy' }).click()
  const dialog = page.getByRole('dialog', { name: /^Koniec rundy/ })
  await dialog.getByRole('button', { name: names[0]!, exact: true }).click()
  for (const name of names.slice(1)) {
    await dialog.getByRole('textbox', { name }).fill('5')
  }
  await dialog.getByRole('button', { name: 'Zapisz', exact: true }).click()
  await expect(page.getByText(`Wygrywa ${names[0]}`)).toBeVisible()
}
