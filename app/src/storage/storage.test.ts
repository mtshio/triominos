// @vitest-environment node
import { describe, expect, it, vi } from 'vitest'
import { appReducer } from '../state/reducer'
import { withUndo } from '../state/undo'
import { initialUndoableState } from '../state/undo'
import type { Action } from '../state/actions'
import type { UndoableState } from '../state/undo'
import { BACKUP_KEY, STORAGE_KEY, loadState, saveState } from './storage'
import { toSavedDoc } from './schema'

function fakeStorage(initial: Record<string, string> = {}): Storage {
  const data = new Map(Object.entries(initial))
  return {
    get length() {
      return data.size
    },
    clear: () => data.clear(),
    getItem: (k) => data.get(k) ?? null,
    key: (i) => [...data.keys()][i] ?? null,
    removeItem: (k) => void data.delete(k),
    setItem: (k, v) => void data.set(k, String(v)),
  }
}

function status(storage: Storage) {
  return loadState(storage).status
}

const reduce = withUndo(appReducer)
function run(state: UndoableState, ...actions: Action[]): UndoableState {
  return actions.reduce(reduce, state)
}

function realState(): UndoableState {
  return run(
    initialUndoableState(),
    { type: 'startGame' },
    { type: 'selectSum', tileSum: 12 },
    { type: 'selectBonus', bonus: 40 },
    { type: 'saveMove' },
    { type: 'selectSum', tileSum: 7 },
    { type: 'saveMove' },
    { type: 'openEndRound' },
  )
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Doc = Record<string, any>

function savedWith(mutate: (doc: Doc) => void): Storage {
  const doc = JSON.parse(JSON.stringify(toSavedDoc(realState())))
  mutate(doc)
  return fakeStorage({ [STORAGE_KEY]: JSON.stringify(doc) })
}

function limited(maxLength: number): Storage {
  const storage = fakeStorage()
  const set = storage.setItem
  storage.setItem = (k, v) => {
    if (v.length > maxLength) throw new Error('quota')
    set(k, v)
  }
  return storage
}

describe('storage v2', () => {
  it('saveState trims the undo history when the document is too big', () => {
    const state = realState()
    const full = JSON.stringify(toSavedDoc(state)).length
    const empty = JSON.stringify(toSavedDoc({ ...state, past: [] })).length
    expect(state.past.length).toBeGreaterThan(1)
    const storage = limited(Math.floor((full + empty) / 2))
    expect(saveState(storage, state)).toBe('trimmed')
    const loaded = loadState(storage)
    if (loaded.status !== 'loaded') throw new Error(loaded.status)
    expect(loaded.state.app).toEqual(state.app)
    expect(loaded.state.past.length).toBeLessThan(state.past.length)
    expect(loaded.state.past).toEqual(
      state.past.slice(state.past.length - loaded.state.past.length),
    )
  })

  it('saveState fails when even an empty history does not fit', () => {
    const storage = limited(10)
    expect(saveState(storage, realState())).toBe('failed')
    expect(storage.getItem(STORAGE_KEY)).toBeNull()
  })

  it('BACKUP_KEY is distinct from the state key', () => {
    expect(BACKUP_KEY).toBe('triominos/state-backup')
  })

  it('round-trips a state through save and load', () => {
    const storage = fakeStorage()
    const state = realState()
    expect(state.past.length).toBeGreaterThan(0)
    expect(saveState(storage, state)).toBe('ok')
    expect(loadState(storage)).toEqual({ status: 'loaded', state })
  })

  it('round-trips the initial state (no game)', () => {
    const storage = fakeStorage()
    const state = initialUndoableState()
    saveState(storage, state)
    expect(loadState(storage)).toEqual({ status: 'loaded', state })
  })

  it('is empty when nothing is saved', () => {
    expect(loadState(fakeStorage())).toEqual({ status: 'empty' })
  })

  it('is unreadable for invalid JSON', () => {
    expect(loadState(fakeStorage({ [STORAGE_KEY]: '{nope' }))).toEqual({
      status: 'unreadable',
      raw: '{nope',
    })
  })

  it('is unreadable for version 1', () => {
    expect(loadState(savedWith((d) => (d.version = 1))).status).toBe(
      'unreadable',
    )
  })

  it('is newer for a version 3 document, keeping the raw text', () => {
    const storage = savedWith((d) => (d.version = 3))
    expect(loadState(storage)).toEqual({
      status: 'newer',
      raw: storage.getItem(STORAGE_KEY),
    })
  })

  it('is unreadable for a non-integer or non-numeric version', () => {
    expect(loadState(savedWith((d) => (d.version = 3.5))).status).toBe(
      'unreadable',
    )
    expect(loadState(savedWith((d) => (d.version = '3'))).status).toBe(
      'unreadable',
    )
  })

  it('is unreadable for no game with the endRound sheet and a form', () => {
    const doc = toSavedDoc(initialUndoableState())
    doc.app.ui.sheet = 'endRound'
    doc.app.ui.endRound = { mode: null, racks: {} }
    expect(
      loadState(fakeStorage({ [STORAGE_KEY]: JSON.stringify(doc) })).status,
    ).toBe('unreadable')
  })

  it('is unreadable when ui.endRound is set but the sheet is not endRound', () => {
    expect(loadState(savedWith((d) => (d.app.ui.sheet = null))).status).toBe(
      'unreadable',
    )
  })

  it('is unreadable when the endRound sheet has no ui.endRound form', () => {
    expect(loadState(savedWith((d) => (d.app.ui.endRound = null))).status).toBe(
      'unreadable',
    )
  })

  it('is unreadable for an unknown player id in history', () => {
    expect(
      status(savedWith((d) => (d.app.game.history[0].playerId = 'p9'))),
    ).toBe('unreadable')
  })

  it('is unreadable for bonus 45', () => {
    expect(
      status(
        savedWith((d) => (d.app.game.history[0].turn.placement.bonus = 45)),
      ),
    ).toBe('unreadable')
  })

  it('is unreadable for limit 0', () => {
    expect(status(savedWith((d) => (d.app.game.limit = 0)))).toBe('unreadable')
  })

  it('is unreadable for more than 60 undo snapshots', () => {
    const state = realState()
    const doc = toSavedDoc({
      ...state,
      past: Array.from({ length: 61 }, () => state.past[0]),
    })
    const storage = fakeStorage({ [STORAGE_KEY]: JSON.stringify(doc) })
    expect(status(storage)).toBe('unreadable')
  })

  it('is unreadable when currentPlayerId is not a player', () => {
    expect(status(savedWith((d) => (d.app.game.currentPlayerId = 'p9')))).toBe(
      'unreadable',
    )
  })

  it('is unreadable for a non-integer or infinite points value', () => {
    expect(status(savedWith((d) => (d.app.game.history[0].points = 1.5)))).toBe(
      'unreadable',
    )
    expect(
      status(savedWith((d) => (d.app.game.history[0].points = null))),
    ).toBe('unreadable')
  })

  it('is unreadable for a history round beyond the game round', () => {
    expect(status(savedWith((d) => (d.app.game.history[0].round = 5)))).toBe(
      'unreadable',
    )
  })

  it('is unreadable when ui.endRound is set but there is no game', () => {
    const doc = toSavedDoc(initialUndoableState())
    doc.app.ui.endRound = { mode: null, racks: {} }
    expect(status(fakeStorage({ [STORAGE_KEY]: JSON.stringify(doc) }))).toBe(
      'unreadable',
    )
  })

  it('is unreadable for an endRound sheet without a game', () => {
    const doc = toSavedDoc(initialUndoableState())
    doc.app.ui.sheet = 'endRound'
    expect(status(fakeStorage({ [STORAGE_KEY]: JSON.stringify(doc) }))).toBe(
      'unreadable',
    )
  })

  it('is unreadable for an endRound mode naming an unknown player', () => {
    expect(status(savedWith((d) => (d.app.ui.endRound.mode = 'p9')))).toBe(
      'unreadable',
    )
  })

  it('is unreadable for a bad draft', () => {
    expect(status(savedWith((d) => (d.app.game.draft.drawn = 4)))).toBe(
      'unreadable',
    )
    expect(status(savedWith((d) => (d.app.game.draft.tileSum = 16)))).toBe(
      'unreadable',
    )
  })

  it('is unreadable for duplicate player ids', () => {
    expect(status(savedWith((d) => (d.app.game.players[1].id = 'p1')))).toBe(
      'unreadable',
    )
  })

  it('saveState returns failed when setItem throws', () => {
    const storage = fakeStorage()
    storage.setItem = () => {
      throw new Error('quota')
    }
    expect(saveState(storage, realState())).toBe('failed')
  })

  it('loadState never throws when getItem throws', () => {
    const storage = fakeStorage()
    storage.getItem = () => {
      throw new Error('denied')
    }
    expect(loadState(storage)).toEqual({ status: 'empty' })
  })

  it('loadState never writes or removes any key', () => {
    const storage = fakeStorage({ [STORAGE_KEY]: '{nope', other: 'x' })
    const set = vi.spyOn(storage, 'setItem')
    const remove = vi.spyOn(storage, 'removeItem')
    loadState(storage)
    loadState(savedWith((d) => (d.version = 1)))
    expect(set).not.toHaveBeenCalled()
    expect(remove).not.toHaveBeenCalled()
  })
})
