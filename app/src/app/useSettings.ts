import { createContext, useContext } from 'react'
import type { Settings } from '../storage/settings'

export type SettingsContextValue = {
  settings: Settings
  update: (patch: Partial<Settings>) => void
  /** The provider's storage, shared with the wake lock. */
  storage: Storage
}

export const SettingsContext = createContext<SettingsContextValue | null>(null)

export function useSettings(): SettingsContextValue {
  const value = useContext(SettingsContext)
  if (value === null) {
    throw new Error('useSettings must be used inside <SettingsProvider>')
  }
  return value
}
