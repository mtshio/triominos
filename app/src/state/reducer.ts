import {
  BONUSES,
  LIMIT_OPTIONS,
  MAX_DRAWS,
  MAX_TILE_SUM,
  MIN_TILE_SUM,
  nextStarter,
  scoreTurn,
  updateLimitReached,
} from '../rules'
import { emptyDraft } from './initial'
import {
  draftTurn,
  endRoundPreview,
  roundEndFromForm,
  scores,
} from './selectors'
import type { Action } from './actions'
import type { AppState, GameState, HistoryEntry, SetupForm } from './types'

const TABS: readonly string[] = ['game', 'rank', 'history', 'settings']

function isInt(x: unknown, min: number, max: number): boolean {
  return Number.isInteger(x) && (x as number) >= min && (x as number) <= max
}

function withSetup(state: AppState, setup: SetupForm): AppState {
  return { ...state, ui: { ...state.ui, setup } }
}

function startGame(state: AppState): AppState {
  const { count, names, limit, starter } = state.ui.setup
  const players = names
    .slice(0, count)
    .map((name, i) => ({ id: `p${i + 1}`, name: name.trim() }))
  const game: GameState = {
    players,
    currentPlayerId: players[starter]?.id ?? players[0].id,
    limit,
    round: 1,
    history: [],
    draft: emptyDraft(),
    limitReachedThisRound: false,
  }
  return {
    game,
    ui: { ...state.ui, tab: 'game', sheet: null, endRound: null },
  }
}

function withGame(state: AppState, game: GameState): AppState {
  return { ...state, game }
}

function saveMove(state: AppState): AppState {
  const { game } = state
  if (!game || state.ui.sheet !== null) return state
  const turn = draftTurn(game.draft)
  if (!turn) return state
  const entry: HistoryEntry = {
    kind: 'move',
    round: game.round,
    playerId: game.currentPlayerId,
    turn,
    points: scoreTurn(turn).total,
  }
  const history = [...game.history, entry]
  const next: GameState = { ...game, history }
  const index = game.players.findIndex((p) => p.id === game.currentPlayerId)
  return withGame(state, {
    ...next,
    limitReachedThisRound: updateLimitReached(
      game.limitReachedThisRound,
      scores(next),
      game.limit,
    ),
    currentPlayerId: game.players[(index + 1) % game.players.length].id,
    draft: emptyDraft(),
  })
}

function saveEndRound(state: AppState): AppState {
  const { game } = state
  const form = state.ui.endRound
  if (!game || !form) return state
  const end = roundEndFromForm(game, form)
  const delta = endRoundPreview(game, form)
  if (!end || !delta) return state
  const entries: HistoryEntry[] =
    end.kind === 'wentOut'
      ? [
          {
            kind: 'wentOut',
            round: game.round,
            playerId: end.playerId,
            points: delta[end.playerId],
            opponentsRacks: Object.values(end.racks).reduce<number>(
              (sum, rack) => sum + (rack ?? 0),
              0,
            ),
          },
        ]
      : game.players.map((p) => ({
          kind: 'blocked',
          round: game.round,
          playerId: p.id,
          points: delta[p.id],
          rack: end.racks[p.id] ?? 0,
        }))
  const next: GameState = { ...game, history: [...game.history, ...entries] }
  const reached = updateLimitReached(
    game.limitReachedThisRound,
    scores(next),
    game.limit,
  )
  return {
    game: {
      ...next,
      currentPlayerId: nextStarter(end, game.currentPlayerId),
      round: game.round + 1,
      draft: emptyDraft(),
      limitReachedThisRound: false,
    },
    ui: {
      ...state.ui,
      endRound: null,
      sheet: reached ? 'gameOver' : null,
    },
  }
}

