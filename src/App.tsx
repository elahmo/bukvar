import {
  BookOpenIcon,
  ChartBarIcon,
  CogIcon,
  InformationCircleIcon,
  PlusCircleIcon,
} from '@heroicons/react/outline'
import Plausible from 'plausible-tracker'
import { useCallback, useEffect, useRef, useState } from 'react'
import './App.css'
import { Alert } from './components/alerts/Alert'
import { TrophyToast } from './components/alerts/TrophyToast'
import { SnowfallOverlay } from './components/effects/SnowfallOverlay'
import { NewYearFireworks } from './components/effects/NewYearFireworks'
import {
  FootballOverlay,
  FootballPitchBackground,
} from './components/effects/FootballOverlay'
import { ConfettiCannons } from './components/effects/ConfettiCannons'
import { KickableEmoji } from './components/effects/KickableEmoji'
import { Grid } from './components/grid/Grid'
import { Keyboard } from './components/keyboard/Keyboard'
import { AboutModal } from './components/modals/AboutModal'
import { InfoModal } from './components/modals/InfoModal'
import { SettingsModal } from './components/modals/SettingsModal'
import { StatsModal } from './components/modals/StatsModal'
import { SuggestWordModal } from './components/modals/SuggestWordModal'
import { PravopisLinkModal } from './components/modals/PravopisLinkModal'
import { TimeTrackingConsentModal } from './components/modals/TimeTrackingConsentModal'
import { WomensDayModal } from './components/modals/WomensDayModal'
import { WordlistUpdateModal } from './components/modals/WordlistUpdateModal'
import {
  ABOUT_GAME_MESSAGE,
  CORRECT_WORD_MESSAGE,
  GAME_TITLE,
  NOT_ENOUGH_LETTERS_MESSAGE,
  SETTINGS_TITLE,
  STATISTICS_TITLE,
  SOLVE_TIME_TEXT,
  WIN_MESSAGES,
  WORD_NOT_FOUND_MESSAGE,
  COMMUNITY_FASTER_SHORT,
} from './constants/strings'
import {
  loadGameStateFromLocalStorage,
  loadTimeTrackingPreferenceFromLocalStorage,
  saveGameStateToLocalStorage,
  saveTimeTrackingPreferenceToLocalStorage,
  TimeTrackingPreference,
} from './lib/localStorage'
import { addStatsForCompletedGame, loadStats } from './lib/stats'
import { storage } from './lib/storage'
import { newlyEarnedTrophies, Trophy } from './lib/trophies'
import {
  CommunityStats,
  fetchCommunityStats,
  fasterThanPercent,
} from './lib/community'
import {
  bucketSolveTime,
  clearTimer,
  finishTimer,
  formatTime,
  getFinalTime,
  initTimer,
  isTimerStarted,
  pauseTimer,
  resumeTimer,
  startTimer,
} from './lib/timer'
import {
  isWinningWord,
  isWordInWordList,
  puzzleDay,
  solution,
} from './lib/words'
import { localDay, watchPuzzleDate } from './lib/puzzleDate'
import { useAccessibility } from './lib/useAccessibility'
import { useFavoriteWords } from './lib/useFavoriteWords'
import { WORD_DEFINITIONS } from './constants/wordDefinitions'
import { WordMeaning } from './components/WordMeaning'
import { isWorldCupActive } from './lib/worldCup'
import { isNewYear, isWinterThemeActive } from './lib/winter'
import {
  isBirthdayActive,
  BIRTHDAY_COLORS,
  BIRTHDAY_EMOJIS,
} from './lib/birthday'
import { getCelebrationForDate } from './constants/specialOccasions'

const ALERT_TIME_MS = 3000

// Today's definition, if we have one. Drives the post-game "Značenje" card that
// replaces the keyboard, and a small extra delay before the stats modal so the
// card is readable first. Undefined for words not yet defined (card is skipped).
const todayMeaning = WORD_DEFINITIONS[solution.toLowerCase()]

