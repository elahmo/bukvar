import { fireEvent, render, screen } from '@testing-library/react'
import { getDictionary } from '../../lib/dictionary'
import { useFavoriteWords } from '../../lib/useFavoriteWords'
import { Dictionary } from './Dictionary'

const entries = getDictionary(
  { '2026-07-31': 4, '2026-11-05': 0, '2026-12-05': 2 },
  '2026-12-06',
  null
)
const onBack = jest.fn()
function Example() {
  const favorites = useFavoriteWords()
  return <Dictionary entries={entries} favorites={favorites} onBack={onBack} />
}
const click = (name: string | RegExp) =>
  fireEvent.click(screen.getByRole('button', { name }))
const search = (value: string) =>
  fireEvent.change(screen.getByRole('textbox'), { target: { value } })

afterEach(() => localStorage.clear())

test('recall never repeats immediately, details keep five tiles, tags and the original game', () => {
  render(<Example />)
  const before = screen
    .getByRole('button', { name: /Otvori riječ/ })
    .getAttribute('aria-label')!
  click('Druga riječ')
  expect(screen.queryByRole('button', { name: before })).not.toBeInTheDocument()
  search('kahve')
  click(/^DŽEZVA/)
  expect(screen.getByRole('img', { name: 'DŽEZVA' }).children).toHaveLength(5)
  expect(screen.getByText('turcizam')).toBeInTheDocument()
  expect(screen.getByText('#946')).toBeInTheDocument()
  expect(screen.getByText('31. juli 2026.')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Sljedeća' })).toBeNull()
  click('Nazad na spisak')
  expect(screen.getByRole('textbox')).toHaveValue('kahve')
  expect(screen.getByRole('button', { name: /^DŽEZVA/ })).toHaveFocus()
  click('Nazad na statistiku')
  expect(onBack).toHaveBeenCalled()
})

test('losses, filters, empty results and next/previous navigation follow the current list', () => {
  render(<Example />)
  click('Nepogođene 1')
  expect(screen.queryByRole('button', { name: /^ŠTALA/ })).toBeNull()
  click(/^LJUBAV/)
  expect(screen.getByText('Rezultat').nextElementSibling).toHaveTextContent(
    'Bez pogotka'
  )
  click('Nazad na spisak')
  search('kahve')
  expect(screen.getByText('Nema rezultata')).toBeVisible()
  click('Prikaži sve riječi')
  click('Najnovije')
  click(/^DŽEZVA/)
  click('Sljedeća')
  expect(screen.getByRole('img', { name: 'LJUBAV' })).toBeVisible()
  click('Prethodna')
  expect(screen.getByRole('img', { name: 'DŽEZVA' })).toBeVisible()
})

test('saved favorites survive a reload, can be removed and leave other data alone', () => {
  localStorage.gameStats = 'unrelated stats'
  localStorage.favoriteWords = '{'
  const view = render(<Example />)
  search('dzezva')
  click('Dodaj u omiljene: DŽEZVA')
  expect(localStorage.getItem('favoriteWords:recovery')).toBe('{')
  expect(JSON.parse(localStorage.favoriteWords)).toEqual(['ǄEZVA'])
  view.unmount()
  render(<Example />)
  click('Omiljene 1')
  click(/^DŽEZVA/)
  click('Ukloni iz omiljenih: DŽEZVA')
  click('Nazad na spisak')
  expect(screen.getByText('Još nema omiljenih riječi')).toBeVisible()
  expect(localStorage.gameStats).toBe('unrelated stats')
  expect(JSON.parse(localStorage.favoriteWords)).toEqual([])
})
