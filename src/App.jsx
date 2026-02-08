import { useState, useEffect, useRef } from 'react'
import './App.css'
import Calendar from './Calendar.jsx'

const STORAGE_KEY = 'workout-tracker-data'
const DAILY_GOAL = 6

function loadWorkouts() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function saveWorkouts(workouts) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(workouts))
}

function getStreak(workouts) {
  const days = new Set(workouts.map((w) => new Date(w.date).toDateString()))
  let streak = 0
  const d = new Date()
  while (days.has(d.toDateString())) {
    streak++
    d.setDate(d.getDate() - 1)
  }
  return streak
}

const EXERCISE_LIBRARY = {
  Chest: [
    'Barbell bench press', 'Incline dumbbell press', 'Decline bench press',
    'Dumbbell chest fly', 'Cable fly', 'Push-ups', 'Chest press machine',
    'Dumbbell pullover', 'Resistance band fly', 'Hex press',
  ],
  Back: [
    'Pull-ups/chin-ups', 'Lat pulldown', 'Barbell bent-over row',
    'Seated cable row', 'Single-arm dumbbell row', 'T-bar row',
    'Chest-supported row', 'Straight-arm pulldown', 'Inverted rows', 'Deadlifts',
  ],
  Arms: {
    Biceps: [
      'Dumbbell curls', 'Barbell curls', 'Hammer curls',
      'Preacher curls', 'Cable curls',
    ],
    Triceps: [
      'Triceps pushdowns', 'Skull crushers', 'Overhead dumbbell extensions',
      'Close-grip bench press', 'Dips',
    ],
  },
  Legs: [
    'Barbell squats', 'Leg press', 'Walking lunges', 'Bulgarian split squats',
    'Romanian deadlifts', 'Leg curls', 'Leg extensions', 'Step-ups',
    'Hip thrusts', 'Calf raises',
  ],
  Core: [
    'Hanging leg raises', 'Planks', 'Cable crunches', 'Russian twists',
    'Ab wheel rollouts', 'Sit-ups', 'Mountain climbers', 'Flutter kicks',
    'Bicycle crunches', 'Toe touches',
  ],
  Shoulders: [
    'Overhead barbell press', 'Dumbbell shoulder press', 'Lateral raises',
    'Front raises', 'Rear delt flys', 'Arnold press', 'Upright rows',
    'Cable lateral raises', 'Face pulls', 'Machine shoulder press',
  ],
}

const MUSCLE_GROUPS = Object.keys(EXERCISE_LIBRARY)

function getExercisesForGroup(group) {
  const data = EXERCISE_LIBRARY[group]
  if (!data) return []
  if (Array.isArray(data)) return data
  return Object.entries(data)
}

function isToday(date) {
  return date.toDateString() === new Date().toDateString()
}

function formatSelectedDate(date) {
  if (isToday(date)) return 'Today'
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

function ProgressRing({ current, goal, size = 60, strokeWidth = 5 }) {
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const progress = Math.min(current / goal, 1)
  const offset = circumference * (1 - progress)
  const percent = Math.round(progress * 100)

  return (
    <div className="progress-ring-wrapper" style={{ width: size, height: size }}>
      <svg className="progress-ring" width={size} height={size}>
        <circle
          className="progress-ring-bg"
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeWidth={strokeWidth}
        />
        <circle
          className="progress-ring-fill"
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeWidth={strokeWidth}
          stroke="url(#ringGradient)"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
        <defs>
          <linearGradient id="ringGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#6366f1" />
            <stop offset="100%" stopColor="#06b6d4" />
          </linearGradient>
        </defs>
      </svg>
      <div className="progress-ring-text" style={{ fontSize: size * 0.014 + 'rem' }}>{percent}%</div>
    </div>
  )
}

// ──────────────────────── SVG Icons ────────────────────────
function HomeIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
      <polyline points="9 22 9 12 15 12 15 22" />
    </svg>
  )
}

function DumbbellIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6.5 6.5h11M6 2v4M18 2v4M6 18v4M18 18v4M2 8h4v8H2zM18 8h4v8h-4zM6 10h12v4H6z" />
    </svg>
  )
}

function CalendarIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  )
}

