import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
} from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createMemoryStorage } from '../storage/memoryStorage'
import { SETTINGS_KEY, loadSettings } from '../storage/settings'
import { SettingsProvider } from './SettingsProvider'
import { useReducedMotion } from './useReducedMotion'
import { useSettings } from './useSettings'
import { WAKE_KEY, useWakeLock } from './useWakeLock'

function wrapperFor(storage: Storage) {
  return ({ children }: { children: ReactNode }) => (
    <SettingsProvider storage={storage}>{children}</SettingsProvider>
  )
}

afterEach(() => {
  vi.unstubAllGlobals()
  document.documentElement.removeAttribute('data-reduce-motion')
  Reflect.deleteProperty(navigator, 'wakeLock')
})

function stubMatchMedia(initial: boolean) {
  let matches = initial
  const listeners = new Set<() => void>()
  vi.stubGlobal('matchMedia', () => ({
    get matches() {
      return matches
    },
    addEventListener: (_: string, l: () => void) => listeners.add(l),
    removeEventListener: (_: string, l: () => void) => listeners.delete(l),
  }))
  return (next: boolean) => {
    matches = next
    listeners.forEach((l) => l())
  }
}

describe('SettingsProvider', () => {
  it('update() persists and re-renders', () => {
    const storage = createMemoryStorage()
    function Probe() {
      const { settings, update } = useSettings()
      return (
        <button onClick={() => update({ sound: !settings.sound })}>
          sound:{String(settings.sound)}
        </button>
      )
    }
    render(
      <SettingsProvider storage={storage}>
        <Probe />
      </SettingsProvider>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'sound:true' }))
    expect(screen.getByRole('button', { name: 'sound:false' })).toBeTruthy()
    expect(loadSettings(storage).sound).toBe(false)
    expect(storage.getItem(SETTINGS_KEY)).not.toBeNull()
  })
})

describe('SettingsProvider update', () => {
  it('applies two updates in the same tick', () => {
    const storage = createMemoryStorage()
    const { result } = renderHook(() => useSettings(), {
      wrapper: wrapperFor(storage),
    })
    act(() => {
      result.current.update({ sound: false })
      result.current.update({ volume: 0.2 })
    })
    expect(result.current.settings).toMatchObject({ sound: false, volume: 0.2 })
    expect(loadSettings(storage)).toMatchObject({ sound: false, volume: 0.2 })
  })
})

describe('useReducedMotion', () => {
  it('works without matchMedia and keeps the attribute while one reader unmounts', () => {
    vi.stubGlobal('matchMedia', undefined)
    const storage = createMemoryStorage()
    function Reader() {
      useReducedMotion()
      return null
    }
    function Toggle(props: { second: boolean }) {
      const { update } = useSettings()
      return (
        <>
          <button onClick={() => update({ reduceMotion: true })}>on</button>
          <Reader />
          {props.second ? <Reader /> : null}
        </>
      )
    }
    const ui = (second: boolean) => (
      <SettingsProvider storage={storage}>
        <Toggle second={second} />
      </SettingsProvider>
    )
    const { rerender } = render(ui(true))
    fireEvent.click(screen.getByRole('button', { name: 'on' }))
    expect(document.documentElement.hasAttribute('data-reduce-motion')).toBe(
      true,
    )
    rerender(ui(false))
    expect(document.documentElement.hasAttribute('data-reduce-motion')).toBe(
      true,
    )
  })

  it('follows the setting and the media query', () => {
    const setSystem = stubMatchMedia(false)
    const { result } = renderHook(
      () => ({ rm: useReducedMotion(), s: useSettings() }),
      { wrapper: wrapperFor(createMemoryStorage()) },
    )
    const root = document.documentElement
    expect(result.current.rm).toBe(false)
    expect(root.hasAttribute('data-reduce-motion')).toBe(false)

    act(() => result.current.s.update({ reduceMotion: true }))
    expect(result.current.rm).toBe(true)
    expect(root.hasAttribute('data-reduce-motion')).toBe(true)

    act(() => result.current.s.update({ reduceMotion: false }))
    expect(result.current.rm).toBe(false)
    expect(root.hasAttribute('data-reduce-motion')).toBe(false)

    act(() => setSystem(true))
    expect(result.current.rm).toBe(true)
    expect(root.hasAttribute('data-reduce-motion')).toBe(true)
  })
})

describe('useWakeLock', () => {
  it('is unsupported when navigator.wakeLock is missing', () => {
    const { result } = renderHook(() => useWakeLock(), {
      wrapper: wrapperFor(createMemoryStorage()),
    })
    expect(result.current.supported).toBe(false)
    expect(result.current.active).toBe(false)
  })

  it('reads the key and writes it back', () => {
    const storage = createMemoryStorage()
    storage.setItem(WAKE_KEY, '0')
    const { result } = renderHook(() => useWakeLock(), {
      wrapper: wrapperFor(storage),
    })
    expect(result.current.wanted).toBe(false)
    act(() => result.current.setWanted(true))
    expect(result.current.wanted).toBe(true)
    expect(storage.getItem(WAKE_KEY)).toBe('1')
    act(() => result.current.setWanted(false))
    expect(storage.getItem(WAKE_KEY)).toBe('0')
  })

  it('releases a request that resolves after unwanted or unmount', async () => {
    const release = vi.fn(() => Promise.resolve())
    const resolvers: Array<() => void> = []
    const request = vi.fn(
      () =>
        new Promise((resolve) => {
          resolvers.push(() => resolve({ release, addEventListener: () => {} }))
        }),
    )
    Object.defineProperty(navigator, 'wakeLock', {
      value: { request },
      configurable: true,
    })
    const { result, unmount } = renderHook(() => useWakeLock(), {
      wrapper: wrapperFor(createMemoryStorage()),
    })
    expect(request).toHaveBeenCalledTimes(1)
    act(() => result.current.setWanted(false))
    await act(async () => resolvers[0]())
    expect(release).toHaveBeenCalledTimes(1)
    expect(result.current.active).toBe(false)

    act(() => result.current.setWanted(true))
    expect(request).toHaveBeenCalledTimes(2)
    unmount()
    await act(async () => resolvers[1]())
    expect(release).toHaveBeenCalledTimes(2)
  })

  it('requests the lock when wanted and releases it when not wanted', async () => {
    const release = vi.fn(() => Promise.resolve())
    const request = vi.fn(() =>
      Promise.resolve({ release, addEventListener: () => {} }),
    )
    Object.defineProperty(navigator, 'wakeLock', {
      value: { request },
      configurable: true,
    })
    const { result, unmount } = renderHook(() => useWakeLock(), {
      wrapper: wrapperFor(createMemoryStorage()),
    })
    await vi.waitFor(() => expect(result.current.active).toBe(true))
    expect(request).toHaveBeenCalledWith('screen')

    act(() => result.current.setWanted(false))
    expect(release).toHaveBeenCalledTimes(1)
    expect(result.current.active).toBe(false)

    act(() => result.current.setWanted(true))
    await vi.waitFor(() => expect(result.current.active).toBe(true))
    unmount()
    expect(release).toHaveBeenCalledTimes(2)
  })
})
