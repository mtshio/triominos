import { act, render, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { createMemoryStorage } from '../storage/memoryStorage'
import { STORAGE_KEY, saveState } from '../storage/storage'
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
    const doc = JSON.parse(storage.getItem(STORAGE_KEY)!)
    expect(JSON.stringify(doc)).toContain('"count":3')
    expect(result.current.state.app.ui.setup.count).toBe(3)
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
