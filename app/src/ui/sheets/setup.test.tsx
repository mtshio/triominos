/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { fireEvent, screen, within } from '@testing-library/react'
import { contrastRatio } from '../../styles/palette'
import { renderApp } from '../../test/renderApp'
import { play, startedGame } from '../../test/play'

const input = (n: number) => screen.getByPlaceholderText(`Gracz ${n}`)
const type = (n: number, value: string) =>
  fireEvent.change(input(n), { target: { value } })
const grips = () =>
  screen.getAllByRole('button', { name: 'Przeciągnij, aby zmienić kolejność' })
const starterBtn = (name: string) =>
  within(screen.getByRole('group', { name: 'Zaczyna' })).getByRole('button', {
    name: new RegExp(name),
  })

afterEach(() => vi.restoreAllMocks())

it('starts a 3-player game with the chosen limit and starter', () => {
  renderApp()
  const dlg = screen.getByRole('dialog', { name: 'Nowa gra' })
  expect(dlg).toBeInTheDocument()
  fireEvent.click(screen.getByRole('radio', { name: /^3po/ }))
  expect(screen.getByText('po 9 kamieni')).toBeInTheDocument()
  type(1, 'Ala')
  type(2, 'Ola')
  type(3, 'Ela')
  fireEvent.click(screen.getByRole('radio', { name: '300' }))
  fireEvent.click(starterBtn('Ola'))
  expect(starterBtn('Ola')).toHaveAttribute('aria-pressed', 'true')
  expect(starterBtn('Ola')).toHaveTextContent('✓')
  fireEvent.click(screen.getByRole('button', { name: 'Zacznij' }))
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(screen.getAllByText('Ala').length).toBeGreaterThan(0)
  expect(screen.getAllByText('Ela').length).toBeGreaterThan(0)
  expect(screen.getByRole('region', { name: /Ruch/ })).toHaveTextContent('Ola')
})

it('shows Gracz N for empty names in the starter list', () => {
  renderApp()
  expect(starterBtn('Gracz 1')).toBeInTheDocument()
  expect(starterBtn('Gracz 2')).toBeInTheDocument()
})

it('reorders with ArrowDown on the grip and keeps the starter on the same name', () => {
  renderApp()
  type(1, 'Ala')
  type(2, 'Ola')
  fireEvent.click(starterBtn('Ala'))
  grips()[0].focus()
  fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' })
  expect(screen.getByDisplayValue('Ola')).toBe(
    screen.getAllByRole('textbox')[0],
  )
  expect(screen.getAllByRole('textbox')[1]).toHaveValue('Ala')
  expect(grips()[1]).toHaveFocus()
  expect(starterBtn('Ala')).toHaveAttribute('aria-pressed', 'true')
  // Last row: ArrowDown does nothing.
  fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' })
  expect(screen.getAllByRole('textbox')[1]).toHaveValue('Ala')
  expect(grips()[1]).toHaveFocus()
  fireEvent.keyDown(document.activeElement!, { key: 'ArrowUp' })
  expect(screen.getAllByRole('textbox')[0]).toHaveValue('Ala')
  expect(grips()[0]).toHaveFocus()
  fireEvent.keyDown(document.activeElement!, { key: 'ArrowUp' })
  expect(screen.getAllByRole('textbox')[0]).toHaveValue('Ala')
})

function mockLayout() {
  // jsdom has no layout: rows are 50 px tall with a 10 px gap.
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
    function (this: HTMLElement) {
      const i = Number(this.dataset.row ?? 0)
      return { top: i * 60, height: 50, bottom: i * 60 + 50 } as DOMRect
    },
  )
}

it('reorders by dragging the grip one row down', () => {
  mockLayout()
  renderApp(play([{ type: 'setupName', index: 0, name: 'Ala' }]))
  fireEvent.change(input(2), { target: { value: 'Ola' } })
  const grip = grips()[0]
  fireEvent.pointerDown(grip, { pointerId: 1, clientY: 100 })
  fireEvent.pointerMove(grip, { pointerId: 1, clientY: 130 })
  fireEvent.pointerMove(grip, { pointerId: 1, clientY: 160 })
  // Nothing is dispatched before release.
  expect(screen.getAllByRole('textbox')[0]).toHaveValue('Ala')
  fireEvent.pointerUp(grip, { pointerId: 1, clientY: 160 })
  expect(screen.getAllByRole('textbox')[0]).toHaveValue('Ola')
  expect(screen.getAllByRole('textbox')[1]).toHaveValue('Ala')
})

it('a drag that ends where it began changes nothing', () => {
  mockLayout()
  renderApp()
  fireEvent.change(input(1), { target: { value: 'Ala' } })
  const grip = grips()[0]
  fireEvent.pointerDown(grip, { pointerId: 1, clientY: 100 })
  fireEvent.pointerMove(grip, { pointerId: 1, clientY: 105 })
  fireEvent.pointerUp(grip, { pointerId: 1, clientY: 105 })
  expect(screen.getAllByRole('textbox')[0]).toHaveValue('Ala')
})

