import { useState, useMemo } from 'react'
import './Calendar.css'

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function getDaysInMonth(year, month) {
  return new Date(year, month + 1, 0).getDate()
}

function getFirstDayOfWeek(year, month) {
  return new Date(year, month, 1).getDay()
}

function isSameDay(d1, d2) {
  return d1.toDateString() === d2.toDateString()
}

export default function Calendar({ workouts, selectedDate, onSelectDate }) {
  const [viewYear, setViewYear] = useState(selectedDate.getFullYear())
  const [viewMonth, setViewMonth] = useState(selectedDate.getMonth())

  const workoutCounts = useMemo(() => {
    const counts = {}
    for (const w of workouts) {
      const key = new Date(w.date).toDateString()
      counts[key] = (counts[key] || 0) + 1
    }
    return counts
  }, [workouts])

  const today = new Date()
  const daysInMonth = getDaysInMonth(viewYear, viewMonth)
  const firstDay = getFirstDayOfWeek(viewYear, viewMonth)
  const prevMonthDays = getDaysInMonth(viewYear, viewMonth - 1)

  const monthLabel = new Date(viewYear, viewMonth).toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  })

  function goToPrevMonth() {
    if (viewMonth === 0) {
      setViewMonth(11)
      setViewYear((y) => y - 1)
    } else {
      setViewMonth((m) => m - 1)
    }
  }

  function goToNextMonth() {
    if (viewMonth === 11) {
      setViewMonth(0)
      setViewYear((y) => y + 1)
    } else {
      setViewMonth((m) => m + 1)
    }
  }

  function goToToday() {
    const t = new Date()
    setViewYear(t.getFullYear())
    setViewMonth(t.getMonth())
    onSelectDate(t)
  }

  // Build cell array: leading days from prev month + current month + trailing
  const cells = []

  for (let i = firstDay - 1; i >= 0; i--) {
    const day = prevMonthDays - i
    const date = new Date(viewYear, viewMonth - 1, day)
    cells.push({ day, date, outside: true })
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const date = new Date(viewYear, viewMonth, d)
    cells.push({ day: d, date, outside: false })
  }

  const trailing = 7 - (cells.length % 7)
  if (trailing < 7) {
    for (let d = 1; d <= trailing; d++) {
      const date = new Date(viewYear, viewMonth + 1, d)
      cells.push({ day: d, date, outside: true })
    }
  }

  return (
    <div className="calendar-card">
      <div className="calendar-nav">
        <button className="cal-nav-btn" onClick={goToPrevMonth} aria-label="Previous month">
          &#8249;
        </button>
        <button className="cal-month-label" onClick={goToToday}>
          {monthLabel}
        </button>
        <button className="cal-nav-btn" onClick={goToNextMonth} aria-label="Next month">
          &#8250;
        </button>
      </div>

      <div className="calendar-grid">
        {DAY_LABELS.map((label) => (
          <div key={label} className="calendar-header-cell">{label}</div>
        ))}

        {cells.map((cell, i) => {
          const dateStr = cell.date.toDateString()
          const count = workoutCounts[dateStr] || 0
          const isToday = isSameDay(cell.date, today)
          const isSelected = isSameDay(cell.date, selectedDate)

          const classNames = [
            'calendar-day',
            cell.outside && 'outside',
            isToday && 'today',
            isSelected && 'selected',
            count > 0 && 'has-workout',
          ].filter(Boolean).join(' ')

          return (
            <button
              key={i}
              className={classNames}
              onClick={() => onSelectDate(cell.date)}
            >
              <span className="day-number">{cell.day}</span>
              {count > 0 && (
                <span className="day-badge">{count}</span>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}
