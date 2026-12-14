// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { appReducer } from './reducer'
import { initialAppState } from './initial'
import { withUndo, initialUndoableState } from './undo'
import { endRoundPreview, gameWinners, parseRack, scores } from './selectors'
import type { Action } from './actions'
import type { AppState, GameState, HistoryEntry } from './types'

function started(
  count: 2 | 3 | 4 = 3,
  limit: 200 | 400 | null = 400,
): AppState {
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

function move(playerId: string, points: number): HistoryEntry {
  return {
    kind: 'move',
    round: 1,
    playerId,
    turn: { placement: { kind: 'tile', tileSum: 5, bonus: 0 }, drawn: 0 },
    points,
  }
}

function withGame(s: AppState, patch: Partial<GameState>): AppState {
  return { ...s, game: { ...game(s), ...patch } }
}

const open: Action = { type: 'openEndRound' }
const rack = (playerId: string, value: string): Action => ({
  type: 'endRoundRack',
  playerId,
  value,
})
const out = (playerId: string): Action => ({
  type: 'endRoundMode',
  mode: playerId,
})

describe('end of round', () => {
  it('openEndRound opens the sheet with an empty form', () => {
    const s = run(started(), open)
    expect(s.ui.sheet).toBe('endRound')
    expect(s.ui.endRound).toEqual({ mode: null, racks: {} })
  })

  it("R5.2 going out adds 25 plus opponents' racks", () => {
    const s = run(
      started(),
      open,
      out('p1'),
      rack('p2', '17'),
      rack('p3', '10'),
      { type: 'saveEndRound' },
    )
    expect(scores(game(s))).toEqual({ p1: 52, p2: 0, p3: 0 })
    expect(game(s).history).toEqual([
      {
        kind: 'wentOut',
        round: 1,
        playerId: 'p1',
        points: 52,
        opponentsRacks: 27,
      },
    ])
  })

  it('R5.2 the rack of the player who went out is ignored', () => {
    const s = run(
      started(),
      open,
      out('p1'),
      rack('p1', 'abc'),
      rack('p2', '5'),
      {
        type: 'saveEndRound',
      },
    )
    expect(scores(game(s)).p1).toBe(30)
  })

  it('R5.3 opponents lose nothing when a player goes out', () => {
    const s = run(started(), open, out('p2'), rack('p1', '9'), {
      type: 'saveEndRound',
    })
    expect(scores(game(s))).toEqual({ p1: 0, p2: 34, p3: 0 })
    expect(game(s).history).toHaveLength(1)
  })

  it('R5.4 the player who went out starts the next round', () => {
    const s = run(started(), open, out('p3'), { type: 'saveEndRound' })
    expect(game(s).currentPlayerId).toBe('p3')
  })

  it('R5.7 after a block the current player stays', () => {
    const s = run(
      started(),
      { type: 'setCurrentPlayer', playerId: 'p2' },
      open,
      { type: 'endRoundMode', mode: 'blocked' },
      { type: 'saveEndRound' },
    )
    expect(game(s).currentPlayerId).toBe('p2')
  })

  it("R5.6 blocked round subtracts each player's own rack", () => {
    const s = run(
      started(),
      open,
      { type: 'endRoundMode', mode: 'blocked' },
      rack('p1', '4'),
      rack('p3', '12'),
      { type: 'saveEndRound' },
    )
    expect(game(s).history).toEqual([
      { kind: 'blocked', round: 1, playerId: 'p1', points: -4, rack: 4 },
      { kind: 'blocked', round: 1, playerId: 'p2', points: 0, rack: 0 },
      { kind: 'blocked', round: 1, playerId: 'p3', points: -12, rack: 12 },
    ])
  })

  it('round number goes up and the draft resets', () => {
    const s = run(
      started(),
      { type: 'selectSum', tileSum: 9 },
      open,
      out('p1'),
      { type: 'saveEndRound' },
    )
    expect(game(s).round).toBe(2)
    expect(game(s).draft).toEqual({ tileSum: null, bonus: 0, drawn: 0 })
    expect(s.ui.endRound).toBeNull()
    expect(s.ui.sheet).toBeNull()
  })

  it('saveEndRound without a mode does nothing', () => {
    const s = run(started(), open)
    expect(appReducer(s, { type: 'saveEndRound' })).toBe(s)
  })

  it.each(['-1', '2.5', 'abc'])(
    'saveEndRound with an invalid rack (%s) does nothing',
    (bad) => {
      const s = run(started(), open, out('p1'), rack('p2', bad))
      expect(appReducer(s, { type: 'saveEndRound' })).toBe(s)
    },
  )

  it('an empty rack counts as 0', () => {
    const s = run(started(), open, out('p1'), rack('p2', ''), {
      type: 'saveEndRound',
    })
    expect(scores(game(s)).p1).toBe(25)
  })

  it('actions that make no sense return the same state', () => {
    const noForm = started()
    for (const a of [
      out('p1'),
      rack('p1', '3'),
      { type: 'saveEndRound' } as Action,
    ]) {
      expect(appReducer(noForm, a)).toBe(noForm)
    }
    const initial = initialAppState()
    for (const a of [
      open,
      out('p1'),
      rack('p1', '3'),
      { type: 'saveEndRound' } as Action,
    ]) {
      expect(appReducer(initial, a)).toBe(initial)
    }
    const opened = run(started(), open)
    expect(appReducer(opened, out('p9'))).toBe(opened)
  })

  it('openNewGame clears the end-round form', () => {
    const s = run(started(), open, { type: 'openNewGame' })
    expect(s.ui.sheet).toBe('setup')
    expect(s.ui.endRound).toBeNull()
  })
})

describe('game over', () => {
  it('R6.2 game over sheet opens when a score reaches the limit at round end', () => {
    const s = run(
      withGame(started(2, 200), { history: [move('p1', 180)] }),
      open,
      out('p1'),
      { type: 'saveEndRound' },
    )
    expect(s.ui.sheet).toBe('gameOver')
    expect(game(s).round).toBe(2)
  })

  it('R6.5 E9 game over sheet opens when the limit was reached mid-round and lost again', () => {
    const s = run(
      withGame(started(2, 200), {
        history: [move('p1', 205), move('p1', -25)],
        limitReachedThisRound: true,
      }),
      open,
      out('p2'),
      { type: 'saveEndRound' },
    )
    expect(scores(game(s)).p1).toBe(180)
    expect(scores(game(s)).p2).toBe(25 + 0)
    expect(s.ui.sheet).toBe('gameOver')
  })

  it('no limit never opens game over', () => {
    const s = run(
      withGame(started(2, null), { history: [move('p1', 10000)] }),
      open,
      out('p1'),
      { type: 'saveEndRound' },
    )
    expect(s.ui.sheet).toBeNull()
  })

  it('the limit flag resets for the next round', () => {
    const s = run(
      withGame(started(2, 200), {
        history: [move('p1', 205)],
        limitReachedThisRound: true,
      }),
      open,
      out('p2'),
      { type: 'saveEndRound' },
    )
    expect(game(s).limitReachedThisRound).toBe(false)
  })

  it('closeSheet from game over returns to the game', () => {
    const over = run(
      withGame(started(2, 200), { history: [move('p1', 205)] }),
      open,
      out('p2'),
      { type: 'saveEndRound' },
    )
    expect(over.ui.sheet).toBe('gameOver')
    const s = run(over, { type: 'closeSheet' })
    expect(s.ui.sheet).toBeNull()
    expect(s.game).toBe(over.game)
  })

  it('R6.5 E9 the limit stays reached when a later move drops the score below it', () => {
    let s = started(2, 200)
    const p1 = (): number => scores(game(s)).p1
    const turn = (...actions: Action[]) => {
      s = run(s, { type: 'setCurrentPlayer', playerId: 'p1' }, ...actions)
    }
    for (let i = 0; i < 20 && p1() < 200; i++) {
      turn(
        { type: 'selectSum', tileSum: 15 },
        { type: 'selectBonus', bonus: 70 },
        { type: 'saveMove' },
      )
    }
    expect(game(s).limitReachedThisRound).toBe(true)
    for (let i = 0; i < 20 && p1() >= 200; i++) {
      turn(
        { type: 'selectSum', tileSum: 'none' },
        { type: 'selectDrawn', drawn: 3 },
        { type: 'saveMove' },
      )
    }
    expect(p1()).toBeLessThan(200)
    s = run(s, open, out('p2'), { type: 'saveEndRound' })
    expect(s.ui.sheet).toBe('gameOver')
  })

  it('saveEndRound can be undone', () => {
    const reduce = withUndo(appReducer)
    const start = reduce(initialUndoableState(), { type: 'startGame' })
    const opened = [open, out('p1')].reduce(reduce, start)
    const saved = reduce(opened, { type: 'saveEndRound' })
    expect(saved.past).toHaveLength(1)
    const undone = reduce(saved, { type: 'undo' })
    expect(undone.app.game).toEqual(opened.app.game)
    expect(undone.app.game?.history).toHaveLength(0)
  })

  it('R6.7 gameWinners returns tied players in turn order', () => {
    const s = withGame(started(3), {
      history: [move('p3', 50), move('p1', 50), move('p2', 10)],
    })
    expect(gameWinners(game(s))).toEqual(['p1', 'p3'])
  })
})

describe('endRoundPreview and parseRack', () => {
  it('previews going out', () => {
    const g = game(started())
    expect(
      endRoundPreview(g, { mode: 'p2', racks: { p1: '3', p3: '4' } }),
    ).toEqual({ p1: 0, p2: 32, p3: 0 })
  })

  it('previews a blocked round', () => {
    const g = game(started())
    expect(
      endRoundPreview(g, { mode: 'blocked', racks: { p1: '3', p3: '4' } }),
    ).toEqual({ p1: -3, p2: 0, p3: -4 })
  })

  it('is null while the mode is unset or a relevant rack is invalid', () => {
    const g = game(started())
    expect(endRoundPreview(g, { mode: null, racks: {} })).toBeNull()
    expect(endRoundPreview(g, { mode: 'p1', racks: { p2: 'x' } })).toBeNull()
    expect(
      endRoundPreview(g, { mode: 'blocked', racks: { p1: 'x' } }),
    ).toBeNull()
  })

  it.each([
    ['', 0],
    [undefined, 0],
    ['7', 7],
    [' 7 ', 7],
    ['-1', null],
    ['2.5', null],
    ['x', null],
  ])('parseRack(%j) is %j', (input, expected) => {
    expect(parseRack(input)).toBe(expected)
  })
})
