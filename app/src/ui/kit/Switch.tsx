import { useId } from 'react'
import './kit.css'

export function Switch(props: {
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
  disabled?: boolean
  description?: string
}) {
  const { label, checked, onChange, disabled, description } = props
  const descId = useId()
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-describedby={description ? descId : undefined}
      disabled={disabled}
      className="kit-switch"
      onClick={() => onChange(!checked)}
    >
      <span className="kit-switch-text">
        <span>{label}</span>
        {description && <small id={descId}>{description}</small>}
      </span>
      <span className="kit-switch-track" aria-hidden="true">
        <span className="kit-switch-knob" />
      </span>
    </button>
  )
}
