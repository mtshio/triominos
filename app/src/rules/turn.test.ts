// @vitest-environment node
import { describe, expect, it } from 'vitest'
import type { Bonus } from './constants'
import { scoreTurn, type Drawn, type Turn } from './turn'

const tile = (tileSum: number, bonus: Bonus, drawn: Drawn): Turn => ({
  placement: { kind: 'tile', tileSum, bonus },
  drawn,
})
const noTile = (drawn: Drawn): Turn => ({
  placement: { kind: 'noTile' },
  drawn,
})

describe('scoreTurn', () => {
  it('R3.6 tile only', () => {
    expect(scoreTurn(tile(9, 0, 0))).toEqual({
      total: 9,
      lines: [{ kind: 'tile', points: 9 }],
    })
  })

  it('E13 tile 0-0-0', () => {
    expect(scoreTurn(tile(0, 0, 0))).toEqual({
      total: 0,
      lines: [{ kind: 'tile', points: 0 }],
    })
  })

  it('R4.2 tile with hexagon', () => {
    expect(scoreTurn(tile(15, 50, 0))).toEqual({
      total: 65,
      lines: [
        { kind: 'tile', points: 15 },
        { kind: 'bonus', bonus: 50, points: 50 },
      ],
    })
  })

  it('R3.11 one draw then tile', () => {
    expect(scoreTurn(tile(7, 0, 1))).toEqual({
      total: 2,
      lines: [
        { kind: 'tile', points: 7 },
        { kind: 'draws', count: 1, points: -5 },
      ],
    })
  })

  it('R3.11 two draws, bridge', () => {
    expect(scoreTurn(tile(12, 40, 2))).toEqual({
      total: 42,
      lines: [
        { kind: 'tile', points: 12 },
        { kind: 'bonus', bonus: 40, points: 40 },
        { kind: 'draws', count: 2, points: -10 },
      ],
    })
  })

  it('E3 three draws, tile placed', () => {
    expect(scoreTurn(tile(3, 0, 3))).toEqual({
      total: -12,
      lines: [
        { kind: 'tile', points: 3 },
        { kind: 'draws', count: 3, points: -15 },
      ],
    })
  })

  it('R3.10 three draws, no tile', () => {
    expect(scoreTurn(noTile(3))).toEqual({
      total: -25,
      lines: [
        { kind: 'noMovePenalty', points: -10 },
        { kind: 'draws', count: 3, points: -15 },
      ],
    })
  })

  it('R3.13 empty pool', () => {
    expect(scoreTurn(noTile(0))).toEqual({
      total: 0,
      lines: [{ kind: 'pass', points: 0 }],
    })
  })

  it('E5 R3.14 two draws, pool ran out', () => {
    expect(scoreTurn(noTile(2))).toEqual({
      total: -10,
      lines: [
        { kind: 'pass', points: 0 },
        { kind: 'draws', count: 2, points: -10 },
      ],
    })
  })

  it('E2 one draw, hexagon', () => {
    expect(scoreTurn(tile(11, 50, 1))).toEqual({
      total: 56,
      lines: [
        { kind: 'tile', points: 11 },
        { kind: 'bonus', bonus: 50, points: 50 },
        { kind: 'draws', count: 1, points: -5 },
      ],
    })
  })

  it.each([-1, 16, 2.5, NaN])('R1.1 rejects tile sum %s', (sum) => {
    expect(() => scoreTurn(tile(sum, 0, 0))).toThrow(RangeError)
  })

  it.each([4, -1, 1.5])('R3.8 rejects drawn count %s', (n) => {
    expect(() => scoreTurn(noTile(n as Drawn))).toThrow(RangeError)
    expect(() => scoreTurn(tile(5, 0, n as Drawn))).toThrow(RangeError)
  })

  it.each([45, '50', undefined, NaN])('R4.2 rejects bonus %s', (bonus) => {
    expect(() => scoreTurn(tile(5, bonus as unknown as Bonus, 0))).toThrow(
      RangeError,
    )
  })
})
