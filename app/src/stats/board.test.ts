// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { board, crownHolder, crowned, ranking } from './board'
import { blocked, game, gameWithScores, tileMove } from '../test/statsGame'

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
    // p1 10, p2 10 (holder p1). Blocked: p1 -10, p2 -30, p3 0 -> p1 0, p2 -20,
    // p3 0. Grouped: tie at top, holder stays p1. Ungrouped: after p1's entry
    // p2 would lead alone (10) and become holder.
    const g = game(3, [
      tileMove('p1', 10),
      tileMove('p2', 10),
      blocked('p1', -10),
      blocked('p2', -30),
      blocked('p3', 0),
    ])
    expect(crownHolder(g)).toBe('p1')
  })

  it('treats blocked entries of different rounds as separate steps', () => {
    // p1 10, p2 10 (holder p1). Round 1 block p1 -10 -> p2 leads alone and is
    // crowned; round 2 block p2 -10 -> tie, holder stays p2. Grouped as one
    // step it would be a tie and the holder would stay p1.
    const g = game(2, [
      tileMove('p1', 10),
      tileMove('p2', 10),
      blocked('p1', -10, 1),
      blocked('p2', -10, 2),
    ])
    expect(crownHolder(g)).toBe('p2')
  })
})
