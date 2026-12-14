import { fireEvent, screen, within } from '@testing-library/react'
import type { Action } from '../../state/actions'
import { renderApp } from '../../test/renderApp'
import { play, startedGame } from '../../test/play'

const three = (limit?: 200 | null): Action[] =>
  startedGame(['Ala', 'Ola', 'Ela'], limit)
const dlg = (name: string) => screen.getByRole('dialog', { name })
const pick = (name: RegExp | string) =>
  fireEvent.click(
    within(screen.getByRole('dialog')).getByRole('button', { name }),
  )
const rack = (name: string) => screen.getByRole('textbox', { name })
const setRack = (name: string, value: string) =>
  fireEvent.change(rack(name), { target: { value } })
const save = () =>
  within(screen.getByRole('dialog')).getByRole('button', { name: 'Zapisz' })

it('went out: preview and save give 25 + racks', () => {
  renderApp(play([...three(), { type: 'openEndRound' }]))
  expect(dlg('Koniec rundy 1')).toBeInTheDocument()
  expect(save()).toBeDisabled()
  pick(/^Ala/)
  expect(
    within(screen.getByRole('dialog')).getByRole('button', { name: /^Ala/ }),
  ).toHaveAttribute('aria-pressed', 'true')
  // The player who went out has no rack input; the opponents do.
  expect(screen.queryByRole('textbox', { name: 'Ala' })).toBeNull()
  expect(rack('Ola')).toHaveAttribute('inputmode', 'numeric')
  expect(rack('Ola')).toHaveAttribute('placeholder', '0')
  setRack('Ola', '17')
  setRack('Ela', '10')
  expect(screen.getByText('Ala dostaje +52 (25 + 27).')).toBeInTheDocument()
  expect(save()).toBeEnabled()
  fireEvent.click(save())
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(screen.getByText('Runda 2')).toBeInTheDocument()
})

it('blocked: everyone loses their rack', () => {
  renderApp(play([...three(), { type: 'openEndRound' }]))
  pick(/Blokada/)
  expect(
    screen.getByText(
      'Zwycięzca rundy dostaje +25 i sumę kamieni rywali. Przy blokadzie każdy odejmuje swoje.',
    ),
  ).toBeInTheDocument()
  setRack('Ala', '3')
  setRack('Ola', '4')
  setRack('Ela', '5')
  expect(screen.getByText('Ala −3 · Ola −4 · Ela −5')).toBeInTheDocument()
  fireEvent.click(save())
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(screen.getByText('Runda 2')).toBeInTheDocument()
})

it('an invalid rack disables Zapisz and shows the note', () => {
  renderApp(play([...three(), { type: 'openEndRound' }]))
  pick(/^Ala/)
  setRack('Ola', '4')
  setRack('Ela', 'abc')
  expect(
    screen.getByText('Wpisz sumy jako liczby całkowite.'),
  ).toBeInTheDocument()
  expect(screen.queryByText(/^Ala dostaje/)).toBeNull()
  expect(save()).toBeDisabled()
  setRack('Ela', '')
  expect(save()).toBeEnabled()
})

it('Enter inside a rack input does not save', () => {
  renderApp(play([...three(), { type: 'openEndRound' }]))
  pick(/^Ala/)
  fireEvent.keyDown(rack('Ola'), { key: 'Enter' })
  expect(dlg('Koniec rundy 1')).toBeInTheDocument()
})

it('Anuluj closes the end-round sheet', () => {
  renderApp(play([...three(), { type: 'openEndRound' }]))
  fireEvent.click(
    within(dlg('Koniec rundy 1')).getByRole('button', { name: 'Anuluj' }),
  )
  expect(screen.queryByRole('dialog')).toBeNull()
})

const toLimit = (extra: Action[]): Action[] => [
  ...three(200),
  { type: 'openEndRound' },
  { type: 'endRoundMode', mode: 'p1' },
  { type: 'endRoundRack', playerId: 'p2', value: '200' },
  ...extra,
  { type: 'saveEndRound' },
]

