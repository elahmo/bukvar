import { createStorage } from './storage'
import {
  loadGameStateFromLocalStorage,
  loadStatsFromLocalStorage,
  saveGameStateToLocalStorage,
} from './localStorage'

const game = { solution: 'ŠTALA', guesses: ['AROMA', 'VAǇAK'] }
const history = {
  totalGames: 10,
  gamesFailed: 1,
  bestStreak: 6,
  currentStreak: 3,
  successRate: 90,
  winDistribution: [0, 1, 3, 2, 2, 1],
}

afterEach(() => {
  jest.restoreAllMocks()
  localStorage.clear()
})

test('blocked storage keeps data in memory and notifies once', async () => {
  const s = createStorage()
  const notify = jest.fn()
  s.onFailure(notify)
  jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new DOMException('Blocked', 'SecurityError')
  })
  expect(s.getItem('gameState')).toBeNull()
  s.setItem('gameState', 'local')
  expect(s.getItem('gameState')).toBe('local')
  s.removeItem('gameState')
  expect(s.getItem('gameState')).toBeNull()
  await Promise.resolve()
  expect(notify).toHaveBeenCalledTimes(1)
})

test('quota failure leaves old data in place, other keys stay usable', () => {
  const s = createStorage()
  localStorage.setItem('gameStats', 'old')
  jest.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => {
    throw new DOMException('Full', 'QuotaExceededError')
  })
  s.setItem('gameStats', 'new')
  s.setItem('theme', 'dark')
  expect(s.isTemporary()).toBe(true)
  expect(s.getItem('gameStats')).toBe('new')
  expect(localStorage.getItem('gameStats')).toBe('old')
  expect(localStorage.getItem('theme')).toBe('dark')
})

test.each(['{', 'null', '{"guesses":[null],"solution":"ŠTALA"}'])(
  'damaged game %s does not erase existing history',
  (raw) => {
    localStorage.setItem('gameState', raw)
    localStorage.setItem('gameStats', JSON.stringify(history))
    expect(loadGameStateFromLocalStorage()).toBeNull()
    saveGameStateToLocalStorage(game)
    expect(localStorage.getItem('gameState:recovery')).toBe(raw)
    expect(loadStatsFromLocalStorage()).toEqual(history)
    expect(loadGameStateFromLocalStorage()).toEqual(game)
  }
)

test.each(['{', '{"winDistribution":{}}'])(
  'malformed stats %s do not block game recovery',
  (raw) => {
    saveGameStateToLocalStorage(game)
    localStorage.setItem('gameStats', raw)
    expect(loadStatsFromLocalStorage()).toBeNull()
    expect(localStorage.getItem('gameStats:recovery')).toBe(raw)
    expect(loadGameStateFromLocalStorage()).toEqual(game)
  }
)

test('preserve valid streaks and dates if optional fields are damaged', () => {
  localStorage.setItem(
    'gameStats',
    JSON.stringify({
      ...history,
      activity: { '2026-12-05': 3, bad: 1, '2026-12-04': 7 },
      bestTimeMs: 'oops',
    })
  )
  expect(loadStatsFromLocalStorage()).toEqual({
    ...history,
    activity: { '2026-12-05': 3 },
  })
})
