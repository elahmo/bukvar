import { act, fireEvent, render, screen, within } from '@testing-library/react'
import App from './App'
import { puzzleDay, solution } from './lib/words'
import { __resetForTests } from './lib/timer'
import { getTrophies } from './lib/trophies'
import { createBackup, previousBackupKey, restoreBackup } from './lib/backup'

jest.mock('./lib/community', () => ({
  ...jest.requireActual('./lib/community'),
  fetchCommunityStats: async () => null,
}))
jest.mock('./components/effects/SnowfallOverlay', () => ({
  SnowfallOverlay: () => <div data-testid="snow" />,
}))
jest.mock('./lib/winter', () => ({
  isWinterThemeActive: () => true,
  isNewYear: () => false,
}))

const seed = (guesses: string[] = []) => {
  localStorage.setItem('gameState', JSON.stringify({ solution, guesses }))
  localStorage.setItem('timeTrackingPreference', '"on"')
}
const advance = (ms: number) =>
  act(() => {
    jest.advanceTimersByTime(ms)
  })
const key = (key: string) => fireEvent.keyDown(window, { key })
const submit = (word: string) => {
  for (const letter of word) key(letter)
  key('Enter')
}
const settings = () =>
  fireEvent.click(screen.getByRole('button', { name: 'Postavke' }))
const toggle = (name = 'Mjerenje vremena') =>
  fireEvent.click(screen.getByRole('switch', { name }))
const wrong = solution === 'AROMA' ? 'PILOT' : 'AROMA'

beforeEach(() => {
  jest.useFakeTimers()
  window.matchMedia = jest.fn().mockReturnValue({
    matches: false,
    addListener: jest.fn(),
    removeListener: jest.fn(),
  })
  seed()
})
afterEach(() => {
  __resetForTests()
  localStorage.clear()
  jest.useRealTimers()
})

test('a restore in another tab stops a running clock and reloads a finished board without a second celebration', () => {
  const backup = createBackup()
  render(<App />)
  key('a')
  advance(3000)
  restoreBackup(
    {
      ...backup,
      theme: 'dark',
      game: { guesses: [solution], elapsedMs: 39000, untimed: false },
      stats: {
        ...backup.stats,
        currentStreak: 1,
        bestStreak: 1,
        totalGames: 1,
        successRate: 100,
        winDistribution: [1, 0, 0, 0, 0, 0],
        activity: { [puzzleDay]: 1 },
      },
    },
    createBackup()
  )
  fireEvent(
    window,
    new StorageEvent('storage', {
      key: previousBackupKey,
      newValue: localStorage.getItem(previousBackupKey),
    })
  )
  expect(screen.getByText('Podaci su vraćeni.')).toBeInTheDocument()
  expect(document.documentElement).toHaveClass('dark')
  advance(6000)
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(JSON.parse(localStorage.gameTimer)).toMatchObject({
    finished: true,
    accumulatedMs: 39000,
  })
  expect(JSON.parse(localStorage.gameState).guesses).toEqual([solution])
  expect(JSON.parse(localStorage.gameStats).totalGames).toBe(1)
})

test('interrupting timing cannot create a record or speed trophy after reloading', () => {
  const game = render(<App />)
  key('a')
  advance(35000)
  key('Backspace')
  settings()
  toggle()
  toggle()
  expect(screen.getByText(/od sljedeće igre/)).toBeInTheDocument()
  game.unmount()
  render(<App />)
  submit(solution)
  expect(localStorage.getItem('gameTimer')).toBeNull()
  const stats = JSON.parse(localStorage.gameStats)
  expect(stats).toMatchObject({ totalGames: 1, currentStreak: 1 })
  expect(stats.bestTimeMs).toBeUndefined()
  expect(getTrophies(stats).find((t) => t.id === 'quick')?.earned).toBe(false)
})

test('starting untimed and enabling after a letter waits until the next puzzle', () => {
  localStorage.setItem('timeTrackingPreference', '"off"')
  const game = render(<App />)
  key('a')
  settings()
  toggle()
  expect(localStorage.untimedPuzzleDay).toBe(puzzleDay)
  game.unmount()
  localStorage.setItem('untimedPuzzleDay', '2020-01-01')
  render(<App />)
  key('a')
  expect(localStorage.getItem('gameTimer')).not.toBeNull()
})

