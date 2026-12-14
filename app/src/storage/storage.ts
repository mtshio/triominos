import { migrateV1 } from './migrateV1'
import { fromSavedDoc, isSavedDocV2, toSavedDoc } from './schema'
import type { UndoableState } from '../state/undo'

export const STORAGE_KEY = 'triominos/state'
/** Where an unreadable document is copied before it is replaced. */
export const BACKUP_KEY = 'triominos/state-backup'
/** The current app's key; only read, for migration. */
export const V1_KEY = 'triominos-licznik-v1'

export type LoadResult =
  | { status: 'loaded'; state: UndoableState }
  | { status: 'migrated'; state: UndoableState }
  | { status: 'empty' }
  | { status: 'unreadable'; raw: string }
  | { status: 'newer'; raw: string }

export type SaveResult = 'ok' | 'trimmed' | 'failed'

function tryWrite(storage: Storage, s: UndoableState): boolean {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(toSavedDoc(s)))
    return true
  } catch {
    return false
  }
}

/**
 * Saves the state. When the document is too big, the oldest undo snapshots
 * are dropped (halving `past`) until it fits. Never throws.
 */
export function saveState(storage: Storage, s: UndoableState): SaveResult {
  if (tryWrite(storage, s)) return 'ok'
  let past = s.past
  while (past.length > 0) {
    past = past.slice(Math.ceil(past.length / 2))
    if (tryWrite(storage, { ...s, past })) return 'trimmed'
  }
  return 'failed'
}

function loadMigrated(storage: Storage): LoadResult {
  try {
    const raw = storage.getItem(V1_KEY)
    const state = raw === null ? null : migrateV1(JSON.parse(raw))
    return state ? { status: 'migrated', state } : { status: 'empty' }
  } catch {
    return { status: 'empty' }
  }
}

/**
 * The v1 document is consulted only when the new key is absent. Never throws,
 * never writes or removes keys.
 */
export function loadState(storage: Storage): LoadResult {
  let raw: string | null
  try {
    raw = storage.getItem(STORAGE_KEY)
  } catch {
    return { status: 'empty' }
  }
  if (raw === null) return loadMigrated(storage)
  try {
    const doc: unknown = JSON.parse(raw)
    if (isSavedDocV2(doc)) {
      return { status: 'loaded', state: fromSavedDoc(doc) }
    }
    if (
      typeof doc === 'object' &&
      doc !== null &&
      'version' in doc &&
      Number.isInteger(doc.version) &&
      (doc.version as number) > 2
    ) {
      return { status: 'newer', raw }
    }
  } catch {
    // fall through: unreadable
  }
  return { status: 'unreadable', raw }
}
