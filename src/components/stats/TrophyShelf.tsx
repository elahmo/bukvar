import { ReactNode, useEffect, useMemo, useState } from 'react'
import { track } from '../../lib/analytics'
import { ChevronRightIcon, LockClosedIcon } from '@heroicons/react/outline'
import { StarIcon } from '@heroicons/react/solid'
import type { GameStats } from '../../lib/localStorage'
import { getTrophies, groups, Trophy, TrophyGroup } from '../../lib/trophies'
import { storage } from '../../lib/storage'
import './TrophyShelf.css'

// The saved game stats are the source of truth for unlocks. Keep only the
// presentation choices here so older games count without a stats migration.
const storageKey = 'trophyShelf'
type Shelf = { opened: string[]; favorite?: string }
function loadShelf(): Shelf {
  try {
    const saved = JSON.parse(storage.getItem(storageKey) || 'null')
    if (Array.isArray(saved?.opened)) return saved
  } catch {
    // A damaged shelf must not hide statistics or prevent earning prizes.
  }
  return { opened: [] }
}

type CardProps = {
  trophy: Trophy
  isNew: boolean
  favorite: boolean
  onPin: () => void
}

const TrophyCard = ({ trophy, isNew, favorite, onPin }: CardProps) => {
  const { earned, icon, name, hint, progress, goal } = trophy
  const content = (
    <>
      <span className="trophy-medal" aria-hidden="true">
        {icon}
      </span>
      <strong className="block text-sm leading-tight">{name}</strong>
      <span className="block text-xs leading-tight mt-1 text-slate-600 dark:text-slate-300">
        {hint}
      </span>
    </>
  )
  if (earned) {
    return (
      <button
        type="button"
        className="trophy-card earned"
        aria-pressed={favorite}
        onClick={onPin}
      >
        <span className="sr-only">
          {favorite ? 'Ukloni istaknuti trofej:' : 'Istakni trofej:'}
        </span>
        <StarIcon
          aria-hidden="true"
          className={`absolute top-2 right-2 w-4 h-4 ${
            favorite ? 'text-amber-600 dark:text-yellow-300' : 'text-slate-400'
          }`}
        />
        {isNew && <span className="trophy-new">Novo</span>}
        {content}
      </button>
    )
  }
  return (
    <div className="trophy-card locked">
      <LockClosedIcon
        aria-hidden="true"
        className="absolute top-2 right-2 w-4 h-4 text-slate-500 dark:text-slate-400"
      />
      <span className="sr-only">Zaključano:</span>
      {content}
      {goal > 1 && (
        <div className="flex gap-2 items-center text-xs tabular-nums mt-2">
          <span className="trophy-track" aria-hidden="true">
            <span style={{ width: `${(100 * progress) / goal}%` }} />
          </span>
          {progress}/{goal}
        </div>
      )}
    </div>
  )
}

