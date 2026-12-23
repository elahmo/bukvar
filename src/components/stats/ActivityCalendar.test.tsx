import { fireEvent, render, screen } from '@testing-library/react'
import { ActivityCalendar } from './ActivityCalendar'

beforeEach(() => {
  jest.useFakeTimers().setSystemTime(new Date(2024, 2, 1, 0, 30))
})
afterEach(() => {
  jest.useRealTimers()
})

test('legacy totals do not invent history or count blanks as losses', () => {
  render(<ActivityCalendar />)
  expect(screen.getByText('Porazi: 0')).toBeInTheDocument()
  expect(
    screen.getByLabelText('1. mart 2024. — Bez rezultata')
  ).toHaveAttribute('aria-current', 'date')
  expect(screen.getByLabelText('Prethodni mjesec')).toBeDisabled()
  expect(screen.getByLabelText('Sljedeći mjesec')).toBeDisabled()
})

test('months start on the right weekday and show only their own results', () => {
  render(<ActivityCalendar activity={{ '2024-02-29': 0, '2024-03-01': 6 }} />)
  expect(screen.getByText('Pobjede: 1')).toBeInTheDocument()
  expect(screen.getByLabelText('1. mart 2024. — Pobjeda (6/6)')).toHaveStyle(
    'grid-column-start: 5'
  )
  fireEvent.click(screen.getByLabelText('Prethodni mjesec'))
  expect(screen.getByLabelText('29. februar 2024. — Poraz')).toBeInTheDocument()
  expect(screen.getByText('Pobjede: 0')).toBeInTheDocument()
  expect(screen.getByText('Porazi: 1')).toBeInTheDocument()
  expect(screen.getByLabelText('Prethodni mjesec')).toBeDisabled()
  fireEvent.click(screen.getByLabelText('Sljedeći mjesec'))
  expect(screen.getByText('Mart 2024.')).toBeInTheDocument()
})
