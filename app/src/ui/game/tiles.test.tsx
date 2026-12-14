/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { GameProvider } from '../../app/GameProvider'
import { SettingsProvider } from '../../app/SettingsProvider'
import { useGame } from '../../app/useGame'
import type { Action } from '../../state/actions'
import type { UndoableState } from '../../state/undo'
import { createMemoryStorage } from '../../storage/memoryStorage'
import { saveState } from '../../storage/storage'
import { contrastRatio, PLAYER_COLORS } from '../../styles/palette'
import { play, startedGame } from '../../test/play'
import { GameView } from './GameView'
import { ScoreCounter } from './ScoreCounter'

// Fake timers also fake requestAnimationFrame and performance.now().
beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const move = (sum: number): Action[] => [
  { type: 'selectSum', tileSum: sum },
  { type: 'saveMove' },
]
const withMoves = (names: string[], sums: number[], limit?: 400) =>
  play([...startedGame(names, limit), ...sums.flatMap(move)])

/** Dispatch buttons stand in for the turn entry (Task 7). */
function Controls() {
  const { dispatch } = useGame()
  return (
    <>
      <button
        type="button"
        data-testid="save"
        onClick={() => move(15).forEach(dispatch)}
      >
        save
      </button>
      <button
        type="button"
        data-testid="newgame"
        onClick={() => {
          dispatch({ type: 'openNewGame' })
          dispatch({ type: 'startGame' })
        }}
      />
      <button
        type="button"
        data-testid="undo"
        onClick={() => dispatch({ type: 'undo' })}
      />
    </>
  )
}

function mount(state: UndoableState) {
  const storage = createMemoryStorage()
  saveState(storage, state)
  return render(
    <SettingsProvider storage={storage}>
      <GameProvider storage={storage}>
        <GameView />
        <Controls />
      </GameProvider>
    </SettingsProvider>,
  )
}

const tile = (name: RegExp) => screen.getByRole('button', { name })
const counter = (name: RegExp) =>
  tile(name).querySelector('[data-value]') as HTMLElement

async function advance(ms: number) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms)
  })
}

const save = () => fireEvent.click(screen.getByTestId('save'))

/** A matchMedia stub whose `reduce` query can flip and notify listeners. */
function stubReduceMotion(initial: boolean) {
  let matches = initial
  const listeners = new Set<() => void>()
  const mq = {
    get matches() {
      return matches
    },
    media: '',
    addEventListener: (_: string, l: () => void) => listeners.add(l),
    removeEventListener: (_: string, l: () => void) => listeners.delete(l),
  }
  vi.stubGlobal('matchMedia', () => mq)
  return (next: boolean) => {
    matches = next
    act(() => listeners.forEach((l) => l()))
  }
}
const reduceMotion = () => stubReduceMotion(true)

it('shows the saved score at once on first render', () => {
  mount(withMoves(['Ala', 'Ola'], [12]))
  const el = counter(/Ala/)
  expect(el).toHaveTextContent('12')
  expect(el).toHaveAttribute('data-value', '12')
  expect(el.className).not.toMatch(/\b(up|dn)\b/)
})

it('counts to the new score with a pop and settles on it', async () => {
  mount(play(startedGame(['Ala', 'Ola'])))
  save()
  const el = counter(/Ala/)
  expect(el).toHaveAttribute('data-value', '15')
  expect(el).toHaveClass('up')
  expect(within(tile(/Ala/)).getByText('+15')).toBeInTheDocument()
  await advance(300)
  const mid = Number(el.textContent)
  expect(mid).toBeGreaterThan(0)
  expect(mid).toBeLessThan(15)
  await advance(2000)
  expect(el).toHaveTextContent('15')
  expect(el).not.toHaveClass('up')
})

it('settles on the stored score after a second save mid-count', async () => {
  mount(play(startedGame(['Ala', 'Ola'])))
  save() // Ala 15, then the turn passes to Ola
  await advance(200)
  fireEvent.click(tile(/Ala/))
  save()
  await advance(100)
  expect(counter(/Ala/)).toHaveAttribute('data-value', '30')
  await advance(3000)
  expect(counter(/Ala/)).toHaveTextContent('30')
})

it('settles on the lower score after undo', async () => {
  mount(withMoves(['Ala', 'Ola'], [10]))
  fireEvent.click(tile(/Ala/))
  save() // Ala 25
  await advance(100)
  fireEvent.click(screen.getByTestId('undo'))
  const el = counter(/Ala/)
  expect(el).toHaveAttribute('data-value', '10')
  expect(el).toHaveClass('dn')
  expect(within(tile(/Ala/)).getByText('−15')).toBeInTheDocument()
  await advance(3000)
  expect(el).toHaveTextContent('10')
})

it('jumps without counting when motion is reduced', async () => {
  reduceMotion()
  mount(play(startedGame(['Ala', 'Ola'])))
  save()
  const el = counter(/Ala/)
  expect(el).toHaveTextContent('15')
  expect(el).toHaveClass('up')
  expect(el).not.toHaveClass('bump')
  await advance(800)
  expect(el).not.toHaveClass('up')
})

it('ScoreCounter restarts from the shown number on a new value', async () => {
  const ui = (value: number) => (
    <SettingsProvider storage={createMemoryStorage()}>
      <ScoreCounter value={value} />
    </SettingsProvider>
  )
  const { rerender, container } = render(ui(0))
  rerender(ui(100))
  await advance(500)
  const shown = Number(container.querySelector('[data-value]')?.textContent)
  expect(shown).toBeGreaterThan(0)
  rerender(ui(0))
  await advance(30)
  const next = Number(container.querySelector('[data-value]')?.textContent)
  expect(next).toBeLessThanOrEqual(shown)
  await advance(3000)
  expect(container.querySelector('[data-value]')).toHaveTextContent('0')
})

