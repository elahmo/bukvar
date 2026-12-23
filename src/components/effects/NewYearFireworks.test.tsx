import { act, render, screen } from '@testing-library/react'
import { NewYearFireworks } from './NewYearFireworks'

const props = { day: '2026-12-31', paused: false, won: false }
const tick = (ms: number) =>
  act(() => {
    jest.advanceTimersByTime(ms)
  })
const fireworks = () => screen.queryByTestId('new-year-fireworks')

beforeEach(() => {
  jest.useFakeTimers()
  localStorage.clear()
  window.matchMedia = jest.fn().mockReturnValue({
    matches: false,
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
  })
})

afterEach(() => {
  jest.useRealTimers()
  localStorage.clear()
})

test('welcome waits for play, runs once per local day and leaves occasional bursts', () => {
  const { rerender, unmount } = render(<NewYearFireworks {...props} paused />)
  tick(25000)
  expect(fireworks()).toBeNull()
  rerender(<NewYearFireworks {...props} />)
  tick(700)
  expect(fireworks()).toHaveClass('welcome')
  expect(fireworks()).toHaveAttribute('aria-hidden', 'true')
  expect(fireworks()?.querySelectorAll('svg')).toHaveLength(3)
  tick(3600)
  expect(fireworks()).toBeNull()
  unmount()
  const next = render(<NewYearFireworks {...props} />)
  tick(700)
  expect(fireworks()).toBeNull()
  tick(23300)
  expect(fireworks()?.querySelectorAll('svg')).toHaveLength(1)
  next.rerender(<NewYearFireworks {...props} day="2027-01-01" />)
  tick(700)
  expect(fireworks()).toHaveClass('welcome')
})

test('a new win replaces the welcome show; no replay on reload or modal close', () => {
  const { rerender, unmount } = render(<NewYearFireworks {...props} />)
  tick(800)
  rerender(<NewYearFireworks {...props} won />)
  expect(fireworks()).toHaveClass('finale')
  expect(fireworks()?.querySelectorAll('svg')).toHaveLength(5)
  tick(3600)
  expect(fireworks()).toBeNull()
  rerender(<NewYearFireworks {...props} won paused />)
  rerender(<NewYearFireworks {...props} won />)
  expect(fireworks()).toBeNull()
  unmount()
  render(<NewYearFireworks {...props} won />)
  tick(1000)
  expect(fireworks()).toBeNull()
  expect(jest.getTimerCount()).toBe(0)
})

test('system reduced motion suppresses all fireworks and timers', () => {
  window.matchMedia = jest
    .fn()
    .mockReturnValue({
      matches: true,
      addListener: jest.fn(),
      removeListener: jest.fn(),
    })
  const { rerender } = render(<NewYearFireworks {...props} />)
  tick(700)
  expect(fireworks()).toBeNull()
  rerender(<NewYearFireworks {...props} won />)
  expect(fireworks()).toBeNull()
  expect(jest.getTimerCount()).toBe(0)
})

test('pausing immediately stops the active show and clears all timers', () => {
  const { rerender } = render(<NewYearFireworks {...props} />)
  tick(700)
  expect(fireworks()).not.toBeNull()
  rerender(<NewYearFireworks {...props} paused />)
  expect(fireworks()).toBeNull()
  expect(jest.getTimerCount()).toBe(0)
})
