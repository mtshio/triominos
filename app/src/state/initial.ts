import { DEFAULT_LIMIT } from '../rules'
import type { AppState, SetupForm, TurnDraft } from './types'

export function emptyDraft(): TurnDraft {
  return { tileSum: null, bonus: 0, drawn: 0 }
}

export function defaultSetup(): SetupForm {
  return {
    count: 2,
    names: ['', '', '', ''],
    limit: DEFAULT_LIMIT,
    starter: 0,
  }
}

/** §4.1: with no game the setup sheet is open. */
export function initialAppState(): AppState {
  return {
    game: null,
    ui: { tab: 'game', sheet: 'setup', setup: defaultSetup(), endRound: null },
  }
}
