import { LIMIT_OPTIONS, type Limit } from './constants'
import type { PlayerId, Scores } from './types'

function assertLimit(limit: Limit): void {
  if (!LIMIT_OPTIONS.includes(limit)) {
    throw new RangeError(
      `limit must be one of ${LIMIT_OPTIONS.join(', ')}, got ${limit}`,
    )
  }
}

/** R6.4: the limit is reached when any score is at or above it. R6.6: null is never reached. */
export function limitReached(scores: Scores, limit: Limit): boolean {
  assertLimit(limit)
  if (limit === null) return false
  return Object.values(scores).some((score) => score >= limit)
}

/**
 * R6.5, E9: once the limit has been reached it stays reached for the
 * rest of the round, even if scores later drop below it.
 */
export function updateLimitReached(
  alreadyReached: boolean,
  scores: Scores,
  limit: Limit,
): boolean {
  assertLimit(limit)
  return alreadyReached || limitReached(scores, limit)
}

/**
 * R6.2, R6.7, E11: every player with the top score, in playerIds order.
 * A tie at the top (including all-equal or negative scores) returns all
 * tied players. Ids missing from scores are skipped; no scored players
 * means no winners.
 */
export function winners(
  scores: Scores,
  playerIds: readonly PlayerId[],
): PlayerId[] {
  const scored = playerIds.filter((id) => Object.hasOwn(scores, id))
  if (scored.length === 0) return []
  const top = Math.max(...scored.map((id) => scores[id]!))
  return scored.filter((id) => scores[id] === top)
}
