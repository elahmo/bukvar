import {
  createBackup,
  maxBackupBytes,
  parseBackup,
  previousBackupKey,
  restoreBackup,
} from './backup'
import { storage } from './storage'
import { puzzleDay, solution } from './words'
import { loadStats } from './stats'
import { loadGameStateFromLocalStorage } from './localStorage'

const wrong = solution === 'AROMA' ? 'PILOT' : 'AROMA'
const save = (key: string, value: unknown) =>
  localStorage.setItem(key, JSON.stringify(value))
const history = {
  winDistribution: [1, 3, 2, 1, 1, 1],
  gamesFailed: 1,
  totalGames: 10,
  bestStreak: 6,
  currentStreak: 3,
  successRate: 90,
  timedGames: 2,
  bestTimeMs: 30000,
  totalTimeMs: 91000,
  activity: { '2024-01-03': 2, '2024-01-04': 0 },
}
function seed() {
  save('gameStats', history)
  save('gameState', { solution, guesses: [wrong] })
  save('timeTrackingPreference', 'on')
  save('gameTimer', { solution, accumulatedMs: 42600, finished: false })
  save('favoriteWords', ['KǊIGA', 'ǇUBAV', 'ǄEZVA'])
  save('accessibility', {
    largeKeys: true,
    reduceMotion: true,
    highContrast: false,
  })
  save('trophyShelf', { opened: ['first', 'two'], favorite: 'first' })
  save('newsRead', ['novosti-2026', 'moj-rjecnik'])
  localStorage.setItem('theme', 'dark')
}
const exported = () => parseBackup(JSON.stringify(createBackup()))
afterEach(() => {
  jest.restoreAllMocks()
  localStorage.clear()
})

test('a portable file restores aggregate history, dated activity, preferences, clock and collections without copying unrelated keys or an answer', () => {
  seed()
  save('plausible_ignore', true)
  save('gameState:recovery', 'bad')
  save(previousBackupKey, 'other data')
  const data = exported()
  expect(JSON.stringify(data)).not.toMatch(
    /plausible|recovery|solution|other data/
  )
  expect(data.game).toEqual({
    guesses: [wrong],
    elapsedMs: 42600,
    untimed: false,
  })
  localStorage.clear()
  save('otherProject', 123)
  const original = exported()
  restoreBackup(data, original)
  expect(loadStats()).toEqual(history)
  expect(loadGameStateFromLocalStorage()).toEqual({
    solution,
    guesses: [wrong],
  })
  expect(JSON.parse(localStorage.gameTimer)).toEqual({
    solution,
    accumulatedMs: 42600,
    finished: false,
  })
  expect({ ...exported(), createdAt: data.createdAt }).toEqual(data)
  expect(localStorage.otherProject).toBe('123')
  const previous = parseBackup(localStorage.getItem(previousBackupKey)!)
  expect({ ...previous, createdAt: original.createdAt }).toEqual(original)
  restoreBackup(previous, exported())
  expect(loadStats().totalGames).toBe(0)
  expect(localStorage.getItem('gameTimer')).toBeNull()
  expect(localStorage.getItem('theme')).toBeNull()
  expect(parseBackup(localStorage.getItem(previousBackupKey)!).stats).toEqual(
    history
  )
})

test.each([0, 2])(
  'finished result %i remains finished, not counted again',
  (result) => {
    seed()
    save('gameStats', {
      ...history,
      activity: { [puzzleDay]: result },
      currentStreak: result ? 3 : 0,
    })
    const guesses = result ? [wrong, solution] : Array(6).fill(wrong)
    save('gameState', { solution, guesses })
    save('gameTimer', { solution, finished: true, accumulatedMs: 61000 })
    const backup = exported()
    localStorage.clear()
    restoreBackup(backup, exported())
    expect(JSON.parse(localStorage.gameTimer)).toEqual({
      solution,
      finished: true,
      accumulatedMs: 61000,
    })
    expect(loadGameStateFromLocalStorage()?.guesses).toEqual(guesses)
    expect(loadStats().totalGames).toBe(10)
  }
)

