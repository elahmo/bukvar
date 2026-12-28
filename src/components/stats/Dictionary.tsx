import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { track } from '../../lib/analytics'
import {
  BookOpenIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClockIcon,
  RefreshIcon,
  SearchIcon,
  SwitchVerticalIcon,
  XIcon,
} from '@heroicons/react/outline'
import {
  DictionaryEntry,
  DictionaryFilter,
  dictionaryFilters,
  filterDictionary,
} from '../../lib/dictionary'
import type { FavoriteWords } from '../../lib/useFavoriteWords'
import { FavoriteWordButton } from '../FavoriteWordButton'
import { formatPuzzleDay } from '../../lib/puzzleDate'
import './Dictionary.css'

const pageSize = 40

function Result({
  attempts,
  full = false,
}: {
  attempts: number
  full?: boolean
}) {
  return (
    <span className={`dictionary-result ${attempts ? '' : 'loss'}`}>
      <span className="sr-only">
        {attempts ? `Pogodak iz ${attempts}. pokušaja` : 'Bez pogotka'}
      </span>
      <span aria-hidden="true">
        {attempts ? `${attempts}/6` : full ? 'Bez pogotka' : '×/6'}
      </span>
    </span>
  )
}

type CardProps = { entry: DictionaryEntry; favorites: FavoriteWords }
function WordCard({
  entry,
  favorites,
  open,
  shuffle,
}: CardProps & {
  open?: React.MouseEventHandler<HTMLButtonElement>
  shuffle?: () => void
}) {
  const { word, label, meaning, plays } = entry
  const tiles = (
    <span className="dictionary-tiles" role="img" aria-label={label}>
      {Array.from(word, (letter, i) => (
        <span
          key={i}
          aria-hidden="true"
          className={letter.normalize('NFKC').length > 1 ? 'digraph' : ''}
        >
          {letter.normalize('NFKC')}
        </span>
      ))}
    </span>
  )
  return (
    <div className="dictionary-card">
      <div className="absolute top-0 right-1">
        <FavoriteWordButton word={word} favorites={favorites} />
      </div>
      <h3 className="dictionary-caption">
        {open ? (
          <>
            <ClockIcon aria-hidden="true" /> Za prisjećanje
          </>
        ) : (
          <>
            <BookOpenIcon aria-hidden="true" /> Značenje
          </>
        )}
      </h3>
      {open ? (
        <button
          type="button"
          className="block rounded max-w-full"
          onClick={open}
          aria-label={`Otvori riječ ${label}`}
        >
          {tiles}
        </button>
      ) : (
        tiles
      )}
      {!open && (
        <div className="flex flex-wrap gap-1 mb-2">
          {meaning?.pos && (
            <span className="rounded-full px-2 py-0.5 text-xs font-semibold bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200">
              {meaning.pos}
            </span>
          )}
          {meaning?.note && (
            <span className="rounded-full px-2 py-0.5 text-xs font-semibold bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200">
              {meaning.note}
            </span>
          )}
        </div>
      )}
      <p className={open ? 'text-sm' : 'text-base'}>
        {meaning?.def ?? 'Značenje još nije dostupno.'}
      </p>
      {open && (
        <div className="flex flex-wrap items-center justify-between gap-x-1 mt-3 border-t border-blue-200 dark:border-slate-600 text-xs text-slate-600 dark:text-slate-300">
          <span className="flex items-center gap-2">
            {formatPuzzleDay(plays[0].day)}
            <Result attempts={plays[0].attempts} />
          </span>
          {shuffle && (
            <button type="button" className="dictionary-link" onClick={shuffle}>
              <RefreshIcon aria-hidden="true" />
              Druga riječ
            </button>
          )}
        </div>
      )}
    </div>
  )
}

function WordHistory({ entry }: { entry: DictionaryEntry }) {
  return (
    <section className="mt-5">
      <h3 className="font-semibold mb-2">
        {entry.plays.length === 1 ? 'Moja igra' : 'Moje igre'}
      </h3>
      {entry.plays.map(({ day, puzzle, attempts }) => (
        <dl key={day} className="dictionary-history">
          <div>
            <dt>Bukvar</dt>
            <dd>#{puzzle}</dd>
          </div>
          <div>
            <dt>Datum</dt>
            <dd>
              <time dateTime={day}>{formatPuzzleDay(day)}</time>
            </dd>
          </div>
          <div>
            <dt>Rezultat</dt>
            <dd>
              <Result attempts={attempts} full />
            </dd>
          </div>
        </dl>
      ))}
    </section>
  )
}

const missed = (entry: DictionaryEntry) =>
  entry.plays.some((play) => !play.attempts)

