import { useCallback } from 'react'
import { useGame } from '../../app/useGame'
import { useReducedMotion } from '../../app/useReducedMotion'
import { draftTurn } from '../../state/selectors'

/** Saving the entered turn: whether it is possible, and doing it. */
export function useSaveMove(): { canSave: boolean; save: () => void } {
  const { state, dispatch } = useGame()
  const reduced = useReducedMotion()
  const { game, ui } = state.app
  const canSave =
    !!game &&
    ui.tab === 'game' &&
    ui.sheet === null &&
    draftTurn(game.draft) !== null

  const save = useCallback(() => {
    if (!canSave) return
    dispatch({ type: 'saveMove' })
    window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' })
  }, [canSave, dispatch, reduced])

  return { canSave, save }
}
