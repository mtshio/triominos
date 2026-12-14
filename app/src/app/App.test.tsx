import { render, screen } from '@testing-library/react'
import App from './App.tsx'

it('renders the app title', () => {
  render(<App />)
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
    'Triominos',
  )
})
