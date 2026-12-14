// Rule values from docs/game-rules.md.

/** R4.2: bonus values; 0 means no bonus. */
export const BONUSES = [0, 40, 50, 60, 70] as const
export type Bonus = (typeof BONUSES)[number]

/** R1.1, §1.1: a tile's three corner numbers sum to 0–15. */
export const MIN_TILE_SUM = 0
export const MAX_TILE_SUM = 15

/** R3.8: at most 3 tiles drawn per turn. */
export const MAX_DRAWS = 3
/** R3.9: each tile drawn costs 5. */
export const DRAW_PENALTY = 5
/** R3.10: penalty after the third draw with no tile placed. */
export const NO_MOVE_PENALTY = 10 as const

/** R5.2: bonus for going out, plus opponents' racks. */
export const GO_OUT_BONUS = 25

/** R6.2, R6.6: game limit; null means no limit. */
export const DEFAULT_LIMIT = 400
export const LIMIT_OPTIONS = [null, 200, 300, 400, 500] as const
export type Limit = (typeof LIMIT_OPTIONS)[number]

/** R2.2: tiles per player, by number of players. */
export const TILES_PER_PLAYER = { 2: 9, 3: 7, 4: 7 } as const
