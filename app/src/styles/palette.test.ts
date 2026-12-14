import { describe, expect, it } from 'vitest'
import { INK_FILLS, PLAYER_COLORS, contrastRatio } from './palette.ts'

describe('palette', () => {
  it('measures WCAG contrast', () => {
    expect(contrastRatio('#ffffff', '#000000')).toBeCloseTo(21, 0)
    expect(contrastRatio('#ffffff', '#ffffff')).toBeCloseTo(1, 5)
  })
  it.each(PLAYER_COLORS.map((c, i) => [i + 1, c]))(
    'player %i colour %s carries white large text (3:1)',
    (_, c) =>
      expect(contrastRatio('#ffffff', c as string)).toBeGreaterThanOrEqual(3),
  )
  it.each(INK_FILLS)('white small text on %s reaches 4.5:1', (c) =>
    expect(contrastRatio('#ffffff', c)).toBeGreaterThanOrEqual(4.5),
  )
  it('keeps four distinct player colours', () => {
    expect(new Set(PLAYER_COLORS).size).toBe(4)
  })
})
