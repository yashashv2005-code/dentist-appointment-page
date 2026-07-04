import { useEffect, useState } from 'react'
import './App.css'

const initialFormState = {
  patientName: '',
  date: '',
  time: '',
  note: '',
}

const sanitizeText = (value) => value.replace(/[<>"'`]/g, '').trim()

const toLocalYMD = (date) => {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

const normalizeDateInput = (value) => {
  if (!value) return ''
  const ymdPattern = /^\d{4}-\d{2}-\d{2}$/
  if (ymdPattern.test(value)) return value

  // support dd-mm-yyyy (common manual entry)
  const dmyPattern = /^(\d{2})-(\d{2})-(\d{4})$/
  const dmy = value.match(dmyPattern)
  if (dmy) {
    const [, dd, mm, yyyy] = dmy
    return `${yyyy}-${mm}-${dd}`
  }

  // Try to parse other common formats into a Date
  const parsed = new Date(value)
  if (!Number.isNaN(parsed.getTime())) {
    return toLocalYMD(parsed)
  }

  // fallback: return as-is (validation will catch malformed values)
  return value
}

const createCalendarDays = () =>
  Array.from({ length: 7 }, (_, index) => {
    const nextDate = new Date()
    nextDate.setDate(nextDate.getDate() + index)
    return {
      value: toLocalYMD(nextDate),
      label: nextDate.toLocaleDateString('en', { weekday: 'short' }),
      day: nextDate.getDate(),
    }
  })

function App() {
  const [appointments, setAppointments] = useState([])
  const [formData, setFormData] = useState(initialFormState)
  const [errors, setErrors] = useState({})
  const [selectedDate, setSelectedDate] = useState(() => {
    if (typeof window !== 'undefined') {
      const storedDate = window.localStorage.getItem('selectedDate')
      if (storedDate) {
        return normalizeDateInput(storedDate)
      }
    }
    return createCalendarDays()[0].value
  })
  const [isLoading, setIsLoading] = useState(false)
  const [statusMessage, setStatusMessage] = useState('')
  const [highlightDate, setHighlightDate] = useState('')
  const [storageLoaded, setStorageLoaded] = useState(false)

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem('appointments')
      if (raw) {
        const parsed = JSON.parse(raw)
        console.log('[DEBUG] Appointments loaded from localStorage (raw):', parsed)
        if (Array.isArray(parsed)) {
          // normalize any stored date formats to YYYY-MM-DD
          const normalized = parsed.map((item) => ({
            ...item,
            date: normalizeDateInput(item.date),
          }))
          console.log('[DEBUG] Appointments loaded from localStorage (normalized):', normalized)
          setAppointments(normalized)
        }
      }
    } catch (e) {
      // ignore parse errors
    } finally {
      setStorageLoaded(true)
    }
  }, [])

  useEffect(() => {
    console.log('[DEBUG] Selected date changed:', selectedDate)
    try {
      window.localStorage.setItem('selectedDate', selectedDate)
    } catch (e) {
      // ignore storage errors
    }
  }, [selectedDate])

  useEffect(() => {
    if (!storageLoaded) return

    try {
      window.localStorage.setItem('appointments', JSON.stringify(appointments))
    } catch (e) {
      // ignore storage errors
    }
  }, [appointments, storageLoaded])

  useEffect(() => {
    if (!statusMessage) return undefined

    const timer = window.setTimeout(() => setStatusMessage(''), 3200)
    return () => window.clearTimeout(timer)
  }, [statusMessage])

  const calendarDays = createCalendarDays()

  const selectDate = (date) => {
    setSelectedDate(date)
    setFormData((current) => ({ ...current, date }))
  }

  const appointmentCountByDate = appointments.reduce((accumulator, appointment) => {
    if (!accumulator[appointment.date]) {
      accumulator[appointment.date] = 0
    }
    accumulator[appointment.date] += 1
    return accumulator
  }, {})
  console.log('[DEBUG] appointmentCountByDate:', appointmentCountByDate)

  const filteredAppointments = appointments.filter((appointment) => appointment.date === selectedDate)
  console.log('[DEBUG] Filtered appointments for', selectedDate, ':', filteredAppointments)

  const handleFieldChange = (event) => {
    const { name, value } = event.target
    setFormData((current) => ({ ...current, [name]: value }))

    if (errors[name]) {
      setErrors((current) => ({ ...current, [name]: '' }))
    }
  }

  const validateForm = () => {
    const nextErrors = {}

    if (!sanitizeText(formData.patientName)) {
      nextErrors.patientName = 'Patient name is required'
    }

    if (!formData.date) {
      nextErrors.date = 'Appointment date is required'
    } else {
      const datePattern = /^\d{4}-\d{2}-\d{2}$/
      if (!datePattern.test(formData.date)) {
        nextErrors.date = 'Appointment date is malformed'
      }
    }

    if (!formData.time) {
      nextErrors.time = 'Appointment time is required'
    } else {
      const timePattern = /^([01]\d|2[0-3]):([0-5]\d)$/
      if (!timePattern.test(formData.time)) {
        nextErrors.time = 'Appointment time is malformed'
      }
    }

    return nextErrors
  }

  const handleSubmit = (event) => {
    event.preventDefault()

    const nextErrors = validateForm()
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    // use selectedDate if user didn't fill the date field explicitly
    const rawDate = formData.date || selectedDate
    const cleanedData = {
      patientName: sanitizeText(formData.patientName),
      date: normalizeDateInput(rawDate),
      time: formData.time,
      note: sanitizeText(formData.note),
    }
    console.log('[DEBUG] Saving appointment:', cleanedData)

    setIsLoading(true)
    setStatusMessage('')

    window.setTimeout(() => {
      const newAppointment = {
        id: Date.now(),
        ...cleanedData,
        createdAt: new Date().toLocaleTimeString('en', { hour: 'numeric', minute: '2-digit' }),
      }
      setAppointments((current) => [newAppointment, ...current])
      console.log('[DEBUG] setAppointments called with newAppointment:', newAppointment)
      setSelectedDate(cleanedData.date)
      setHighlightDate(cleanedData.date)
      window.setTimeout(() => setHighlightDate(''), 1200)
      setFormData(initialFormState)
      setErrors({})
      setIsLoading(false)
      setStatusMessage('Appointment saved successfully')
      console.log('[Analytics] User interacted with React Calendar Widget')
    }, 900)
  }

  const handleDeleteAppointment = (appointmentId) => {
    setAppointments((current) => current.filter((appointment) => appointment.id !== appointmentId))
    setStatusMessage('Appointment deleted successfully')
  }

  return (
    <main className="app-shell">
      <section className="hero-panel" aria-labelledby="dashboard-title">
        <div className="hero-copy">
          <div className="hero-topbar">
            <div className="icon-pill" aria-hidden="true">
              ✦
            </div>
            <p className="eyebrow">Dentist Operations</p>
          </div>
          <h1 id="dashboard-title">Appointment</h1>
          <p className="hero-text">
            Coordinate floor scheduling with a calm, reliable view that stays usable even on slow connections.
          </p>
        </div>
        <div className="hero-badge" aria-label="Current status">
          <span className="badge-dot" aria-hidden="true" />
          Offline-safe workflow
        </div>
      </section>

      <section className="content-grid" aria-label="Calendar widget workspace">
        <div className="panel panel-calendar">
          <div className="panel-header">
            <div>
              <p className="panel-label">Availability</p>
              <h2>Weekly calendar</h2>
            </div>
            <div className="panel-meta">{appointments.length} bookings</div>
          </div>

          <CalendarPanel
            days={calendarDays}
            selectedDate={selectedDate}
            onSelectDate={selectDate}
            appointmentCountByDate={appointmentCountByDate}
            highlightDate={highlightDate}
          />

          <AppointmentList
            appointments={filteredAppointments}
            isLoading={isLoading}
            selectedDate={selectedDate}
            onDelete={handleDeleteAppointment}
          />
        </div>

        <div className="panel panel-form">
          <div className="panel-header">
            <div>
              <p className="panel-label">New booking</p>
              <h2>Schedule an appointment</h2>
            </div>
          </div>

          <form className="appointment-form" onSubmit={handleSubmit} noValidate>
            <label className="field">
              <span>Patient name</span>
              <input
                aria-label="Patient name"
                aria-invalid={Boolean(errors.patientName)}
                className={errors.patientName ? 'error' : ''}
                name="patientName"
                placeholder="A. Patel"
                type="text"
                value={formData.patientName}
                onChange={handleFieldChange}
              />
              {errors.patientName ? <small>{errors.patientName}</small> : null}
            </label>

            <label className="field">
              <span>Appointment date</span>
              <input
                aria-label="Appointment date"
                aria-invalid={Boolean(errors.date)}
                className={errors.date ? 'error' : ''}
                name="date"
                type="date"
                value={formData.date}
                onChange={handleFieldChange}
              />
              {errors.date ? <small>{errors.date}</small> : null}
            </label>

            <label className="field">
              <span>Appointment time</span>
              <input
                aria-label="Appointment time"
                aria-invalid={Boolean(errors.time)}
                className={errors.time ? 'error' : ''}
                name="time"
                type="time"
                value={formData.time}
                onChange={handleFieldChange}
              />
              {errors.time ? <small>{errors.time}</small> : null}
            </label>

            <label className="field">
              <span>Notes</span>
              <textarea
                aria-label="Appointment notes"
                name="note"
                placeholder="Treatment notes"
                rows="4"
                value={formData.note}
                onChange={handleFieldChange}
              />
            </label>

            <button className="primary-button" type="submit">
              {isLoading ? 'Saving…' : 'Save appointment'}
            </button>
          </form>

          {isLoading ? (
            <div className="status-banner" role="status" aria-live="polite">
              Syncing with the floor team…
            </div>
          ) : null}

          {statusMessage ? (
            <div className="status-banner success" role="status" aria-live="polite">
              {statusMessage}
            </div>
          ) : null}
        </div>
      </section>
    </main>
  )
}

