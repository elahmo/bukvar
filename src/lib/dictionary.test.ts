import { filterDictionary, getDictionary } from './dictionary'

const today = '2026-12-06'
const history = {
  '2026-07-31': 4, // DŽEZVA
  '2026-07-23': 1, // KNJIGA
  '2026-11-05': 0, // LJUBAV
  '2026-11-08': 5, // LEĐEN
  '2026-12-05': 2, // ŠTALA
}
const words = getDictionary(history, today, null)

test('no dated results means no dictionary, even with an unfinished board or an out-of-sync calendar', () => {
  expect(getDictionary(undefined, today, null)).toEqual([])
  expect(
    getDictionary(
      {
        [today]: 3,
        '2026-12-07': 0,
        '2026-02-31': 4,
        '2026-07-31': 7,
        '2026-07-30': -1,
        '2026-08-03': 1.5,
        '2023-12-27': 1,
      },
      today,
      null
    )
  ).toEqual([])
})

test.each([0, 1, 6])(
  'only a finished board adds today, including after reload (%i)',
  (attempts) => {
    const results = getDictionary({ ...history, [today]: 2 }, today, attempts)
    expect(results).toHaveLength(6)
    expect(results[0]).toMatchObject({
      label: 'MELEM',
      plays: [{ day: today, puzzle: 1074, attempts }],
      meaning: { note: 'turcizam' },
    })
    expect(getDictionary(undefined, today, attempts)).toEqual([results[0]])
  }
)

test('historical special dates and retired results use the original puzzle, even without a definition', () => {
  const entries = getDictionary(
    { '2026-10-30': 0, '2026-11-25': 2 },
    today,
    null
  )
  expect(entries.map((e) => e.label)).toEqual(['PONOS', 'ULOŽA'])
  expect(entries[1].plays[0]).toEqual({
    day: '2026-10-30',
    puzzle: 1037,
    attempts: 0,
  })
})

test('a word encountered twice keeps both results without inflating the collection', () => {
  const entries = getDictionary(
    { '2025-09-29': 0, '2026-12-23': 3 },
    '2026-12-24',
    null
  )
  expect(entries).toHaveLength(1)
  expect(entries[0]).toMatchObject({
    word: 'PATKA',
    plays: [
      { day: '2026-12-23', attempts: 3 },
      { day: '2025-09-29', attempts: 0 },
    ],
  })
  expect(filterDictionary(entries, new Set(), 'Nepogođene', '', false)).toEqual(
    entries
  )
})

test.each([
  [' dzezva ', 'DŽEZVA'],
  ['ǆezva', 'DŽEZVA'],
  ['džezva', 'DŽEZVA'],
  ['kahve', 'DŽEZVA'],
  ['LJUBAV', 'LJUBAV'],
  ['ljubav', 'LJUBAV'],
  ['KNJIGA', 'KNJIGA'],
  ['ledjen', 'LEĐEN'],
  ['stala', 'ŠTALA'],
  ['germanizam', 'ŠTALA'],
])('finds %s without splitting digraphs', (query, expected) => {
  const matches = filterDictionary(words, new Set(), 'Sve', query, false)
  expect(matches.map((w) => w.label)).toEqual([expected])
  expect(matches[0].word).toHaveLength(5)
})

test('alphabetical order treats Bosnian digraphs and accented letters as distinct letters', () => {
  const sample = [
    'ǇUBAV',
    'LUTKA',
    'ČELIK',
    'ĆUMUR',
    'CRVEN',
    'ǄEZVA',
    'DUŠEK',
    'ĐUBRE',
  ].map((word) => ({ ...words[0], word }))
  expect(
    filterDictionary(sample, new Set(), 'Sve', '', true).map(
      (entry) => entry.word
    )
  ).toEqual([
    'CRVEN',
    'ČELIK',
    'ĆUMUR',
    'DUŠEK',
    'ǄEZVA',
    'ĐUBRE',
    'LUTKA',
    'ǇUBAV',
  ])
})

test('search is limited to the active filter and sorting never changes the source', () => {
  const favorites = new Set(['ǇUBAV', 'ǄEZVA', 'MELEM'])
  expect(
    filterDictionary(words, favorites, 'Omiljene', '', true).map((w) => w.label)
  ).toEqual(['DŽEZVA', 'LJUBAV'])
  expect(
    filterDictionary(words, favorites, 'Omiljene', 'melem', false)
  ).toEqual([])
  expect(
    filterDictionary(words, favorites, 'Nepogođene', 'kahve', false)
  ).toEqual([])
  expect(
    filterDictionary(words, favorites, 'Nepogođene', '', false).map(
      (w) => w.label
    )
  ).toEqual(['LJUBAV'])
  expect(words.map((w) => w.label)).toEqual([
    'ŠTALA',
    'LEĐEN',
    'LJUBAV',
    'DŽEZVA',
    'KNJIGA',
  ])
})
