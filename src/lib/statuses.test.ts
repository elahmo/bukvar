import { getGuessStatuses, getStatuses } from './statuses'

jest.mock('./words', () => ({ solution: 'TAČKA' }))

test('exact matches reserve repeated letters before misplaced guesses', () => {
  expect(getGuessStatuses('AABAA')).toEqual([
    'absent',
    'correct',
    'absent',
    'absent',
    'correct',
  ])
})

test('each unmatched occurrence is available once', () => {
  expect(getGuessStatuses('ATAAS')).toEqual([
    'present',
    'present',
    'present',
    'absent',
    'absent',
  ])
})

test('a later misplaced letter does not downgrade a correct key', () => {
  expect(getStatuses(['TAČKA', 'KARTA']).T).toBe('correct')
})
