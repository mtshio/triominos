import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
import { useSettings } from './useSettings'

export const WAKE_KEY = 'triominos-wake'

type Sentinel = {
  release(): Promise<void>
  addEventListener: EventTarget['addEventListener']
}
type WakeNavigator = {
  wakeLock?: { request(type: 'screen'): Promise<Sentinel> }
}

function readWanted(storage: Storage): boolean {
  try {
    return storage.getItem(WAKE_KEY) !== '0'
  } catch {
    return true
  }
}

/** Whether a lock is held; read with `useSyncExternalStore`. */
function createActiveStore() {
  let active = false
  const listeners = new Set<() => void>()
  return {
    get: () => active,
    set(next: boolean) {
      if (next === active) return
      active = next
      listeners.forEach((l) => l())
    },
    subscribe(l: () => void) {
      listeners.add(l)
      return () => void listeners.delete(l)
    },
  }
}

export type WakeLockState = {
  supported: boolean
  wanted: boolean
  active: boolean
  setWanted(on: boolean): void
}

/**
 * Keeps the screen awake while wanted (live app: index.html "blokada").
 * Call it once, at app level; views read it through `useWakeLockState`.
 */
export function useWakeLock(): WakeLockState {
  const { storage } = useSettings()
  const supported = 'wakeLock' in navigator
  const [wanted, setWantedState] = useState(() => readWanted(storage))
  const [store] = useState(createActiveStore)
  const active = useSyncExternalStore(store.subscribe, store.get, () => false)
  const sentinel = useRef<Sentinel | null>(null)
  const pending = useRef(false)
  /** Bumped whenever the effect is torn down; stale requests release. */
  const generation = useRef(0)

  const lock = useCallback(async () => {
    if (
      !supported ||
      sentinel.current ||
      pending.current ||
      document.visibilityState !== 'visible'
    )
      return
    pending.current = true
    const gen = generation.current
    try {
      const s = await (navigator as WakeNavigator).wakeLock!.request('screen')
      if (generation.current !== gen) {
        void s.release().catch(() => {})
        return
      }
      sentinel.current = s
      s.addEventListener('release', () => {
        if (sentinel.current === s) {
          sentinel.current = null
          store.set(false)
        }
      })
      store.set(true)
    } catch {
      // Denied or failed: nothing to hold. A stale request must not touch the
      // sentinel a newer generation may already own.
    } finally {
      if (generation.current === gen) pending.current = false
    }
  }, [supported, store])

  useEffect(() => {
    if (!wanted) return
    void lock()
    const onVisible = () => {
      if (document.visibilityState === 'visible') void lock()
    }
    const onPointer = () => {
      if (!sentinel.current) void lock()
    }
    document.addEventListener('visibilitychange', onVisible)
    document.addEventListener('pointerdown', onPointer, true)
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      document.removeEventListener('pointerdown', onPointer, true)
      generation.current += 1
      pending.current = false
      const s = sentinel.current
      sentinel.current = null
      store.set(false)
      if (s) void s.release().catch(() => {})
    }
  }, [wanted, lock, store])

  const setWanted = useCallback(
    (on: boolean) => {
      setWantedState(on)
      try {
        storage.setItem(WAKE_KEY, on ? '1' : '0')
      } catch {
        // Best effort.
      }
    },
    [storage],
  )

  return { supported, wanted, active, setWanted }
}
