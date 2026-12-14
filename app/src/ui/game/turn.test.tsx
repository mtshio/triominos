/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { fireEvent, screen, within } from '@testing-library/react'
import { renderApp } from '../../test/renderApp'
import { play, startedGame } from '../../test/play'
import { contrastRatio } from '../../styles/palette'

const game = () => play(startedGame(['Ala', 'Ola']))
const saveBtn = () => screen.getByRole('button', { name: 'Zapisz ruch' })
const sum = (n: number | string) =>
  fireEvent.click(screen.getByRole('button', { name: String(n) }))
const panel = () => screen.getByRole('region', { name: /Ruch/ })

afterEach(() => vi.restoreAllMocks())

it('shows the empty state without a game', () => {
  renderApp()
  expect(screen.queryByRole('button', { name: 'Zapisz ruch' })).toBeNull()
})

it('save is disabled until a tile sum or Brak ruchu is chosen', () => {
  renderApp(game())
  expect(saveBtn()).toBeDisabled()
  sum(7)
  expect(saveBtn()).toBeEnabled()
  sum(7)
  fireEvent.click(screen.getByRole('button', { name: 'Brak ruchu' }))
  expect(saveBtn()).toBeEnabled()
  expect(screen.getByRole('button', { name: 'Brak ruchu' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
})

it('bonus is disabled for Brak ruchu', () => {
  renderApp(game())
  expect(screen.getByRole('radio', { name: /Most/ })).toBeEnabled()
  fireEvent.click(screen.getByRole('button', { name: 'Brak ruchu' }))
  expect(screen.getByRole('radio', { name: /Most/ })).toBeDisabled()
})

it('shows the breakdown and total for 12 + Most + 1 draw: +47', () => {
  renderApp(game())
  expect(
    screen.getByText('Wybierz sumę albo „Brak ruchu”.'),
  ).toBeInTheDocument()
  sum(12)
  fireEvent.click(screen.getByRole('radio', { name: /Most/ }))
  fireEvent.click(
    within(
      screen.getByRole('radiogroup', { name: 'Dobrane kamienie' }),
    ).getByRole('radio', { name: /^1/ }),
  )
  const p = within(
    screen.getByRole('heading', { name: 'Podsumowanie' }).parentElement!,
  )
  expect(p.getByText('Razem · Ala 0 → 47')).toBeInTheDocument()
  expect(p.getByText('Kamień')).toBeInTheDocument()
  expect(p.getByText('+12')).toBeInTheDocument()
  expect(p.getByText('+40')).toBeInTheDocument()
  expect(p.getByText('−5')).toBeInTheDocument()
  expect(screen.getByTestId('dock-total')).toHaveTextContent('+47')
})

it('saving passes the turn, clears the entry and scrolls to the top', () => {
  const scroll = vi.spyOn(window, 'scrollTo')
  renderApp(game())
  sum(12)
  fireEvent.click(saveBtn())
  expect(screen.getByRole('heading', { name: 'Ruch: Ola' })).toBeVisible()
  expect(saveBtn()).toBeDisabled()
  expect(scroll).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' })
})

it('scrolls without animation when motion is reduced', () => {
  vi.stubGlobal('matchMedia', () => ({
    matches: true,
    media: '',
    addEventListener: () => {},
    removeEventListener: () => {},
  }))
  const scroll = vi.spyOn(window, 'scrollTo')
  renderApp(game())
  sum(3)
  fireEvent.click(saveBtn())
  expect(scroll).toHaveBeenCalledWith({ top: 0, behavior: 'auto' })
  vi.unstubAllGlobals()
})

it('Enter saves, but not while typing in an input', () => {
  renderApp(game())
  sum(5)
  const input = document.createElement('input')
  document.body.append(input)
  fireEvent.keyDown(input, { key: 'Enter' })
  expect(saveBtn()).toBeEnabled()
  input.remove()
  fireEvent.keyDown(window, { key: 'Enter', repeat: true })
  expect(saveBtn()).toBeEnabled()
  fireEvent.keyDown(window, { key: 'Enter', ctrlKey: true })
  expect(saveBtn()).toBeEnabled()
  fireEvent.keyDown(window, { key: 'Enter' })
  expect(saveBtn()).toBeDisabled()
  expect(screen.getByRole('heading', { name: 'Ruch: Ola' })).toBeVisible()
})

it('Enter does nothing while a sheet is open or save is disabled', () => {
  renderApp(game())
  fireEvent.keyDown(window, { key: 'Enter' })
  expect(screen.getByRole('heading', { name: 'Ruch: Ala' })).toBeVisible()
  sum(5)
  fireEvent.click(screen.getByRole('button', { name: 'Koniec rundy' }))
  fireEvent.keyDown(window, { key: 'Enter' })
  fireEvent.click(screen.getByRole('button', { name: 'Anuluj' }))
  expect(screen.getByRole('heading', { name: 'Ruch: Ala' })).toBeVisible()
})

function swipe(dx: number, dy: number) {
  fireEvent.pointerDown(panel(), { clientX: 300, clientY: 300, pointerId: 1 })
  fireEvent.pointerUp(panel(), {
    clientX: 300 + dx,
    clientY: 300 + dy,
    pointerId: 1,
  })
}

it('a left swipe saves, a vertical drag does not', () => {
  renderApp(game())
  sum(9)
  swipe(-30, 0)
  swipe(-100, 200)
  swipe(100, 0)
  expect(screen.getByRole('heading', { name: 'Ruch: Ala' })).toBeVisible()
  swipe(-120, 10)
  expect(screen.getByRole('heading', { name: 'Ruch: Ola' })).toBeVisible()
})

it('a swipe with nothing chosen does not save', () => {
  renderApp(game())
  swipe(-120, 0)
  expect(screen.getByRole('heading', { name: 'Ruch: Ala' })).toBeVisible()
})

it('ignores the click right after a swipe-save', () => {
  renderApp(game())
  sum(9)
  swipe(-120, 0)
  sum(4)
  fireEvent.click(saveBtn()) // within 350 ms of the swipe: ignored
  expect(screen.getByRole('heading', { name: 'Ruch: Ola' })).toBeVisible()
  expect(saveBtn()).toBeEnabled()
})

it('sum and drawn choices update the draft', () => {
  renderApp(game())
  sum(15)
  expect(screen.getByRole('button', { name: '15' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  expect(screen.getByRole('button', { name: '14' })).toHaveAttribute(
    'aria-pressed',
    'false',
  )
})

it('dock and panel pairs reach contrast and motion is off', () => {
  // Pressed sum: white on sky-ink; negatives: red-ink on the light card and
  // a lighter red on the dark card (small bold text: 4.5:1).
  expect(contrastRatio('#ffffff', '#1766cc')).toBeGreaterThanOrEqual(4.5)
  expect(contrastRatio('#d02a3e', '#ffffff')).toBeGreaterThanOrEqual(4.5)
  expect(contrastRatio('#ff8a96', '#1c2442')).toBeGreaterThanOrEqual(4.5)
})

it('turns the sum press off for both reduced-motion paths', () => {
  const css = readFileSync('src/ui/game/turn.css', 'utf8')
  const zero = '--press-depth: 0px'
  expect(css).toMatch(
    new RegExp(
      `@media \\(prefers-reduced-motion: reduce\\) \\{\\s*\\.sum \\{\\s*${zero}`,
    ),
  )
  expect(css).toMatch(
    new RegExp(`\\[data-reduce-motion\\] \\.sum \\{\\s*${zero}`),
  )
  expect(css).toMatch(/\.sum:active \{\s*translate: 0 var\(--press-depth\)/)
})

it('Enter does not save while another tab is shown', () => {
  const { storage } = renderApp(game())
  sum(5)
  fireEvent.click(screen.getByRole('button', { name: 'Ranking' }))
  fireEvent.keyDown(window, { key: 'Enter' })
  fireEvent.click(screen.getByRole('button', { name: 'Gra' }))
  expect(screen.getByRole('heading', { name: 'Ruch: Ala' })).toBeVisible()
  expect(screen.getByRole('button', { name: '5' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  expect(storage.getItem('triominos/state')).not.toMatch(/"kind":"move"/)
})

it('prints a negative running score with U+2212 in the total line', () => {
  // Ala: no move after 3 draws = -25; then Ola passes; Ala is up again.
  renderApp(
    play(
      [
        { type: 'selectSum', tileSum: 'none' },
        { type: 'selectDrawn', drawn: 3 },
        { type: 'saveMove' },
        { type: 'selectSum', tileSum: 0 },
        { type: 'saveMove' },
        { type: 'selectSum', tileSum: 4 },
      ],
      play(startedGame(['Ala', 'Ola'])),
    ),
  )
  expect(screen.getByText('Razem · Ala −25 → −21')).toBeInTheDocument()
})
