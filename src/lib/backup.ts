import type { GameStats, TimeTrackingPreference } from './localStorage'
import { localDay } from './puzzleDate'
import { defaultStats } from './stats'
import { storage } from './storage'
import type { Accessibility } from './useAccessibility'
import { isWordInWordList, puzzleDay, solution } from './words'

export const previousBackupKey = 'bukvar:previousBackup'
export const maxBackupBytes = 1024 * 1024

// Deliberately not a dump of localStorage. Other apps can share this origin.
// A puzzle day and submitted guesses are enough to rebuild a board. Never
// include the solution or the timer's copy of it in an unfinished game's file.
export type Backup = {
  app: 'Bukvar'
  version: 1
  createdAt: string
  day: string
  stats: GameStats
  game: { guesses: string[]; elapsedMs: number | null; untimed: boolean }
  favoriteWords: string[]
  trophyShelf: { opened: string[]; favorite?: string }
  theme: 'dark' | 'light' | null
  timing: TimeTrackingPreference
  accessibility: Accessibility
  newsRead: string[]
}

const invalid = 'Ovo nije ispravna sigurnosna kopija Bukvara.'
function check(ok: unknown, message = invalid): asserts ok {
  if (!ok) throw new Error(message)
}
function fields(value: unknown, allowed: string) {
  check(value && typeof value === 'object' && !Array.isArray(value))
  const keys = allowed.split(' ')
  check(Object.keys(value).every((key) => keys.includes(key)))
}
const count = (n: number) => Number.isSafeInteger(n) && n >= 0
const dayValid = (day: string) =>
  typeof day === 'string' &&
  /^20\d\d-\d\d-\d\d$/.test(day) &&
  day >= '2023-12-28' &&
  localDay(new Date(day + 'T12:00:00')) === day
const word = (v: string) =>
  typeof v === 'string' && /^[A-ZČĆĐŠŽǄǇǊ]{5}$/.test(v)
const id = (v: string) => typeof v === 'string' && /^[a-z0-9-]{1,80}$/.test(v)
function list(values: string[], valid: (s: string) => boolean) {
  check(
    Array.isArray(values) &&
      values.every(valid) &&
      new Set(values).size === values.length
  )
}

function validateStats(stats: GameStats, day: string) {
  fields(
    stats,
    'totalGames gamesFailed currentStreak bestStreak successRate winDistribution timedGames totalTimeMs bestTimeMs activity'
  )
  const {
    winDistribution: dist,
    gamesFailed,
    totalGames,
    currentStreak,
    bestStreak,
    successRate,
    timedGames,
    totalTimeMs,
    bestTimeMs,
  } = stats
  check(Array.isArray(dist) && dist.length === 6 && dist.every(count))
  const wins = dist.reduce((n, value) => n + value, 0)
  check(
    [totalGames, gamesFailed, currentStreak, bestStreak].every(count) &&
      wins + gamesFailed === totalGames &&
      currentStreak <= bestStreak &&
      bestStreak <= wins
  )
  check(successRate === Math.round((100 * wins) / Math.max(1, totalGames)))
  if (
    timedGames !== undefined ||
    totalTimeMs !== undefined ||
    bestTimeMs !== undefined
  ) {
    check(
      timedGames !== undefined &&
        totalTimeMs !== undefined &&
        bestTimeMs !== undefined &&
        [timedGames, totalTimeMs, bestTimeMs].every(count)
    )
    check(
      timedGames > 0 &&
        timedGames <= wins &&
        bestTimeMs > 0 &&
        bestTimeMs * timedGames <= totalTimeMs
    )
  }
  if (stats.activity !== undefined) {
    check(
      stats.activity &&
        typeof stats.activity === 'object' &&
        !Array.isArray(stats.activity)
    )
    // Games from before the calendar count in the totals but have no date.
    const remaining = [gamesFailed, ...dist]
    for (const [date, result] of Object.entries(stats.activity)) {
      check(
        dayValid(date) &&
          date <= day &&
          count(result) &&
          result <= 6 &&
          --remaining[result] >= 0
      )
    }
  }
}

export function completed(backup: Backup) {
  return backup.stats.activity?.[backup.day] !== undefined
}

