import { useLayoutEffect, useMemo, useRef } from 'react'
import { ChevronRightIcon } from '@heroicons/react/outline'
import { Dictionary } from '../stats/Dictionary'
import { getDictionary } from '../../lib/dictionary'
import type { FavoriteWords } from '../../lib/useFavoriteWords'
import { puzzleDay } from '../../lib/words'
import { ResultActions } from '../stats/ResultActions'
import { StatBar } from '../stats/StatBar'
import { TrophyShelf } from '../stats/TrophyShelf'
import { Histogram } from '../stats/Histogram'
import { ActivityCalendar } from '../stats/ActivityCalendar'
import { CommunitySection } from '../stats/CommunitySection'
import { GameStats } from '../../lib/localStorage'
import { CommunityStats } from '../../lib/community'
import { buildShareText } from '../../lib/share'
import { BaseModal } from './BaseModal'
import {
  STATISTICS_TITLE,
  GUESS_DISTRIBUTION_TEXT,
  COMMUNITY_LEGEND_YOU,
  COMMUNITY_LEGEND_TODAY,
  COMMUNITY_LEGEND_ALL,
} from '../../constants/strings'

type Props = {
  isOpen: boolean
  handleClose: () => void
  destination?: 'calendar' | 'trophies'
  dictionaryOpen: boolean
  setDictionaryOpen: (open: boolean) => void
  favorites: FavoriteWords
  guesses: string[]
  gameStats: GameStats
  isGameLost: boolean
  isGameWon: boolean
  todaySolveTimeMs: number | null
  isTimeTrackingEnabled: boolean
  community: CommunityStats | null
}

const Legend = () => (
  <div className="flex gap-3 justify-end mt-1 text-[11px] text-gray-500 dark:text-gray-400">
    <span className="flex items-center gap-1">
      <span className="inline-block w-3 h-3 rounded-full bg-blue-600" />{' '}
      {COMMUNITY_LEGEND_YOU}
    </span>
    <span className="flex items-center gap-1">
      <span className="inline-block w-3 h-3 rounded-full bg-orange-700" />{' '}
      {COMMUNITY_LEGEND_TODAY}
    </span>
    <span className="flex items-center gap-1">
      <span className="inline-block w-3 h-3 rounded-full bg-slate-400 opacity-60" />{' '}
      {COMMUNITY_LEGEND_ALL}
    </span>
  </div>
)

export const StatsModal = (props: Props) => (
  <BaseModal
    title={props.dictionaryOpen ? 'Moj rječnik' : STATISTICS_TITLE}
    isOpen={props.isOpen}
    handleClose={props.handleClose}
  >
    <StatsContent {...props} />
  </BaseModal>
)

// Mount the collection only inside the dialog, not while typing guesses.
const StatsContent = ({
  destination,
  dictionaryOpen,
  setDictionaryOpen,
  favorites,
  guesses,
  gameStats,
  isGameLost,
  isGameWon,
  todaySolveTimeMs,
  isTimeTrackingEnabled,
  community,
}: Props) => {
  const justFinished = isGameWon || isGameLost
  const attempts = isGameWon ? guesses.length : isGameLost ? 0 : null
  const entries = useMemo(
    () => getDictionary(gameStats.activity, puzzleDay, attempts),
    [gameStats.activity, attempts]
  )
  const dictionaryButton = useRef<HTMLButtonElement>(null)
  const wasDictionaryOpen = useRef(false)
  useLayoutEffect(() => {
    if (wasDictionaryOpen.current && !dictionaryOpen)
      dictionaryButton.current?.focus()
    wasDictionaryOpen.current = dictionaryOpen
  }, [dictionaryOpen])
  // guesses includes the winning word, so its length is the guess count (1..6);
  // the matching row (0-indexed) gets the orange "you, today" highlight.
  const highlightIndex = community && isGameWon ? guesses.length - 1 : undefined

  if (dictionaryOpen)
    return (
      <Dictionary
        entries={entries}
        favorites={favorites}
        onBack={() => setDictionaryOpen(false)}
      />
    )
  return (
    <>
      <StatBar
        gameStats={gameStats}
        isTimeTrackingEnabled={isTimeTrackingEnabled}
        todaySolveTimeMs={todaySolveTimeMs}
      />
      <TrophyShelf stats={gameStats} startOpen={destination === 'trophies'}>
        <button
          type="button"
          ref={dictionaryButton}
          onClick={() => setDictionaryOpen(true)}
          className="mb-3 flex w-full items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 text-gray-900 px-3 py-2 dark:bg-slate-900/50 dark:text-gray-100 dark:border-slate-600"
        >
          <span aria-hidden="true" className="text-3xl">
            📖
          </span>
          <span className="flex-1 text-left">
            <strong className="flex justify-between gap-2 text-sm">
              Moj rječnik{' '}
              <span className="text-blue-700 dark:text-blue-300 tabular-nums">
                {entries.length}
              </span>
            </strong>
            <span className="block text-xs text-slate-600 dark:text-slate-300">
              Riječi iz završenih igara
            </span>
          </span>
          <ChevronRightIcon
            aria-hidden="true"
            className="w-5 h-5 text-blue-700 dark:text-blue-300"
          />
        </button>
        {gameStats.totalGames > 0 && (
          <>
            <h4 className="text-base leading-5 font-medium text-gray-900 dark:text-gray-100">
              {GUESS_DISTRIBUTION_TEXT}
            </h4>
            <Histogram
              gameStats={gameStats}
              community={community}
              highlightIndex={highlightIndex}
            />
            {community && <Legend />}
          </>
        )}
        {justFinished && (
          <ResultActions
            text={buildShareText(guesses, isGameLost, todaySolveTimeMs)}
          />
        )}
        <ActivityCalendar
          activity={gameStats.activity}
          focusOnOpen={destination === 'calendar'}
        />
        {community && (
          <CommunitySection
            community={community}
            todaySolveTimeMs={todaySolveTimeMs}
            isTimeTrackingEnabled={isTimeTrackingEnabled}
            justFinished={justFinished}
          />
        )}
      </TrophyShelf>
    </>
  )
}
