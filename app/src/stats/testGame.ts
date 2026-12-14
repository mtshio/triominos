import { scoreTurn, type Bonus, type Drawn, type Limit } from '../rules'
import type { GameState, HistoryEntry } from '../state/types'

/** Test helpers: histories built from real `scoreTurn` results. */
export function game(
  playerCount: number,
  history: HistoryEntry[] = [],
  limit: Limit = 400,
): GameState {
  const players = Array.from({ length: playerCount }, (_, i) => ({
    id: `p${i + 1}`,
    name: '',
  }))
  return {
    players,
    currentPlayerId: 'p1',
    limit,
    round: 1,
    history,
    draft: { tileSum: null, bonus: 0, drawn: 0 },
    limitReachedThisRound: false,
  }
}

export function tileMove(
  playerId: string,
  tileSum: number,
  bonus: Bonus = 0,
  drawn: Drawn = 0,
  round = 1,
): HistoryEntry {
  const turn = { placement: { kind: 'tile' as const, tileSum, bonus }, drawn }
  return { kind: 'move', round, playerId, turn, points: scoreTurn(turn).total }
}

/** A pass (drawn < 3) or the no-move penalty (drawn 3). */
export function noTileMove(
  playerId: string,
  drawn: Drawn = 0,
  round = 1,
): HistoryEntry {
  const turn = { placement: { kind: 'noTile' as const }, drawn }
  return { kind: 'move', round, playerId, turn, points: scoreTurn(turn).total }
}

export function wentOut(
  playerId: string,
  points: number,
  round = 1,
): HistoryEntry {
  return { kind: 'wentOut', round, playerId, points, opponentsRacks: 0 }
}

export function blocked(
  playerId: string,
  points: number,
  round = 1,
): HistoryEntry {
  return { kind: 'blocked', round, playerId, points, rack: -points }
}

/** A game whose scores are exactly `totals`, one wentOut entry each. */
export function gameWithScores(totals: number[], limit: Limit = 400) {
  return game(
    totals.length,
    totals.map((t, i) => wentOut(`p${i + 1}`, t)),
    limit,
  )
}
