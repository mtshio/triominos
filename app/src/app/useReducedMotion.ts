import { useSyncExternalStore } from 'react'
import { useSettings } from './useSettings'

const QUERY = '(prefers-reduced-motion: reduce)'

function query(): MediaQueryList | null {
  return typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia(QUERY)
    : null
}

function subscribe(onChange: () => void): () => void {
  const mq = query()
  mq?.addEventListener('change', onChange)
  return () => mq?.removeEventListener('change', onChange)
}

function getSnapshot(): boolean {
  return query()?.matches ?? false
}

/** The system preference alone; absent `matchMedia` counts as not reduced. */
export function useSystemReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, () => false)
}

/** System preference OR the stored setting. A pure reader. */
export function useReducedMotion(): boolean {
  const { settings } = useSettings()
  const system = useSystemReducedMotion()
  return system || settings.reduceMotion
}
