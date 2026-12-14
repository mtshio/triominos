// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { playerStats } from './playerStats'
import { blocked, game, noTileMove, tileMove, wentOut } from '../test/statsGame'

const g = game(2, [
  tileMove('p1', 10),
  tileMove('p1', 5, 40, 1),
  tileMove('p1', 3, 70),
  tileMove('p2', 8, 50, 2),
  noTileMove('p2', 0),
  noTileMove('p2', 3),
  wentOut('p1', 30, 1),
  blocked('p2', -12, 2),
])
const [p1, p2] = playerStats(g)

describe('playerStats', () => {
  it('returns one entry per player in turn order', () => {
    expect(playerStats(g).map((s) => s.playerId)).toEqual(['p1', 'p2'])
  })

  it('counts moves, ignoring wentOut and blocked entries', () => {
    expect(p1?.moves).toBe(3)
    expect(p2?.moves).toBe(3)
  })

  it('sums move points and averages them', () => {
    expect(p1?.movePoints).toBe(123)
    expect(p1?.average).toBe(41)
    expect(playerStats(game(2))[0]?.average).toBeNull()
  })

  it('finds the best move or null', () => {
    expect(p1?.best).toBe(73)
    expect(playerStats(game(2))[0]?.best).toBeNull()
  })

  it('sums tile points only for placed tiles', () => {
    expect(p1?.tilePoints).toBe(18)
    expect(p2?.tilePoints).toBe(8)
  })

  it('counts bonuses per value with total count and points', () => {
    expect(p1?.bonuses).toEqual({ 40: 1, 50: 0, 60: 0, 70: 1 })
    expect(p1?.bonusCount).toBe(2)
    expect(p1?.bonusPoints).toBe(110)
    expect(p2?.bonuses).toEqual({ 40: 0, 50: 1, 60: 0, 70: 0 })
  })

  it('sums drawn tiles', () => {
    expect(p1?.drawn).toBe(1)
    expect(p2?.drawn).toBe(5)
  })

  it('counts both a pass and the no-move penalty as no move', () => {
    expect(p2?.noMove).toBe(2)
    expect(p1?.noMove).toBe(0)
  })

  it('counts rounds won from wentOut entries', () => {
    expect(p1?.roundsWon).toBe(1)
    expect(p2?.roundsWon).toBe(0)
  })

  it('includes blocked points in the score but nowhere else', () => {
    expect(p2?.score).toBe(11)
    expect(p2?.moves).toBe(3)
  })
})
