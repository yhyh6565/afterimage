import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import App from './App'

describe('App', () => {
  it('renders initial state with file input', () => {
    render(<App />)
    expect(screen.getByText(/Your picture remembers/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^Choose a picture$/i })).toBeInTheDocument()
  })

  it('shows privacy message', () => {
    const { container } = render(<App />)
    const text = container.textContent
    expect(text).toContain('Stays on this device')
  })

  it('displays wordmark', () => {
    const { container } = render(<App />)
    const text = container.textContent
    expect(text).toContain('Afterimage')
  })
})
