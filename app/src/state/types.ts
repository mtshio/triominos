import type { Bonus, Drawn, Limit, PlayerId, Turn } from '../rules'

/** The name may be '' (the UI shows "Gracz N"). */
export type Player = { id: PlayerId; name: string }

export type TurnDraft = {
  tileSum: number | 'none' | null
  bonus: Bonus
  drawn: Drawn
}

export type HistoryEntry =
  | {
      kind: 'move'
      round: number
      playerId: PlayerId
      turn: Turn
      points: number
    }
  | {
      kind: 'wentOut'
      round: number
      playerId: PlayerId
      points: number
      opponentsRacks: number
    }
  | {
      kind: 'blocked'
      round: number
      playerId: PlayerId
      points: number
      rack: number
    }

export type GameState = {
  /** Turn order, 2-4 players. */
  players: Player[]
  currentPlayerId: PlayerId
  limit: Limit
  /** Starts at 1. */
  round: number
  /** Oldest first. */
  history: HistoryEntry[]
  draft: TurnDraft
  /** R6.5 */
  limitReachedThisRound: boolean
}

export type SetupForm = {
  count: 2 | 3 | 4
  names: [string, string, string, string]
  limit: Limit
  starter: number
}

/** `racks` holds raw input text. */
export type EndRoundForm = {
  mode: PlayerId | 'blocked' | null
  racks: Partial<Record<PlayerId, string>>
}

export type Tab = 'game' | 'rank' | 'history' | 'settings'
export type Sheet = 'setup' | 'endRound' | 'gameOver' | null

export type UiState = {
  tab: Tab
  sheet: Sheet
  setup: SetupForm
  endRound: EndRoundForm | null
}

export type AppState = { game: GameState | null; ui: UiState }
