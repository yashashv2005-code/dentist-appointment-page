import { render, screen } from '@testing-library/react'
import { describe, it, expect, beforeEach } from 'vitest'
import App from './App'

const toLocalYMD = (date) => {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

describe('persistence', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('loads appointments from localStorage for today', async () => {
    const today = new Date()
    const date = toLocalYMD(today)
    const appt = {
      id: 123,
      patientName: 'Persist Test',
      date,
      time: '09:00',
      note: 'check',
      createdAt: 'now',
    }
    window.localStorage.setItem('appointments', JSON.stringify([appt]))

    render(<App />)

    expect(await screen.findByText('Persist Test')).toBeTruthy()
  })
})
