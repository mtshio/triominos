import { describe, expect, it } from 'vitest'
import { scoreTurn, type Bonus, type Drawn, type Turn } from '../rules'
import type { HistoryEntry } from '../state/types'
import {
  decimal,
  describeEntry,
  displayName,
  lineLabel,
  plain,
  signed,
} from './format'

function move(o: {
  tileSum?: number
  bonus?: Bonus
  noTile?: boolean
  drawn: Drawn
}): HistoryEntry {
  const turn: Turn = {
    placement: o.noTile
      ? { kind: 'noTile' }
      : { kind: 'tile', tileSum: o.tileSum ?? 0, bonus: o.bonus ?? 0 },
    drawn: o.drawn,
  }
  return {
    kind: 'move',
    round: 1,
    playerId: 'p1',
    turn,
    points: scoreTurn(turn).total,
  }
}

describe('format', () => {
  it('plain', () => {
    expect(plain(12)).toBe('12')
    expect(plain(-25)).toBe('−25')
    expect(plain(0)).toBe('0')
    expect(plain(-0)).toBe('0')
  })

  it('signed', () => {
    expect(signed(12)).toBe('+12')
    expect(signed(-25)).toBe('−25')
    expect(signed(0)).toBe('0')
  })

  it('displayName', () => {
    const ps = [
      { id: 'p1', name: '' },
      { id: 'p2', name: ' Ola ' },
      { id: 'p3', name: '   ' },
    ]
    expect(displayName(ps, 'p1')).toBe('Gracz 1')
    expect(displayName(ps, 'p2')).toBe('Ola')
    expect(displayName(ps, 'p3')).toBe('Gracz 3')
  })

  it('describeEntry for moves', () => {
    expect(describeEntry(move({ tileSum: 12, bonus: 40, drawn: 1 }))).toBe(
      'Kamień +12 · Most +40 · Dobrane kamienie (1) −5',
    )
    expect(describeEntry(move({ noTile: true, drawn: 3 }))).toBe(
      'Brak ruchu po 3 dobraniach −10 · Dobrane kamienie (3) −15',
    )
    expect(describeEntry(move({ noTile: true, drawn: 0 }))).toBe('Pas 0')
  })

  it('describeEntry for round ends', () => {
    expect(
      describeEntry({
        kind: 'wentOut',
        round: 2,
        playerId: 'p1',
        points: 52,
        opponentsRacks: 27,
      }),
    ).toBe('Koniec rundy: +25 i kamienie rywali 27')
    expect(
      describeEntry({
        kind: 'blocked',
        round: 2,
        playerId: 'p1',
        points: -7,
        rack: 7,
      }),
    ).toBe('Blokada, pozostałe kamienie')
  })

  it('lineLabel names every bonus', () => {
    const names = ([40, 50, 60, 70] as const).map((bonus) =>
      lineLabel({ kind: 'bonus', bonus, points: bonus }),
    )
    expect(names).toEqual(['Most', 'Sześciokąt', 'Podwójny', 'Potrójny'])
  })

  it('decimal', () => {
    expect(decimal(12.46)).toBe('12.5')
    expect(decimal(-3)).toBe('−3.0')
    expect(decimal(0)).toBe('0.0')
  })
})
