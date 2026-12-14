// @vitest-environment node
import { describe, expect, it } from 'vitest'
import type { Limit } from './constants'
import { limitReached, updateLimitReached, winners } from './game'

const ids = ['ana', 'ben', 'cy']

describe('limitReached', () => {
  it('R6.4 reaching counts', () => {
    expect(limitReached({ ana: 400, ben: 10 }, 400)).toBe(true)
    expect(limitReached({ ana: 399 }, 400)).toBe(false)
  })

  it('R6.6 custom limit', () => {
    expect(limitReached({ ana: 200 }, 200)).toBe(true)
  })

  it('R6.6 no limit', () => {
    expect(limitReached({ ana: 10000 }, null)).toBe(false)
  })

  it.each([0, -1, NaN, 450])('R6.6 rejects limit %s', (limit) => {
    const bad = limit as unknown as Limit
    expect(() => limitReached({ ana: 10 }, bad)).toThrow(RangeError)
    expect(() => updateLimitReached(true, { ana: 10 }, bad)).toThrow(RangeError)
  })

  it('E10 two players over the limit in one round', () => {
    const scores = { ana: 410, ben: 425, cy: 100 }
    expect(limitReached(scores, 400)).toBe(true)
    expect(winners(scores, ids)).toEqual(['ben'])
  })
})

describe('updateLimitReached', () => {
  it('R6.5 E9 stays reached', () => {
    expect(updateLimitReached(true, { ana: 385 }, 400)).toBe(true)
    expect(updateLimitReached(false, { ana: 385 }, 400)).toBe(false)
    expect(updateLimitReached(false, { ana: 410 }, 400)).toBe(true)
  })
})

describe('winners', () => {
  it('R6.2 single winner', () => {
    expect(winners({ ana: 385, ben: 200, cy: 402 }, ids)).toEqual(['cy'])
  })

  it('R6.7 E11 tie', () => {
    expect(winners({ ana: 300, ben: 300, cy: 10 }, ids)).toEqual(['ana', 'ben'])
  })

  it('Review focus: all equal / negative', () => {
    expect(winners({ ana: -5, ben: -5 }, ids)).toEqual(['ana', 'ben'])
  })

  it('empty record has no winners', () => {
    expect(winners({}, ids)).toEqual([])
  })

  it('returns tied players in playerIds order, not key order', () => {
    expect(winners({ '2': 5, '10': 5 }, ['10', '2'])).toEqual(['10', '2'])
  })

  it('skips ids missing from scores', () => {
    expect(winners({ ana: 1 }, ['ghost', 'ana'])).toEqual(['ana'])
    expect(winners({ ana: 1 }, ['toString'])).toEqual([])
  })
})
