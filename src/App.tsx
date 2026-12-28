import {
  BookOpenIcon,
  ChartBarIcon,
  CogIcon,
  InformationCircleIcon,
  PlusCircleIcon,
} from '@heroicons/react/outline'
import { FeatureSource, plausible, track } from './lib/analytics'
import { useCallback, useEffect, useRef, useState } from 'react'
import { previousBackupKey } from './lib/backup'
import './App.css'
import { BukvarLogo } from './components/BukvarLogo'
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
import { TimeTrackingConsentModal } from './components/modals/TimeTrackingConsentModal'
import type { NewsTarget } from './constants/announcements'
import { useNews } from './lib/news'
import {
  ABOUT_GAME_MESSAGE,
  CORRECT_WORD_MESSAGE,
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
  resetTimer,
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

type Panel = NewsTarget | 'stats' | 'about' | 'help' | 'onboarding' | 'popup'

function App() {
  // Rehydrate every game hook together, including in other open tabs. The
  // previous-copy record is written last, only once the restore succeeds.
  const [revision, setRevision] = useState(0)
  const restored = useCallback(() => {
    resetTimer()
    setRevision((n) => n + 1)
  }, [])
  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key === previousBackupKey && event.newValue) restored()
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [restored])
  return (
    <Game key={revision} justRestored={revision > 0} onRestore={restored} />
  )
}