it('hides Anuluj without a game and cannot be dismissed', () => {
  renderApp()
  expect(screen.queryByRole('button', { name: 'Anuluj' })).toBeNull()
  fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
  expect(screen.getByRole('dialog', { name: 'Nowa gra' })).toBeInTheDocument()
})

it('with a game, Anuluj closes the sheet and keeps the game', () => {
  renderApp(play(startedGame(['Ala', 'Ola'])))
  fireEvent.click(screen.getByRole('button', { name: 'Nowa gra' }))
  expect(screen.getByDisplayValue('Ala')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Anuluj' }))
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(screen.getAllByText('Ala').length).toBeGreaterThan(0)
})

it('starting over an existing game can be undone', () => {
  renderApp(play(startedGame(['Ala', 'Ola'])))
  fireEvent.click(screen.getByRole('button', { name: 'Nowa gra' }))
  fireEvent.change(screen.getByDisplayValue('Ala'), {
    target: { value: 'Zosia' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Zacznij' }))
  expect(screen.getAllByText('Zosia').length).toBeGreaterThan(0)
  fireEvent.click(screen.getByRole('button', { name: 'Cofnij' }))
  expect(screen.queryAllByText('Zosia')).toHaveLength(0)
  expect(screen.getAllByText('Ala').length).toBeGreaterThan(0)
})

it('typing Enter in a name input does not save a move', () => {
  renderApp(play(startedGame(['Ala', 'Ola'])))
  fireEvent.click(screen.getByRole('button', { name: '7' }))
  expect(screen.getByRole('button', { name: 'Zapisz ruch' })).toBeEnabled()
  fireEvent.click(screen.getByRole('button', { name: 'Nowa gra' }))
  fireEvent.keyDown(screen.getByDisplayValue('Ala'), { key: 'Enter' })
  fireEvent.keyDown(document.body, { key: 'Enter' })
  fireEvent.click(screen.getByRole('button', { name: 'Anuluj' }))
  // Nothing was saved: the sum is still selected and the save still enabled.
  expect(screen.getByRole('button', { name: 'Zapisz ruch' })).toBeEnabled()
  fireEvent.click(screen.getByRole('button', { name: 'Historia' }))
  expect(screen.queryByText('Ala')).toBeNull()
})

it('under reduced motion the dragged row follows the pointer without lift', () => {
  mockLayout()
  document.documentElement.setAttribute('data-reduce-motion', '')
  renderApp()
  const grip = grips()[0]
  fireEvent.pointerDown(grip, { pointerId: 1, clientY: 100 })
  fireEvent.pointerMove(grip, { pointerId: 1, clientY: 130 })
  const row = grip.closest<HTMLElement>('[data-row]')!
  expect(row.style.transform).toContain('translateY(30px)')
  expect(row.style.transform).not.toContain('scale(')
  expect(row.style.scale).toBe('')
  fireEvent.pointerUp(grip, { pointerId: 1, clientY: 130 })
  document.documentElement.removeAttribute('data-reduce-motion')
})

it('cancels the lift on both reduced-motion paths', () => {
  const css = readFileSync('src/ui/sheets/sheets.css', 'utf8')
  expect(css).toMatch(/\.setup-row\[data-dragging\] \{[^}]*scale: 1\.03/)
  expect(css).toMatch(
    /@media \(prefers-reduced-motion: reduce\) \{[^@]*\.setup-row\[data-dragging\] \{\s*scale: none/,
  )
  expect(css).toMatch(
    /\[data-reduce-motion\] \.setup-row\[data-dragging\] \{\s*scale: none/,
  )
  expect(css).not.toContain('!important')
})

it('the placeholder reaches 4.5:1 on the input fill in light and dark', () => {
  const css = readFileSync('src/ui/sheets/sheets.css', 'utf8')
  expect(css).toMatch(/\.setup-input::placeholder \{\s*color: var\(--ink2\)/)
  // ink2 over card mixed 12% (the input fill), per theme.
  const mix = (fg: string, bg: string) => {
    const c = (h: string, i: number) => parseInt(h.slice(i, i + 2), 16)
    const out = [1, 3, 5].map((i) =>
      Math.round(c(fg, i) * 0.12 + c(bg, i) * 0.88)
        .toString(16)
        .padStart(2, '0'),
    )
    return `#${out.join('')}`
  }
  expect(
    contrastRatio('#5a6283', mix('#5a6283', '#ffffff')),
  ).toBeGreaterThanOrEqual(4.5)
  expect(
    contrastRatio('#aab2d6', mix('#aab2d6', '#1c2442')),
  ).toBeGreaterThanOrEqual(4.5)
})
