import type { PlayerId } from './roundEnd'

/** R6.6: game limit; null means no limit. */
export type Limit = number | null

type Scores = Readonly<Record<PlayerId, number>>

/** R6.4: the limit is reached when any score is at or above it. R6.6: null is never reached. */
export function limitReached(scores: Scores, limit: Limit): boolean {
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
  return alreadyReached || limitReached(scores, limit)
}

/**
 * R6.2, R6.7, E11: every player with the top score, in input order.
 * A tie at the top (including all-equal or negative scores) returns all
 * tied players. An empty record has no winners.
 */
export function winners(scores: Scores): PlayerId[] {
  const entries = Object.entries(scores)
  if (entries.length === 0) return []
  const top = Math.max(...entries.map(([, score]) => score))
  return entries.filter(([, score]) => score === top).map(([id]) => id)
}
