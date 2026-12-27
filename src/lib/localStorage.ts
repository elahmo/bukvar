import { storage } from './storage'

const gameStateKey = 'gameState'

function loadRecord<T>(key: string, valid: (value: T) => boolean): T | null {
  const raw = storage.getItem(key)
  if (raw === null) return null
  try {
    const value = JSON.parse(raw)
    if (value && typeof value === 'object' && valid(value)) return value
  } catch {
    // Invalid JSON. Keep the original for recovery, not as the active record.
  }
  storage.preserve(key, raw)
  return null
}

type StoredGameState = {
  guesses: string[]
  solution: string
}

export const saveGameStateToLocalStorage = (gameState: StoredGameState) => {
  storage.setItem(gameStateKey, JSON.stringify(gameState))
}

export const loadGameStateFromLocalStorage = () => {
  return loadRecord<StoredGameState>(
    gameStateKey,
    ({ solution, guesses }) =>
      typeof solution === 'string' &&
      Array.isArray(guesses) &&
      guesses.length <= 6 &&
      guesses.every((guess) => typeof guess === 'string' && guess.length === 5)
  )
}

const gameStatKey = 'gameStats'

export type GameStats = {
  winDistribution: number[]
  gamesFailed: number
  currentStreak: number
  bestStreak: number
  totalGames: number
  successRate: number
  bestTimeMs?: number
  totalTimeMs?: number
  timedGames?: number
  // Local YYYY-MM-DD → attempts to solve (1–6), or 0 for a loss.
  activity?: Record<string, number>
}

export const saveStatsToLocalStorage = (gameStats: GameStats) => {
  storage.setItem(gameStatKey, JSON.stringify(gameStats))
}

const count = (n: number) => Number.isSafeInteger(n) && n >= 0

export const loadStatsFromLocalStorage = () => {
  const saved = loadRecord<GameStats>(gameStatKey, (stats) => {
    const { winDistribution } = stats
    return (
      Array.isArray(winDistribution) &&
      winDistribution.length === 6 &&
      winDistribution.every(count) &&
      [
        stats.totalGames,
        stats.gamesFailed,
        stats.currentStreak,
        stats.bestStreak,
      ].every(count) &&
      Number.isFinite(stats.successRate)
    )
  })
  if (!saved) return null

  // A damaged optional field must not reset a player's streak or win history.
  const stats = { ...saved }
  for (const key of ['timedGames', 'bestTimeMs', 'totalTimeMs'] as const) {
    const value = saved[key]
    if (value !== undefined && !count(value)) delete stats[key]
  }
  if (saved.activity !== undefined) {
    const activity = saved.activity
    stats.activity = {}
    if (activity && typeof activity === 'object') {
      for (const [day, result] of Object.entries(activity)) {
        if (
          /^20\d\d-\d\d-\d\d$/.test(day) &&
          Number.isFinite(Date.parse(day)) &&
          count(result) &&
          result <= 6
        ) {
          stats.activity[day] = result
        }
      }
    }
  }
  return stats
}

const timeTrackingPreferenceKey = 'timeTrackingPreference'

export type TimeTrackingPreference = 'on' | 'off'

export const saveTimeTrackingPreferenceToLocalStorage = (
  preference: TimeTrackingPreference
) => {
  storage.setItem(timeTrackingPreferenceKey, JSON.stringify(preference))
}

export const loadTimeTrackingPreferenceFromLocalStorage =
  (): TimeTrackingPreference | null => {
    const raw = storage.getItem(timeTrackingPreferenceKey)
    if (!raw) return null
    try {
      const parsed = JSON.parse(raw) as unknown
      return parsed === 'on' || parsed === 'off' ? parsed : null
    } catch {
      return null
    }
  }