test('a restored game with no timer never starts a partial time', () => {
  seed([wrong])
  render(<App />)
  key('a')
  expect(localStorage.getItem('gameTimer')).toBeNull()
})

test('a timed loss shows the same time before and after reload without affecting personal bests', () => {
  seed(Array(5).fill(wrong))
  localStorage.setItem(
    'gameTimer',
    JSON.stringify({ solution, accumulatedMs: 97000, finished: false })
  )
  const game = render(<App />)
  submit(wrong)
  expect(screen.getByText(/tražena riječ/)).toBeInTheDocument()
  advance(3000)
  advance(2000) // Allow the alert's exit transition and the statistics dialog.
  expect(screen.queryByText(/tražena riječ/)).not.toBeInTheDocument()
  expect(screen.getByText('1:37')).toBeInTheDocument()
  expect(JSON.parse(localStorage.gameStats).bestTimeMs).toBeUndefined()
  game.unmount()
  render(<App />)
  advance(5000)
  expect(screen.getByText('1:37')).toBeInTheDocument()
  expect(JSON.parse(localStorage.gameStats).gamesFailed).toBe(1)
})

test('warning duration restarts on repeat and only one warning is visible', () => {
  render(<App />)
  key('Enter')
  advance(2500)
  key('Enter')
  advance(800)
  expect(screen.getByText('Nedovoljno slova')).toBeInTheDocument()
  submit('XXXXX')
  advance(500)
  expect(screen.queryByText('Nedovoljno slova')).not.toBeInTheDocument()
  expect(screen.getByText('Riječ nije pronađena')).toBeInTheDocument()
  advance(3200)
  expect(screen.queryByText('Riječ nije pronađena')).not.toBeInTheDocument()
})

test('a fresh win groups new trophies, hides the toast before stats, and leaves the gift unopened', () => {
  const game = render(<App />)
  key(solution[0])
  advance(12000)
  submit(solution.slice(1))
  const toast = screen.getByText('Novi trofeji!').closest('[role="status"]')!
  expect(toast).toHaveTextContent('Prvi pogodak')
  expect(toast).toHaveTextContent('Iz prve')
  expect(toast).toHaveTextContent('Munja')
  expect(toast).toHaveTextContent('0:12')
  expect(toast).toHaveTextContent(/\+\d/)
  advance(3000)
  advance(500)
  expect(screen.queryByText('Novi trofeji!')).not.toBeInTheDocument()
  expect(screen.queryByText('Otvori poklon')).not.toBeInTheDocument()
  advance(1200)
  expect(screen.getByText('Otvori poklon')).toBeInTheDocument()
  expect(localStorage.getItem('trophyShelf')).toBeNull()
  game.unmount()
  render(<App />)
  expect(screen.queryByText('Novi trofeji!')).not.toBeInTheDocument()
})

test('an untimed win shows only the new trophy, not older unopened ones', () => {
  seed([wrong, wrong])
  localStorage.timeTrackingPreference = '"off"'
  localStorage.gameStats = JSON.stringify({
    winDistribution: [0, 0, 2, 0, 0, 0],
    totalGames: 2,
    currentStreak: 2,
    bestStreak: 2,
    gamesFailed: 0,
    successRate: 100,
    activity: { [puzzleDay]: 3 },
  })
  render(<App />)
  submit(solution)
  const toast = screen.getByText('Novi trofej!').closest('[role="status"]')!
  expect(toast).toHaveTextContent('Dobar početak')
  expect(toast).not.toHaveTextContent('Prvi pogodak')
  expect(toast).not.toHaveTextContent('Riješeno za')
})

