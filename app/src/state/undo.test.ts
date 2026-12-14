// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { appReducer } from './reducer'
import { UNDO_LIMIT, canUndo, initialUndoableState, withUndo } from './undo'
import type { Action } from './actions'
import type { UndoableState } from './undo'

const reduce = withUndo(appReducer)

function run(state: UndoableState, ...actions: Action[]): UndoableState {
  return actions.reduce(reduce, state)
}

function started(): UndoableState {
  return run(initialUndoableState(), { type: 'startGame' })
}

const save = (sum: number): Action[] => [
  { type: 'selectSum', tileSum: sum },
  { type: 'saveMove' },
]

describe('undo', () => {
  it('undo restores the game before the last move with its draft', () => {
    const before = run(
      started(),
      { type: 'selectSum', tileSum: 12 },
      { type: 'selectBonus', bonus: 40 },
    )
    const after = run(before, { type: 'saveMove' })
    expect(after.past).toHaveLength(1)
    const undone = run(after, { type: 'undo' })
    expect(undone.app.game).toEqual(before.app.game)
    expect(undone.app.game?.draft).toEqual({ tileSum: 12, bonus: 40, drawn: 0 })
    expect(undone.past).toHaveLength(0)
    expect(canUndo(undone)).toBe(false)
    expect(canUndo(after)).toBe(true)
  })

  it('undo closes any sheet', () => {
    const s = run(started(), ...save(5), { type: 'openEndRound' })
    expect(s.app.ui.sheet).toBe('endRound')
    expect(s.app.ui.endRound).not.toBeNull()
    const undone = run(s, { type: 'undo' })
    expect(undone.app.ui.sheet).toBeNull()
    expect(undone.app.ui.endRound).toBeNull()
  })

  it('undo with an empty stack does nothing', () => {
    const s = started()
    expect(reduce(s, { type: 'undo' })).toBe(s)
  })

  it('the stack keeps at most 60 snapshots', () => {
    let s = started()
    for (let i = 0; i < UNDO_LIMIT + 1; i++) s = run(s, ...save(3 + (i % 10)))
    expect(s.past).toHaveLength(UNDO_LIMIT)
    // the oldest snapshot (empty history) was dropped
    expect(s.past[0].history).toHaveLength(1)
    expect(s.past[UNDO_LIMIT - 1].history).toHaveLength(UNDO_LIMIT)
  })

  it('startGame over a running game can be undone (§4.1)', () => {
    const played = run(started(), ...save(7))
    const restarted = run(
      played,
      { type: 'openNewGame' },
      { type: 'startGame' },
    )
    expect(restarted.app.game?.history).toEqual([])
    expect(restarted.past).toHaveLength(2)
    const undone = run(restarted, { type: 'undo' })
    expect(undone.app.game).toEqual(played.app.game)
  })

  it('startGame without a game pushes nothing', () => {
    expect(started().past).toHaveLength(0)
  })

  it('draft-only actions push nothing', () => {
    const s = run(
      started(),
      { type: 'selectSum', tileSum: 9 },
      { type: 'selectBonus', bonus: 40 },
      { type: 'selectDrawn', drawn: 2 },
      { type: 'setCurrentPlayer', playerId: 'p2' },
      { type: 'switchTab', tab: 'rank' },
    )
    expect(s.past).toHaveLength(0)
  })

  it('a rejected saveMove pushes nothing', () => {
    const s = started()
    expect(reduce(s, { type: 'saveMove' })).toBe(s)
  })
})
