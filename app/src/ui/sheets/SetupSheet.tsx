import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent } from 'react'
import { useGame } from '../../app/useGame'
import { pl } from '../../i18n/pl'
import { LIMIT_OPTIONS, type Limit } from '../../rules'
import { Button } from '../kit/Button'
import { Cell, Group } from '../kit/Group'
import { Segmented } from '../kit/Segmented'
import { Sheet } from '../kit/Sheet'
import './sheets.css'

const COUNTS = [2, 3, 4] as const
const limitKey = (limit: Limit) => (limit === null ? 'inf' : String(limit))

type Drag = { from: number; to: number; dy: number; pitch: number }

export function SetupSheet() {
  const { state, dispatch } = useGame()
  const { setup } = state.app.ui
  const hasGame = state.app.game !== null
  const close = hasGame ? () => dispatch({ type: 'closeSheet' }) : undefined
  const names = setup.names.slice(0, setup.count)

  const rows = useRef<(HTMLDivElement | null)[]>([])
  const grips = useRef<(HTMLButtonElement | null)[]>([])
  const focusGrip = useRef<number | null>(null)
  const start = useRef<{ id: number; y: number; pitch: number } | null>(null)
  const [drag, setDrag] = useState<Drag | null>(null)

  useEffect(() => {
    if (focusGrip.current === null) return
    grips.current[focusGrip.current]?.focus()
    focusGrip.current = null
  }, [setup.names])

  const move = (from: number, to: number) =>
    dispatch({ type: 'setupMove', from, to })

  const onGripKey = (e: KeyboardEvent, i: number) => {
    const to = e.key === 'ArrowUp' ? i - 1 : e.key === 'ArrowDown' ? i + 1 : i
    if (to === i) return
    e.preventDefault()
    if (to < 0 || to >= setup.count) return
    focusGrip.current = to
    move(i, to)
  }

  const rowPitch = (i: number) => {
    const a = rows.current[i]?.getBoundingClientRect()
    const b = rows.current[i + 1]?.getBoundingClientRect()
    const c = rows.current[i - 1]?.getBoundingClientRect()
    if (a && b) return b.top - a.top
    if (a && c) return a.top - c.top
    return a?.height || 1
  }

  const onDown = (e: PointerEvent<HTMLButtonElement>, i: number) => {
    e.preventDefault()
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      // Not every environment can capture; the drag still works with moves.
    }
    start.current = {
      id: e.pointerId,
      y: e.clientY,
      pitch: Math.max(1, rowPitch(i)),
    }
    setDrag({ from: i, to: i, dy: 0, pitch: start.current.pitch })
  }
  const onMove = (e: PointerEvent) => {
    const s = start.current
    if (!s || s.id !== e.pointerId || !drag) return
    const dy = e.clientY - s.y
    const to = Math.min(
      setup.count - 1,
      Math.max(0, drag.from + Math.round(dy / s.pitch)),
    )
    setDrag({ ...drag, to, dy })
  }
  const onEnd = (e: PointerEvent, commit: boolean) => {
    const s = start.current
    if (!s || s.id !== e.pointerId) return
    start.current = null
    const d = drag
    setDrag(null)
    if (commit && d && d.to !== d.from) {
      focusGrip.current = d.to
      move(d.from, d.to)
    }
  }

  const shift = (i: number): string | undefined => {
    if (!drag) return undefined
    if (i === drag.from) return `translateY(${drag.dy}px) scale(1.03)`
    const { pitch } = drag
    if (drag.from < drag.to && i > drag.from && i <= drag.to) {
      return `translateY(${-pitch}px)`
    }
    if (drag.from > drag.to && i >= drag.to && i < drag.from) {
      return `translateY(${pitch}px)`
    }
    return undefined
  }

  return (
    <Sheet
      title={pl.setup.title}
      onClose={close}
      left={close && <Button onClick={close}>{pl.shell.cancel}</Button>}
      right={
        <Button
          variant="primary"
          onClick={() => dispatch({ type: 'startGame' })}
        >
          {pl.setup.start}
        </Button>
      }
    >
      <Group title={pl.setup.count}>
        <Cell>
          <Segmented
            label={pl.setup.count}
            value={setup.count}
            onChange={(count) => dispatch({ type: 'setupCount', count })}
            options={COUNTS.map((n) => ({
              value: n,
              label: n,
              sub: pl.setup.perPlayer[n],
            }))}
          />
        </Cell>
      </Group>

      <Group title={pl.setup.order} note={pl.setup.orderNote}>
        <div className="setup-rows">
          {names.map((name, i) => (
            <div
              key={i}
              ref={(el) => {
                rows.current[i] = el
              }}
              data-row={i}
              className="kit-cell setup-row"
              data-dragging={drag?.from === i ? '' : undefined}
              data-shifted={
                drag && drag.from !== i && shift(i) ? '' : undefined
              }
              style={{ transform: shift(i) }}
            >
              <span className="setup-ord" aria-hidden="true">
                {i + 1}.
              </span>
              <input
                className="setup-input"
                type="text"
                autoComplete="off"
                aria-label={pl.fallbackName(i + 1)}
                placeholder={pl.setup.placeholder(i + 1)}
                value={name}
                onChange={(e) =>
                  dispatch({
                    type: 'setupName',
                    index: i,
                    name: e.target.value,
                  })
                }
              />
              <button
                type="button"
                ref={(el) => {
                  grips.current[i] = el
                }}
                className="setup-grip"
                aria-label={pl.setup.grip}
                onKeyDown={(e) => onGripKey(e, i)}
                onPointerDown={(e) => onDown(e, i)}
                onPointerMove={onMove}
                onPointerUp={(e) => onEnd(e, true)}
                onPointerCancel={(e) => onEnd(e, false)}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M5 8h14M5 12h14M5 16h14" />
                </svg>
              </button>
            </div>
          ))}
        </div>
      </Group>

      <Group title={pl.setup.limit}>
        <Cell>
          <Segmented
            label={pl.setup.limit}
            value={limitKey(setup.limit)}
            onChange={(key) =>
              dispatch({
                type: 'setupLimit',
                limit: LIMIT_OPTIONS.find((l) => limitKey(l) === key) ?? null,
              })
            }
            options={LIMIT_OPTIONS.map((l) => ({
              value: limitKey(l),
              label: l === null ? pl.setup.unlimited : l,
              ariaLabel: l === null ? undefined : String(l),
            }))}
          />
        </Cell>
      </Group>

      <Group title={pl.setup.starter} note={pl.setup.starterNote}>
        <div role="group" aria-label={pl.setup.starter}>
          {names.map((name, i) => (
            <Cell key={i} className="setup-starter-cell">
              <button
                type="button"
                className="setup-starter"
                aria-pressed={setup.starter === i}
                onClick={() => dispatch({ type: 'setupStarter', index: i })}
              >
                <span>{name.trim() || pl.fallbackName(i + 1)}</span>
                <span className="setup-check" aria-hidden="true">
                  {setup.starter === i ? '✓' : ''}
                </span>
              </button>
            </Cell>
          ))}
        </div>
      </Group>
    </Sheet>
  )
}
