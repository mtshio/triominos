import { describe, expect, it } from 'vitest'
import { limitReached, updateLimitReached, winners } from './game'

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
    expect(winners({ ana: 385, ben: 200, cy: 402 })).toEqual(['cy'])
  })

  it('R6.7 E11 tie', () => {
    expect(winners({ ana: 300, ben: 300, cy: 10 })).toEqual(['ana', 'ben'])
  })

  it('Review focus: all equal / negative', () => {
    expect(winners({ ana: -5, ben: -5 })).toEqual(['ana', 'ben'])
  })

  it('empty record has no winners', () => {
    expect(winners({})).toEqual([])
  })
})
