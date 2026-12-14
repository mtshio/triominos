import type { ReactNode } from 'react'
import './kit.css'

export function Group(props: {
  title?: string
  note?: string
  children: ReactNode
}) {
  const { title, note, children } = props
  return (
    <section className="kit-group">
      {title && <h3 className="kit-group-title">{title}</h3>}
      <div className="kit-group-body">{children}</div>
      {note && <p className="kit-group-note">{note}</p>}
    </section>
  )
}

export function Cell(props: { children: ReactNode; className?: string }) {
  const { children, className } = props
  return (
    <div className={`kit-cell${className ? ` ${className}` : ''}`}>
      {children}
    </div>
  )
}
