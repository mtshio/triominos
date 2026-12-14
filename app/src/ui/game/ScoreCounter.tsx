import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from '../../app/useReducedMotion'
import { plain, signed } from '../format'

type Mode = 'up' | 'dn' | null

const HIGHLIGHT_MS = 700
const BUMP_MS = 420
const POP_MS = 1200

/** Counting time: min(1800, 700 + |delta| * 12) ms. */
export const countDuration = (delta: number) =>
  Math.min(1800, 700 + Math.abs(delta) * 12)

const easeOutCubic = (k: number) => 1 - (1 - k) ** 3

/**
 * Shows `value`. When it changes it counts from the number on screen to the
 * new one (ease-out cubic), glows (`up`) or shakes (`dn`), bumps at the end
 * and shows a `+N`/`−N` pop. Reduced motion jumps and only highlights.
 */
export function ScoreCounter({
  value,
  animate = true,
}: {
  value: number
  /** False jumps to the value with no pop or highlight (a new game). */
  animate?: boolean
}) {
  const reduced = useReducedMotion()
  const [shown, setShown] = useState(value)
  const [mode, setMode] = useState<Mode>(null)
  const [bump, setBump] = useState(false)
  const [pop, setPop] = useState<{ id: number; text: string } | null>(null)
  const target = useRef(value)
  const current = useRef(value)
  const popId = useRef(0)

  useEffect(() => {
    if (value === target.current) {
      // Only `reduced` changed: its cleanup cancelled the timers, so
      // settle everything.
      current.current = value
      setShown(value)
      setMode(null)
      setBump(false)
      setPop(null)
      return
    }
    if (!animate) {
      target.current = value
      current.current = value
      // A new game must show 0 at once; syncing the shown number to the
      // prop is the point of this effect.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setShown(value)
      setMode(null)
      setBump(false)
      setPop(null)
      return
    }
    const from = current.current
    const delta = value - from
    const change = value - target.current
    target.current = value
    const timers: ReturnType<typeof setTimeout>[] = []
    let frame = 0
    let live = true

    const finish = (after: number) => {
      current.current = value
      setShown(value)
      timers.push(setTimeout(() => live && setMode(null), after))
    }

    setMode(delta > 0 ? 'up' : 'dn')
    setBump(false)
    setPop({ id: ++popId.current, text: signed(change) })
    timers.push(setTimeout(() => live && setPop(null), POP_MS))

    if (reduced) {
      finish(HIGHLIGHT_MS)
    } else {
      const duration = countDuration(delta)
      const t0 = performance.now()
      const step = (now: number) => {
        const k = Math.max(0, Math.min(1, (now - t0) / duration))
        if (k < 1) {
          const v = Math.round(from + delta * easeOutCubic(k))
          current.current = v
          setShown(v)
          frame = requestAnimationFrame(step)
        } else {
          setBump(true)
          finish(BUMP_MS)
          timers.push(setTimeout(() => live && setBump(false), BUMP_MS))
        }
      }
      frame = requestAnimationFrame(step)
    }

    return () => {
      live = false
      cancelAnimationFrame(frame)
      timers.forEach(clearTimeout)
    }
  }, [value, reduced, animate])

  const className = [
    'sc',
    mode,
    mode === 'dn' && !reduced && 'shake',
    bump && 'bump',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <span className="sc-wrap">
      <span className={className} data-value={value}>
        {plain(shown)}
      </span>
      {pop && (
        <span
          key={pop.id}
          className={`pop ${pop.text.startsWith('+') ? 'pos' : 'neg'}`}
          aria-hidden="true"
        >
          {pop.text}
        </span>
      )}
    </span>
  )
}
