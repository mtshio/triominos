import { fireEvent, screen, within } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { SETTINGS_KEY } from '../storage/settings'
import { contrastRatio } from '../styles/palette'
import { play, startedGame } from '../test/play'
import { renderApp } from '../test/renderApp'
import { noTileMove, tileMove, wentOut } from '../test/statsGame'
import type { HistoryEntry } from '../state/types'
import type { UndoableState } from '../state/undo'
import type { Tab } from '../state/types'

afterEach(() => {
  document.documentElement.removeAttribute('data-reduce-motion')
  vi.unstubAllGlobals()
})

/** A started game with `history` injected, opened on `tab`. */
function seeded(
  names: string[],
  history: HistoryEntry[],
  tab: Tab,
): UndoableState {
  const s = play(startedGame(names))
  const g = s.app.game!
  return {
    ...s,
    app: {
      ...s.app,
      game: { ...g, history },
      ui: { ...s.app.ui, tab },
    },
  }
}

it('ranks players and shows records with ties', () => {
  renderApp(
    seeded(
      ['Ania', 'Bartek', 'Cela'],
      [tileMove('p1', 15), tileMove('p2', 15), tileMove('p3', 5)],
      'rank',
    ),
  )
  expect(screen.getByText('Ranking · runda 1 · gra do 400')).toBeInTheDocument()
  expect(screen.getByText('Rekordy')).toBeInTheDocument()
  const best = screen.getByText('Najlepszy ruch', {
    selector: '.rank-rec small',
  }).parentElement!
  expect(within(best).getByText('Ania i Bartek')).toBeInTheDocument()
  expect(within(best).getByText('+15')).toBeInTheDocument()
  const drawn = screen.getByText('Najwięcej dobranych', {
    selector: '.rank-rec small',
  }).parentElement!
  expect(within(drawn).getByText('Remis')).toBeInTheDocument()
})

it('says to set players up when there is no game', () => {
  renderApp(play([{ type: 'switchTab', tab: 'rank' }]))
  expect(
    screen.getByText('Ustaw graczy, żeby zobaczyć ranking.'),
  ).toBeInTheDocument()
})

it('shows the stats table rows for a played game', () => {
  renderApp(
    seeded(
      ['Ania', 'Bartek'],
      [
        tileMove('p1', 10, 40, 2),
        tileMove('p1', 12, 60),
        tileMove('p2', 3),
        noTileMove('p2', 3),
      ],
      'rank',
    ),
  )
  const table = screen.getByRole('table')
  const row = (label: string) =>
    within(within(table).getByRole('rowheader', { name: label }).parentElement!)
  // Ranking order: Ania first.
  const heads = within(table).getAllByRole('columnheader')
  expect(heads.map((h) => h.textContent)).toEqual(['Ania', 'Bartek'])
  expect(row('Mosty').getAllByRole('cell')[0]).toHaveTextContent('1')
  expect(row('Podwójne / potrójne').getAllByRole('cell')[0]).toHaveTextContent(
    '1 / 0',
  )
  expect(row('Dobrane kamienie').getAllByRole('cell')[0]).toHaveTextContent(
    '2 (−10)',
  )
  expect(row('Punkty z premii').getAllByRole('cell')[0]).toHaveTextContent(
    '+100',
  )
  expect(row('Dobrane kamienie').getAllByRole('cell')[1]).toHaveTextContent(
    '3 (−15)',
  )
  expect(
    screen.getByText(
      'Statystyki liczone z historii tej gry. Cofnięte ruchy się nie liczą.',
    ),
  ).toBeInTheDocument()
})

it('lists history newest first with descriptions', () => {
  renderApp(
    seeded(
      ['Ania', ''],
      [tileMove('p1', 10), tileMove('p2', 4, 0, 1), wentOut('p1', 30)],
      'history',
    ),
  )
  expect(screen.getByText('Wszystkie zapisane ruchy')).toBeInTheDocument()
  const items = screen.getAllByRole('listitem')
  expect(items).toHaveLength(3)
  expect(items[0]).toHaveTextContent('Ania')
  expect(items[0]).toHaveTextContent('Koniec rundy')
  expect(items[0]).toHaveTextContent('+30')
  expect(items[1]).toHaveTextContent('Gracz 2')
  expect(items[1]).toHaveTextContent('· runda 1')
  expect(items[1]).toHaveTextContent('Kamień +4')
  expect(items[1]).toHaveTextContent('−1')
  expect(items[2]).toHaveTextContent('Kamień +10')
})

