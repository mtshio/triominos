// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { isSavedDocV2, toSavedDoc } from '../storage/schema'
import { appReducer } from './reducer'
import { initialUndoableState, withUndo } from './undo'
import { initialAppState } from './initial'
import type { Action } from './actions'

function mulberry32(seed: number): () => number {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function generator(rand: () => number): () => Action {
  const pick = <T>(xs: readonly T[]): T => xs[Math.floor(rand() * xs.length)]
  const junk: unknown[] = [-1, 0, 0.5, 1, 3, 16, 250, NaN, null, 'x', 99, {}]
  const ids = ['p1', 'p2', 'p3', 'p4', 'p9']
  const bad = (): never => pick(junk) as never
  const maybe = <T>(valid: () => T): T => (rand() < 0.3 ? bad() : valid())
  const makers: (() => Action)[] = [
    () => ({ type: 'openNewGame' }),
    () => ({ type: 'closeSheet' }),
    () => ({
      type: 'switchTab',
      tab: maybe(() => pick(['game', 'rank', 'history', 'settings'] as const)),
    }),
    () => ({
      type: 'setupCount',
      count: maybe(() => pick([2, 3, 4] as const)),
    }),
    () => ({
      type: 'setupName',
      index: maybe(() => Math.floor(rand() * 4)),
      name: maybe(() => pick(['', 'Ann', ' Bo '])),
    }),
    () => ({
      type: 'setupMove',
      from: maybe(() => Math.floor(rand() * 4)),
      to: maybe(() => Math.floor(rand() * 4)),
    }),
    () => ({
      type: 'setupLimit',
      limit: maybe(() => pick([null, 200, 300, 400, 500] as const)),
    }),
    () => ({
      type: 'setupStarter',
      index: maybe(() => Math.floor(rand() * 4)),
    }),
    () => ({ type: 'startGame' }),
    () => ({
      type: 'selectSum',
      tileSum: maybe(() =>
        rand() < 0.1 ? 'none' : 3 + Math.floor(rand() * 13),
      ),
    }),
    () => ({
      type: 'selectBonus',
      bonus: maybe(() => pick([0, 40, 50, 60, 70] as const)),
    }),
    () => ({
      type: 'selectDrawn',
      drawn: maybe(() => pick([0, 1, 2, 3] as const)),
    }),
    () => ({ type: 'setCurrentPlayer', playerId: pick(ids) }),
    () => ({ type: 'saveMove' }),
    () => ({ type: 'openEndRound' }),
    () => ({
      type: 'endRoundMode',
      mode: pick([...ids, 'blocked']),
    }),
    () => ({
      type: 'endRoundRack',
      playerId: pick(ids),
      value: maybe(() =>
        pick(['', '0', '5', '12', 'x', '1000', '9'.repeat(400)]),
      ),
    }),
    () => ({ type: 'saveEndRound' }),
    () => ({ type: 'undo' }),
  ]
  return () => pick(makers)()
}

describe('reducer invariant: the guard accepts every reachable state', () => {
  const reduce = withUndo(appReducer)
  it.each([1, 2, 3, 4, 5])('seed %i', (seed) => {
    const next = generator(mulberry32(seed))
    let state = initialUndoableState()
    for (let i = 0; i < 4000; i++) {
      const action = next()
      expect(() => {
        state = reduce(state, action)
      }, JSON.stringify(action)).not.toThrow()
      expect(
        isSavedDocV2(toSavedDoc(state)),
        `step ${i} ${JSON.stringify(action)}`,
      ).toBe(true)
    }
  })
})

describe('invalid payloads return the same state reference', () => {
  const started = appReducer(initialAppState(), { type: 'startGame' })
  const bad = (action: unknown): Action => action as Action
  it.each([
    ['selectSum 16', bad({ type: 'selectSum', tileSum: 16 })],
    ['selectDrawn 4', bad({ type: 'selectDrawn', drawn: 4 })],
    ['setupStarter 0.5', bad({ type: 'setupStarter', index: 0.5 })],
    ['setupLimit 250', bad({ type: 'setupLimit', limit: 250 })],
    ['selectBonus 45', bad({ type: 'selectBonus', bonus: 45 })],
    ['switchTab nope', bad({ type: 'switchTab', tab: 'nope' })],
  ])('%s', (_name, action) => {
    expect(appReducer(started, action)).toBe(started)
  })
})
