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

export const StatsModal = ({
  isOpen,
  handleClose,
  guesses,
  gameStats,
  isGameLost,
  isGameWon,
  todaySolveTimeMs,
  isTimeTrackingEnabled,
  community,
}: Props) => {
  const justFinished = isGameWon || isGameLost
  // guesses includes the winning word, so its length is the guess count (1..6);
  // the matching row (0-indexed) gets the orange "you, today" highlight.
  const highlightIndex = community && isGameWon ? guesses.length - 1 : undefined

  return (
    <BaseModal
      title={STATISTICS_TITLE}
      isOpen={isOpen}
      handleClose={handleClose}
    >
      <StatBar
        gameStats={gameStats}
        isTimeTrackingEnabled={isTimeTrackingEnabled}
        todaySolveTimeMs={todaySolveTimeMs}
      />
      <TrophyShelf stats={gameStats}>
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
        <ActivityCalendar activity={gameStats.activity} />
        {community && (
          <CommunitySection
            community={community}
            todaySolveTimeMs={todaySolveTimeMs}
            isTimeTrackingEnabled={isTimeTrackingEnabled}
            justFinished={justFinished}
          />
        )}
      </TrophyShelf>
    </BaseModal>
  )
}