it('reaching the limit opens game over with the winner', () => {
  renderApp(play(toLimit([])))
  const d = dlg('Koniec gry')
  expect(within(d).getByText('Wygrywa Ala')).toBeInTheDocument()
  expect(within(d).getByText('Wyniki po 1. rundzie')).toBeInTheDocument()
  const rows = within(d).getAllByRole('listitem')
  expect(rows[0]).toHaveTextContent('Ala')
  expect(rows[0]).toHaveTextContent('225')
  expect(within(d).getByText(/„Anuluj” wraca do gry/)).toBeInTheDocument()
  expect(
    within(d).getByRole('button', { name: 'Nowa gra' }),
  ).toBeInTheDocument()
})

it('R6.7: a tie for the win names every winner in the game-over sheet', () => {
  // Round 1: Ala goes out for 25 + 100 + 75 = 200 (the limit). Round 2: Ola
  // goes out for the same 200, so Ala and Ola tie at the top.
  const s1 = play([
    ...three(200),
    { type: 'openEndRound' },
    { type: 'endRoundMode', mode: 'p1' },
    { type: 'endRoundRack', playerId: 'p2', value: '100' },
    { type: 'endRoundRack', playerId: 'p3', value: '75' },
    { type: 'saveEndRound' },
    { type: 'closeSheet' },
    { type: 'openEndRound' },
    { type: 'endRoundMode', mode: 'p2' },
    { type: 'endRoundRack', playerId: 'p1', value: '100' },
    { type: 'endRoundRack', playerId: 'p3', value: '75' },
    { type: 'saveEndRound' },
  ])
  expect(s1.app.ui.sheet).toBe('gameOver')
  renderApp(s1)
  const d = dlg('Koniec gry')
  expect(within(d).getByText('Wygrywają Ala i Ola')).toBeInTheDocument()
})

it('Anuluj on game over returns to the game', () => {
  renderApp(play(toLimit([])))
  fireEvent.click(
    within(dlg('Koniec gry')).getByRole('button', { name: 'Anuluj' }),
  )
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(screen.getByText('Runda 2')).toBeInTheDocument()
})

it('Nowa gra on game over opens the setup sheet', () => {
  renderApp(play(toLimit([])))
  fireEvent.click(
    within(dlg('Koniec gry')).getByRole('button', { name: 'Nowa gra' }),
  )
  expect(dlg('Nowa gra')).toBeInTheDocument()
})

it('game over shows negative totals with U+2212', () => {
  renderApp(
    play([
      ...three(200),
      { type: 'openEndRound' },
      { type: 'endRoundMode', mode: 'blocked' },
      { type: 'endRoundRack', playerId: 'p1', value: '12' },
      { type: 'saveEndRound' },
      { type: 'openEndRound' },
      { type: 'endRoundMode', mode: 'p2' },
      { type: 'endRoundRack', playerId: 'p1', value: '200' },
      { type: 'saveEndRound' },
    ]),
  )
  const rows = within(dlg('Koniec gry')).getAllByRole('listitem')
  expect(rows[2]).toHaveTextContent('Ala')
  expect(rows[2]).toHaveTextContent('−12')
  expect(rows[2].textContent).not.toContain('-')
})

it('blank names show as Gracz N everywhere in both sheets', () => {
  const names = ['', ' ', 'Ela']
  const start = startedGame(names, 200)
  renderApp(play([...start, { type: 'openEndRound' }]))
  const d = within(dlg('Koniec rundy 1'))
  expect(d.getByRole('button', { name: /^Gracz 1/ })).toBeInTheDocument()
  expect(d.getByRole('button', { name: /^Gracz 2/ })).toBeInTheDocument()
  pick(/^Gracz 1/)
  expect(rack('Gracz 2')).toBeInTheDocument()
  expect(rack('Ela')).toBeInTheDocument()
  setRack('Gracz 2', '200')
  expect(screen.getByText(/^Gracz 1 dostaje \+225/)).toBeInTheDocument()
  fireEvent.click(save())
  const over = within(dlg('Koniec gry'))
  expect(over.getByText('Wygrywa Gracz 1')).toBeInTheDocument()
  const rows = over.getAllByRole('listitem')
  expect(rows[0]).toHaveTextContent('Gracz 1')
  expect(rows[1]).toHaveTextContent('Gracz 2')
  expect(rows[2]).toHaveTextContent('Ela')
})
