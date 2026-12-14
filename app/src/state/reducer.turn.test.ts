// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { appReducer } from './reducer'
import { initialAppState } from './initial'
import { draftScore, draftTurn, scores } from './selectors'
import type { Action } from './actions'
import type { AppState, GameState, HistoryEntry } from './types'

function started(count: 2 | 3 | 4 = 3, limit: 200 | 400 = 400): AppState {
  const s = initialAppState()
  return appReducer(
    {
      ...s,
      ui: {
        ...s.ui,
        setup: { ...s.ui.setup, count, names: ['A', 'B', 'C', 'D'], limit },
      },
    },
    { type: 'startGame' },
  )
}

function run(state: AppState, ...actions: Action[]): AppState {
  return actions.reduce(appReducer, state)
}

function game(s: AppState): GameState {
  if (!s.game) throw new Error('no game')
  return s.game
}

function withHistory(s: AppState, history: HistoryEntry[]): AppState {
  return { ...s, game: { ...game(s), history } }
}

describe('turn entry and save move', () => {
  it('R3.6 saveMove records the move and its points', () => {
    const s = run(
      started(),
      { type: 'selectSum', tileSum: 12 },
      { type: 'selectBonus', bonus: 40 },
      { type: 'selectDrawn', drawn: 1 },
      { type: 'saveMove' },
    )
    const g = game(s)
    expect(g.history).toEqual([
      {
        kind: 'move',
        round: 1,
        playerId: 'p1',
        turn: { placement: { kind: 'tile', tileSum: 12, bonus: 40 }, drawn: 1 },
        points: 47,
      },
    ])
    expect(scores(g).p1).toBe(47)
  })

  it('R3.10 three draws with no tile scores -25', () => {
    const s = run(
      started(),
      { type: 'selectSum', tileSum: 'none' },
      { type: 'selectDrawn', drawn: 3 },
      { type: 'saveMove' },
    )
    expect(game(s).history[0]).toMatchObject({ points: -25 })
    expect(scores(game(s)).p1).toBe(-25)
  })

  it('saveMove passes the turn to the next player and wraps', () => {
    let s = started(3)
    const seen: string[] = []
    for (let i = 0; i < 3; i++) {
      s = run(s, { type: 'selectSum', tileSum: 5 }, { type: 'saveMove' })
      seen.push(game(s).currentPlayerId)
    }
    expect(seen).toEqual(['p2', 'p3', 'p1'])
  })

  it('saveMove resets the draft', () => {
    const s = run(
      started(),
      { type: 'selectSum', tileSum: 9 },
      { type: 'selectBonus', bonus: 50 },
      { type: 'selectDrawn', drawn: 2 },
      { type: 'saveMove' },
    )
    expect(game(s).draft).toEqual({ tileSum: null, bonus: 0, drawn: 0 })
  })

  it('saveMove with an empty draft does nothing', () => {
    const s = started()
    expect(appReducer(s, { type: 'saveMove' })).toBe(s)
  })

  it('saveMove while a sheet is open does nothing', () => {
    const s = run(
      started(),
      { type: 'selectSum', tileSum: 9 },
      { type: 'openNewGame' },
    )
    expect(appReducer(s, { type: 'saveMove' })).toBe(s)
  })

  it('saveMove with no game does nothing', () => {
    const s = initialAppState()
    expect(appReducer(s, { type: 'saveMove' })).toBe(s)
  })

  it('selectSum none clears the bonus', () => {
    const s = run(
      started(),
      { type: 'selectSum', tileSum: 9 },
      { type: 'selectBonus', bonus: 60 },
      { type: 'selectSum', tileSum: 'none' },
    )
    expect(game(s).draft).toEqual({ tileSum: 'none', bonus: 0, drawn: 0 })
  })

  it('selectBonus is ignored after none', () => {
    const s = run(started(), { type: 'selectSum', tileSum: 'none' })
    expect(appReducer(s, { type: 'selectBonus', bonus: 40 })).toBe(s)
  })

  it('selectors: draftTurn and draftScore are null until a sum is chosen', () => {
    const s = started()
    expect(draftTurn(game(s).draft)).toBeNull()
    expect(draftScore(game(s).draft)).toBeNull()
    const t = run(
      s,
      { type: 'selectSum', tileSum: 7 },
      { type: 'selectDrawn', drawn: 1 },
    )
    expect(draftTurn(game(t).draft)).toEqual({
      placement: { kind: 'tile', tileSum: 7, bonus: 0 },
      drawn: 1,
    })
    expect(draftScore(game(t).draft)?.total).toBe(2)
  })

  it('setCurrentPlayer changes the turn and clears the draft (§4.2)', () => {
    const s = run(
      started(),
      { type: 'selectSum', tileSum: 9 },
      { type: 'setCurrentPlayer', playerId: 'p3' },
    )
    expect(game(s).currentPlayerId).toBe('p3')
    expect(game(s).draft).toEqual({ tileSum: null, bonus: 0, drawn: 0 })
  })

  it('setCurrentPlayer ignores an unknown player', () => {
    const s = started()
    expect(appReducer(s, { type: 'setCurrentPlayer', playerId: 'p9' })).toBe(s)
  })
})

describe('limit reached during the round', () => {
  const p1At190: HistoryEntry = {
    kind: 'move',
    round: 1,
    playerId: 'p1',
    turn: { placement: { kind: 'tile', tileSum: 18, bonus: 0 }, drawn: 0 },
    points: 190,
  }

  it('R6.5 limit reached by a move sets limitReachedThisRound', () => {
    const s = run(
      withHistory(started(2, 200), [p1At190]),
      { type: 'selectSum', tileSum: 15 },
      { type: 'saveMove' },
    )
    expect(game(s).limitReachedThisRound).toBe(true)
  })

  it('R6.5 the flag stays true after scores drop', () => {
    let s = run(
      withHistory(started(2, 200), [p1At190]),
      { type: 'selectSum', tileSum: 15 },
      { type: 'saveMove' },
      { type: 'selectSum', tileSum: 5 },
      { type: 'saveMove' },
      { type: 'selectSum', tileSum: 'none' },
      { type: 'selectDrawn', drawn: 3 },
      { type: 'saveMove' },
    )
    expect(scores(game(s)).p1).toBe(180)
    expect(game(s).limitReachedThisRound).toBe(true)
    s = run(s, { type: 'selectSum', tileSum: 3 })
    expect(game(s).limitReachedThisRound).toBe(true)
  })
})
