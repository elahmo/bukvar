import { isNewYear, isWinterThemeActive } from './winter'

test.each([
  [new Date(2026, 11, 30, 23, 59), false],
  [new Date(2026, 11, 31), true],
  [new Date(2027, 0, 1, 23, 59), true],
  [new Date(2027, 0, 2), false],
  [new Date(2027, 11, 31), true],
])('New Year fireworks on %s are active: %s', (date, expected) => {
  expect(isNewYear(date)).toBe(expected)
  if (expected) expect(isWinterThemeActive(date)).toBe(true)
})

test.each([
  [new Date(2026, 10, 30, 23, 59), false],
  [new Date(2026, 11, 1), true],
  [new Date(2026, 11, 31, 23, 59), true],
  [new Date(2027, 0, 1), true],
  [new Date(2027, 0, 10, 23, 59), true],
  [new Date(2027, 0, 11), false],
  [new Date(2027, 11, 1), true],
])('winter theme on %s is %s', (date, expected) => {
  expect(isWinterThemeActive(date)).toBe(expected)
})
