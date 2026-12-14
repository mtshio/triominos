import { GO_OUT_BONUS } from './constants'
import type { PlayerId } from './types'

/** Remaining tile-pip sum per player. A missing entry counts as 0. */
export type Racks = Partial<Record<PlayerId, number>>

export type RoundEnd =
  | { kind: 'wentOut'; playerId: PlayerId; racks: Racks }
  | { kind: 'blocked'; racks: Racks }

/**
 * Score delta per player at round end; every id in playerIds is present.
 * R5.2 going out: bonus plus the opponents' racks. R5.3 opponents lose
 * nothing. R5.6 blocked: each player loses their own rack.
 * The going-out player's own rack is ignored.
 * Throws RangeError on a negative or non-integer rack, a rack for an
 * unknown player, or a going-out player who is not in playerIds.
 */
export function scoreRoundEnd(
  end: RoundEnd,
  playerIds: readonly PlayerId[],
): Record<PlayerId, number> {
  for (const [id, rack] of Object.entries(end.racks)) {
    if (!playerIds.includes(id)) {
      throw new RangeError(`racks has unknown player "${id}"`)
    }
    if (rack === undefined) continue
    if (!Number.isInteger(rack) || rack < 0) {
      throw new RangeError(
        `rack for "${id}" must be a non-negative integer, got ${rack}`,
      )
    }
  }
  if (end.kind === 'wentOut' && !playerIds.includes(end.playerId)) {
    throw new RangeError(`playerId "${end.playerId}" is not a player`)
  }

  const rackOf = (id: PlayerId): number => end.racks[id] ?? 0
  const delta: Record<PlayerId, number> = {}

  if (end.kind === 'wentOut') {
    for (const id of playerIds) delta[id] = 0
    let opponents = 0
    for (const id of playerIds) {
      if (id !== end.playerId) opponents += rackOf(id)
    }
    delta[end.playerId] = GO_OUT_BONUS + opponents
  } else {
    // `|| 0` avoids -0 for an empty rack.
    for (const id of playerIds) delta[id] = -rackOf(id) || 0
  }
  return delta
}

/**
 * Who starts the next round.
 * R5.4 the player who went out. R5.7 after a block the same player again.
 */
export function nextStarter(end: RoundEnd, currentPlayer: PlayerId): PlayerId {
  return end.kind === 'wentOut' ? end.playerId : currentPlayer
}
