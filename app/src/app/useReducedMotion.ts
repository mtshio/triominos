import { useEffect, useSyncExternalStore } from 'react'
import { useSettings } from './useSettings'

const QUERY = '(prefers-reduced-motion: reduce)'

function subscribe(onChange: () => void): () => void {
  const mq = window.matchMedia(QUERY)
  mq.addEventListener('change', onChange)
  return () => mq.removeEventListener('change', onChange)
}

function getSnapshot(): boolean {
  return window.matchMedia(QUERY).matches
}

/** System preference OR the stored setting; mirrored on `<html>`. */
export function useReducedMotion(): boolean {
  const { settings } = useSettings()
  const system = useSyncExternalStore(subscribe, getSnapshot, () => false)
  const reduced = system || settings.reduceMotion
  useEffect(() => {
    const root = document.documentElement
    if (reduced) root.setAttribute('data-reduce-motion', '')
    else root.removeAttribute('data-reduce-motion')
    return () => root.removeAttribute('data-reduce-motion')
  }, [reduced])
  return reduced
}
