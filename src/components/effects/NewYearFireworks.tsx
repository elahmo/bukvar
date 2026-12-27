import { memo, useEffect, useRef, useState } from 'react'
import { usePrefersReducedMotion } from '../../lib/usePrefersReducedMotion'
import { storage } from '../../lib/storage'
import './NewYearFireworks.css'

// Keep the centre of the board clear during play. Only the finale uses the sky
// above the middle of the board.
const bursts = [
  { left: '14%', top: '21%', color: 'gold', delay: 0 },
  { left: '86%', top: '29%', color: 'blue', delay: 420 },
  { left: '24%', top: '12%', color: 'pink', delay: 840 },
  { left: '74%', top: '15%', color: 'gold', delay: 1180 },
  { left: '50%', top: '21%', color: 'blue', delay: 1530 },
]

type Show = 'welcome' | 'finale' | 'left' | 'right'
type Props = { day: string; won: boolean; paused: boolean }

export const NewYearFireworks = memo(function NewYearFireworks({
  day,
  won,
  paused,
}: Props) {
  const reduced = usePrefersReducedMotion()
  const [show, setShow] = useState<Show | null>(null)
  const previousWin = useRef(won)

  useEffect(() => {
    // Restoring a completed puzzle or closing a modal isn't a new victory.
    const justWon = won && !previousWin.current
    previousWin.current = won
    setShow(null)
    if (paused || reduced) return

    const key = `fireworksShown:${day}`
    let hide: number
    function launch(next: Show) {
      setShow(next)
      hide = window.setTimeout(() => setShow(null), 3600)
    }

    if (won) {
      if (justWon) launch('finale')
      return () => window.clearTimeout(hide)
    }

    const welcome = window.setTimeout(() => {
      if (storage.getItem(key)) return
      storage.setItem(key, '1')
      launch('welcome')
    }, 700)
    const occasional = window.setInterval(() => {
      launch(Math.random() < 0.5 ? 'left' : 'right')
    }, 24000)
    return () => {
      window.clearTimeout(welcome)
      window.clearTimeout(hide)
      window.clearInterval(occasional)
    }
  }, [day, won, paused, reduced])

  if (!show || paused || reduced) return null
  const active =
    show === 'finale'
      ? bursts
      : show === 'welcome'
      ? bursts.slice(0, 3)
      : [bursts[show === 'left' ? 0 : 1]]

  return (
    <div
      key={show}
      aria-hidden="true"
      className={`fireworks ${show}`}
      data-testid="new-year-fireworks"
    >
      {active.map(({ left, top, color, delay }) => (
        <div
          key={left}
          className={`firework ${color}`}
          style={{ left, top, animationDelay: `${delay}ms` }}
        >
          <svg
            viewBox="-100 -100 200 200"
            fill="currentColor"
            focusable="false"
          >
            {Array.from({ length: 28 }, (_, i) => {
              const radius = i % 2 ? 52 + ((i * 13) % 17) : 78 + ((i * 7) % 19)
              return (
                <g key={i} transform={`rotate(${(i * 360) / 28})`}>
                  <path
                    d={`M ${radius - 22} 0 h 16`}
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    opacity="0.65"
                  />
                  <circle cx={radius} cy="0" r={i % 3 ? 2 : 3} />
                  <circle cx={radius / 2} cy="3" r="1.5" />
                </g>
              )
            })}
          </svg>
        </div>
      ))}
    </div>
  )
})
