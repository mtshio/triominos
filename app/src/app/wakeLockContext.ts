import { createContext, useContext } from 'react'
import type { WakeLockState } from './useWakeLock'

export const WakeLockContext = createContext<WakeLockState | null>(null)

/** The app-level wake lock (see `useWakeLock`, called once in `App`). */
export function useWakeLockState(): WakeLockState {
  const value = useContext(WakeLockContext)
  if (value === null) {
    throw new Error('useWakeLockState must be used inside <App>')
  }
  return value
}