export function appReducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'openNewGame': {
      const { game } = state
      const setup: SetupForm = game
        ? {
            count: game.players.length as 2 | 3 | 4,
            names: [
              game.players[0]?.name ?? '',
              game.players[1]?.name ?? '',
              game.players[2]?.name ?? '',
              game.players[3]?.name ?? '',
            ],
            limit: game.limit,
            starter: 0,
          }
        : state.ui.setup
      return {
        ...state,
        ui: { ...state.ui, sheet: 'setup', setup, endRound: null },
      }
    }
    case 'closeSheet':
      // §4.1: the setup sheet cannot be dismissed without a game.
      if (!state.game) return state
      return { ...state, ui: { ...state.ui, sheet: null, endRound: null } }
    case 'switchTab':
      if (!TABS.includes(action.tab)) return state
      return { ...state, ui: { ...state.ui, tab: action.tab } }
    case 'setupCount': {
      const { setup } = state.ui
      if (![2, 3, 4].includes(action.count)) return state
      const starter = setup.starter >= action.count ? 0 : setup.starter
      return withSetup(state, { ...setup, count: action.count, starter })
    }
    case 'setupName': {
      const { setup } = state.ui
      if (!isInt(action.index, 0, 3) || typeof action.name !== 'string') {
        return state
      }
      const names = [...setup.names] as SetupForm['names']
      names[action.index] = action.name
      return withSetup(state, { ...setup, names })
    }
    case 'setupMove': {
      const { setup } = state.ui
      const { from, to } = action
      const valid = (i: number) =>
        Number.isInteger(i) && i >= 0 && i < setup.count
      if (!valid(from) || !valid(to) || from === to) return state
      const order = setup.names.slice(0, setup.count)
      const [moved] = order.splice(from, 1)
      order.splice(to, 0, moved)
      const names = [...order, ...setup.names.slice(setup.count)]
      let starter = setup.starter
      if (starter === from) starter = to
      else if (from < starter && to >= starter) starter -= 1
      else if (from > starter && to <= starter) starter += 1
      return withSetup(state, {
        ...setup,
        names: names as SetupForm['names'],
        starter,
      })
    }
    case 'setupLimit':
      if (!LIMIT_OPTIONS.includes(action.limit)) return state
      return withSetup(state, { ...state.ui.setup, limit: action.limit })
    case 'setupStarter': {
      const { setup } = state.ui
      if (!isInt(action.index, 0, setup.count - 1)) return state
      return withSetup(state, { ...setup, starter: action.index })
    }
    case 'startGame':
      return startGame(state)
    case 'selectSum': {
      const { game } = state
      if (!game) return state
      const { tileSum } = action
      if (tileSum !== 'none' && !isInt(tileSum, MIN_TILE_SUM, MAX_TILE_SUM)) {
        return state
      }
      const draft = {
        ...game.draft,
        tileSum,
        bonus: tileSum === 'none' ? (0 as const) : game.draft.bonus,
      }
      return withGame(state, { ...game, draft })
    }
    case 'selectBonus': {
      const { game } = state
      if (!game || game.draft.tileSum === 'none') return state
      if (!BONUSES.includes(action.bonus)) return state
      return withGame(state, {
        ...game,
        draft: { ...game.draft, bonus: action.bonus },
      })
    }
    case 'selectDrawn': {
      const { game } = state
      if (!game || !isInt(action.drawn, 0, MAX_DRAWS)) return state
      return withGame(state, {
        ...game,
        draft: { ...game.draft, drawn: action.drawn },
      })
    }
    case 'setCurrentPlayer': {
      const { game } = state
      if (!game || !game.players.some((p) => p.id === action.playerId)) {
        return state
      }
      return withGame(state, {
        ...game,
        currentPlayerId: action.playerId,
        draft: emptyDraft(),
      })
    }
    case 'saveMove':
      return saveMove(state)
    case 'openEndRound':
      if (!state.game) return state
      return {
        ...state,
        ui: {
          ...state.ui,
          sheet: 'endRound',
          endRound: { mode: null, racks: {} },
        },
      }
    case 'endRoundMode': {
      const { game } = state
      const form = state.ui.endRound
      if (!game || !form) return state
      if (
        action.mode !== 'blocked' &&
        !game.players.some((p) => p.id === action.mode)
      ) {
        return state
      }
      return {
        ...state,
        ui: { ...state.ui, endRound: { ...form, mode: action.mode } },
      }
    }
    case 'endRoundRack': {
      const form = state.ui.endRound
      if (!state.game || !form) return state
      if (
        typeof action.value !== 'string' ||
        !state.game.players.some((p) => p.id === action.playerId)
      ) {
        return state
      }
      return {
        ...state,
        ui: {
          ...state.ui,
          endRound: {
            ...form,
            racks: { ...form.racks, [action.playerId]: action.value },
          },
        },
      }
    }
    case 'saveEndRound':
      return saveEndRound(state)
    case 'undo':
      // Handled by withUndo; the plain reducer has no history of games.
      return state
  }
}
