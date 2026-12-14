import { createContext, useContext } from 'react'
import type { Action } from '../state/actions'
import type { UndoableState } from '../state/undo'

export type GameContextValue = {
  state: UndoableState
  dispatch: (a: Action) => void
  canUndo: boolean
}

export const GameContext = createContext<GameContextValue | null>(null)

export function useGame(): GameContextValue {
  const value = useContext(GameContext)
  if (value === null) {
    throw new Error('useGame must be used inside <GameProvider>')
  }
  return value
}
