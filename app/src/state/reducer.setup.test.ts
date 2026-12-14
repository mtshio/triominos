// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { appReducer } from './reducer'
import { initialAppState } from './initial'
import type { AppState, SetupForm } from './types'

function withSetup(patch: Partial<SetupForm>): AppState {
  const s = initialAppState()
  return { ...s, ui: { ...s.ui, setup: { ...s.ui.setup, ...patch } } }
}

function started(): AppState {
  return appReducer(
    withSetup({ count: 3, names: ['A', 'B', 'C', ''], limit: 300 }),
    { type: 'startGame' },
  )
}

describe('new-game setup', () => {
  it('initial state opens the setup sheet with no game (§4.1)', () => {
    const s = initialAppState()
    expect(s.game).toBeNull()
    expect(s.ui.sheet).toBe('setup')
    expect(s.ui.tab).toBe('game')
    expect(s.ui.setup).toEqual({
      count: 2,
      names: ['', '', '', ''],
      limit: 400,
      starter: 0,
    })
  })

  it('startGame creates players p1..pN from setup, trims names, sets limit, round 1, empty history, empty draft, current = starter, closes sheet, tab game', () => {
    const base = withSetup({
      count: 3,
      names: [' Ania ', 'Bartek', '', 'x'],
      limit: 300,
      starter: 2,
    })
    const s = appReducer(
      { ...base, ui: { ...base.ui, tab: 'rank' } },
      { type: 'startGame' },
    )
    expect(s.game).toEqual({
      players: [
        { id: 'p1', name: 'Ania' },
        { id: 'p2', name: 'Bartek' },
        { id: 'p3', name: '' },
      ],
      currentPlayerId: 'p3',
      limit: 300,
      round: 1,
      history: [],
      draft: { tileSum: null, bonus: 0, drawn: 0 },
      limitReachedThisRound: false,
    })
    expect(s.ui.sheet).toBeNull()
    expect(s.ui.tab).toBe('game')
  })

  it('setupCount lowers starter to 0 when it no longer exists', () => {
    let s = withSetup({ count: 4, starter: 3 })
    s = appReducer(s, { type: 'setupCount', count: 2 })
    expect(s.ui.setup.count).toBe(2)
    expect(s.ui.setup.starter).toBe(0)
  })

  it('setupCount keeps a starter that still exists', () => {
    const s = appReducer(withSetup({ count: 4, starter: 1 }), {
      type: 'setupCount',
      count: 3,
    })
    expect(s.ui.setup.starter).toBe(1)
  })

  it('setupName, setupLimit and setupStarter update the form', () => {
    let s = initialAppState()
    s = appReducer(s, { type: 'setupName', index: 1, name: 'Bo' })
    s = appReducer(s, { type: 'setupLimit', limit: null })
    s = appReducer(s, { type: 'setupStarter', index: 1 })
    expect(s.ui.setup.names[1]).toBe('Bo')
    expect(s.ui.setup.limit).toBeNull()
    expect(s.ui.setup.starter).toBe(1)
  })

  it('setupMove reorders names and the starter follows its player', () => {
    const s = appReducer(
      withSetup({ count: 3, names: ['A', 'B', 'C', ''], starter: 0 }),
      { type: 'setupMove', from: 0, to: 2 },
    )
    expect(s.ui.setup.names).toEqual(['B', 'C', 'A', ''])
    expect(s.ui.setup.starter).toBe(2)
  })

  it('setupMove keeps the starter on the same player when another one moves past it', () => {
    const s = appReducer(
      withSetup({ count: 3, names: ['A', 'B', 'C', ''], starter: 1 }),
      { type: 'setupMove', from: 0, to: 2 },
    )
    expect(s.ui.setup.names).toEqual(['B', 'C', 'A', ''])
    expect(s.ui.setup.starter).toBe(0)
  })

  it('setupMove ignores moves outside the active players', () => {
    const before = withSetup({ count: 2 })
    expect(appReducer(before, { type: 'setupMove', from: 0, to: 3 })).toBe(
      before,
    )
  })

  it('openNewGame prefills setup from the running game', () => {
    const open = appReducer(started(), { type: 'openNewGame' })
    expect(open.ui.sheet).toBe('setup')
    expect(open.ui.setup).toEqual({
      count: 3,
      names: ['A', 'B', 'C', ''],
      limit: 300,
      starter: 0,
    })
  })

  it('closeSheet does nothing when there is no game (§4.1)', () => {
    const s = initialAppState()
    expect(appReducer(s, { type: 'closeSheet' })).toBe(s)
  })

  it('closeSheet closes the sheet and clears endRound when a game exists', () => {
    const s = started()
    const open: AppState = {
      ...s,
      ui: {
        ...s.ui,
        sheet: 'endRound',
        endRound: { mode: 'blocked', racks: {} },
      },
    }
    const closed = appReducer(open, { type: 'closeSheet' })
    expect(closed.ui.sheet).toBeNull()
    expect(closed.ui.endRound).toBeNull()
  })

  it('switchTab sets the tab', () => {
    const s = appReducer(initialAppState(), { type: 'switchTab', tab: 'rank' })
    expect(s.ui.tab).toBe('rank')
  })
})
