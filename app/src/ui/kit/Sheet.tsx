import { useEffect, useId, useRef, useState } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'
import './kit.css'

export function Sheet(props: {
  title: string
  left?: ReactNode
  right?: ReactNode
  onClose?: () => void
  wide?: boolean
  children?: ReactNode
}) {
  const { title, left, right, onClose, wide, children } = props
  const titleId = useId()
  const dialog = useRef<HTMLDivElement>(null)
  // Read during the first render: the page behind goes inert in the same
  // commit, and a browser may move focus off the opener before effects run.
  const [opener] = useState(() => document.activeElement)
  useEffect(() => {
    dialog.current?.focus()
    return () => {
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus()
    }
  }, [opener])
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && onClose) {
      e.stopPropagation()
      onClose()
    }
  }
  return (
    <div
      className="kit-sheet-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.()
      }}
    >
      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`kit-sheet${wide ? ' kit-sheet-wide' : ''}`}
        onKeyDown={onKeyDown}
      >
        <header className="kit-sheet-head">
          <div className="kit-sheet-left">{left}</div>
          <h2 id={titleId}>{title}</h2>
          <div className="kit-sheet-right">{right}</div>
        </header>
        <div className="kit-sheet-body">{children}</div>
      </div>
    </div>
  )
}
