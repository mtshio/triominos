// @vitest-environment node
import { describe, expect, it, vi } from 'vitest'
import { appReducer } from '../state/reducer'
import { withUndo } from '../state/undo'
import { initialUndoableState } from '../state/undo'
import type { Action } from '../state/actions'
import type { UndoableState } from '../state/undo'
import { STORAGE_KEY, loadState, saveState } from './storage'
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

describe('storage v2', () => {
  it('round-trips a state through save and load', () => {
    const storage = fakeStorage()
    const state = realState()
    expect(state.past.length).toBeGreaterThan(0)
    expect(saveState(storage, state)).toBe(true)
    expect(loadState(storage)).toEqual(state)
  })

  it('round-trips the initial state (no game)', () => {
    const storage = fakeStorage()
    const state = initialUndoableState()
    saveState(storage, state)
    expect(loadState(storage)).toEqual(state)
  })

  it('returns null when nothing is saved', () => {
    expect(loadState(fakeStorage())).toBeNull()
  })

  it('returns null for invalid JSON', () => {
    expect(loadState(fakeStorage({ [STORAGE_KEY]: '{nope' }))).toBeNull()
  })

  it('returns null for version 1', () => {
    expect(loadState(savedWith((d) => (d.version = 1)))).toBeNull()
  })

  it('returns null for an unknown player id in history', () => {
    expect(
      loadState(savedWith((d) => (d.app.game.history[0].playerId = 'p9'))),
    ).toBeNull()
  })

  it('returns null for bonus 45', () => {
    expect(
      loadState(
        savedWith((d) => (d.app.game.history[0].turn.placement.bonus = 45)),
      ),
    ).toBeNull()
  })

  it('returns null for limit 0', () => {
    expect(loadState(savedWith((d) => (d.app.game.limit = 0)))).toBeNull()
  })

  it('returns null for more than 60 undo snapshots', () => {
    const state = realState()
    const doc = toSavedDoc({
      ...state,
      past: Array.from({ length: 61 }, () => state.past[0]),
    })
    const storage = fakeStorage({ [STORAGE_KEY]: JSON.stringify(doc) })
    expect(loadState(storage)).toBeNull()
  })

  it('returns null when currentPlayerId is not a player', () => {
    expect(
      loadState(savedWith((d) => (d.app.game.currentPlayerId = 'p9'))),
    ).toBeNull()
  })

  it('returns null for a non-integer or infinite points value', () => {
    expect(
      loadState(savedWith((d) => (d.app.game.history[0].points = 1.5))),
    ).toBeNull()
    expect(
      loadState(savedWith((d) => (d.app.game.history[0].points = null))),
    ).toBeNull()
  })

  it('returns null for a history round beyond the game round', () => {
    expect(
      loadState(savedWith((d) => (d.app.game.history[0].round = 5))),
    ).toBeNull()
  })

  it('returns null when ui.endRound is set but there is no game', () => {
    const doc = toSavedDoc(initialUndoableState())
    doc.app.ui.endRound = { mode: null, racks: {} }
    expect(
      loadState(fakeStorage({ [STORAGE_KEY]: JSON.stringify(doc) })),
    ).toBeNull()
  })

  it('returns null for an endRound sheet without a game', () => {
    const doc = toSavedDoc(initialUndoableState())
    doc.app.ui.sheet = 'endRound'
    expect(
      loadState(fakeStorage({ [STORAGE_KEY]: JSON.stringify(doc) })),
    ).toBeNull()
  })

  it('returns null for an endRound mode naming an unknown player', () => {
    expect(
      loadState(savedWith((d) => (d.app.ui.endRound.mode = 'p9'))),
    ).toBeNull()
  })

  it('returns null for a bad draft', () => {
    expect(loadState(savedWith((d) => (d.app.game.draft.drawn = 4)))).toBeNull()
    expect(
      loadState(savedWith((d) => (d.app.game.draft.tileSum = 16))),
    ).toBeNull()
  })

  it('returns null for duplicate player ids', () => {
    expect(
      loadState(savedWith((d) => (d.app.game.players[1].id = 'p1'))),
    ).toBeNull()
  })

  it('saveState returns false when setItem throws', () => {
    const storage = fakeStorage()
    storage.setItem = () => {
      throw new Error('quota')
    }
    expect(saveState(storage, realState())).toBe(false)
  })

  it('loadState never throws when getItem throws', () => {
    const storage = fakeStorage()
    storage.getItem = () => {
      throw new Error('denied')
    }
    expect(loadState(storage)).toBeNull()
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
