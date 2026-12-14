import {
  BONUSES,
  LIMIT_OPTIONS,
  MAX_DRAWS,
  MAX_TILE_SUM,
  MIN_TILE_SUM,
} from '../rules'
import type {
  AppState,
  GameState,
  HistoryEntry,
  TurnDraft,
  UiState,
} from '../state/types'
import { UNDO_LIMIT } from '../state/undo'
import type { UndoableState } from '../state/undo'

export type SavedDocV2 = { version: 2; app: AppState; past: GameState[] }

type Rec = Record<string, unknown>

function isRec(x: unknown): x is Rec {
  return typeof x === 'object' && x !== null && !Array.isArray(x)
}

function isInt(x: unknown, min: number, max = Infinity): x is number {
  return Number.isInteger(x) && (x as number) >= min && (x as number) <= max
}

function isOneOf(x: unknown, allowed: readonly unknown[]): boolean {
  return allowed.includes(x)
}

function isTileSum(x: unknown): boolean {
  return isInt(x, MIN_TILE_SUM, MAX_TILE_SUM)
}

function isBonus(x: unknown): boolean {
  return isOneOf(x, BONUSES)
}

function isDrawn(x: unknown): boolean {
  return isInt(x, 0, MAX_DRAWS)
}

function isDraft(x: unknown): x is TurnDraft {
  return (
    isRec(x) &&
    (x.tileSum === null || x.tileSum === 'none' || isTileSum(x.tileSum)) &&
    isBonus(x.bonus) &&
    isDrawn(x.drawn)
  )
}

function isPlacement(x: unknown): boolean {
  if (!isRec(x)) return false
  if (x.kind === 'noTile') return true
  return x.kind === 'tile' && isTileSum(x.tileSum) && isBonus(x.bonus)
}

function isTurn(x: unknown): boolean {
  return isRec(x) && isPlacement(x.placement) && isDrawn(x.drawn)
}

function isHistoryEntry(
  x: unknown,
  ids: string[],
  round: number,
): x is HistoryEntry {
  if (!isRec(x)) return false
  if (typeof x.playerId !== 'string' || !ids.includes(x.playerId)) return false
  if (!isInt(x.round, 1, round)) return false
  if (!Number.isInteger(x.points)) return false
  switch (x.kind) {
    case 'move':
      return isTurn(x.turn)
    case 'wentOut':
      return isInt(x.opponentsRacks, 0)
    case 'blocked':
      return isInt(x.rack, 0)
    default:
      return false
  }
}

function isPlayers(x: unknown): x is { id: string; name: string }[] {
  if (!Array.isArray(x) || x.length < 2 || x.length > 4) return false
  const ids = new Set<string>()
  for (const p of x) {
    if (!isRec(p) || typeof p.id !== 'string' || typeof p.name !== 'string') {
      return false
    }
    ids.add(p.id)
  }
  return ids.size === x.length
}

export function isGameState(x: unknown): x is GameState {
  if (!isRec(x) || !isPlayers(x.players)) return false
  const ids = x.players.map((p) => p.id)
  return (
    typeof x.currentPlayerId === 'string' &&
    ids.includes(x.currentPlayerId) &&
    isOneOf(x.limit, LIMIT_OPTIONS) &&
    isInt(x.round, 1) &&
    Array.isArray(x.history) &&
    x.history.every((h) => isHistoryEntry(h, ids, x.round as number)) &&
    isDraft(x.draft) &&
    typeof x.limitReachedThisRound === 'boolean'
  )
}

function isSetup(x: unknown): boolean {
  return (
    isRec(x) &&
    isInt(x.count, 2, 4) &&
    Array.isArray(x.names) &&
    x.names.length === 4 &&
    x.names.every((n) => typeof n === 'string') &&
    isOneOf(x.limit, LIMIT_OPTIONS) &&
    isInt(x.starter, 0, (x.count as number) - 1)
  )
}

function isEndRound(x: unknown, game: GameState): boolean {
  if (!isRec(x)) return false
  const ids = game.players.map((p) => p.id)
  const modeOk =
    x.mode === null ||
    x.mode === 'blocked' ||
    (typeof x.mode === 'string' && ids.includes(x.mode))
  return (
    modeOk &&
    isRec(x.racks) &&
    Object.values(x.racks).every((v) => typeof v === 'string')
  )
}

function isUi(x: unknown, game: GameState | null): x is UiState {
  if (!isRec(x)) return false
  if (!isOneOf(x.tab, ['game', 'rank', 'history', 'settings'])) return false
  if (!isOneOf(x.sheet, ['setup', 'endRound', 'gameOver', null])) return false
  if (!isSetup(x.setup)) return false
  // The end-of-round form exists exactly while its sheet is open.
  if ((x.endRound !== null) !== (x.sheet === 'endRound')) return false
  if (game === null) {
    return (
      x.endRound === null && x.sheet !== 'endRound' && x.sheet !== 'gameOver'
    )
  }
  return x.endRound === null || isEndRound(x.endRound, game)
}

function isAppState(x: unknown): x is AppState {
  if (!isRec(x)) return false
  if (x.game !== null && !isGameState(x.game)) return false
  return isUi(x.ui, x.game as GameState | null)
}

export function isSavedDocV2(x: unknown): x is SavedDocV2 {
  return (
    isRec(x) &&
    x.version === 2 &&
    isAppState(x.app) &&
    Array.isArray(x.past) &&
    x.past.length <= UNDO_LIMIT &&
    x.past.every(isGameState)
  )
}

export function toSavedDoc(s: UndoableState): SavedDocV2 {
  return { version: 2, app: s.app, past: s.past }
}

export function fromSavedDoc(d: SavedDocV2): UndoableState {
  return { app: d.app, past: d.past }
}
