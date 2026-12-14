import type { Limit } from '../rules'
import type { Action } from '../state/actions'
import { appReducer } from '../state/reducer'
import { initialUndoableState, withUndo } from '../state/undo'
import type { UndoableState } from '../state/undo'

const reducer = withUndo(appReducer)

/** Test helper: folds actions through the undoable reducer. */
export function play(
  actions: Action[],
  from: UndoableState = initialUndoableState(),
): UndoableState {
  return actions.reduce(reducer, from)
}

/** The setup actions plus `startGame`. */
export function startedGame(names: string[], limit?: Limit): Action[] {
  const count = Math.min(4, Math.max(2, names.length)) as 2 | 3 | 4
  return [
    { type: 'setupCount', count },
    ...names.map((name, index): Action => ({ type: 'setupName', index, name })),
    ...(limit === undefined ? [] : [{ type: 'setupLimit', limit } as Action]),
    { type: 'startGame' },
  ]
}
