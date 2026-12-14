// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { board, crownHolder, crowned, ranking } from './board'
import { blocked, game, gameWithScores, tileMove } from './testGame'

describe('board', () => {
  it('ranks, gaps and bar for a sole leader with a shared second place', () => {
    expect(board(gameWithScores([100, 60, 60]))).toMatchObject([
      { rank: 1, gap: { kind: 'lead', by: 40 }, barPercent: 25 },
      { rank: 2, gap: { kind: 'behind', by: 40 }, barPercent: 15 },
      { rank: 2, gap: { kind: 'behind', by: 40 } },
    ])
  })

  it('marks everyone tied at the top as tied', () => {
    expect(board(gameWithScores([80, 80])).map((r) => r.gap)).toEqual([
      { kind: 'tied' },
      { kind: 'tied' },
    ])
  })

  it('clamps the bar to 0-100 against the limit', () => {
    expect(
      board(gameWithScores([450, -20], 400)).map((r) => r.barPercent),
    ).toEqual([100, 0])
  })

  it('scales the bar to the leader when there is no limit', () => {
    expect(
      board(gameWithScores([50, 100], null)).map((r) => r.barPercent),
    ).toEqual([50, 100])
  })

  it('has empty bars with no limit and no positive score', () => {
    expect(
      board(gameWithScores([0, 0], null)).map((r) => r.barPercent),
    ).toEqual([0, 0])
  })

  it('returns rows in turn order with player ids', () => {
    expect(board(gameWithScores([1, 2, 3])).map((r) => r.playerId)).toEqual([
      'p1',
      'p2',
      'p3',
    ])
  })
})

describe('ranking', () => {
  it('sorts by score and keeps turn order on ties', () => {
    expect(ranking(gameWithScores([10, 30, 30]))).toEqual(['p2', 'p3', 'p1'])
  })
})

describe('crown', () => {
  const fresh = game(2)

  it('has no holder in a fresh game', () => {
    expect(crownHolder(fresh)).toBeNull()
    expect(crowned(fresh)).toEqual([])
  })

  it('crowns the first sole leader', () => {
    const g = game(2, [tileMove('p1', 10)])
    expect(crownHolder(g)).toBe('p1')
    expect(crowned(g)).toEqual(['p1'])
  })

  it('keeps the holder on a tie and crowns everyone tied', () => {
    const g = game(2, [tileMove('p1', 10), tileMove('p2', 10)])
    expect(crownHolder(g)).toBe('p1')
    expect(crowned(g)).toEqual(['p1', 'p2'])
  })

  it('passes the crown when another player takes the sole lead', () => {
    const g = game(2, [
      tileMove('p1', 10),
      tileMove('p2', 10),
      tileMove('p2', 5),
    ])
    expect(crownHolder(g)).toBe('p2')
    expect(crowned(g)).toEqual(['p2'])
  })

  it('has no holder while nobody has led alone', () => {
    const g = game(2, [tileMove('p1', 0), tileMove('p2', 0)])
    expect(crownHolder(g)).toBeNull()
    expect(crowned(g)).toEqual([])
  })

  it('does not crown a transient leader inside a blocked round end', () => {
    // p1 and p2 tie at 10; blocked: p1 -5 then p2 -20 then p3 -8 is one step.
    // After p1's entry alone p2 would lead; applied together p1 leads.
    const g = game(3, [
      tileMove('p1', 10),
      tileMove('p2', 10),
      tileMove('p3', 0),
      blocked('p1', -5),
      blocked('p2', -20),
      blocked('p3', -8),
    ])
    expect(crownHolder(g)).toBe('p1')
  })

  it('treats blocked entries of different rounds as separate steps', () => {
    const g = game(2, [
      tileMove('p1', 10),
      blocked('p1', -5, 1),
      blocked('p2', -1, 2),
    ])
    // after round 1 block: p1 5, p2 0 -> p1; then p2 -1 -> p1 still
    expect(crownHolder(g)).toBe('p1')
  })
})
