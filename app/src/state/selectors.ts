import { scoreTurn, type PlayerId, type Turn, type TurnScore } from '../rules'
import type { GameState, Player, TurnDraft } from './types'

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

/** The turn being entered; null while no tile sum (or 'none') is chosen. */
export function draftTurn(draft: TurnDraft): Turn | null {
  const { tileSum, bonus, drawn } = draft
  if (tileSum === null) return null
  return {
    placement:
      tileSum === 'none'
        ? { kind: 'noTile' }
        : { kind: 'tile', tileSum, bonus },
    drawn,
  }
}

export function draftScore(draft: TurnDraft): TurnScore | null {
  const turn = draftTurn(draft)
  return turn ? scoreTurn(turn) : null
}
