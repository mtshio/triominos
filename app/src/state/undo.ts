import type { Action } from './actions'
import { initialAppState } from './initial'
import type { AppState, GameState } from './types'

/** §4.7, §6.4 */
export const UNDO_LIMIT = 60

/** `past` holds game snapshots, newest last. */
export type UndoableState = { app: AppState; past: GameState[] }

/** Actions that push a snapshot of the game they replace (Task 3 adds saveEndRound). */
function pushesSnapshot(action: Action, before: AppState): boolean {
  switch (action.type) {
    case 'saveMove':
      return true
    case 'startGame':
      return before.game !== null
    default:
      return false
  }
}

export function initialUndoableState(): UndoableState {
  return { app: initialAppState(), past: [] }
}

export function canUndo(state: UndoableState): boolean {
  return state.past.length > 0
}

export function withUndo(
  reducer: (state: AppState, action: Action) => AppState,
): (state: UndoableState, action: Action) => UndoableState {
  return (state, action) => {
    if (action.type === 'undo') {
      const snapshot = state.past[state.past.length - 1]
      if (!snapshot) return state
      return {
        app: {
          game: snapshot,
          ui: { ...state.app.ui, sheet: null, endRound: null },
        },
        past: state.past.slice(0, -1),
      }
    }
    const app = reducer(state.app, action)
    if (app === state.app) return state
    const { game } = state.app
    if (!game || app.game === game || !pushesSnapshot(action, state.app)) {
      return { ...state, app }
    }
    return { app, past: [...state.past, game].slice(-UNDO_LIMIT) }
  }
}
