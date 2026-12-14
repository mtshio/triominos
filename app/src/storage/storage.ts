import { fromSavedDoc, isSavedDocV2, toSavedDoc } from './schema'
import type { UndoableState } from '../state/undo'

export const STORAGE_KEY = 'triominos/state'
/** The current app's key; read-only for migration (Task 5). */
export const V1_KEY = 'triominos-licznik-v1'

/** Returns false when the state could not be written. */
export function saveState(storage: Storage, s: UndoableState): boolean {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(toSavedDoc(s)))
    return true
  } catch {
    return false
  }
}

function loadV2(storage: Storage): UndoableState | null {
  const raw = storage.getItem(STORAGE_KEY)
  if (raw === null) return null
  const doc: unknown = JSON.parse(raw)
  return isSavedDocV2(doc) ? fromSavedDoc(doc) : null
}

/** Never throws, never writes or removes keys. */
export function loadState(storage: Storage): UndoableState | null {
  try {
    return loadV2(storage)
  } catch {
    return null
  }
}