test('a win without new trophies keeps the normal win message', () => {
  seed([wrong, wrong])
  localStorage.timeTrackingPreference = '"off"'
  localStorage.gameStats = JSON.stringify({
    winDistribution: [0, 0, 3, 0, 0, 0],
    totalGames: 3,
    currentStreak: 3,
    bestStreak: 3,
    gamesFailed: 0,
    successRate: 100,
    activity: { [puzzleDay]: 3 },
  })
  render(<App />)
  submit(solution)
  expect(screen.queryByText(/Novi trofej/)).not.toBeInTheDocument()
  expect(screen.getByRole('status')).not.toBeEmptyDOMElement()
})

test('opening the dictionary mid-game neither leaks today nor captures search as guesses', () => {
  render(<App />)
  fireEvent.click(screen.getByRole('button', { name: 'Statistika' }))
  fireEvent.click(screen.getByRole('button', { name: /Moj rječnik 0/ }))
  expect(screen.getByText('Tvoj rječnik je još prazan')).toBeInTheDocument()
  expect(screen.queryByText(solution.normalize('NFKC'))).toBeNull()
  submit(solution)
  expect(JSON.parse(localStorage.gameState).guesses).toEqual([])
  expect(localStorage.getItem('gameTimer')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Zatvori' }))
  advance(500)
  submit(solution)
  advance(5000)
  expect(screen.getByRole('dialog', { name: 'Statistika' })).toBeInTheDocument()
  expect(
    screen.getByRole('button', { name: /Moj rječnik 1/ })
  ).toBeInTheDocument()
})

test('opening the post-game dictionary cancels automatic stats and shares favorites with the meaning card', () => {
  render(<App />)
  submit(solution)
  const stats = localStorage.gameStats
  fireEvent.click(screen.getByRole('button', { name: /Dodaj u omiljene:/ }))
  fireEvent.click(screen.getByRole('button', { name: 'Moj rječnik' }))
  advance(5000)
  const dialog = within(screen.getByRole('dialog', { name: 'Moj rječnik' }))
  fireEvent.click(dialog.getByRole('button', { name: 'Omiljene 1' }))
  fireEvent.click(dialog.getByRole('button', { name: /Ukloni iz omiljenih:/ }))
  fireEvent.click(dialog.getByRole('button', { name: 'Nazad na statistiku' }))
  expect(dialog.getByText('Otvori poklon')).toBeInTheDocument()
  expect(localStorage.getItem('trophyShelf')).toBeNull()
  fireEvent.click(dialog.getByRole('button', { name: 'Zatvori' }))
  advance(500)
  expect(
    screen.getByRole('button', { name: /Dodaj u omiljene:/ })
  ).toBeInTheDocument()
  expect(localStorage.gameStats).toBe(stats)
})

test('suspending the installed page pauses time until it is visible again', () => {
  render(<App />)
  key(solution[0])
  advance(3000)
  fireEvent(window, new Event('pagehide'))
  expect(screen.queryByTestId('snow')).not.toBeInTheDocument()
  advance(60000)
  fireEvent(window, new Event('pageshow'))
  advance(2000)
  submit(solution.slice(1))
  expect(JSON.parse(localStorage.gameTimer).accumulatedMs).toBe(5000)
})

test('theme color follows the saved theme and setting changes', () => {
  const theme = document.createElement('meta')
  theme.name = 'theme-color'
  document.head.appendChild(theme)
  try {
    localStorage.theme = 'dark'
    render(<App />)
    expect(theme.content).toBe('#0f172a')
    settings()
    toggle('Tamni način')
    expect(theme.content).toBe('#ffffff')
  } finally {
    theme.remove()
    document.documentElement.classList.remove('dark')
  }
})

test('snow stops when the game is hidden or covered', () => {
  render(<App />)
  expect(screen.getByTestId('snow')).toBeInTheDocument()
  const hidden = jest.spyOn(document, 'hidden', 'get').mockReturnValue(true)
  fireEvent(document, new Event('visibilitychange'))
  expect(screen.queryByTestId('snow')).not.toBeInTheDocument()
  hidden.mockRestore()
  fireEvent(document, new Event('visibilitychange'))
  expect(screen.getByTestId('snow')).toBeInTheDocument()
  settings()
  expect(screen.queryByTestId('snow')).not.toBeInTheDocument()
})
