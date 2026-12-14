import type { PlayerId } from '../rules'
import type { GameState, Player } from './types'

/** Scores are derived from history; every player is present. */
export function scores(game: GameState): Record<PlayerId, number> {
  const result: Record<PlayerId, number> = {}
  for (const p of game.players) result[p.id] = 0
  for (const e of game.history) {
    result[e.playerId] = (result[e.playerId] ?? 0) + e.points
  }
  return result
}

export function currentPlayer(game: GameState): Player {
  const player = game.players.find((p) => p.id === game.currentPlayerId)
  if (!player) throw new Error(`Unknown current player ${game.currentPlayerId}`)
  return player
}