test('a different date never resumes a board or timer, and does not invent activity for legacy games', () => {
  seed()
  const older = {
    ...exported(),
    day: '2024-01-06',
    createdAt: '2024-01-06T14:00:00.000Z',
  }
  delete older.stats.activity
  localStorage.setItem('untimedPuzzleDay', puzzleDay)
  restoreBackup(older, exported())
  expect(loadGameStateFromLocalStorage()?.guesses).toEqual([])
  expect(loadStats().activity).toBeUndefined()
  expect(loadStats().totalGames).toBe(10)
  expect(localStorage.getItem('gameTimer')).toBeNull()
  expect(localStorage.getItem('untimedPuzzleDay')).toBeNull()
})

test('preserve timing deferral even before submitting a guess', () => {
  localStorage.setItem('untimedPuzzleDay', puzzleDay)
  save('timeTrackingPreference', 'on')
  const copy = exported()
  localStorage.clear()
  seed()
  restoreBackup(copy, exported())
  expect(localStorage.untimedPuzzleDay).toEqual(puzzleDay)
  expect(localStorage.getItem('gameTimer')).toBeNull()
})

test.each(['null', '[1]', '{', '{}', ' '.repeat(maxBackupBytes + 1)])(
  'invalid input %# is refused',
  (raw) => {
    expect(() => parseBackup(raw)).toThrow()
  }
)

test.each([
  { app: 'Not Bukvar' },
  { version: 2 },
  { theme: 'red' },
  { createdAt: 'not a date' },
  { day: '2099-12-01', createdAt: '2099-12-01T10:00:00.000Z' },
  { stats: { ...history, totalGames: 9 } },
  { stats: { ...history, activity: { '2024-02-31': 2 } } },
  { stats: { ...history, activity: { [puzzleDay]: 2 } } },
  { stats: { ...history, currentStreak: 8 } },
  { stats: { ...history, winDistribution: [9] } },
  { stats: { ...history, bestTimeMs: -1 } },
  { game: { guesses: [solution, wrong], untimed: false, elapsedMs: null } },
  { game: { guesses: ['XXXXX'], untimed: true, elapsedMs: null } },
  { game: { guesses: [wrong], untimed: true, elapsedMs: 1000 } },
  { favoriteWords: ['<svg>'] },
  { newsRead: [1] },
  { accessibility: { largeKeys: 'no' } },
  { trophyShelf: { opened: [], favorite: 'first' } },
  { unrelated: true },
  JSON.parse('{"__proto__":{"extra":true}}'),
])('reject inconsistent or unexpected data %#', (overrides) => {
  seed()
  const before = JSON.stringify(localStorage)
  expect(() =>
    parseBackup(JSON.stringify({ ...createBackup(), ...overrides }))
  ).toThrow()
  expect(JSON.stringify(localStorage)).toEqual(before)
})

test('a stale preview cannot overwrite newer progress', () => {
  const copy = exported()
  seed()
  const current = exported()
  save('favoriteWords', [])
  expect(() => restoreBackup(copy, current)).toThrow(/promijenili/)
  expect(loadStats()).toEqual(history)
})

test('inaccessible or malformed local data is never replaced with an empty backup', () => {
  const copy = exported()
  jest.spyOn(storage, 'isTemporary').mockReturnValue(true)
  expect(() => restoreBackup(copy, copy)).toThrow(/trajno/)
  localStorage.setItem('gameStats', '{')
  expect(() => createBackup()).toThrow(/provjeriti/)
  expect(localStorage.gameStats).toBe('{')
})

test.each(['timeTrackingPreference', previousBackupKey])(
  'quota failure at %s rolls all writes back, including previous recovery copy',
  (key) => {
    const incoming = exported()
    seed()
    localStorage.setItem(previousBackupKey, 'old copy')
    const current = exported()
    const before = { ...localStorage }
    const set = Storage.prototype.setItem
    jest
      .spyOn(Storage.prototype, 'setItem')
      .mockImplementation(function (this: Storage, k, value) {
        if (k === key) throw new DOMException('Full', 'QuotaExceededError')
        set.call(this, k, value)
      })
    expect(() => restoreBackup(incoming, current)).toThrow(/nisu zamijenjeni/)
    expect({ ...localStorage }).toEqual(before)
    expect(storage.isTemporary()).toBe(false)
  }
)