function Game({
  justRestored,
  onRestore,
}: {
  justRestored: boolean
  onRestore: () => void
}) {
  const { settings, update } = useAccessibility()
  const prefersDarkMode = window.matchMedia(
    '(prefers-color-scheme: dark)'
  ).matches

  const [currentGuess, setCurrentGuess] = useState('')
  const [isGameWon, setIsGameWon] = useState(false)
  const [savedGame] = useState(loadGameStateFromLocalStorage)
  const news = useNews(puzzleDay)
  const [warning, setWarning] = useState<{ message: string } | null>(null)
  useEffect(() => {
    if (!warning) return
    const id = setTimeout(() => setWarning(null), ALERT_TIME_MS)
    return () => clearTimeout(id)
  }, [warning])
  const favorites = useFavoriteWords()
  const statsTimeout = useRef<number>()
  useEffect(() => () => window.clearTimeout(statsTimeout.current), [])
  const [isGameLost, setIsGameLost] = useState(false)
  const [lossAlertOpen, setLossAlertOpen] = useState(false)
  useEffect(() => {
    if (!isGameLost || (justRestored && savedGame?.guesses.length === 6)) return
    setLossAlertOpen(true)
    // The definition keeps the answer visible. Don't cover the header forever.
    if (!todayMeaning) return
    const id = setTimeout(() => setLossAlertOpen(false), ALERT_TIME_MS)
    return () => clearTimeout(id)
  }, [isGameLost, justRestored, savedGame])
  const [isDarkMode, setIsDarkMode] = useState(() => {
    const saved = storage.getItem('theme')
    return saved ? saved === 'dark' : prefersDarkMode
  })
  const [winTrophies, setWinTrophies] = useState<Trophy[]>([])
  const [successAlert, setSuccessAlert] = useState<string | null>(
    justRestored ? 'Podaci su vraćeni.' : null
  )
  // Incrementing this fires a volley from <ConfettiCannons> (Bosna victory day).
  const [confettiFire, setConfettiFire] = useState(0)
  const [guesses, setGuesses] = useState<string[]>(() => {
    const loaded = savedGame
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
  // Choose one entry screen only, never interrupting a started/restored game.
  const [panel, setPanel] = useState<Panel | null>(() => {
    if (justRestored) return null
    if (isConsentPending && !savedGame && !stats.totalGames) return 'onboarding'
    if (
      news.popup &&
      !isConsentPending &&
      stats.totalGames > 0 &&
      !guesses.length &&
      !timingDeferred &&
      !isTimerStarted() &&
      stats.activity?.[puzzleDay] === undefined
    )
      return 'popup'
    return null
  })
  const onboarding = panel === 'onboarding'
  const { popup, markRead } = news
  const hasNews = !onboarding && news.unread.size > 0
  const popupSeen = useRef(false)
  const [isTabHidden, setIsTabHidden] = useState(document.hidden)
  useEffect(() => {
    // A background tab isn't an impression. Refocusing shouldn't count twice.
    if (panel !== 'popup' || !popup || isTabHidden || popupSeen.current) return
    popupSeen.current = true
    if (news.popupRead) {
      setPanel(null) // Already seen in a different tab while this one was hidden.
      return
    }
    track('newsPopup', { post: popup.id })
    markRead([popup.id])
  }, [panel, popup, markRead, isTabHidden, news.popupRead])
  function navigate(
    next: Exclude<Panel, 'onboarding' | 'popup'>,
    source: FeatureSource = 'header'
  ) {
    // The trophy shelf reports its own open: the news link can land on a wrapped gift.
    if (next !== 'trophies') track('featureOpen', { feature: next, source })
    window.clearTimeout(statsTimeout.current)
    setPanel(next)
  }
  const closePanel = () => setPanel(null)
  const isConsentModalVisible = isConsentPending && !onboarding

  useEffect(
    () => watchPuzzleDate(puzzleDay, () => window.location.reload()),
    []
  )

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDarkMode)
    const theme = document.querySelector<HTMLMetaElement>(
      'meta[name="theme-color"]'
    )
    if (theme) theme.content = isDarkMode ? '#0f172a' : '#ffffff'
  }, [isDarkMode])

  useEffect(() => {
    const handler = () => setIsTabHidden(document.hidden)
    const suspend = () => setIsTabHidden(true)
    document.addEventListener('visibilitychange', handler)
    window.addEventListener('pagehide', suspend)
    window.addEventListener('pageshow', handler)
    return () => {
      document.removeEventListener('visibilitychange', handler)
      window.removeEventListener('pagehide', suspend)
      window.removeEventListener('pageshow', handler)
    }
  }, [])

  // Load community stats once on mount (best-effort; stays null on failure).
  useEffect(() => {
    let active = true
    fetchCommunityStats().then((c) => {
      if (active && c !== null) setCommunity(c)
    })
    return () => {
      active = false
    }
  }, [])

  const anyModalOpen = panel !== null || isConsentPending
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
    // A reload mid-tutorial is still a first visit, not a legacy consent prompt.
    if (!onboarding) saveGameStateToLocalStorage({ guesses, solution })
  }, [guesses, onboarding])

  // Fire the end-of-game celebration exactly once. The effect also depends on
  // todaySolveTimeMs (for the time suffix), which can now change after the
  // game ends — toggling time tracking in Settings — and must not replay the
  // alert or reopen the stats modal.
  const gameEndAlertFiredRef = useRef(
    justRestored && (guesses.includes(solution) || guesses.length === 6)
  )

  useEffect(() => {
    // A restored result must also wait for legacy timing consent.
    if (isConsentPending || gameEndAlertFiredRef.current) {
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
        () => setPanel((current) => current ?? 'stats'),
        ALERT_TIME_MS + (todayMeaning ? 1500 : 0)
      )
    }
  }, [
    isConsentPending,
    isGameWon,
    isGameLost,
    todaySolveTimeMs,
    celebrationActive,
    community,
    winTrophies,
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
        <BukvarLogo winter={winterThemeActive} />
        {[
          {
            label: 'Predloži novu riječ',
            Icon: PlusCircleIcon,
            open: () => navigate('suggest'),
          },
          {
            label: 'Kako igrati?',
            Icon: InformationCircleIcon,
            open: () => navigate('help'),
          },
          {
            label: STATISTICS_TITLE,
            Icon: ChartBarIcon,
            open: () => navigate('stats'),
          },
          {
            label: SETTINGS_TITLE,
            Icon: CogIcon,
            open: () => navigate('settings'),
          },
        ].map(({ label, Icon, open }) => (
          <button
            key={label}
            type="button"
            className="relative flex items-center justify-center w-[44px] h-[44px] shrink-0 rounded dark:text-white hover:bg-gray-100 dark:hover:bg-slate-700"
            aria-label={label}
            aria-haspopup="dialog"
            onClick={open}
            aria-describedby={
              Icon === InformationCircleIcon && hasNews
                ? 'news-unread'
                : undefined
            }
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
            {Icon === InformationCircleIcon && hasNews && (
              <>
                <span className="news-dot" />
                <span className="sr-only" id="news-unread">
                  Ima nepročitanih novosti.
                </span>
              </>
            )}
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
              disabled={anyModalOpen}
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
                onClick={() => navigate('dictionary', 'board')}
              >
                <BookOpenIcon aria-hidden="true" className="w-5 h-5" /> Moj
                rječnik
              </button>
            )}
            <button
              type="button"
              className="flex min-h-[40px] items-center px-4 rounded-lg text-sm font-medium text-indigo-800 bg-indigo-100 hover:bg-indigo-200 select-none"
              onClick={() => navigate('about', 'board')}
            >
              {ABOUT_GAME_MESSAGE}
            </button>
          </div>
        </div>
      </div>
      {(panel === 'help' || panel === 'onboarding' || panel === 'popup') && (
        <InfoModal
          initial={panel}
          news={news}
          handleClose={closePanel}
          navigate={(target) =>
            navigate(target, target === 'about' ? 'help' : 'news')
          }
          onFinish={(timed) => {
            handleTimeTracking(timed)
            // Pre-existing releases are available in the archive, not new to this player.
            markRead(Array.from(news.unread))
            closePanel()
          }}
        />
      )}
      <StatsModal
        isOpen={
          panel === 'stats' ||
          panel === 'dictionary' ||
          panel === 'calendar' ||
          panel === 'trophies'
        }
        dictionaryOpen={panel === 'dictionary'}
        setDictionaryOpen={(show) =>
          show ? navigate('dictionary', 'stats') : setPanel('stats')
        }
        destination={
          panel === 'calendar' || panel === 'trophies' ? panel : undefined
        }
        favorites={favorites}
        handleClose={closePanel}
        guesses={guesses}
        gameStats={stats}
        isGameLost={isGameLost}
        isGameWon={isGameWon}
        todaySolveTimeMs={todaySolveTimeMs}
        isTimeTrackingEnabled={isTimeTrackingEnabled}
        community={community}
      />
      <SuggestWordModal isOpen={panel === 'suggest'} handleClose={closePanel} />
      <AboutModal isOpen={panel === 'about'} handleClose={closePanel} />
      <TimeTrackingConsentModal
        isOpen={isConsentModalVisible}
        handleEnable={handleEnableTimeTracking}
        handleDisable={handleDisableTimeTracking}
      />
      <SettingsModal
        isOpen={panel === 'settings'}
        handleClose={closePanel}
        isDarkMode={isDarkMode}
        handleDarkMode={handleDarkMode}
        isTimeTrackingEnabled={isTimeTrackingEnabled}
        timingDeferred={timingDeferred}
        handleTimeTracking={handleTimeTracking}
        accessibility={settings}
        onAccessibilityChange={update}
        handleRefresh={() => window.location.reload()}
        onRestore={onRestore}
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
