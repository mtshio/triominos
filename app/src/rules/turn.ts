import {
  DRAW_PENALTY,
  MAX_DRAWS,
  MAX_TILE_SUM,
  MIN_TILE_SUM,
  BONUSES,
  NO_MOVE_PENALTY,
  type Bonus,
} from './constants'

export type Drawn = 0 | 1 | 2 | 3

export type Placement =
  { kind: 'tile'; tileSum: number; bonus: Bonus } | { kind: 'noTile' }

export type Turn = { placement: Placement; drawn: Drawn }

export type ScoreLine =
  | { kind: 'tile'; points: number }
  | { kind: 'bonus'; bonus: Exclude<Bonus, 0>; points: number }
  | { kind: 'draws'; count: Exclude<Drawn, 0>; points: number }
  | { kind: 'noMovePenalty'; points: number }
  | { kind: 'pass'; points: 0 }

export type TurnScore = { total: number; lines: ScoreLine[] }

/**
 * Scores one turn.
 * R3.6 tile sum, R4.2 bonus, R3.9 draws, R3.10 no move after three draws,
 * R3.11 placed after drawing, R3.13/R3.14 pass.
 * Throws RangeError on an out-of-range tile sum or drawn count, or an
 * unknown bonus.
 */
export function scoreTurn(turn: Turn): TurnScore {
  const { placement, drawn } = turn
  if (!Number.isInteger(drawn) || drawn < 0 || drawn > MAX_DRAWS) {
    throw new RangeError(
      `drawn must be an integer 0–${MAX_DRAWS}, got ${drawn}`,
    )
  }
  const lines: ScoreLine[] = []

  if (placement.kind === 'tile') {
    const { tileSum, bonus } = placement
    if (
      !Number.isInteger(tileSum) ||
      tileSum < MIN_TILE_SUM ||
      tileSum > MAX_TILE_SUM
    ) {
      throw new RangeError(
        `tileSum must be an integer ${MIN_TILE_SUM}–${MAX_TILE_SUM}, got ${tileSum}`,
      )
    }
    if (!BONUSES.includes(bonus)) {
      throw new RangeError(
        `bonus must be one of ${BONUSES.join(', ')}, got ${bonus}`,
      )
    }
    lines.push({ kind: 'tile', points: tileSum })
    if (bonus !== 0) lines.push({ kind: 'bonus', bonus, points: bonus })
  } else if (drawn === MAX_DRAWS) {
    lines.push({ kind: 'noMovePenalty', points: -NO_MOVE_PENALTY })
  } else {
    lines.push({ kind: 'pass', points: 0 })
  }

  if (drawn > 0) {
    lines.push({
      kind: 'draws',
      count: drawn as Exclude<Drawn, 0>,
      points: -DRAW_PENALTY * drawn,
    })
  }

  const total = lines.reduce((sum, line) => sum + line.points, 0)
  return { total, lines }
}
