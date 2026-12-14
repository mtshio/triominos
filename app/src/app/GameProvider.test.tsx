import { act, render, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { createMemoryStorage } from '../storage/memoryStorage'
import {
  BACKUP_KEY,
  STORAGE_KEY,
  loadState,
  saveState,
} from '../storage/storage'
import { toSavedDoc } from '../storage/schema'
import { initialUndoableState } from '../state/undo'
import { appReducer } from '../state/reducer'
import { GameProvider } from './GameProvider'
import { useGame } from './useGame'

function wrapperFor(storage: Storage) {
  return ({ children }: { children: ReactNode }) => (
    <GameProvider storage={storage}>{children}</GameProvider>
  )
}

describe('GameProvider', () => {
  it('starts from the saved state', () => {
    const storage = createMemoryStorage()
    const saved = initialUndoableState()
    saved.app = appReducer(saved.app, { type: 'setupCount', count: 4 })
    saveState(storage, saved)
    const { result } = renderHook(() => useGame(), {
      wrapper: wrapperFor(storage),
    })
    expect(result.current.state.app.ui.setup.count).toBe(4)
  })

  it('starts fresh with the setup sheet when nothing is saved', () => {
    const { result } = renderHook(() => useGame(), {
      wrapper: wrapperFor(createMemoryStorage()),
    })
    expect(result.current.state.app.game).toBeNull()
    expect(result.current.state.app.ui.sheet).toBe('setup')
    expect(result.current.canUndo).toBe(false)
  })

  it('saves after a dispatch', () => {
    const storage = createMemoryStorage()
    const { result } = renderHook(() => useGame(), {
      wrapper: wrapperFor(storage),
    })
    act(() => result.current.dispatch({ type: 'setupCount', count: 3 }))
    const loaded = loadState(storage)
    if (loaded.status !== 'loaded') throw new Error(loaded.status)
    expect(loaded.state.app.ui.setup.count).toBe(3)
    expect(result.current.state.app.ui.setup.count).toBe(3)
    expect(result.current.saveStatus).toBe('ok')
  })

  it('copies an unreadable document to the backup key, then saves fresh', () => {
    const storage = createMemoryStorage()
    storage.setItem(STORAGE_KEY, '{"version":2}')
    const { result } = renderHook(() => useGame(), {
      wrapper: wrapperFor(storage),
    })
    expect(storage.getItem(BACKUP_KEY)).toBe('{"version":2}')
    expect(result.current.state.app.game).toBeNull()
    expect(loadState(storage).status).toBe('loaded')
  })

  it('never overwrites a document of a newer version', () => {
    const storage = createMemoryStorage()
    const raw = JSON.stringify({
      ...toSavedDoc(initialUndoableState()),
      version: 3,
    })
    storage.setItem(STORAGE_KEY, raw)
    const { result } = renderHook(() => useGame(), {
      wrapper: wrapperFor(storage),
    })
    act(() => result.current.dispatch({ type: 'setupCount', count: 3 }))
    act(() => result.current.dispatch({ type: 'startGame' }))
    expect(result.current.state.app.game).not.toBeNull()
    expect(storage.getItem(STORAGE_KEY)).toBe(raw)
    expect(storage.getItem(BACKUP_KEY)).toBeNull()
    expect(result.current.saveStatus).toBe('disabled')
  })

  it('reports a trimmed or failed save in saveStatus', () => {
    const storage = createMemoryStorage()
    const set = storage.setItem.bind(storage)
    let max = Infinity
    storage.setItem = (k, v) => {
      if (v.length > max) throw new Error('quota')
      set(k, v)
    }
    const { result } = renderHook(() => useGame(), {
      wrapper: wrapperFor(storage),
    })
    act(() => result.current.dispatch({ type: 'startGame' }))
    act(() => result.current.dispatch({ type: 'selectSum', tileSum: 8 }))
    act(() => result.current.dispatch({ type: 'saveMove' }))
    act(() => result.current.dispatch({ type: 'selectSum', tileSum: 9 }))
    act(() => result.current.dispatch({ type: 'saveMove' }))
    expect(result.current.state.past.length).toBe(2)
    const size = storage.getItem(STORAGE_KEY)!.length
    max = size - 1
    act(() => result.current.dispatch({ type: 'selectSum', tileSum: 10 }))
    act(() => result.current.dispatch({ type: 'saveMove' }))
    expect(result.current.saveStatus).toBe('trimmed')
    max = 10
    act(() => result.current.dispatch({ type: 'selectSum', tileSum: 11 }))
    expect(result.current.saveStatus).toBe('failed')
  })

  it('keeps working when saving throws', () => {
    const storage = createMemoryStorage()
    vi.spyOn(storage, 'setItem').mockImplementation(() => {
      throw new Error('quota')
    })
    const { result } = renderHook(() => useGame(), {
      wrapper: wrapperFor(storage),
    })
    act(() => result.current.dispatch({ type: 'setupCount', count: 3 }))
    expect(result.current.state.app.ui.setup.count).toBe(3)
  })

  it('useGame outside the provider throws', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    function Probe() {
      useGame()
      return null
    }
    expect(() => render(<Probe />)).toThrow(
      'useGame must be used inside <GameProvider>',
    )
    spy.mockRestore()
  })
})
