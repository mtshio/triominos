import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { loadSettings, saveSettings } from '../storage/settings'
import type { Settings } from '../storage/settings'
import { useSystemReducedMotion } from './useReducedMotion'
import { SettingsContext } from './useSettings'

export function SettingsProvider(props: {
  storage: Storage
  children: ReactNode
}) {
  const { storage, children } = props
  const [settings, setSettings] = useState<Settings>(() =>
    loadSettings(storage),
  )
  const latest = useRef(settings)
  const update = useCallback(
    (patch: Partial<Settings>) => {
      const next = { ...latest.current, ...patch }
      latest.current = next
      setSettings(next)
      saveSettings(storage, next)
    },
    [storage],
  )
  const value = useMemo(
    () => ({ settings, update, storage }),
    [settings, update, storage],
  )

  // The one owner of the <html> attribute the CSS reads.
  const reduced = useSystemReducedMotion() || settings.reduceMotion
  useEffect(() => {
    const root = document.documentElement
    if (reduced) root.setAttribute('data-reduce-motion', '')
    else root.removeAttribute('data-reduce-motion')
    return () => root.removeAttribute('data-reduce-motion')
  }, [reduced])
  return <SettingsContext value={value}>{children}</SettingsContext>
}
