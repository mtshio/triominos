import {
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
import type { ReactNode } from 'react'
import { appReducer } from '../state/reducer'
import { canUndo, initialUndoableState, withUndo } from '../state/undo'
import type { UndoableState } from '../state/undo'
import { BACKUP_KEY, loadState, saveState } from '../storage/storage'
import type { LoadResult } from '../storage/storage'
import { GameContext } from './useGame'
import type { SaveStatus } from './useGame'

const reducer = withUndo(appReducer)

function stateOf(loaded: LoadResult): UndoableState {
  return loaded.status === 'loaded' || loaded.status === 'migrated'
    ? loaded.state
    : initialUndoableState()
}

/** Holds the latest save result; read with `useSyncExternalStore`. */
function createStatusStore(initial: SaveStatus) {
  let status = initial
  const listeners = new Set<() => void>()
  return {
    get: () => status,
    set(next: SaveStatus) {
      if (next === status) return
      status = next
      listeners.forEach((l) => l())
    },
    subscribe(l: () => void) {
      listeners.add(l)
      return () => void listeners.delete(l)
    },
  }
}

export function GameProvider(props: { storage: Storage; children: ReactNode }) {
  const { storage, children } = props
  const [loaded] = useState(() => loadState(storage))
  const [state, dispatch] = useReducer(reducer, loaded, stateOf)
  const [statusStore] = useState(() =>
    createStatusStore(loaded.status === 'newer' ? 'disabled' : 'ok'),
  )
  const saveStatus = useSyncExternalStore(
    statusStore.subscribe,
    statusStore.get,
  )
  const backedUp = useRef(false)

  useEffect(() => {
    if (loaded.status === 'newer') return
    if (loaded.status === 'unreadable' && !backedUp.current) {
      backedUp.current = true
      try {
        storage.setItem(BACKUP_KEY, loaded.raw)
      } catch {
        // The backup is best effort; the game goes on.
      }
    }
    statusStore.set(saveState(storage, state))
  }, [storage, state, loaded, statusStore])

  const value = useMemo(
    () => ({ state, dispatch, canUndo: canUndo(state), saveStatus }),
    [state, saveStatus],
  )
  return <GameContext value={value}>{children}</GameContext>
}
