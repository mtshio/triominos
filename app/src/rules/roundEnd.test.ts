// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { nextStarter, scoreRoundEnd, type RoundEnd } from './roundEnd'

const players = ['ana', 'ben', 'cy']

describe('scoreRoundEnd', () => {
  const wentOut: RoundEnd = {
    kind: 'wentOut',
    playerId: 'ana',
    racks: { ben: 17, cy: 10 },
  }

  it('R5.2 went out', () => {
    expect(scoreRoundEnd(wentOut, players)).toEqual({ ana: 52, ben: 0, cy: 0 })
  })

  it('R5.3 opponents lose nothing', () => {
    const delta = scoreRoundEnd(wentOut, players)
    expect(delta.ben).toBe(0)
    expect(delta.cy).toBe(0)
  })

  it('Review focus: own rack ignored', () => {
    const end: RoundEnd = {
      kind: 'wentOut',
      playerId: 'ana',
      racks: { ana: 9, ben: 17, cy: 10 },
    }
    expect(scoreRoundEnd(end, players).ana).toBe(52)
  })

  it('R5.6 blocked', () => {
    const end: RoundEnd = {
      kind: 'blocked',
      racks: { ana: 12, ben: 0, cy: 23 },
    }
    expect(scoreRoundEnd(end, players)).toEqual({ ana: -12, ben: 0, cy: -23 })
  })

  it('E12 blocked with empty rack', () => {
    const end: RoundEnd = {
      kind: 'blocked',
      racks: { ana: 12, ben: 0, cy: 23 },
    }
    expect(scoreRoundEnd(end, players).ben).toBe(0)
  })

  it('Missing rack counts as 0', () => {
    const end: RoundEnd = {
      kind: 'wentOut',
      playerId: 'ana',
      racks: { ben: 17 },
    }
    expect(scoreRoundEnd(end, players)).toEqual({ ana: 42, ben: 0, cy: 0 })
  })

  it.each([-1, 2.5, NaN])('throws RangeError on rack %s', (rack) => {
    const end: RoundEnd = { kind: 'blocked', racks: { ben: rack } }
    expect(() => scoreRoundEnd(end, players)).toThrow(RangeError)
  })

  it('throws RangeError on a rack for an unknown player', () => {
    const end: RoundEnd = { kind: 'blocked', racks: { zoe: 5 } }
    expect(() => scoreRoundEnd(end, players)).toThrow(RangeError)
  })

  it('throws RangeError when the player who went out is unknown', () => {
    const end: RoundEnd = { kind: 'wentOut', playerId: 'zoe', racks: {} }
    expect(() => scoreRoundEnd(end, players)).toThrow(RangeError)
  })
})

describe('nextStarter', () => {
  it('R5.4 next starter after going out', () => {
    const end: RoundEnd = { kind: 'wentOut', playerId: 'ben', racks: {} }
    expect(nextStarter(end, 'cy')).toBe('ben')
  })

  it('R5.7 next starter after a block', () => {
    expect(nextStarter({ kind: 'blocked', racks: {} }, 'cy')).toBe('cy')
  })
})
