import type { ReactNode } from 'react'
import './kit.css'

export type SegmentedOption<T extends string | number> = {
  value: T
  label: ReactNode
  sub?: ReactNode
  /** Accessible name when `label` is not plain text. */
  ariaLabel?: string
}

export function Segmented<T extends string | number>(props: {
  label: string
  options: SegmentedOption<T>[]
  value: T
  onChange: (value: T) => void
  disabled?: boolean
}) {
  const { label, options, value, onChange, disabled } = props
  return (
    <div role="radiogroup" aria-label={label} className="kit-seg">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          aria-label={o.ariaLabel}
          disabled={disabled}
          className="kit-seg-opt"
          onClick={() => onChange(o.value)}
        >
          <span>{o.label}</span>
          {o.sub !== undefined && <small>{o.sub}</small>}
        </button>
      ))}
    </div>
  )
}
