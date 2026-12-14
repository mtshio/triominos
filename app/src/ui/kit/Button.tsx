import type { ButtonHTMLAttributes } from 'react'
import './kit.css'

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'plain' | 'danger'
}

export function Button(props: ButtonProps) {
  const { variant = 'plain', className, type = 'button', ...rest } = props
  return (
    <button
      type={type}
      className={`kit-btn kit-btn-${variant}${className ? ` ${className}` : ''}`}
      {...rest}
    />
  )
}