it('shows the empty history note', () => {
  renderApp(play([{ type: 'switchTab', tab: 'history' }]))
  expect(screen.getByText('Tu pojawią się zapisane ruchy.')).toBeInTheDocument()
})

it('history points keep 4.5:1 on the card in both schemes', () => {
  // Same values as --pos / --neg in views.css (light, dark).
  for (const [fg, card] of [
    ['#1766cc', '#ffffff'],
    ['#b3202f', '#ffffff'],
    ['#7db4ff', '#1c2442'],
    ['#ff8f9b', '#1c2442'],
  ]) {
    expect(contrastRatio(fg!, card!)).toBeGreaterThanOrEqual(4.5)
  }
})

const openSettings = () =>
  renderApp(
    play([
      ...startedGame(['Ania', 'Bartek']),
      { type: 'switchTab', tab: 'settings' },
    ]),
  )

it('settings: toggling Dźwięk disables Głośność and persists', () => {
  const { storage } = openSettings()
  const volume = screen.getByRole('slider', { name: 'Głośność' })
  expect(volume).toBeEnabled()
  expect(volume).toHaveAttribute('step', '5')
  expect(screen.getByText('70%')).toBeInTheDocument()
  fireEvent.change(volume, { target: { value: '45' } })
  expect(screen.getByText('45%')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('switch', { name: 'Dźwięk' }))
  expect(screen.getByRole('slider', { name: 'Głośność' })).toBeDisabled()
  expect(JSON.parse(storage.getItem(SETTINGS_KEY)!)).toMatchObject({
    sound: false,
    volume: 0.45,
  })
})

it('settings: Ogranicz ruch sets data-reduce-motion on <html>', () => {
  openSettings()
  const sw = screen.getByRole('switch', { name: /Ogranicz ruch/ })
  fireEvent.click(sw)
  expect(document.documentElement).toHaveAttribute('data-reduce-motion')
  fireEvent.click(sw)
  expect(document.documentElement).not.toHaveAttribute('data-reduce-motion')
})

it('settings: wake lock unsupported text', () => {
  openSettings()
  expect(
    screen.getByText('Ta przeglądarka tego nie obsługuje'),
  ).toBeInTheDocument()
})

it('settings: wake lock pending and off texts', () => {
  vi.stubGlobal('wakeLock', undefined)
  Object.defineProperty(navigator, 'wakeLock', {
    value: { request: () => new Promise(() => {}) },
    configurable: true,
  })
  try {
    openSettings()
    expect(
      screen.getByText('Włączy się po dotknięciu ekranu'),
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole('switch', { name: /Nie wygaszaj ekranu/ }))
    expect(screen.getByText('Ekran gaśnie jak zwykle')).toBeInTheDocument()
  } finally {
    // @ts-expect-error test cleanup of the stub
    delete navigator.wakeLock
  }
})

it('settings: shortcuts mirror the top bar and dispatch', () => {
  renderApp(play([{ type: 'switchTab', tab: 'settings' }]))
  expect(screen.getByRole('button', { name: 'Zakończ rundę' })).toBeDisabled()
  expect(
    screen.getByRole('button', { name: 'Cofnij ostatni zapis' }),
  ).toBeDisabled()
  fireEvent.click(screen.getAllByRole('button', { name: 'Nowa gra' })[1]!)
  expect(screen.getByRole('dialog', { name: 'Nowa gra' })).toBeInTheDocument()
})

it('settings: Zakończ rundę opens the sheet and rules are listed', () => {
  openSettings()
  expect(screen.getByText('Zasady punktacji')).toBeInTheDocument()
  expect(screen.getByText('+25 i kamienie rywali')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Zakończ rundę' }))
  expect(
    screen.getByRole('dialog', { name: 'Koniec rundy 1' }),
  ).toBeInTheDocument()
})
