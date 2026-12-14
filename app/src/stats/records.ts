import type { PlayerId } from '../rules'
import type { PlayerStats } from './playerStats'

export type RecordKind =
  'bestMove' | 'mostBonuses' | 'bestAverage' | 'mostDrawn'

export type GameRecord = {
  kind: RecordKind
  holders: PlayerId[]
  value: number | null
}

function record(
  kind: RecordKind,
  stats: PlayerStats[],
  pick: (s: PlayerStats) => number | null,
): GameRecord {
  const values = stats.map(pick)
  const present = values.filter((v): v is number => v !== null)
  if (present.length === 0) {
    return { kind, holders: stats.map((s) => s.playerId), value: null }
  }
  const value = Math.max(...present)
  return {
    kind,
    holders: stats.filter((_, i) => values[i] === value).map((s) => s.playerId),
    value,
  }
}

/** Stats are in turn order; holders keep that order. */
export function records(stats: PlayerStats[]): GameRecord[] {
  return [
    record('bestMove', stats, (s) => s.best),
    record('mostBonuses', stats, (s) => s.bonusCount),
    record('bestAverage', stats, (s) => s.average),
    record('mostDrawn', stats, (s) => s.drawn),
  ]
}
