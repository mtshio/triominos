import {
  BONUSES,
  DEFAULT_LIMIT,
  LIMIT_OPTIONS,
  MAX_DRAWS,
  MAX_TILE_SUM,
  MIN_TILE_SUM,
  updateLimitReached,
  type Bonus,
  type Drawn,
  type Limit,
  type PlayerId,
  type Turn,
} from '../rules'
import { defaultSetup, emptyDraft } from '../state/initial'
import { scores } from '../state/selectors'
import type {
  EndRoundForm,
  GameState,
  HistoryEntry,
  Sheet,
  SetupForm,
  Tab,
  TurnDraft,
  UiState,
} from '../state/types'
import { UNDO_LIMIT } from '../state/undo'
import type { UndoableState } from '../state/undo'
import { isGameState, isSavedDocV2, toSavedDoc } from './schema'

type Rec = Record<string, unknown>

function isRec(x: unknown): x is Rec {
  return typeof x === 'object' && x !== null && !Array.isArray(x)
}

function isInt(x: unknown): x is number {
  return Number.isInteger(x)
}

const playerId = (index: number): PlayerId => `p${index + 1}`

/** v1 stores 0 for "no limit"; unknown values fall back to the default. */
function migrateLimit(target: unknown): Limit {
  if (target === 0) return null
  const found = LIMIT_OPTIONS.find((o) => o === target)
  return found === undefined ? DEFAULT_LIMIT : found
}

function toBonus(x: unknown): Bonus {
  return BONUSES.find((b) => b === x) ?? 0
}

function toDrawn(x: unknown): Drawn {
  return isInt(x) && x >= 0 && x <= MAX_DRAWS ? (x as Drawn) : 0
}

const BONUS_BY_LABEL: Record<string, Bonus> = {
  Most: 40,
  Sześciokąt: 50,
  Podwójny: 60,
  'Podwójny sześciokąt': 60,
  Potrójny: 70,
  'Potrójny sześciokąt': 70,
}

/** Old saves only have the display text; parse the same way the old app did. */
function turnFromText(text: string): Turn {
  const drawn = toDrawn(
    Number(/Dobrane kamienie \((\d)\)/.exec(text)?.[1] ?? 0),
  )
  const tile = /Kamień \+?(\d+)/.exec(text)
  if (!tile) return { placement: { kind: 'noTile' }, drawn }
  const label =
    /(Potrójny sześciokąt|Podwójny sześciokąt|Sześciokąt|Most|Podwójny|Potrójny) \+/.exec(
      text,
    )?.[1]
  return {
    placement: {
      kind: 'tile',
      tileSum: Number(tile[1]),
      bonus: label ? BONUS_BY_LABEL[label] : 0,
    },
    drawn,
  }
}

function turnFromEntry(e: Rec, text: string): Turn {
  if (e.s === undefined) return turnFromText(text)
  const drawn = toDrawn(e.w)
  if (typeof e.s !== 'number') return { placement: { kind: 'noTile' }, drawn }
  return {
    placement: { kind: 'tile', tileSum: e.s, bonus: toBonus(e.b) },
    drawn,
  }
}

function migrateEntry(e: unknown, players: Rec[]): HistoryEntry | null {
  if (!isRec(e) || typeof e.n !== 'string') return null
  if (!isInt(e.r) || !isInt(e.d)) return null
  const index = players.findIndex((p) => p.name === e.n)
  if (index < 0) return null
  const text = typeof e.x === 'string' ? e.x : ''
  const base = { round: e.r, playerId: playerId(index), points: e.d }
  const kind =
    e.k === 'w' || e.k === 'b' || e.k === 'm'
      ? e.k
      : text.startsWith('Koniec rundy')
        ? 'w'
        : text.startsWith('Blokada')
          ? 'b'
          : 'm'
  if (kind === 'w') {
    return { kind: 'wentOut', ...base, opponentsRacks: e.d - 25 }
  }
  if (kind === 'b') return { kind: 'blocked', ...base, rack: -e.d }
  return { kind: 'move', ...base, turn: turnFromEntry(e, text) }
}

function migrateDraft(t: unknown): TurnDraft {
  if (!isRec(t)) return emptyDraft()
  const sum = t.sum
  const tileSum =
    sum === 'x'
      ? 'none'
      : isInt(sum) && sum >= MIN_TILE_SUM && sum <= MAX_TILE_SUM
        ? sum
        : null
  return { tileSum, bonus: toBonus(t.bonus), drawn: toDrawn(t.draws) }
}

/** R6.5: replay the current round on top of the scores it started from. */
function limitReachedThisRound(game: GameState): boolean {
  if (game.limit === null) return false
  const first = game.history.findIndex((h) => h.round === game.round)
  if (first < 0) return false
  let reached = false
  for (let i = first; i < game.history.length; i++) {
    const running = scores({ ...game, history: game.history.slice(0, i + 1) })
    reached = updateLimitReached(reached, running, game.limit)
  }
  return reached
}