export const TrophyShelf = ({
  stats,
  children,
  startOpen = false,
}: {
  startOpen?: boolean
  stats: GameStats
  children: ReactNode
}) => {
  const all = useMemo(() => getTrophies(stats), [stats])
  const earned = all.filter((t) => t.earned)
  const [shelf, setShelf] = useState(loadShelf)
  const [openedNow, setOpenedNow] = useState<Trophy[]>([])
  const pending = earned.filter((t) => !shelf.opened.includes(t.id))
  const favorite = earned.find((t) => t.id === shelf.favorite)
  const gift = pending.length > 0
  // A news link may open the shelf, but never unwrap a gift on the player's behalf.
  const [openedFromNews] = useState(startOpen && !gift)
  const [group, setGroup] = useState<TrophyGroup | null>(
    openedFromNews ? favorite?.group ?? groups[0] : null
  )
  useEffect(() => {
    if (openedFromNews)
      track('featureOpen', { feature: 'trophies', source: 'news' })
  }, [openedFromNews])
  const cards = all.filter((t) => t.group === group)
  const isNew = (t: Trophy) => openedNow.some((item) => item.id === t.id)
  // Put the prizes from this gift in the first row, even on small screens.
  const visible = [...cards.filter(isNew), ...cards.filter((t) => !isNew(t))]

  function save(next: Shelf) {
    storage.setItem(storageKey, JSON.stringify(next))
    setShelf(next)
  }

  function toggle() {
    if (group) {
      setGroup(null)
      setOpenedNow([])
      return
    }
    track('featureOpen', {
      feature: 'trophies',
      source: gift ? 'gift' : 'stats',
    })
    if (gift) {
      setOpenedNow(pending)
      save({ ...shelf, opened: earned.map((t) => t.id) })
    }
    setGroup(pending[0]?.group ?? favorite?.group ?? groups[0])
  }

  return (
    <>
      <button
        type="button"
        className={`trophy-banner ${gift ? 'gift' : ''}`}
        onClick={toggle}
        aria-expanded={!!group}
      >
        <span className="text-3xl" aria-hidden="true">
          {gift ? '🎁' : favorite?.icon ?? '🏆'}
        </span>
        <span className="flex-1 text-left">
          <strong className="flex justify-between gap-2 text-sm">
            {gift
              ? pending.length === 1
                ? 'Novi trofej!'
                : `Novi trofeji: ${pending.length}`
              : 'Trofeji'}
            <span className="tabular-nums">
              {earned.length}/{all.length}
            </span>
          </strong>
          <span className="trophy-track my-1" aria-hidden="true">
            <span style={{ width: `${(100 * earned.length) / all.length}%` }} />
          </span>
          <span className="block text-xs">
            {gift
              ? 'Otvori poklon'
              : group
              ? 'Nazad na statistiku'
              : favorite
              ? `Istaknuto: ${favorite.name}`
              : 'Pogledaj zbirku'}
          </span>
        </span>
        <ChevronRightIcon
          aria-hidden="true"
          className={`w-5 h-5 ${group ? 'rotate-90' : ''}`}
        />
      </button>
      {!group ? (
        children
      ) : (
        <section
          aria-label="Trofeji"
          className="trophy-shelf text-gray-900 dark:text-gray-100"
        >
          {openedNow.length > 0 && (
            <span className="sr-only" role="status">
              Novi trofeji: {openedNow.map((t) => t.name).join(', ')}
            </span>
          )}
          <p
            className="text-xs text-slate-600 dark:text-slate-300 my-2"
            aria-live="polite"
          >
            {favorite
              ? `★ Istaknuto: ${favorite.name}`
              : earned.length
              ? 'Odaberi osvojeni trofej da ga istakneš.'
              : 'Igraj i otključaj svoj prvi trofej!'}
          </p>
          <div
            className="flex rounded-lg bg-slate-100 dark:bg-slate-900 p-1 mb-2"
            role="group"
            aria-label="Kategorije trofeja"
          >
            {groups.map((name) => (
              <button
                type="button"
                key={name}
                onClick={() => {
                  if (group !== name)
                    track('featureUse', {
                      feature: 'trophies',
                      action: 'category',
                    })
                  setGroup(name)
                }}
                aria-pressed={group === name}
                className={`flex-1 rounded-md py-2 text-xs font-semibold ${
                  group === name
                    ? 'bg-white shadow-sm text-blue-800 dark:bg-blue-700 dark:text-white'
                    : ''
                }`}
              >
                {name}
                {openedNow.some((t) => t.group === name) && (
                  <span
                    className="text-amber-600 dark:text-amber-300"
                    aria-label="Novi trofeji"
                  >
                    {' '}
                    •
                  </span>
                )}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {visible.map((t) => (
              <TrophyCard
                key={t.id}
                trophy={t}
                favorite={favorite?.id === t.id}
                isNew={isNew(t)}
                onPin={() => {
                  const pinned = favorite?.id === t.id
                  track('featureUse', {
                    feature: 'trophies',
                    action: pinned ? 'unpin' : 'pin',
                  })
                  save({ ...shelf, favorite: pinned ? undefined : t.id })
                }}
              />
            ))}
          </div>
          {group === 'Kalendar' && (
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-2">
              Staž brojimo od prve do posljednje završene igre u kalendaru. Za
              starije igre znamo samo najkraći mogući staž: jedna igra dnevno.
            </p>
          )}
        </section>
      )}
    </>
  )
}