// ──────────────────────── APP ────────────────────────
function App() {
  const [workouts, setWorkouts] = useState(loadWorkouts)
  const [page, setPage] = useState('home')
  const [selectedDate, setSelectedDate] = useState(new Date())
  const [muscleGroup, setMuscleGroup] = useState('')
  const [exercise, setExercise] = useState('')
  const [customExercise, setCustomExercise] = useState('')
  const [sets, setSets] = useState('')
  const [reps, setReps] = useState('')
  const [weight, setWeight] = useState('')
  const [justAdded, setJustAdded] = useState(null)
  const [btnState, setBtnState] = useState('idle')
  const [statsKey, setStatsKey] = useState(0)
  const formRef = useRef(null)

  useEffect(() => {
    saveWorkouts(workouts)
  }, [workouts])

  const today = new Date()
  const todayStr = today.toDateString()
  const todaysWorkouts = workouts.filter(
    (w) => new Date(w.date).toDateString() === todayStr
  )
  const selectedDateStr = selectedDate.toDateString()
  const selectedWorkouts = workouts.filter(
    (w) => new Date(w.date).toDateString() === selectedDateStr
  )

  const streak = getStreak(workouts)
  const totalWorkoutDays = new Set(workouts.map((w) => new Date(w.date).toDateString())).size
  const dateLabel = formatSelectedDate(selectedDate)

  function handleAdd(e) {
    e.preventDefault()
    const name = exercise === '__custom__' ? customExercise.trim() : exercise
    if (!name || !sets || !reps) return

    const stamp = new Date()
    stamp.setHours(12, 0, 0, 0)

    const workout = {
      id: Date.now(),
      name,
      muscleGroup: muscleGroup || 'Other',
      sets: Number(sets),
      reps: Number(reps),
      weight: weight ? Number(weight) : 0,
      date: stamp.toISOString(),
    }

    setWorkouts((prev) => [workout, ...prev])
    setJustAdded(workout.id)
    setBtnState('success')
    setStatsKey((k) => k + 1)

    setMuscleGroup('')
    setExercise('')
    setCustomExercise('')
    setSets('')
    setReps('')
    setWeight('')

    setTimeout(() => setBtnState('idle'), 800)
    setTimeout(() => setJustAdded(null), 500)
  }

  function handleDelete(id) {
    setWorkouts((prev) => prev.filter((w) => w.id !== id))
    setStatsKey((k) => k + 1)
  }

  // ──────────────────── HOME PAGE ────────────────────
  function renderHome() {
    const todaySets = todaysWorkouts.reduce((sum, w) => sum + w.sets, 0)
    const todayReps = todaysWorkouts.reduce((sum, w) => sum + w.sets * w.reps, 0)
    const greeting = new Date().getHours() < 12 ? 'Good morning' : new Date().getHours() < 18 ? 'Good afternoon' : 'Good evening'

    return (
      <main className="main page-home">
        {/* Hero */}
        <div className="home-hero">
          <div className="home-greeting">{greeting}</div>
          <h2 className="home-title">Let's get it</h2>
          {streak > 0 && (
            <div className="home-streak">
              <span className="home-streak-fire">&#128293;</span>
              <span className="home-streak-count">{streak}</span>
              <span className="home-streak-label">day streak</span>
            </div>
          )}
        </div>

        {/* Progress ring - large */}
        <div className="home-progress-card">
          <ProgressRing current={todaysWorkouts.length} goal={DAILY_GOAL} size={100} strokeWidth={7} />
          <div className="progress-info">
            <div className="progress-title">
              {todaysWorkouts.length >= DAILY_GOAL ? 'Goal Crushed!' : 'Daily Goal'}
            </div>
            <div className="progress-subtitle">
              {todaysWorkouts.length >= DAILY_GOAL
                ? `${todaysWorkouts.length} exercises — you're on fire!`
                : `${todaysWorkouts.length} of ${DAILY_GOAL} exercises`}
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="stats-bar" key={statsKey}>
          <div className="stat-card">
            <div className="stat-value animate">{todaysWorkouts.length}</div>
            <div className="stat-label">Exercises</div>
          </div>
          <div className="stat-card">
            <div className="stat-value animate">{todaySets}</div>
            <div className="stat-label">Sets</div>
          </div>
          <div className="stat-card">
            <div className="stat-value animate">{todayReps}</div>
            <div className="stat-label">Reps</div>
          </div>
        </div>

        {/* Today's exercises preview */}
        {todaysWorkouts.length > 0 && (
          <>
            <h3 className="section-title">Today's Exercises</h3>
            <div className="workout-list">
              {todaysWorkouts.slice(0, 3).map((w) => (
                <div key={w.id} className="workout-card">
                  <div className="workout-info">
                    <div className="workout-name">{w.name}</div>
                    <div className="workout-details">
                      {w.muscleGroup && (
                        <span className="workout-tag muscle-group">{w.muscleGroup}</span>
                      )}
                      <span className="workout-tag sets">{w.sets} sets</span>
                      <span className="workout-tag reps">{w.reps} reps</span>
                      {w.weight > 0 && (
                        <span className="workout-tag weight">{w.weight} lbs</span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
              {todaysWorkouts.length > 3 && (
                <button className="view-all-btn" onClick={() => setPage('log')}>
                  View all {todaysWorkouts.length} exercises
                </button>
              )}
            </div>
          </>
        )}

        {/* Log workout CTA */}
        <button
          className="btn-primary home-cta"
          onClick={() => setPage('log')}
        >
          Log Workout
        </button>
      </main>
    )
  }

  // ──────────────────── LOG PAGE ────────────────────
  function renderLog() {
    const todaySets = todaysWorkouts.reduce((sum, w) => sum + w.sets, 0)
    const todayReps = todaysWorkouts.reduce((sum, w) => sum + w.sets * w.reps, 0)

    return (
      <main className="main page-log">
        <h2 className="page-title">Log Exercise</h2>

        {/* Add Workout Form */}
        <form className="form-card" onSubmit={handleAdd} ref={formRef}>
          <div className="form-row">
            <div>
              <label>Muscle Group</label>
              <div className="muscle-group-pills">
                {MUSCLE_GROUPS.map((group) => (
                  <button
                    key={group}
                    type="button"
                    className={`muscle-pill ${muscleGroup === group ? 'active' : ''}`}
                    onClick={() => {
                      setMuscleGroup(group)
                      setExercise('')
                      setCustomExercise('')
                    }}
                  >
                    {group}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="form-row">
            <div>
              <label htmlFor="exercise">Exercise</label>
              <select
                id="exercise"
                value={exercise}
                onChange={(e) => setExercise(e.target.value)}
              >
                <option value="">
                  {muscleGroup ? `Select ${muscleGroup.toLowerCase()} exercise...` : 'Pick a muscle group first...'}
                </option>
                {muscleGroup && (() => {
                  const exercises = getExercisesForGroup(muscleGroup)
                  if (Array.isArray(exercises) && exercises.length > 0 && typeof exercises[0] === 'string') {
                    return exercises.map((ex) => (
                      <option key={ex} value={ex}>{ex}</option>
                    ))
                  }
                  return exercises.map(([sub, list]) => (
                    <optgroup key={sub} label={sub}>
                      {list.map((ex) => (
                        <option key={ex} value={ex}>{ex}</option>
                      ))}
                    </optgroup>
                  ))
                })()}
                <option value="__custom__">Custom...</option>
              </select>
            </div>
          </div>

          {exercise === '__custom__' && (
            <div className="form-row">
              <div>
                <label htmlFor="custom-exercise">Custom Exercise</label>
                <input
                  id="custom-exercise"
                  type="text"
                  placeholder="Exercise name"
                  value={customExercise}
                  onChange={(e) => setCustomExercise(e.target.value)}
                />
              </div>
            </div>
          )}

          <div className="form-row form-row-3">
            <div>
              <label htmlFor="sets">Sets</label>
              <input id="sets" type="number" min="1" placeholder="3" value={sets} onChange={(e) => setSets(e.target.value)} />
            </div>
            <div>
              <label htmlFor="reps">Reps</label>
              <input id="reps" type="number" min="1" placeholder="10" value={reps} onChange={(e) => setReps(e.target.value)} />
            </div>
            <div>
              <label htmlFor="weight">Weight (lbs)</label>
              <input id="weight" type="number" min="0" placeholder="135" value={weight} onChange={(e) => setWeight(e.target.value)} />
            </div>
          </div>

          <button
            type="submit"
            className={`btn-primary ${btnState === 'success' ? 'success' : ''}`}
          >
            {btnState === 'success' ? 'Added!' : '+ Add Exercise'}
          </button>
        </form>

        {/* Today's Stats */}
        <div className="stats-bar" key={`log-${statsKey}`}>
          <div className="stat-card">
            <div className="stat-value animate">{todaysWorkouts.length}</div>
            <div className="stat-label">Exercises</div>
          </div>
          <div className="stat-card">
            <div className="stat-value animate">{todaySets}</div>
            <div className="stat-label">Sets</div>
          </div>
          <div className="stat-card">
            <div className="stat-value animate">{todayReps}</div>
            <div className="stat-label">Reps</div>
          </div>
        </div>

        {/* Today's Exercises */}
        <h3 className="section-title">Today's Exercises</h3>

        {todaysWorkouts.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">&#127947;</div>
            <h4>Ready to train?</h4>
            <p>Pick a muscle group above<br />and log your first exercise.</p>
          </div>
        ) : (
          <div className="workout-list">
            {todaysWorkouts.map((w) => (
              <div
                key={w.id}
                className={`workout-card ${w.id === justAdded ? 'new' : ''}`}
              >
                <div className="workout-info">
                  <div className="workout-name">{w.name}</div>
                  <div className="workout-details">
                    {w.muscleGroup && (
                      <span className="workout-tag muscle-group">{w.muscleGroup}</span>
                    )}
                    <span className="workout-tag sets">{w.sets} sets</span>
                    <span className="workout-tag reps">{w.reps} reps</span>
                    {w.weight > 0 && (
                      <span className="workout-tag weight">{w.weight} lbs</span>
                    )}
                  </div>
                </div>
                <button
                  className="btn-delete"
                  onClick={() => handleDelete(w.id)}
                  aria-label={`Delete ${w.name}`}
                >
                  &#10005;
                </button>
              </div>
            ))}
          </div>
        )}
      </main>
    )
  }

  // ──────────────────── HISTORY PAGE ────────────────────
  function renderHistory() {
    const selSets = selectedWorkouts.reduce((sum, w) => sum + w.sets, 0)
    const selReps = selectedWorkouts.reduce((sum, w) => sum + w.sets * w.reps, 0)

    return (
      <main className="main page-history">
        <h2 className="page-title">History</h2>

        <Calendar
          workouts={workouts}
          selectedDate={selectedDate}
          onSelectDate={setSelectedDate}
        />

        {/* Selected date summary */}
        <div className="history-date-header">
          <h3 className="section-title">{dateLabel}'s Exercises</h3>
        </div>

        {selectedWorkouts.length > 0 && (
          <div className="stats-bar" key={`hist-${selectedDateStr}`}>
            <div className="stat-card">
              <div className="stat-value animate">{selectedWorkouts.length}</div>
              <div className="stat-label">Exercises</div>
            </div>
            <div className="stat-card">
              <div className="stat-value animate">{selSets}</div>
              <div className="stat-label">Sets</div>
            </div>
            <div className="stat-card">
              <div className="stat-value animate">{selReps}</div>
              <div className="stat-label">Reps</div>
            </div>
          </div>
        )}

        {selectedWorkouts.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">&#128197;</div>
            <h4>{isToday(selectedDate) ? 'No exercises yet' : `Nothing on ${dateLabel}`}</h4>
            <p>
              {isToday(selectedDate)
                ? <>Head to the Log tab to start your workout.</>
                : 'Select a highlighted date to see workout details.'}
            </p>
          </div>
        ) : (
          <div className="workout-list">
            {selectedWorkouts.map((w) => (
              <div key={w.id} className="workout-card">
                <div className="workout-info">
                  <div className="workout-name">{w.name}</div>
                  <div className="workout-details">
                    {w.muscleGroup && (
                      <span className="workout-tag muscle-group">{w.muscleGroup}</span>
                    )}
                    <span className="workout-tag sets">{w.sets} sets</span>
                    <span className="workout-tag reps">{w.reps} reps</span>
                    {w.weight > 0 && (
                      <span className="workout-tag weight">{w.weight} lbs</span>
                    )}
                  </div>
                </div>
                <button
                  className="btn-delete"
                  onClick={() => handleDelete(w.id)}
                  aria-label={`Delete ${w.name}`}
                >
                  &#10005;
                </button>
              </div>
            ))}
          </div>
        )}
      </main>
    )
  }

  // ──────────────────── RENDER ────────────────────
  return (
    <div className="app">
      <header className="header">
        <h1>Workout Tracker</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          {streak > 0 && (
            <span className="streak-badge">
              <span className="fire">&#128293;</span>
              {streak}d
            </span>
          )}
        </div>
      </header>

      {page === 'home' && renderHome()}
      {page === 'log' && renderLog()}
      {page === 'history' && renderHistory()}

      {/* Bottom Navigation */}
      <nav className="bottom-nav">
        <button
          className={`nav-item ${page === 'home' ? 'active' : ''}`}
          onClick={() => setPage('home')}
        >
          <HomeIcon />
          <span>Home</span>
        </button>
        <button
          className={`nav-item ${page === 'log' ? 'active' : ''}`}
          onClick={() => setPage('log')}
        >
          <DumbbellIcon />
          <span>Log</span>
        </button>
        <button
          className={`nav-item ${page === 'history' ? 'active' : ''}`}
          onClick={() => setPage('history')}
        >
          <CalendarIcon />
          <span>History</span>
        </button>
      </nav>
    </div>
  )
}

export default App