function CalendarPanel({ days, selectedDate, onSelectDate, appointmentCountByDate, highlightDate }) {
  return (
    <div className="calendar-grid" role="list" aria-label="Upcoming dates">
      {days.map((day) => {
        const count = appointmentCountByDate[day.value] ?? 0
        const isActive = day.value === selectedDate
        const isHighlighted = day.value === highlightDate
        return (
          <button
            key={day.value}
            type="button"
            aria-pressed={isActive}
            className={`day-card${isActive ? ' active' : ''}${isHighlighted ? ' highlight' : ''}`}
            onClick={() => onSelectDate(day.value)}
          >
            <span className="day-label">{day.label}</span>
            <strong>{day.day}</strong>
            <span className="day-count">{count} booked</span>
          </button>
        )
      })}
    </div>
  )
}

function AppointmentList({ appointments, isLoading, selectedDate, onDelete }) {
  if (isLoading) {
    return <p className="empty-state">Loading scheduled visits…</p>
  }

  if (!appointments.length) {
    return (
      <div className="empty-state" role="status">
        <h3>No appointments scheduled</h3>
        <p>No data found for {selectedDate || 'the selected day'}.</p>
      </div>
    )
  }

  return (
    <ul className="appointment-list" aria-label="Appointment list">
      {appointments.map((appointment) => (
        <li key={appointment.id} className="appointment-item">
          <div className="appointment-main">
            <div className="appointment-icon" aria-hidden="true">
              🦷
            </div>
            <div>
              <strong>{appointment.patientName}</strong>
              <p>{appointment.note || 'No additional notes'}</p>
            </div>
          </div>
          <div className="appointment-time">
            <span>{appointment.time}</span>
            <small>{appointment.createdAt}</small>
          </div>
          <button
            type="button"
            className="delete-button"
            onClick={() => onDelete(appointment.id)}
          >
            Delete
          </button>
        </li>
      ))}
    </ul>
  )
}

export default App
