import { WORD_DEFINITIONS, WordDefinition } from '../constants/wordDefinitions'
import type { GameStats } from './localStorage'
import { localDay } from './puzzleDate'
import { getWordOfDay } from './words'

type Play = { day: string; puzzle: number; attempts: number }
export type DictionaryEntry = {
  word: string // Five game letters, including single-codepoint Ǉ, Ǌ and Ǆ.
  label: string
  meaning?: WordDefinition
  plays: Play[] // Most recent first, including earlier rotations.
  searchText: string
}

// Expand digraphs before removing accents: Ǆ → DŽ → dz.
const fold = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'dj')

// Dated results are the only evidence for past games. For today the actual
// board takes precedence, even if a different tab has recorded an answer.
export function getDictionary(
  activity: GameStats['activity'] = {},
  today: string,
  todayAttempts: number | null
): DictionaryEntry[] {
  const days = Object.keys(activity)
    .filter((day) => day < today)
    .sort()
    .reverse()
  if (todayAttempts !== null) days.unshift(today)
  const entries = new Map<string, DictionaryEntry>()
  for (const day of days) {
    const attempts = day === today ? todayAttempts : activity[day]
    if (
      attempts === null ||
      !Number.isInteger(attempts) ||
      attempts < 0 ||
      attempts > 6
    )
      continue
    const date = new Date(`${day}T12:00:00`)
    if (day < '2023-12-28' || localDay(date) !== day) continue
    const { solution: word, solutionIndex: puzzle } = getWordOfDay(date)
    const play = { day, puzzle, attempts }
    const existing = entries.get(word)
    if (existing) {
      existing.plays.push(play)
      continue
    }
    const meaning = WORD_DEFINITIONS[word.toLowerCase()]
    entries.set(word, {
      word,
      label: word.normalize('NFKC'),
      meaning,
      plays: [play],
      searchText: fold([word, meaning?.def, meaning?.note].join('\n')),
    })
  }
  return Array.from(entries.values())
}

export const dictionaryFilters = ['Sve', 'Omiljene', 'Nepogođene'] as const
export type DictionaryFilter = typeof dictionaryFilters[number]

// Use game letters, not the browser's fallback collation for digraphs.
const alphabet = 'ABCČĆDǄĐEFGHIJKLǇMNǊOPRSŠTUVZŽ'
function compareWords(a: DictionaryEntry, b: DictionaryEntry) {
  for (let i = 0; i < a.word.length; i++) {
    const difference = alphabet.indexOf(a.word[i]) - alphabet.indexOf(b.word[i])
    if (difference) return difference
  }
  return 0
}

export function filterDictionary(
  entries: DictionaryEntry[],
  favorites: ReadonlySet<string>,
  filter: DictionaryFilter,
  query: string,
  alphabetical: boolean
) {
  const term = fold(query.trim())
  const matches = entries.filter((entry) => {
    if (filter === 'Omiljene' && !favorites.has(entry.word)) return false
    if (
      filter === 'Nepogođene' &&
      !entry.plays.some((play) => play.attempts === 0)
    )
      return false
    return entry.searchText.includes(term)
  })
  if (alphabetical) matches.sort(compareWords)
  return matches
}
