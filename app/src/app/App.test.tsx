import { fireEvent, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderApp } from '../test/renderApp'
import { play, startedGame } from '../test/play'

const running = () => play(startedGame(['Ala', 'Ola']))

it('renders the app title', () => {
  renderApp(running())
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
    'Triominos',
  )
})

it('opens the setup sheet when there is no game', () => {
  renderApp()
  expect(screen.getByRole('dialog', { name: 'Nowa gra' })).toBeVisible()
})

it('switches tabs and titles', () => {
  renderApp(running())
  fireEvent.click(screen.getByRole('button', { name: 'Ranking' }))
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Ranking')
  expect(screen.getByRole('button', { name: 'Ranking' })).toHaveAttribute(
    'aria-current',
    'page',
  )
  expect(screen.getByRole('button', { name: 'Gra' })).not.toHaveAttribute(
    'aria-current',
  )
})

it('shows the round and disables undo until something can be undone', () => {
  renderApp(running())
  expect(screen.getByText('Runda 1')).toBeVisible()
  expect(screen.getByRole('button', { name: 'Cofnij' })).toBeDisabled()
})

it('disables ending the round without a game', () => {
  renderApp()
  expect(screen.getByRole('button', { name: 'Koniec rundy' })).toBeDisabled()
})

it('closes a sheet on Escape and backdrop click only when a game exists', () => {
  renderApp()
  fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
  expect(screen.getByRole('dialog')).toBeVisible()
  fireEvent.click(screen.getByRole('dialog').parentElement!)
  expect(screen.getByRole('dialog')).toBeVisible()
})

it('closes the new game sheet when a game exists', () => {
  renderApp(running())
  fireEvent.click(screen.getByRole('button', { name: 'Nowa gra' }))
  fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
  expect(screen.queryByRole('dialog')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Nowa gra' }))
  fireEvent.click(screen.getByRole('dialog').parentElement!)
  expect(screen.queryByRole('dialog')).toBeNull()
})

it('enables undo after a saved move and disables it again after undoing', () => {
  renderApp(
    play([
      ...startedGame(['A', 'B']),
      { type: 'selectSum', tileSum: 5 },
      { type: 'saveMove' },
    ]),
  )
  const undo = screen.getByRole('button', { name: 'Cofnij' })
  expect(undo).toBeEnabled()
  fireEvent.click(undo)
  expect(undo).toBeDisabled()
})

describe('modal sheet', () => {
  const shellParts = (container: HTMLElement) => [
    container.querySelector('.shell-bar')!,
    container.querySelector('main')!,
    container.querySelector('nav')!,
  ]

  it('makes the page behind it inert, and only while it is open', () => {
    const { container } = renderApp(running())
    for (const el of shellParts(container))
      expect(el).not.toHaveAttribute('inert')
    fireEvent.click(screen.getByRole('button', { name: 'Nowa gra' }))
    for (const el of shellParts(container)) expect(el).toHaveAttribute('inert')
    // The dock lives in <main>; the sheet itself is outside the inert parts.
    expect(
      screen.getByRole('button', { name: /Zapisz ruch/ }).closest('[inert]'),
    ).not.toBeNull()
    expect(screen.getByRole('dialog').closest('[inert]')).toBeNull()
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
    for (const el of shellParts(container))
      expect(el).not.toHaveAttribute('inert')
  })

  it('moves focus into the sheet and Escape still closes it', () => {
    renderApp(running())
    fireEvent.click(screen.getByRole('button', { name: 'Nowa gra' }))
    expect(screen.getByRole('dialog')).toHaveFocus()
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('returns focus to the opener on close', () => {
    renderApp(running())
    const opener = screen.getByRole('button', { name: 'Nowa gra' })
    opener.focus()
    fireEvent.click(opener)
    expect(opener).not.toHaveFocus()
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
    expect(opener).toHaveFocus()
  })
})
