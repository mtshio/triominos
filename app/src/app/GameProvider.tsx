import { useEffect, useMemo, useReducer } from 'react'
import type { ReactNode } from 'react'
import { appReducer } from '../state/reducer'
import { canUndo, initialUndoableState, withUndo } from '../state/undo'
import { loadState, saveState } from '../storage/storage'
import { GameContext } from './useGame'

const reducer = withUndo(appReducer)

function init(storage: Storage) {
  return loadState(storage) ?? initialUndoableState()
}

export function GameProvider(props: { storage: Storage; children: ReactNode }) {
  const { storage, children } = props
  const [state, dispatch] = useReducer(reducer, storage, init)

  useEffect(() => {
    saveState(storage, state)
  }, [storage, state])

  const value = useMemo(
    () => ({ state, dispatch, canUndo: canUndo(state) }),
    [state],
  )
  return <GameContext value={value}>{children}</GameContext>
}