type Props = {
  entries: DictionaryEntry[]
  favorites: FavoriteWords
  onBack: () => void
}
export const Dictionary = ({ entries, favorites, onBack }: Props) => {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<DictionaryFilter>('Sve')
  const [alphabetical, setAlphabetical] = useState(false)
  const [limit, setLimit] = useState(pageSize)
  const [selected, setSelected] = useState<DictionaryEntry | null>(null)
  const [featured, setFeatured] = useState(() =>
    Math.floor(Math.random() * entries.length)
  )
  const list = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const searched = useRef(false)
  const back = useRef<HTMLButtonElement>(null)
  const origin = useRef<HTMLButtonElement | null>(null)
  const scrollPosition = useRef(0)
  const visible = useMemo(
    () =>
      filterDictionary(entries, favorites.words, filter, query, alphabetical),
    [entries, favorites.words, filter, query, alphabetical]
  )
  const counts = {
    Sve: entries.length,
    Omiljene: entries.filter((e) => favorites.words.has(e.word)).length,
    Nepogođene: entries.filter(missed).length,
  }
  const index = selected ? visible.indexOf(selected) : -1
  const searching = query.trim() !== ''
  const showFeature = filter === 'Sve' && !searching && entries.length > 1

  // Firefox resets the scroll offset when a list is temporarily hidden.
  const showingDetail = selected !== null
  useLayoutEffect(() => {
    if (!showingDetail && list.current)
      list.current.scrollTop = scrollPosition.current
    if (!showingDetail && origin.current?.isConnected)
      origin.current.focus({ preventScroll: true })
    else back.current?.focus()
  }, [showingDetail])
  useLayoutEffect(() => {
    setLimit(pageSize)
    if (list.current) list.current.scrollTop = 0
  }, [query, filter, alphabetical])

  function open(entry: DictionaryEntry, button: HTMLButtonElement) {
    track('featureUse', { feature: 'dictionary', action: 'detail' })
    origin.current = button
    scrollPosition.current = list.current?.scrollTop ?? 0
    setSelected(entry)
  }
  function goBack() {
    if (selected) setSelected(null)
    else onBack()
  }
  const featuredEntry = entries[featured]
  return (
    <div className="dictionary text-left text-gray-900 dark:text-gray-100">
      <button
        type="button"
        ref={back}
        className="absolute left-1.5 top-1.5 p-2.5 rounded-full"
        onClick={goBack}
        aria-label={selected ? 'Nazad u rječnik' : 'Nazad na statistiku'}
      >
        <ChevronLeftIcon className="w-6 h-6" aria-hidden="true" />
      </button>
      {selected && (
        <div className="dictionary-detail">
          <span className="sr-only" role="status">
            {selected.label}. {selected.meaning?.def}
          </span>
          <WordCard entry={selected} favorites={favorites} />
          <WordHistory entry={selected} />
          {index !== -1 && visible.length > 1 && (
            <div className="flex gap-2 mt-4">
              <button
                type="button"
                className="dictionary-nav"
                onClick={() =>
                  setSelected(
                    visible[(index + visible.length - 1) % visible.length]
                  )
                }
              >
                <ChevronLeftIcon aria-hidden="true" />
                Prethodna
              </button>
              <button
                type="button"
                className="dictionary-nav"
                onClick={() =>
                  setSelected(visible[(index + 1) % visible.length])
                }
              >
                Sljedeća
                <ChevronRightIcon aria-hidden="true" />
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={goBack}
            className="dictionary-link mx-auto mt-2"
          >
            Nazad na spisak
          </button>
        </div>
      )}
      <div
        ref={list}
        hidden={showingDetail}
        className={`dictionary-list ${
          entries.length > 1 ? 'has-collection' : ''
        }`}
      >
        {entries.length > 0 && (
          <div className="dictionary-tools">
            <div className="relative flex items-center">
              <SearchIcon
                aria-hidden="true"
                className="absolute left-3 w-5 h-5 text-slate-600 dark:text-slate-300 pointer-events-none"
              />
              <input
                ref={input}
                value={query}
                aria-label="Traži riječ ili značenje"
                placeholder="Traži riječ ili značenje"
                autoComplete="off"
                spellCheck={false}
                onChange={(event) => {
                  if (!searched.current && event.target.value.trim()) {
                    searched.current = true
                    track('featureUse', {
                      feature: 'dictionary',
                      action: 'search',
                    })
                  }
                  setQuery(event.target.value)
                }}
                className="min-w-0 w-full h-11 px-10 text-base rounded-lg border border-slate-300 bg-slate-50 dark:border-slate-600 dark:bg-slate-900 placeholder:text-sm placeholder:text-slate-600 dark:placeholder:text-slate-300"
              />
              {query && (
                <button
                  type="button"
                  className="absolute right-0 w-10 h-10 grid place-items-center rounded-lg"
                  aria-label="Obriši pretragu"
                  onClick={() => {
                    setQuery('')
                    input.current?.focus()
                  }}
                >
                  <XIcon aria-hidden="true" className="w-5 h-5" />
                </button>
              )}
            </div>
            <div
              className="dictionary-filters"
              role="group"
              aria-label="Prikaži riječi"
            >
              {dictionaryFilters.map((name) => (
                <button
                  type="button"
                  key={name}
                  aria-pressed={filter === name}
                  onClick={() => {
                    if (name !== filter)
                      track('featureUse', {
                        feature: 'dictionary',
                        action: 'filter',
                      })
                    setFilter(name)
                  }}
                >
                  {name} <span>{counts[name]}</span>
                </button>
              ))}
            </div>
          </div>
        )}
        {showFeature && (
          <div aria-live="polite">
            <WordCard
              favorites={favorites}
              entry={featuredEntry}
              open={(e) => open(featuredEntry, e.currentTarget)}
              shuffle={() => {
                track('featureUse', {
                  feature: 'dictionary',
                  action: 'shuffle',
                })
                setFeatured(
                  (featured +
                    1 +
                    Math.floor(Math.random() * (entries.length - 1))) %
                    entries.length
                )
              }}
            />
          </div>
        )}
        {visible.length > 0 ? (
          <>
            <div className="flex items-center justify-between mt-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
              <p role="status">
                {searching ? 'Rezultati pretrage' : filter + ' riječi'} ·{' '}
                {visible.length}
              </p>
              <button
                type="button"
                className="dictionary-link"
                onClick={() => setAlphabetical(!alphabetical)}
              >
                <SwitchVerticalIcon aria-hidden="true" />
                {alphabetical ? 'A – Ž' : 'Najnovije'}
              </button>
            </div>
            {visible.slice(0, limit).map((entry) => {
              const play =
                filter === 'Nepogođene'
                  ? entry.plays.find((p) => !p.attempts)!
                  : entry.plays[0]
              const [, month, day] = play.day.split('-')
              return (
                <div
                  key={entry.word}
                  className="flex items-center border-t border-slate-200 dark:border-slate-600"
                >
                  <button
                    type="button"
                    className="dictionary-row"
                    onClick={(e) => open(entry, e.currentTarget)}
                  >
                    <span className="flex items-center flex-wrap gap-2">
                      <strong className="tracking-wide mr-auto">
                        {entry.label}
                      </strong>
                      <time
                        dateTime={play.day}
                        className="text-xs text-slate-600 dark:text-slate-300"
                      >
                        {+day}. {+month}.
                      </time>
                      <Result attempts={play.attempts} />
                    </span>
                    <span className="block truncate mt-1 text-[13px] text-slate-600 dark:text-slate-300">
                      {entry.meaning?.def}
                    </span>
                  </button>
                  <FavoriteWordButton word={entry.word} favorites={favorites} />
                </div>
              )
            })}
            {visible.length > limit && (
              <button
                type="button"
                className="dictionary-link mx-auto"
                onClick={() => setLimit(limit + pageSize)}
              >
                Prikaži još riječi
              </button>
            )}
            <p className="text-xs text-center mt-4 text-slate-600 dark:text-slate-300">
              Ovdje su riječi iz završenih igara za koje je sačuvan datum na
              ovom uređaju.
            </p>
          </>
        ) : (
          <div className="text-center py-8" role="status">
            <BookOpenIcon
              aria-hidden="true"
              className="w-10 h-10 mx-auto mb-2 text-blue-700 dark:text-blue-300"
            />
            <h3 className="font-semibold">
              {!entries.length
                ? 'Tvoj rječnik je još prazan'
                : searching
                ? 'Nema rezultata'
                : filter === 'Omiljene'
                ? 'Još nema omiljenih riječi'
                : 'Sve riječi su pogođene!'}
            </h3>
            <p className="text-sm mt-1 text-slate-600 dark:text-slate-300">
              {!entries.length
                ? 'Nakon svake završene igre ovdje će se pojaviti riječ i njeno značenje.'
                : searching
                ? 'Probaj drugi izraz ili pretraži sve riječi.'
                : filter === 'Omiljene'
                ? 'Dodirni zvjezdicu pored riječi da je dodaš u omiljene.'
                : ''}
            </p>
            {entries.length > 0 && (
              <button
                type="button"
                className="dictionary-link mx-auto mt-2"
                onClick={() => {
                  setQuery('')
                  setFilter('Sve')
                  input.current?.focus()
                }}
              >
                Prikaži sve riječi
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