it('shows Gracz N for an empty name', () => {
  mount(play(startedGame(['', 'Ola'])))
  expect(tile(/Gracz 1/)).toBeVisible()
  expect(tile(/Ola/)).toBeVisible()
})

it('names a tile by player and stored score', () => {
  mount(withMoves(['Ala', 'Ola'], [12]))
  expect(tile(/Ala, 12/)).toBeVisible()
})

it('shows the crown on the sole leader and on tied leaders', () => {
  const { unmount } = mount(withMoves(['Ala', 'Ola'], [12]))
  expect(tile(/Ala/).querySelector('.crown')).not.toBeNull()
  expect(tile(/Ola/).querySelector('.crown')).toBeNull()
  unmount()
  mount(withMoves(['Ala', 'Ola'], [12, 12]))
  expect(document.querySelectorAll('.crown')).toHaveLength(2)
})

it('shows gap texts', () => {
  const { unmount } = mount(withMoves(['Ala', 'Ola'], [12]))
  expect(screen.getByText('+12 przewagi')).toBeVisible()
  expect(screen.getByText('12 do lidera')).toBeVisible()
  unmount()
  mount(withMoves(['Ala', 'Ola'], [12, 12]))
  expect(screen.getAllByText('remis na czele')).toHaveLength(2)
})

it('shows the heading, footnote and one Teraz pill', () => {
  mount(play(startedGame(['Ala', 'Ola'], 400)))
  expect(screen.getByText('Gracze · gra do 400 pkt')).toBeVisible()
  expect(
    screen.getByText('Stuknij gracza, żeby zmienić, czyja jest kolej.'),
  ).toBeVisible()
  expect(screen.getAllByText('Teraz')).toHaveLength(1)
})

it('shows the empty state without a game', () => {
  mount({ app: { ...play([]).app, game: null }, past: [] })
  expect(screen.getByText('Brak graczy')).toBeVisible()
})

it('tapping a tile makes it the current player', () => {
  mount(play(startedGame(['Ala', 'Ola'])))
  expect(tile(/Ola/)).not.toHaveTextContent('Teraz')
  fireEvent.click(tile(/Ola/))
  expect(tile(/Ola/)).toHaveTextContent('Teraz')
  expect(tile(/Ala/)).not.toHaveTextContent('Teraz')
})

it('a new game jumps to 0 with no pop or highlight', async () => {
  mount(withMoves(['Ala', 'Ola'], [12]))
  fireEvent.click(screen.getByTestId('newgame'))
  const el = counter(/Ala/)
  expect(el).toHaveTextContent('0')
  expect(el).not.toHaveClass('dn')
  expect(document.querySelector('.pop')).toBeNull()
})

it('marks the leader in the accessible name', () => {
  mount(withMoves(['Ala', 'Ola'], [12]))
  expect(tile(/Ala/)).toHaveAccessibleName('Ala, 12, prowadzi')
  expect(tile(/Ala/).querySelector('.crown')).toHaveAttribute(
    'aria-hidden',
    'true',
  )
})

it('clears highlights when only reduced motion flips mid-highlight', async () => {
  const flip = stubReduceMotion(false)
  mount(play(startedGame(['Ala', 'Ola'])))
  save()
  await advance(950) // count done (880 ms), bump/highlight timers pending
  expect(counter(/Ala/)).toHaveClass('up')
  flip(true)
  await advance(2000)
  expect(counter(/Ala/)).not.toHaveClass('up')
  expect(counter(/Ala/)).not.toHaveClass('bump')
})

it('tile text pairs reach the required contrast', () => {
  const WHITE = '#ffffff'
  for (const colour of PLAYER_COLORS) {
    // Name, rank, gap, score are large bold white text: 3:1.
    expect(contrastRatio(WHITE, colour)).toBeGreaterThanOrEqual(3)
  }
  // "Teraz" pill: ink on white, small text: 4.5:1.
  expect(contrastRatio('#1d2340', WHITE)).toBeGreaterThanOrEqual(4.5)
  // Pop chips: white on ink (+N) and on red-ink (−N), large bold: 3:1.
  expect(contrastRatio(WHITE, '#1d2340')).toBeGreaterThanOrEqual(3)
  expect(contrastRatio(WHITE, '#d02a3e')).toBeGreaterThanOrEqual(3)
})

it('turns the press off for both reduced-motion paths', () => {
  const css = readFileSync('src/ui/game/game.css', 'utf8')
  const zero = '--press-depth: 0px'
  expect(css).toMatch(
    new RegExp(
      `@media \\(prefers-reduced-motion: reduce\\) \\{\\s*\\.tile \\{\\s*${zero}`,
    ),
  )
  expect(css).toMatch(
    new RegExp(`\\[data-reduce-motion\\] \\.tile \\{\\s*${zero}`),
  )
})

it('shows a negative score with U+2212 in the tile and its name', () => {
  const state = play([
    ...startedGame(['Ala', 'Ola']),
    { type: 'openEndRound' },
    { type: 'endRoundMode', mode: 'blocked' },
    { type: 'endRoundRack', playerId: 'p1', value: '7' },
    { type: 'endRoundRack', playerId: 'p2', value: '3' },
    { type: 'saveEndRound' },
  ])
  mount(state)
  expect(counter(/Ala/)).toHaveTextContent('−7')
  expect(counter(/Ala/).textContent).not.toContain('-')
  expect(tile(/Ala/)).toHaveAccessibleName(/^Ala, −7/)
})
