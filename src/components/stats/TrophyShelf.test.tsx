import { fireEvent, render, screen } from '@testing-library/react'
import type { GameStats } from '../../lib/localStorage'
import { TrophyShelf } from './TrophyShelf'

const empty: GameStats = {
  winDistribution: [0, 0, 0, 0, 0, 0],
  gamesFailed: 0,
  currentStreak: 0,
  bestStreak: 0,
  totalGames: 0,
  successRate: 0,
}
const win: GameStats = {
  ...empty,
  totalGames: 1,
  winDistribution: [0, 0, 1, 0, 0, 0],
  bestStreak: 1,
}
const shelf = (stats: GameStats) => (
  <TrophyShelf stats={stats}>Distribucija pokušaja</TrophyShelf>
)
const click = (name: RegExp) =>
  fireEvent.click(screen.getByRole('button', { name }))

beforeEach(() => localStorage.clear())

test('browse the locked collection without a game or a gift', () => {
  render(shelf(empty))
  expect(screen.queryByText('Otvori poklon')).not.toBeInTheDocument()
  click(/Pogledaj zbirku/)
  expect(screen.queryByText('Distribucija pokušaja')).not.toBeInTheDocument()
  expect(screen.getByText('Iz prve')).toBeInTheDocument()
  expect(
    screen.queryByRole('button', { name: /Istakni/ })
  ).not.toBeInTheDocument()
  click(/Kalendar/)
  expect(screen.getByText('0/100')).toBeInTheDocument()
  click(/Nazad na statistiku/)
  expect(screen.getByText('Distribucija pokušaja')).toBeInTheDocument()
})

test('a gift waits until opened, is shown once, and the favorite survives a reload', () => {
  const first = render(shelf(win))
  expect(screen.getByText('Otvori poklon')).toBeInTheDocument()
  first.unmount()
  const next = render(shelf(win))
  click(/Otvori poklon/)
  expect(screen.getByRole('status')).toHaveTextContent('Prvi pogodak')
  click(/Istakni trofej:.*Prvi pogodak/)
  next.unmount()
  render(shelf(win))
  expect(screen.getByText('Istaknuto: Prvi pogodak')).toBeInTheDocument()
  expect(screen.queryByText('Otvori poklon')).not.toBeInTheDocument()
  click(/Istaknuto: Prvi pogodak/)
  click(/Ukloni istaknuti trofej/)
  expect(
    screen.getByText('Odaberi osvojeni trofej da ga istakneš.')
  ).toBeInTheDocument()
})

test('a single new gift bundles only newly earned badges across categories', () => {
  const { rerender } = render(shelf(win))
  click(/Otvori poklon/)
  click(/Nazad na statistiku/)
  rerender(
    shelf({
      ...win,
      totalGames: 3,
      bestStreak: 3,
      winDistribution: [1, 0, 2, 0, 0, 0],
    })
  )
  click(/Otvori poklon/)
  expect(screen.getByRole('status')).toHaveTextContent(
    'Novi trofeji: Iz prve, Dobar početak'
  )
  expect(screen.queryByText(/Bravo!/)).not.toBeInTheDocument()
  expect(
    screen.getByRole('button', { name: /Novo Iz prve/ })
  ).toBeInTheDocument()
  click(/Upornost/)
  expect(
    screen.getByRole('button', { name: /Novo Dobar početak/ })
  ).toBeInTheDocument()
  expect(screen.getByText('3/7')).toBeInTheDocument()
})
