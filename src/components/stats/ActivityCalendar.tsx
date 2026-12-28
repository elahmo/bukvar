import { useEffect, useRef, useState } from 'react'
import { track } from '../../lib/analytics'
import { ChevronLeftIcon, ChevronRightIcon } from '@heroicons/react/outline'
import { GameStats } from '../../lib/localStorage'
import { formatPuzzleDay, localDay, months } from '../../lib/puzzleDate'

const weekdays = ['Pon', 'Uto', 'Sri', 'Čet', 'Pet', 'Sub', 'Ned']
const nav =
  'p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-30 disabled:cursor-default'

export const ActivityCalendar = ({
  activity = {},
  focusOnOpen,
}: Pick<GameStats, 'activity'> & { focusOnOpen?: boolean }) => {
  const calendar = useRef<HTMLElement>(null)
  useEffect(() => {
    if (!focusOnOpen) return
    const id = requestAnimationFrame(() => {
      calendar.current?.focus()
      calendar.current?.scrollIntoView?.({ block: 'center' })
    })
    return () => cancelAnimationFrame(id)
  }, [focusOnOpen])
  const today = new Date()
  const [offset, setOffset] = useState(0)
  function changeMonth(delta: number) {
    track('featureUse', { feature: 'calendar', action: 'browse' })
    setOffset(offset + delta)
  }
  const first = new Date(today.getFullYear(), today.getMonth() + offset, 1)
  const month = first.getMonth()
  const year = first.getFullYear()
  const days = new Date(year, month + 1, 0).getDate()
  const start = (first.getDay() + 6) % 7
  const todayKey = localDay(today)
  const monthKey = localDay(first).slice(0, 7)
  const dates = Object.keys(activity)
  const results = dates.filter((day) => day.startsWith(monthKey))
  const wins = results.filter((day) => activity[day] > 0).length

  return (
    <section
      ref={calendar}
      tabIndex={-1}
      aria-label="Kalendar aktivnosti"
      className="mt-4 border-t border-gray-200 dark:border-gray-600 pt-2 text-gray-900 dark:text-gray-100"
    >
      <div className="flex items-center justify-between">
        <button
          type="button"
          className={nav}
          aria-label="Prethodni mjesec"
          disabled={!dates.some((day) => day < localDay(first))}
          onClick={() => changeMonth(-1)}
        >
          <ChevronLeftIcon className="w-4 h-4" />
        </button>
        <h4 aria-live="polite" className="font-medium text-sm">
          {months[month]} {year}.
        </h4>
        <button
          type="button"
          className={nav}
          aria-label="Sljedeći mjesec"
          disabled={offset === 0}
          onClick={() => changeMonth(1)}
        >
          <ChevronRightIcon className="w-4 h-4" />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-xs tabular-nums">
        {weekdays.map((name) => (
          <span className="text-gray-500 dark:text-gray-400" key={name}>
            {name}
          </span>
        ))}
        {Array.from({ length: days }, (_, i) => {
          const day = localDay(new Date(year, month, i + 1))
          const score = activity[day]
          const current = day === todayKey
          const future = day > todayKey
          const color =
            score === 0
              ? 'bg-orange-200 text-orange-900 font-semibold'
              : score > 0
              ? 'bg-blue-600 text-white font-semibold'
              : future
              ? 'text-gray-500 dark:text-gray-400'
              : 'bg-gray-100 dark:bg-gray-700'
          const result =
            score === 0
              ? 'Poraz'
              : score > 0
              ? `Pobjeda (${score}/6)`
              : future
              ? 'Još nije dostupno'
              : 'Bez rezultata'
          const label = `${formatPuzzleDay(day)} — ${result}`
          return (
            <time
              key={day}
              dateTime={day}
              title={label}
              aria-label={label}
              aria-current={current ? 'date' : undefined}
              style={i === 0 ? { gridColumnStart: start + 1 } : undefined}
              className={`rounded py-1 ${color} ${
                current ? 'ring-2 ring-indigo-500 dark:ring-indigo-300' : ''
              }`}
            >
              {i + 1}
              {score === 0 && ' ×'}
            </time>
          )
        })}
      </div>
      <div className="mt-2 flex justify-center items-center gap-3 text-xs text-gray-600 dark:text-gray-300">
        <span>
          <span className="inline-block w-2 h-2 rounded-sm bg-blue-600" />{' '}
          Pobjede: {wins}
        </span>
        <span>
          <span className="inline-block w-2 h-2 rounded-sm bg-orange-200" />{' '}
          Porazi: {results.length - wins}
        </span>
        <span>
          <span className="inline-block w-2 h-2 rounded-sm ring-2 ring-indigo-500 dark:ring-indigo-300" />{' '}
          Danas
        </span>
      </div>
      {!dates.length && (
        <p className="text-xs mt-2">
          Završi današnju igru i ovdje ćeš vidjeti svoj rezultat.
        </p>
      )}
    </section>
  )
}
