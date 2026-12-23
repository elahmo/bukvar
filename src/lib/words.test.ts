import { WORDS } from '../constants/wordlist'
import { WORD_DEFINITIONS } from '../constants/wordDefinitions'
import { getWordOfDay, isWordInWordList } from './words'

test('relaunch preserves the previous day and starts with the first curated word', () => {
  expect(getWordOfDay(new Date(2026, 5, 28))).toMatchObject({
    solutionIndex: 913,
    solution: 'PUMPA',
  })
  expect(getWordOfDay(new Date(2026, 5, 29))).toMatchObject({
    solutionIndex: 914,
    solution: WORDS[0].toUpperCase(),
  })
})

test('a special day does not skip a regular puzzle', () => {
  const puzzle = (day: number) => getWordOfDay(new Date(2026, 10, day)).solution
  expect(puzzle(24)).toBe(WORDS[148].toUpperCase())
  expect(puzzle(25)).toBe('PONOS')
  expect(puzzle(26)).toBe(WORDS[149].toUpperCase())
})

test('day numbers and next local midnight survive daylight saving transitions', () => {
  for (const date of [new Date(2027, 2, 28, 12), new Date(2027, 9, 31, 12)]) {
    const puzzle = getWordOfDay(date)
    const next = new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate() + 1
    )
    expect(puzzle.tomorrow).toBe(next.getTime())
    expect(getWordOfDay(next).solutionIndex).toBe(puzzle.solutionIndex + 1)
  }
})

test('daily solutions are unique and playable in five Bosnian tiles', () => {
  expect(new Set(WORDS).size).toBe(WORDS.length)
  expect(
    WORDS.filter(
      (word) =>
        !/^[abcčćdǆđefghijklǉmnǌoprsštuvzž]{5}$/.test(word) ||
        !isWordInWordList(word.toUpperCase())
    )
  ).toEqual([])
})

test('every curated solution has a definition', () => {
  const missing = WORDS.filter((word) => !WORD_DEFINITIONS[word]?.def.trim())
  expect(missing).toEqual([])
})

test('retired words are not guesses or future solutions', () => {
  for (const word of ['uloža', 'govno', 'droǉa']) {
    expect(isWordInWordList(word.toUpperCase())).toBe(false)
    expect(WORDS).not.toContain(word)
  }
})

test('removing the December 28 slot advances only the remaining schedule', () => {
  expect(getWordOfDay(new Date(2026, 9, 30)).solution).toBe('ULOŽA')
  expect(WORDS[123]).toBe('radǌa')
  expect(getWordOfDay(new Date(2026, 11, 27)).solution).toBe('ŠEĆER')
  expect(getWordOfDay(new Date(2026, 11, 28)).solution).toBe('ŠIBER')
  expect(getWordOfDay(new Date(2026, 11, 29)).solution).toBe('TENOR')
  expect(getWordOfDay(new Date(2027, 11, 19)).solution).toBe('ČITAČ')
})
