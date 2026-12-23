import type { GameStats } from './localStorage'
import { getTrophies, groups } from './trophies'

function trophies(overrides: Partial<GameStats> = {}) {
  return getTrophies({
    winDistribution: [0, 0, 0, 0, 0, 0],
    gamesFailed: 0,
    currentStreak: 0,
    bestStreak: 0,
    totalGames: 0,
    successRate: 0,
    ...overrides,
  })
}

const earned = (stats: Partial<GameStats>) =>
  trophies(stats)
    .filter((t) => t.earned)
    .map((t) => t.id)

test('24 distinct trophies in three equal collections, all locked at the start', () => {
  const all = trophies()
  expect(new Set(all.map((t) => t.id)).size).toBe(24)
  expect(groups).toHaveLength(3)
  for (const group of groups)
    expect(all.filter((t) => t.group === group)).toHaveLength(8)
  expect(all.every((t) => !t.earned && t.progress === 0)).toBe(true)
})

test('legacy totals recover wins, personal best streak, speed and minimum tenure without invented dates', () => {
  const ids = earned({
    totalGames: 500,
    gamesFailed: 250,
    bestStreak: 30,
    bestTimeMs: 29999,
    winDistribution: [1, 3, 10, 100, 100, 36],
  })
  expect(ids).toEqual(
    expect.arrayContaining([
      'first',
      'one',
      'two',
      'six',
      'quick',
      'three-or-less',
      'rainbow',
      'wins50',
      'wins250',
      'streak3',
      'streak7',
      'streak30',
      'games7',
      'games100',
      'games500',
      'days30',
      'days365',
    ])
  )
  for (const id of [
    'days730',
    'streak100',
    'weekend',
    'new-year',
    'comeback',
    'digraph',
    'accents',
  ]) {
    expect(ids).not.toContain(id)
  }
})

test.each([0, 30000, 30001])(
  'a time of %i ms does not earn Munja',
  (bestTimeMs) => {
    expect(earned({ bestTimeMs })).not.toContain('quick')
  }
)

test('a loss counts toward games and tenure but not wins or word-specific awards', () => {
  const ids = earned({
    totalGames: 7,
    gamesFailed: 7,
    activity: { '2026-12-19': 0, '2027-01-01': 0 },
  })
  expect(ids).toEqual(['games7'])
})

test('tenure measures completed games over local calendar days, including DST and gaps', () => {
  const activity = { '2026-03-01': 0, '2026-03-30': 0 }
  expect(trophies({ activity }).find((t) => t.id === 'days30')).toMatchObject({
    progress: 29,
    earned: false,
  })
  expect(earned({ activity: { ...activity, '2026-03-31': 0 } })).toContain(
    'days30'
  )
  expect(earned({ activity: { ...activity, '2028-03-01': 0 } })).toContain(
    'days730'
  )
})

test('date-specific trophies use the actual puzzle for each saved win', () => {
  const ids = earned({
    activity: {
      '2026-12-05': 4,
      '2026-12-19': 2,
      '2026-12-20': 0,
      '2027-01-01': 1,
    },
  })
  expect(ids).toEqual(
    expect.arrayContaining([
      'accents',
      'digraph',
      'weekend',
      'new-year',
      'comeback',
    ])
  )
  expect(
    earned({ activity: { '2026-12-05': 0, '2026-12-20': 0 } })
  ).not.toContain('weekend')
})
