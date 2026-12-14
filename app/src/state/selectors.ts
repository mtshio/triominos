import {
  scoreRoundEnd,
  scoreTurn,
  winners,
  type PlayerId,
  type Racks,
  type RoundEnd,
  type Turn,
  type TurnScore,
} from '../rules'
import type { EndRoundForm, GameState, Player, TurnDraft } from './types'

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

/** Racks hold at most a few tiles; this is a generous cap. */
const MAX_RACK = 999

/** Empty/undefined is 0; non-negative integer text is a number; else null. */
export function parseRack(value: string | undefined): number | null {
  const text = (value ?? '').trim()
  if (text === '') return 0
  if (!/^\d+$/.test(text)) return null
  const n = Number(text)
  return Number.isSafeInteger(n) && n <= MAX_RACK ? n : null
}

/**
 * The round end described by the form, or null while the mode is unset or
 * unknown, or a relevant rack is invalid. The racks of the player who went
 * out are irrelevant and left out.
 */
export function roundEndFromForm(
  game: GameState,
  form: EndRoundForm,
): RoundEnd | null {
  const { mode } = form
  if (mode === null) return null
  if (mode !== 'blocked' && !game.players.some((p) => p.id === mode)) {
    return null
  }
  const racks: Racks = {}
  for (const p of game.players) {
    if (p.id === mode) continue
    const rack = parseRack(form.racks[p.id])
    if (rack === null) return null
    racks[p.id] = rack
  }
  return mode === 'blocked'
    ? { kind: 'blocked', racks }
    : { kind: 'wentOut', playerId: mode, racks }
}

/** Score deltas for the round end being entered, or null while incomplete. */
export function endRoundPreview(
  game: GameState,
  form: EndRoundForm,
): Record<PlayerId, number> | null {
  const end = roundEndFromForm(game, form)
  if (!end) return null
  return scoreRoundEnd(
    end,
    game.players.map((p) => p.id),
  )
}

/** R6.7: tied players in turn order. */
export function gameWinners(game: GameState): PlayerId[] {
  return winners(
    scores(game),
    game.players.map((p) => p.id),
  )
}
