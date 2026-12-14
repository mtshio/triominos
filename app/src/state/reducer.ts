import { emptyDraft } from './initial'
import type { Action } from './actions'
import type { AppState, GameState, SetupForm } from './types'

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
      return { ...state, ui: { ...state.ui, sheet: 'setup', setup } }
    }
    case 'closeSheet':
      // §4.1: the setup sheet cannot be dismissed without a game.
      if (!state.game) return state
      return { ...state, ui: { ...state.ui, sheet: null, endRound: null } }
    case 'switchTab':
      return { ...state, ui: { ...state.ui, tab: action.tab } }
    case 'setupCount': {
      const { setup } = state.ui
      const starter = setup.starter >= action.count ? 0 : setup.starter
      return withSetup(state, { ...setup, count: action.count, starter })
    }
    case 'setupName': {
      const { setup } = state.ui
      if (action.index < 0 || action.index > 3) return state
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
      return withSetup(state, { ...state.ui.setup, limit: action.limit })
    case 'setupStarter': {
      const { setup } = state.ui
      if (action.index < 0 || action.index >= setup.count) return state
      return withSetup(state, { ...setup, starter: action.index })
    }
    case 'startGame':
      return startGame(state)
  }
}
