// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { playerStats } from './playerStats'
import { records } from './records'
import { game, noTileMove, tileMove } from '../test/statsGame'

const byKind = (g: ReturnType<typeof game>) =>
  Object.fromEntries(records(playerStats(g)).map((r) => [r.kind, r]))

describe('records', () => {
  it('returns the four kinds in order', () => {
    expect(records(playerStats(game(2))).map((r) => r.kind)).toEqual([
      'bestMove',
      'mostBonuses',
      'bestAverage',
      'mostDrawn',
    ])
  })

  it('lists every holder of a tied best move in turn order', () => {
    const r = byKind(game(3, [tileMove('p3', 12), tileMove('p1', 12)]))
    expect(r.bestMove).toEqual({
      kind: 'bestMove',
      holders: ['p1', 'p3'],
      value: 12,
    })
  })

  it('has null value and everyone as holders for bestMove when nobody moved', () => {
    const r = byKind(game(2))
    expect(r.bestMove).toEqual({
      kind: 'bestMove',
      holders: ['p1', 'p2'],
      value: null,
    })
    expect(r.bestAverage).toEqual({
      kind: 'bestAverage',
      holders: ['p1', 'p2'],
      value: null,
    })
  })

  it('ignores players without a value for bestMove and bestAverage', () => {
    const r = byKind(game(2, [tileMove('p2', 3)]))
    expect(r.bestMove?.holders).toEqual(['p2'])
    expect(r.bestAverage).toMatchObject({ holders: ['p2'], value: 3 })
  })

  it('counts bonuses and drawn tiles, with zero held by everyone', () => {
    const r = byKind(game(2))
    expect(r.mostBonuses).toEqual({
      kind: 'mostBonuses',
      holders: ['p1', 'p2'],
      value: 0,
    })
    const g = game(2, [tileMove('p2', 4, 40, 2), noTileMove('p1', 1)])
    const r2 = byKind(g)
    expect(r2.mostBonuses).toMatchObject({ holders: ['p2'], value: 1 })
    expect(r2.mostDrawn).toMatchObject({ holders: ['p2'], value: 2 })
  })
})
