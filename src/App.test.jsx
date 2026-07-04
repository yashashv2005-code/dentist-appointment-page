import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import App from './App'

describe('App', () => {
  it('shows validation errors for incomplete submissions', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: /save appointment/i }))

    expect(screen.getByText(/patient name is required/i)).toBeInTheDocument()
    expect(screen.getByText(/appointment date is required/i)).toBeInTheDocument()
  })

  it('shows a no-data message when there are no appointments', async () => {
    render(<App />)

    expect(screen.getByText(/no appointments scheduled/i)).toBeInTheDocument()
  })
})