// Module-level so the tracker isn't re-instantiated on every render.
const plausible = Plausible({
  domain: 'elahmo.github.io',
  apiHost: 'https://plausible.novalic.xyz',
})

function App() {
  const { settings, update } = useAccessibility()
  const prefersDarkMode = window.matchMedia(
    '(prefers-color-scheme: dark)'
  ).matches

  const [currentGuess, setCurrentGuess] = useState('')
  const [isGameWon, setIsGameWon] = useState(false)
  const [isInfoModalOpen, setIsInfoModalOpen] = useState(false)
  const [isPravopisLinkModalOpen, setIsPravopisLinkModalOpen] = useState(false)
  const [isWomensDayModalOpen, setIsWomensDayModalOpen] = useState(false)
  const [isWordlistUpdateModalOpen, setIsWordlistUpdateModalOpen] =
    useState(false)
  // True when the one-time "word list updated" notice is due but is waiting for
  // the intro InfoModal to be dismissed first (so first-time players don't get
  // two stacked modals).
  const [announcementPending, setAnnouncementPending] = useState(false)
  const [isAboutModalOpen, setIsAboutModalOpen] = useState(false)
  const [warning, setWarning] = useState<{ message: string } | null>(null)
  useEffect(() => {
    if (!warning) return
    const id = setTimeout(() => setWarning(null), ALERT_TIME_MS)
    return () => clearTimeout(id)
  }, [warning])
  const [isStatsModalOpen, setIsStatsModalOpen] = useState(false)
  const [dictionaryOpen, setDictionaryOpen] = useState(false)
  const favorites = useFavoriteWords()
  const statsTimeout = useRef<number>()
  useEffect(() => () => window.clearTimeout(statsTimeout.current), [])
  const openStats = useCallback((dictionary = false) => {
    // Manual navigation takes priority over the delayed post-game dialog.
    window.clearTimeout(statsTimeout.current)
    setDictionaryOpen(dictionary)
    setIsStatsModalOpen(true)
  }, [])
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false)
  const [isSuggestWordModalOpen, setIsSuggestWordModalOpen] = useState(false)
  const [isGameLost, setIsGameLost] = useState(false)
  const [lossAlertOpen, setLossAlertOpen] = useState(false)
  useEffect(() => {
    if (!isGameLost) return
    setLossAlertOpen(true)
    // The definition keeps the answer visible. Don't cover the header forever.
    if (!todayMeaning) return
    const id = setTimeout(() => setLossAlertOpen(false), ALERT_TIME_MS)
    return () => clearTimeout(id)
  }, [isGameLost])
  const [isDarkMode, setIsDarkMode] = useState(() => {
    const saved = storage.getItem('theme')
    return saved ? saved === 'dark' : prefersDarkMode
  })
  const [winTrophies, setWinTrophies] = useState<Trophy[]>([])
  const [successAlert, setSuccessAlert] = useState<string | null>(null)
  // Incrementing this fires a volley from <ConfettiCannons> (Bosna victory day).
  const [confettiFire, setConfettiFire] = useState(0)
  const [guesses, setGuesses] = useState<string[]>(() => {
    const loaded = loadGameStateFromLocalStorage()
    if (loaded == null) {
      setIsInfoModalOpen(true)
    }
    if (loaded?.solution !== solution) {
      return []
    }
    const gameWasWon = loaded.guesses.includes(solution)
    if (gameWasWon) {
      setIsGameWon(true)
    }
    if (loaded.guesses.length === 6 && !gameWasWon) {
      setIsGameLost(true)
    }
    return loaded.guesses
  })

  const [stats, setStats] = useState(() => loadStats())
  const [temporary, setTemporary] = useState(storage.isTemporary)
  useEffect(() => {
    setTemporary(storage.isTemporary())
    return storage.onFailure(() => setTemporary(true))
  }, [])
  // Community ("Današnji igrači bukvara") stats from the forms backend. Null
  // until loaded, and stays null if the backend is unreachable — every consumer
  // guards on it, so the game works fully without it.
  const [community, setCommunity] = useState<CommunityStats | null>(null)
  const [timeTrackingPreference, setTimeTrackingPreference] =
    useState<TimeTrackingPreference | null>(() =>
      loadTimeTrackingPreferenceFromLocalStorage()
    )
  const isTimeTrackingEnabled = timeTrackingPreference === 'on'
  // Store only the day, never elapsed time, for games played without timing.
  // Deleting a letter or reloading must not turn a partial time into a record.
  const [timingDeferred, setTimingDeferred] = useState(() => {
    if (storage.getItem('untimedPuzzleDay') === puzzleDay) return true
    if (isTimeTrackingEnabled) initTimer(solution)
    return (
      guesses.length > 0 &&
      timeTrackingPreference !== null &&
      (!isTimeTrackingEnabled || !isTimerStarted())
    )
  })
  const timingActive = isTimeTrackingEnabled && !timingDeferred
  const [todaySolveTimeMs, setTodaySolveTimeMs] = useState<number | null>(() =>
    timingActive ? getFinalTime() : null
  )

  function deferTiming() {
    storage.setItem('untimedPuzzleDay', puzzleDay)
    setTimingDeferred(true)
  }
  const isConsentPending = timeTrackingPreference === null
  // Stack with the InfoModal: the consent modal only becomes visible once the
  // intro popup is dismissed (or wasn't shown to begin with). Input is gated
  // on isConsentPending regardless, so users can't sneak guesses through
  // while one modal hides behind the other.
  const isConsentModalVisible = isConsentPending && !isInfoModalOpen
  const [isTabHidden, setIsTabHidden] = useState(
    typeof document !== 'undefined' ? document.hidden : false
  )

  const shouldShowPravopisLink = () => {
    // Temporarily disable Pravopis banner
    return false

    // Original implementation
    /*
    const lastShown = storage.getItem('pravopisLinkLastShown')
    if (!lastShown) return true
    const oneWeekAgo = new Date()
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7)
    return new Date(lastShown) < oneWeekAgo
    */
  }

  const isInternationalWomensDay = () => {
    const today = new Date()
    return today.getMonth() === 2 && today.getDate() === 8 // March is month 2 (0-indexed)
  }

  // One-time notice that the word list was relaunched (new randomized list from
  // 2026-06-29). Shown once per user, and only during a ~2-week window so that
  // players who join long after the change don't get a stale "updated" popup.
  const shouldShowWordlistUpdate = () => {
    if (storage.getItem('wordlistUpdateSeen')) return false
    const now = new Date()
    const start = new Date(2026, 5, 29) // 2026-06-29 (month is 0-indexed)
    const end = new Date(2026, 6, 13, 23, 59, 59) // through 2026-07-13
    return now >= start && now <= end
  }

  useEffect(() => {
    if (shouldShowPravopisLink()) {
      setIsPravopisLinkModalOpen(true)
      storage.setItem('pravopisLinkLastShown', new Date().toISOString())
    }

    // Check if it's International Women's Day
    if (isInternationalWomensDay()) {
      setIsWomensDayModalOpen(true)
    }

    // Queue the one-time word-list-update notice (actual display is deferred to
    // the watcher effect below so it never stacks on the intro InfoModal).
    if (shouldShowWordlistUpdate()) {
      setAnnouncementPending(true)
    }

    return watchPuzzleDate(puzzleDay, () => window.location.reload())
  }, [])

  // Show the deferred word-list-update notice once the intro InfoModal is gone
  // (returning players: immediately; first-time players: after they close the
  // intro). Marked seen on display so it only ever shows once.
  useEffect(() => {
    if (announcementPending && !isInfoModalOpen) {
      setIsWordlistUpdateModalOpen(true)
      setAnnouncementPending(false)
      storage.setItem('wordlistUpdateSeen', '1')
    }
  }, [announcementPending, isInfoModalOpen])

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
  }, [isDarkMode])

  useEffect(() => {
    const handler = () => setIsTabHidden(document.hidden)
    document.addEventListener('visibilitychange', handler)
    return () => document.removeEventListener('visibilitychange', handler)
  }, [])

  // Load community stats once on mount (best-effort; stays null on failure).
  useEffect(() => {
    let active = true
    fetchCommunityStats().then((c) => {
      if (active) setCommunity(c)
    })
    return () => {
      active = false
    }
  }, [])

  const anyModalOpen =
    isInfoModalOpen ||
    isPravopisLinkModalOpen ||
    isWomensDayModalOpen ||
    isWordlistUpdateModalOpen ||
    isAboutModalOpen ||
    isStatsModalOpen ||
    isSuggestWordModalOpen ||
    isSettingsModalOpen ||
    isConsentModalVisible
  const paused = anyModalOpen || isTabHidden

  useEffect(() => {
    if (!timingActive) return
    if (paused) {
      pauseTimer()
    } else {
      resumeTimer()
    }
  }, [paused, timingActive])

  const winterThemeActive = isWinterThemeActive(new Date())
  const worldCupActive = isWorldCupActive(new Date())
  const isVictoryDay = getCelebrationForDate(new Date()) === 'bosnia-victory'
  const birthdayActive = isBirthdayActive(new Date())
  // Both celebrations fire the confetti cannons (with different palettes); they
  // never share a calendar day, so a single volley counter drives whichever is
  // active today.
  const celebrationActive = isVictoryDay || birthdayActive

  // Everyone gets one volley on the first open of a celebration day. Guarded per
  // day per browser so a refresh doesn't re-blast; the on-win volley below
  // fires independently for players who actually solve it.
  useEffect(() => {
    if (!celebrationActive) return
    const key = `celebrationShown:${new Date().toDateString()}`
    if (storage.getItem(key)) return
    storage.setItem(key, '1')
    const t = setTimeout(() => setConfettiFire((c) => c + 1), 700)
    return () => clearTimeout(t)
  }, [celebrationActive])

  useEffect(() => {
    if (winterThemeActive) {
      document.documentElement.classList.add('winter')
    } else {
      document.documentElement.classList.remove('winter')
    }
  }, [winterThemeActive])

  const handleDarkMode = (isDark: boolean) => {
    setIsDarkMode(isDark)
    storage.setItem('theme', isDark ? 'dark' : 'light')
  }

  const handleEnableTimeTracking = () => {
    saveTimeTrackingPreferenceToLocalStorage('on')
    setTimeTrackingPreference('on')
    if (timingDeferred) return
    initTimer(solution)
    if (guesses.length && !isTimerStarted()) deferTiming()
    setTodaySolveTimeMs(getFinalTime())
  }

  const handleDisableTimeTracking = () => {
    saveTimeTrackingPreferenceToLocalStorage('off')
    setTimeTrackingPreference('off')
    if (guesses.length || (timingActive && isTimerStarted())) deferTiming()
    clearTimer()
    setTodaySolveTimeMs(null)
  }

  const handleTimeTracking = (enabled: boolean) => {
    if (enabled) {
      handleEnableTimeTracking()
    } else {
      handleDisableTimeTracking()
    }
  }

  useEffect(() => {
    saveGameStateToLocalStorage({ guesses, solution })
  }, [guesses])

  // Fire the end-of-game celebration exactly once. The effect also depends on
  // todaySolveTimeMs (for the time suffix), which can now change after the
  // game ends — toggling time tracking in Settings — and must not replay the
  // alert or reopen the stats modal.
  const gameEndAlertFiredRef = useRef(false)

  useEffect(() => {
    if (gameEndAlertFiredRef.current) {
      return
    }
    if (isGameWon) {
      if (celebrationActive) {
        setConfettiFire((c) => c + 1)
      }
      // The trophy is the celebration on an unlock. Keep the usual time and
      // percentile, without stacking two banners over the board.
      const baseMsg = winTrophies.length
        ? ''
        : WIN_MESSAGES[Math.floor(Math.random() * WIN_MESSAGES.length)]
      const finalMs = todaySolveTimeMs
      const time =
        finalMs !== null ? `${SOLVE_TIME_TEXT} ${formatTime(finalMs)}.` : ''
      // Best-effort community percentile, only if stats already loaded.
      const pct =
        community && finalMs !== null
          ? fasterThanPercent(community, Math.round(finalMs / 1000))
          : null
      const summary = [baseMsg, time].filter(Boolean).join(' ')
      setSuccessAlert(
        [summary, pct === null ? '' : COMMUNITY_FASTER_SHORT(pct)]
          .filter(Boolean)
          .join('\n')
      )
    }
    if (isGameWon || isGameLost) {
      gameEndAlertFiredRef.current = true
      statsTimeout.current = window.setTimeout(
        () => openStats(),
        ALERT_TIME_MS + (todayMeaning ? 1500 : 0)
      )
    }
  }, [
    isGameWon,
    isGameLost,
    todaySolveTimeMs,
    celebrationActive,
    community,
    winTrophies,
    openStats,
  ])

  useEffect(() => {
    if (successAlert === null) return
    const id = setTimeout(() => setSuccessAlert(null), ALERT_TIME_MS)
    return () => clearTimeout(id)
  }, [successAlert])

  const onChar = (value: string) => {
    if (isConsentPending) return
    if (currentGuess.length < 5 && guesses.length < 6 && !isGameWon) {
      if (!isTimeTrackingEnabled && !timingDeferred) deferTiming()
      if (timingActive && !isTimerStarted()) startTimer(solution)
      setCurrentGuess(`${currentGuess}${value}`)
      plausible.trackEvent('char', { props: { char: value } })
    }
  }

  const onDelete = () => {
    if (isConsentPending) return
    setCurrentGuess(currentGuess.slice(0, -1))
  }

  const onEnter = () => {
    if (localDay(new Date()) !== puzzleDay) return window.location.reload()
    if (isConsentPending) return
    if (isGameWon || isGameLost) {
      return
    }
    if (currentGuess.length !== 5) {
      return setWarning({ message: NOT_ENOUGH_LETTERS_MESSAGE })
    }

    if (!isWordInWordList(currentGuess)) {
      plausible.trackEvent('wordNotFound', { props: { word: currentGuess } })
      return setWarning({ message: WORD_NOT_FOUND_MESSAGE })
    }
    setWarning(null)

    const winningWord = isWinningWord(currentGuess)

    if (currentGuess.length === 5 && guesses.length < 6 && !isGameWon) {
      setGuesses([...guesses, currentGuess])
      plausible.trackEvent('guess', { props: { word: currentGuess } })
      setCurrentGuess('')

      if (!winningWord && guesses.length < 5) return
      const finalMs = timingActive ? finishTimer() : null
      setTodaySolveTimeMs(finalMs)
      if (winningWord) {
        const nextStats = addStatsForCompletedGame(
          stats,
          guesses.length,
          finalMs
        )
        setWinTrophies(newlyEarnedTrophies(stats, nextStats))
        setStats(nextStats)
        plausible.trackEvent('gameWon', {
          props: {
            guesses: `${guesses.length}`,
            word: currentGuess,
            ...(finalMs !== null && {
              solveTimeSec: Math.round(finalMs / 1000),
              solveTimeBucket: bucketSolveTime(finalMs),
            }),
          },
        })
        return setIsGameWon(true)
      }

      if (guesses.length === 5) {
        setStats(addStatsForCompletedGame(stats, guesses.length + 1))
        plausible.trackEvent('gameLost', {
          props: {
            word: currentGuess,
            ...(finalMs !== null && {
              solveTimeSec: Math.round(finalMs / 1000),
              solveTimeBucket: bucketSolveTime(finalMs),
            }),
          },
        })
        setIsGameLost(true)
      }
    }
  }

  return (
    <main className="game-shell mx-auto">
      {winterThemeActive && !settings.reduceMotion && !paused && (
        <SnowfallOverlay isDarkMode={isDarkMode} />
      )}
      {isNewYear(new Date()) && (
        <NewYearFireworks
          day={puzzleDay}
          won={isGameWon}
          paused={settings.reduceMotion || paused || isGameLost}
        />
      )}
      {worldCupActive && <FootballPitchBackground isDarkMode={isDarkMode} />}
      {worldCupActive && !settings.reduceMotion && <FootballOverlay />}
      {isVictoryDay && !settings.reduceMotion && (
        <ConfettiCannons fire={confettiFire} />
      )}
      {birthdayActive && !settings.reduceMotion && (
        <ConfettiCannons
          fire={confettiFire}
          colors={BIRTHDAY_COLORS}
          emojis={BIRTHDAY_EMOJIS}
        />
      )}
      {birthdayActive && !settings.reduceMotion && (
        <KickableEmoji
          emoji="🎂"
          testId="birthday-cake"
          startCorner="top-left"
          introVx={30}
          introVy={40}
        />
      )}
      <header className="flex w-full max-w-sm mx-auto items-center">
        <h1 className="text-xl ml-2.5 grow font-bold dark:text-white relative">
          {winterThemeActive && (
            <svg
              aria-hidden="true"
              className="absolute pointer-events-none"
              style={{
                top: '-8px',
                left: '-3px',
                width: '21px',
                height: '21px',
              }}
              viewBox="0 0 24 24"
              fill="none"
            >
              {/* Santa hat */}
              <path
                d="M4,18 Q2,18 2,16 L6,8 Q12,4 18,10 L16,16 Q16,18 14,18 Z"
                fill="#e53935"
              />
              <ellipse cx="18" cy="8" rx="3" ry="3" fill="white" />
              <path
                d="M2,16 Q2,19 5,19 L13,19 Q16,19 16,16"
                stroke="white"
                strokeWidth="3"
                fill="none"
                strokeLinecap="round"
              />
            </svg>
          )}
          {GAME_TITLE}
        </h1>
        {[
          {
            label: 'Predloži novu riječ',
            Icon: PlusCircleIcon,
            open: setIsSuggestWordModalOpen,
          },
          {
            label: 'Kako igrati?',
            Icon: InformationCircleIcon,
            open: setIsInfoModalOpen,
          },
          {
            label: STATISTICS_TITLE,
            Icon: ChartBarIcon,
            open: () => openStats(),
          },
          {
            label: SETTINGS_TITLE,
            Icon: CogIcon,
            open: setIsSettingsModalOpen,
          },
        ].map(({ label, Icon, open }) => (
          <button
            key={label}
            type="button"
            className="flex items-center justify-center w-[44px] h-[44px] shrink-0 rounded dark:text-white hover:bg-gray-100 dark:hover:bg-slate-700"
            aria-label={label}
            aria-haspopup="dialog"
            onClick={() => open(true)}
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
          </button>
        ))}
      </header>
      {temporary && (
        <p
          role="status"
          className="mx-auto max-w-sm rounded-lg border border-slate-300 bg-slate-100 px-3 py-2 text-center text-sm text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
        >
          Možeš igrati, ali se dio podataka možda neće sačuvati na ovom uređaju.
        </p>
      )}
      <div className="game-play">
        <Grid guesses={guesses} currentGuess={currentGuess} />
        <div className="game-controls">
          {(isGameWon || isGameLost) && todayMeaning ? (
            <WordMeaning
              word={solution}
              entry={todayMeaning}
              favorites={favorites}
            />
          ) : (
            <Keyboard
              onChar={onChar}
              onDelete={onDelete}
              onEnter={onEnter}
              guesses={guesses}
              disabled={anyModalOpen || isConsentPending}
              showSnow={winterThemeActive && !settings.reduceMotion}
              isDarkMode={isDarkMode}
            />
          )}
          <div className="mt-[4px] flex justify-center gap-2">
            {(isGameWon || isGameLost) && (
              <button
                type="button"
                aria-haspopup="dialog"
                className="flex min-h-[40px] items-center gap-1 px-3 rounded-lg text-sm font-medium text-blue-800 bg-blue-100 hover:bg-blue-200 dark:bg-blue-900 dark:text-blue-100"
                onClick={() => openStats(true)}
              >
                <BookOpenIcon aria-hidden="true" className="w-5 h-5" /> Moj
                rječnik
              </button>
            )}
            <button
              type="button"
              className="flex min-h-[40px] items-center px-4 rounded-lg text-sm font-medium text-indigo-800 bg-indigo-100 hover:bg-indigo-200 select-none"
              onClick={() => setIsAboutModalOpen(true)}
            >
              {ABOUT_GAME_MESSAGE}
            </button>
          </div>
        </div>
      </div>
      <InfoModal
        isOpen={isInfoModalOpen}
        handleClose={() => setIsInfoModalOpen(false)}
      />
      <StatsModal
        isOpen={isStatsModalOpen}
        dictionaryOpen={dictionaryOpen}
        setDictionaryOpen={setDictionaryOpen}
        favorites={favorites}
        handleClose={() => setIsStatsModalOpen(false)}
        guesses={guesses}
        gameStats={stats}
        isGameLost={isGameLost}
        isGameWon={isGameWon}
        todaySolveTimeMs={todaySolveTimeMs}
        isTimeTrackingEnabled={isTimeTrackingEnabled}
        community={community}
      />
      <SuggestWordModal
        isOpen={isSuggestWordModalOpen}
        handleClose={() => setIsSuggestWordModalOpen(false)}
      />
      <AboutModal
        isOpen={isAboutModalOpen}
        handleClose={() => setIsAboutModalOpen(false)}
      />
      <PravopisLinkModal
        isOpen={isPravopisLinkModalOpen}
        handleClose={() => setIsPravopisLinkModalOpen(false)}
      />
      <WomensDayModal
        isOpen={isWomensDayModalOpen}
        handleClose={() => setIsWomensDayModalOpen(false)}
      />
      <WordlistUpdateModal
        isOpen={isWordlistUpdateModalOpen}
        handleClose={() => setIsWordlistUpdateModalOpen(false)}
      />
      <TimeTrackingConsentModal
        isOpen={isConsentModalVisible}
        handleEnable={handleEnableTimeTracking}
        handleDisable={handleDisableTimeTracking}
      />
      <SettingsModal
        isOpen={isSettingsModalOpen}
        handleClose={() => setIsSettingsModalOpen(false)}
        isDarkMode={isDarkMode}
        handleDarkMode={handleDarkMode}
        isTimeTrackingEnabled={isTimeTrackingEnabled}
        timingDeferred={timingDeferred}
        handleTimeTracking={handleTimeTracking}
        accessibility={settings}
        onAccessibilityChange={update}
        handleRefresh={() => window.location.reload()}
      />
      <Alert message={warning?.message ?? ''} isOpen={warning !== null} />
      <Alert message={CORRECT_WORD_MESSAGE(solution)} isOpen={lossAlertOpen} />
      {winTrophies.length > 0 ? (
        <TrophyToast
          trophies={winTrophies}
          details={successAlert ?? ''}
          isOpen={successAlert !== null && !anyModalOpen}
        />
      ) : (
        <Alert
          message={successAlert ?? ''}
          isOpen={successAlert !== null && !anyModalOpen}
          variant="success"
        />
      )}
    </main>
  )
}

export default App