function validate(data: Backup) {
  fields(
    data,
    'app version createdAt day stats game favoriteWords trophyShelf theme timing accessibility newsRead'
  )
  check(data.app === 'Bukvar')
  check(
    data.version === 1,
    'Ova verzija kopije nije podržana. Osvježi Bukvar i pokušaj ponovo.'
  )
  check(
    dayValid(data.day) &&
      typeof data.createdAt === 'string' &&
      /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(data.createdAt) &&
      Number.isFinite(Date.parse(data.createdAt))
  )
  check(
    Math.abs(Date.parse(data.createdAt) - Date.parse(data.day + 'T12:00:00Z')) <
      27 * 3600000
  )
  check(
    data.day <= puzzleDay,
    'Datum kopije je u budućnosti. Provjeri datum na uređaju.'
  )
  validateStats(data.stats, data.day)
  check(data.theme === null || data.theme === 'light' || data.theme === 'dark')
  check(data.timing === 'on' || data.timing === 'off')
  fields(data.accessibility, 'highContrast largeKeys reduceMotion')
  const { highContrast, largeKeys, reduceMotion } = data.accessibility
  check(
    [highContrast, largeKeys, reduceMotion].every((v) => typeof v === 'boolean')
  )
  list(data.favoriteWords, word)
  list(data.newsRead, id)
  fields(data.trophyShelf, 'opened favorite')
  list(data.trophyShelf.opened, id)
  const { favorite } = data.trophyShelf
  check(
    favorite === undefined ||
      (id(favorite) && data.trophyShelf.opened.includes(favorite))
  )
  fields(data.game, 'guesses elapsedMs untimed')
  const { guesses, elapsedMs, untimed } = data.game
  check(Array.isArray(guesses) && guesses.length <= 6 && guesses.every(word))
  check(
    typeof untimed === 'boolean' &&
      (elapsedMs === null ||
        (count(elapsedMs) && data.timing === 'on' && !untimed))
  )
  // Historical guesses may have been retired. Only restore playable rows
  // from today's puzzle, and require the board and calendar to agree.
  if (data.day !== puzzleDay) return data
  check(guesses.every(isWordInWordList))
  const found = guesses.indexOf(solution)
  check(found === -1 || found === guesses.length - 1)
  const result =
    found >= 0 ? guesses.length : guesses.length === 6 ? 0 : undefined
  check(data.stats.activity?.[data.day] === result)
  if (result !== undefined)
    check(
      result === 0
        ? data.stats.currentStreak === 0
        : data.stats.currentStreak > 0
    )
  return data
}

export function parseBackup(text: string): Backup {
  check(text.length <= maxBackupBytes)
  let value
  try {
    value = JSON.parse(text)
  } catch {
    throw new Error(invalid)
  }
  return validate(value)
}

function saved(key: string, fallback: unknown) {
  const raw = storage.getItem(key)
  return raw === null ? fallback : JSON.parse(raw)
}

export function createBackup(): Backup {
  try {
    const board = saved('gameState', null)
    const timer = saved('gameTimer', null)
    const timing = saved('timeTrackingPreference', 'off')
    const guesses = board?.solution === solution ? board.guesses : []
    const untimed = storage.getItem('untimedPuzzleDay') === puzzleDay
    const useTimer = timing === 'on' && !untimed && timer?.solution === solution
    const accessibility = saved('accessibility', {})
    return validate({
      app: 'Bukvar',
      version: 1,
      day: puzzleDay,
      createdAt: new Date().toISOString(),
      stats: saved('gameStats', defaultStats),
      game: {
        guesses,
        elapsedMs: useTimer ? timer.accumulatedMs : null,
        untimed,
      },
      favoriteWords: saved('favoriteWords', []),
      trophyShelf: saved('trophyShelf', { opened: [] }),
      theme: storage.getItem('theme') as Backup['theme'],
      timing,
      accessibility: {
        highContrast: accessibility.highContrast === true,
        largeKeys: accessibility.largeKeys === true,
        reduceMotion: accessibility.reduceMotion === true,
      },
      newsRead: saved('newsRead', []),
    })
  } catch {
    throw new Error(
      'Nije moguće provjeriti podatke na ovom uređaju. Osvježi igru i pokušaj ponovo.'
    )
  }
}

// A restore replaces, never adds, results. Never carry yesterday's board or
// clock into a different puzzle, even if a solution appears again later.
function records(backup: Backup): Record<string, string | null> {
  const today = backup.day === puzzleDay
  const { guesses, elapsedMs, untimed } = backup.game
  return {
    gameStats: JSON.stringify(backup.stats),
    gameState: JSON.stringify({ solution, guesses: today ? guesses : [] }),
    gameTimer:
      today && elapsedMs !== null
        ? JSON.stringify({
            solution,
            accumulatedMs: elapsedMs,
            finished: completed(backup),
          })
        : null,
    untimedPuzzleDay:
      today && (untimed || (guesses.length > 0 && elapsedMs === null))
        ? puzzleDay
        : null,
    timeTrackingPreference: JSON.stringify(backup.timing),
    accessibility: JSON.stringify(backup.accessibility),
    theme: backup.theme,
    favoriteWords: JSON.stringify(backup.favoriteWords),
    trophyShelf: JSON.stringify(backup.trophyShelf),
    newsRead: JSON.stringify(backup.newsRead),
  }
}

export function restoreBackup(incoming: Backup, previewed: Backup) {
  validate(incoming)
  const current = createBackup()
  check(
    localDay(new Date()) === puzzleDay &&
      JSON.stringify({ ...current, createdAt: previewed.createdAt }) ===
        JSON.stringify(previewed),
    'Podaci su se promijenili. Ponovo otvori kopiju i provjeri pregled.'
  )
  check(
    !storage.isTemporary(),
    'Uređaj ne može trajno sačuvati podatke. Provjeri postavke preglednika.'
  )
  // The previous copy is local only. Do not include it in subsequent exports.
  storage.replace({
    ...records(incoming),
    [previousBackupKey]: JSON.stringify(current),
  })
}
