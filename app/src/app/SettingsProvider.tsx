import { useCallback, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { loadSettings, saveSettings } from '../storage/settings'
import type { Settings } from '../storage/settings'
import { SettingsContext } from './useSettings'

export function SettingsProvider(props: {
  storage: Storage
  children: ReactNode
}) {
  const { storage, children } = props
  const [settings, setSettings] = useState<Settings>(() =>
    loadSettings(storage),
  )
  const update = useCallback(
    (patch: Partial<Settings>) => {
      const next = { ...settings, ...patch }
      setSettings(next)
      saveSettings(storage, next)
    },
    [settings, storage],
  )
  const value = useMemo(
    () => ({ settings, update, storage }),
    [settings, update, storage],
  )
  return <SettingsContext value={value}>{children}</SettingsContext>
}
