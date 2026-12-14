// @vitest-environment node
// Worked examples from docs/game-rules.md §8, replayed against the rules.
import { describe, expect, it } from 'vitest'
import {
  nextStarter,
  scoreRoundEnd,
  scoreTurn,
  updateLimitReached,
  winners,
  type PlayerId,
  type RoundEnd,
  type Scores,
  type Turn,
} from './index'

function applyTurn(scores: Scores, id: PlayerId, turn: Turn): Scores {
  return { ...scores, [id]: scores[id]! + scoreTurn(turn).total }
}

function applyRoundEnd(
  scores: Scores,
  end: RoundEnd,
  playerIds: PlayerId[],
): Scores {
  const delta = scoreRoundEnd(end, playerIds)
  const next: Record<PlayerId, number> = { ...scores }
  for (const id of playerIds) next[id] = scores[id]! + delta[id]!
  return next
}

const tile = (tileSum: number, bonus: 0 | 40 | 50 | 60 | 70 = 0) =>
  ({ kind: 'tile', tileSum, bonus }) as const
const noTile = { kind: 'noTile' } as const

describe('§8.1 single moves', () => {
  const rows: [string, Turn, number][] = [
    ['plays 2-3-4', { placement: tile(9), drawn: 0 }, 9],
    ['plays 0-0-0', { placement: tile(0), drawn: 0 }, 0],
    [
      'plays 5-5-5 closing a hexagon',
      { placement: tile(15, 50), drawn: 0 },
      65,
    ],
    ['draws 1, plays 1-2-4', { placement: tile(7), drawn: 1 }, 2],
    [
      'draws 2, plays 3-4-5 with a bridge',
      { placement: tile(12, 40), drawn: 2 },
      42,
    ],
    ['draws 3, plays 1-1-1', { placement: tile(3), drawn: 3 }, -12],
    ['draws 3, cannot play', { placement: noTile, drawn: 3 }, -25],
    ['must draw, pool empty', { placement: noTile, drawn: 0 }, 0],
    ['draws 2, pool empty, cannot play', { placement: noTile, drawn: 2 }, -10],
  ]
  it.each(rows)('%s', (_name, turn, points) => {
    expect(scoreTurn(turn).total).toBe(points)
  })
})

describe('§8.2 full round', () => {
  const ids = ['ana', 'ben', 'cy']
  const moves: [PlayerId, Turn, Scores][] = [
    ['ana', { placement: tile(12), drawn: 0 }, { ana: 12, ben: 0, cy: 0 }],
    ['ben', { placement: tile(9), drawn: 0 }, { ana: 12, ben: 9, cy: 0 }],
    ['cy', { placement: tile(7), drawn: 1 }, { ana: 12, ben: 9, cy: 2 }],
    ['ana', { placement: tile(8, 40), drawn: 0 }, { ana: 60, ben: 9, cy: 2 }],
    ['ben', { placement: noTile, drawn: 3 }, { ana: 60, ben: -16, cy: 2 }],
    ['cy', { placement: tile(3, 50), drawn: 0 }, { ana: 60, ben: -16, cy: 55 }],
    ['ana', { placement: tile(15), drawn: 0 }, { ana: 75, ben: -16, cy: 55 }],
    ['ben', { placement: tile(10), drawn: 2 }, { ana: 75, ben: -16, cy: 55 }],
    ['cy', { placement: tile(11), drawn: 0 }, { ana: 75, ben: -16, cy: 66 }],
    [
      'ana',
      { placement: tile(7, 60), drawn: 0 },
      { ana: 142, ben: -16, cy: 66 },
    ],
  ]

  it('replays the ten moves and the going-out bonus', () => {
    let scores: Scores = { ana: 0, ben: 0, cy: 0 }
    moves.forEach(([id, turn, expected], i) => {
      scores = applyTurn(scores, id, turn)
      expect(scores, `move ${i + 1}`).toEqual(expected)
    })

    const end: RoundEnd = {
      kind: 'wentOut',
      playerId: 'ana',
      racks: { ben: 17, cy: 10 },
    }
    scores = applyRoundEnd(scores, end, ids)
    expect(scores).toEqual({ ana: 194, ben: -16, cy: 66 })
    expect(nextStarter(end, 'ana')).toBe('ana')
    expect(updateLimitReached(false, scores, 400)).toBe(false)
  })
})

describe('§8.3 blocked round', () => {
  it('each player loses their own rack', () => {
    const end: RoundEnd = {
      kind: 'blocked',
      racks: { ana: 12, ben: 0, cy: 23 },
    }
    const scores = applyRoundEnd({ ana: 194, ben: -16, cy: 66 }, end, [
      'ana',
      'ben',
      'cy',
    ])
    expect(scores).toEqual({ ana: 182, ben: -16, cy: 43 })
  })
})

describe('§8.4 last round', () => {
  it('Cy wins although Ana reached the limit first (R6.2, R6.3, E9)', () => {
    const limit = 400
    let scores: Scores = { ana: 370, ben: 300, cy: 360 }
    let reached = false

    scores = applyTurn(scores, 'ana', { placement: tile(0, 40), drawn: 0 })
    expect(scores.ana).toBe(410)
    reached = updateLimitReached(reached, scores, limit)
    expect(reached).toBe(true)

    scores = applyTurn(scores, 'ana', { placement: noTile, drawn: 3 })
    expect(scores.ana).toBe(385)
    reached = updateLimitReached(reached, scores, limit)
    expect(reached).toBe(true)

    scores = applyTurn(scores, 'cy', { placement: tile(12), drawn: 0 })
    expect(scores.cy).toBe(372)

    scores = applyRoundEnd(
      scores,
      { kind: 'wentOut', playerId: 'cy', racks: { ana: 5, ben: 0 } },
      ['ana', 'ben', 'cy'],
    )
    expect(scores).toEqual({ ana: 385, ben: 300, cy: 402 })
    reached = updateLimitReached(reached, scores, limit)
    expect(reached).toBe(true)
    expect(winners(scores, ['ana', 'ben', 'cy'])).toEqual(['cy'])
  })
})

describe('edge cases', () => {
  it('E4 pool empty at the start of a turn: skip for 0', () => {
    expect(scoreTurn({ placement: noTile, drawn: 0 })).toEqual({
      total: 0,
      lines: [{ kind: 'pass', points: 0 }],
    })
  })

  it('E7 last tile 1-1-5 closes a double hexagon, then going out', () => {
    const ids = ['ana', 'ben']
    let scores: Scores = { ana: 100, ben: 100 }
    scores = applyTurn(scores, 'ana', { placement: tile(7, 60), drawn: 0 })
    expect(scores.ana).toBe(167)
    scores = applyRoundEnd(
      scores,
      { kind: 'wentOut', playerId: 'ana', racks: { ben: 9 } },
      ids,
    )
    expect(scores).toEqual({ ana: 201, ben: 100 })
  })

  it('E10 two players pass the limit in one round: highest wins', () => {
    const ids = ['ana', 'ben', 'cy']
    let scores: Scores = { ana: 390, ben: 395, cy: 100 }
    scores = applyTurn(scores, 'ana', { placement: tile(12), drawn: 0 })
    scores = applyTurn(scores, 'ben', { placement: tile(15, 50), drawn: 0 })
    expect(scores).toEqual({ ana: 402, ben: 460, cy: 100 })
    expect(updateLimitReached(false, scores, 400)).toBe(true)
    expect(winners(scores, ids)).toEqual(['ben'])
  })
})
