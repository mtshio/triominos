import { fireEvent, render, screen } from '@testing-library/react'
import { Segmented } from './Segmented'
import { Sheet } from './Sheet'
import { Switch } from './Switch'

it('Segmented exposes a radiogroup with aria-checked', () => {
  const onChange = vi.fn()
  render(
    <Segmented
      label="Liczba graczy"
      options={[
        { value: 2, label: '2', sub: 'po 9 kamieni' },
        { value: 3, label: '3' },
      ]}
      value={2}
      onChange={onChange}
    />,
  )
  expect(
    screen.getByRole('radiogroup', { name: 'Liczba graczy' }),
  ).toBeVisible()
  expect(screen.getByRole('radio', { name: /^2/ })).toHaveAttribute(
    'aria-checked',
    'true',
  )
  fireEvent.click(screen.getByRole('radio', { name: '3' }))
  expect(onChange).toHaveBeenCalledWith(3)
})

it('Switch exposes role switch', () => {
  const onChange = vi.fn()
  render(<Switch label="Dźwięk" checked={false} onChange={onChange} />)
  const sw = screen.getByRole('switch', { name: 'Dźwięk' })
  expect(sw).toHaveAttribute('aria-checked', 'false')
  fireEvent.click(sw)
  expect(onChange).toHaveBeenCalledWith(true)
})

it('Sheet is a labelled modal dialog that takes focus', () => {
  render(<Sheet title="Tytuł" />)
  const dialog = screen.getByRole('dialog', { name: 'Tytuł' })
  expect(dialog).toHaveAttribute('aria-modal', 'true')
  expect(dialog).toHaveFocus()
})

it('Sheet closes on Escape and backdrop click when onClose is given', () => {
  const onClose = vi.fn()
  render(<Sheet title="T" onClose={onClose} />)
  fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
  fireEvent.click(screen.getByRole('dialog').parentElement!)
  expect(onClose).toHaveBeenCalledTimes(2)
})

it('Sheet ignores Escape and backdrop click without onClose', () => {
  render(<Sheet title="T" />)
  fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
  fireEvent.click(screen.getByRole('dialog').parentElement!)
  expect(screen.getByRole('dialog')).toBeVisible()
})