function migrateGame(st: Rec): GameState | null {
  const { players } = st
  if (!Array.isArray(players) || players.length < 2 || players.length > 4) {
    return null
  }
  if (!players.every((p) => isRec(p) && typeof p.name === 'string')) return null
  const hist: unknown = st.hist
  if (!Array.isArray(hist)) return null
  const history: HistoryEntry[] = []
  // v1 keeps the newest entry first.
  for (const e of [...hist].reverse()) {
    const entry = migrateEntry(e, players as Rec[])
    if (!entry) return null
    history.push(entry)
  }
  const cur =
    isInt(st.cur) && st.cur >= 0 && st.cur < players.length ? st.cur : 0
  const game: GameState = {
    players: (players as Rec[]).map((p, i) => ({
      id: playerId(i),
      name: p.name as string,
    })),
    currentPlayerId: playerId(cur),
    limit: migrateLimit(st.target),
    round: isInt(st.round) && st.round >= 1 ? st.round : 1,
    history,
    draft: migrateDraft(st.t),
    limitReachedThisRound: false,
  }
  return { ...game, limitReachedThisRound: limitReachedThisRound(game) }
}

function migrateSetup(x: unknown): SetupForm {
  const fallback = defaultSetup()
  if (!isRec(x)) return fallback
  const count = x.n === 2 || x.n === 3 || x.n === 4 ? x.n : fallback.count
  const names: SetupForm['names'] = ['', '', '', '']
  if (Array.isArray(x.names)) {
    for (let i = 0; i < 4; i++) {
      const name: unknown = x.names[i]
      if (typeof name === 'string') names[i] = name
    }
  }
  const starter =
    isInt(x.start) && x.start >= 0 && x.start < count ? x.start : 0
  return { count, names, limit: migrateLimit(x.target), starter }
}

const TABS: Record<string, Tab> = {
  game: 'game',
  rank: 'rank',
  hist: 'history',
  set: 'settings',
}

function migrateEndRound(end: unknown, game: GameState): EndRoundForm | null {
  if (!isRec(end)) return null
  const idOf = (index: unknown): PlayerId | null =>
    typeof index === 'number' || typeof index === 'string'
      ? (game.players[Number(index)]?.id ?? null)
      : null
  const mode =
    end.mode === 'block'
      ? 'blocked'
      : typeof end.mode === 'number'
        ? idOf(end.mode)
        : null
  const racks: EndRoundForm['racks'] = {}
  if (isRec(end.rem)) {
    for (const [key, value] of Object.entries(end.rem)) {
      const id = idOf(key)
      if (id !== null && typeof value === 'string') racks[id] = value
    }
  }
  return { mode, racks }
}

function migrateUi(st: Rec, game: GameState | null): UiState {
  const tab =
    (typeof st.view === 'string' && Object.hasOwn(TABS, st.view)
      ? TABS[st.view]
      : null) || 'game'
  const setup = migrateSetup(st.setup)
  if (!game) return { tab, sheet: 'setup', setup, endRound: null }
  let sheet: Sheet = null
  let endRound: EndRoundForm | null = null
  if (st.sheet === 'setup') sheet = 'setup'
  else if (st.sheet === 'over') sheet = 'gameOver'
  else if (st.sheet === 'end') {
    endRound = migrateEndRound(st.end, game)
    sheet = endRound ? 'endRound' : null
  }
  return { tab, sheet, setup, endRound }
}

/** A v1 snapshot is a full `st`; only its game matters for undo. */
function migrateSnapshot(raw: unknown): GameState | null {
  if (typeof raw !== 'string') return null
  try {
    const st: unknown = JSON.parse(raw)
    return isRec(st) ? migrateGame(st) : null
  } catch {
    return null
  }
}

/**
 * Converts the document of the current app ({ st, undo }) to the new state.
 * Returns null for anything that is not a usable v1 document, including a
 * result that would not pass the v2 guard.
 */
export function migrateV1(raw: unknown): UndoableState | null {
  if (!isRec(raw) || !isRec(raw.st)) return null
  const { st } = raw
  if (!Array.isArray(st.players)) return null
  const game = migrateGame(st)
  if (st.players.length > 0 && !game) return null
  const past = Array.isArray(raw.undo)
    ? raw.undo
        .map(migrateSnapshot)
        .filter((g): g is GameState => g !== null && isGameState(g))
        .slice(-UNDO_LIMIT)
    : []
  const result: UndoableState = {
    app: { game, ui: migrateUi(st, game) },
    past: game ? past : [],
  }
  return isSavedDocV2(toSavedDoc(result)) ? result : null
}
