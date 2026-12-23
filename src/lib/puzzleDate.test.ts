import { localDay, watchPuzzleDate } from './puzzleDate'

beforeEach(() => {
  jest.useFakeTimers().setSystemTime(new Date(2026, 11, 31, 23, 59, 59))
})
afterEach(() => {
  jest.useRealTimers()
})

test('each open tab independently rolls over at local midnight, only once', () => {
  const a = jest.fn()
  const b = jest.fn()
  const day = localDay(new Date())
  const cleanupA = watchPuzzleDate(day, a)
  const cleanupB = watchPuzzleDate(day, b)
  jest.advanceTimersByTime(999)
  expect(a).not.toHaveBeenCalled()
  jest.advanceTimersByTime(1)
  expect(localDay(new Date())).toBe('2027-01-01')
  window.dispatchEvent(new Event('focus'))
  expect(a).toHaveBeenCalledTimes(1)
  expect(b).toHaveBeenCalledTimes(1)
  cleanupA()
  cleanupB()
})

test.each(['visibilitychange', 'pageshow', 'focus'])(
  'a suspended tab catches up on %s',
  (event) => {
    const reload = jest.fn()
    const cleanup = watchPuzzleDate(localDay(new Date()), reload)
    const target = event === 'visibilitychange' ? document : window
    target.dispatchEvent(new Event(event))
    expect(reload).not.toHaveBeenCalled()
    jest.setSystemTime(new Date(2027, 0, 2, 8))
    target.dispatchEvent(new Event(event))
    expect(reload).toHaveBeenCalledTimes(1)
    cleanup()
  }
)

test('unmount removes timers and wake listeners', () => {
  const reload = jest.fn()
  const cleanup = watchPuzzleDate(localDay(new Date()), reload)
  cleanup()
  jest.advanceTimersByTime(61000)
  window.dispatchEvent(new Event('pageshow'))
  expect(reload).not.toHaveBeenCalled()
})
