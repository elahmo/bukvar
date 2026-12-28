import { act, fireEvent, render, screen, within } from '@testing-library/react'
import App from './App'
import { solution } from './lib/words'
import { __resetForTests } from './lib/timer'
import { plausible } from './lib/analytics'

const trackEvent = plausible.trackEvent as jest.Mock
jest.mock('./lib/community', () => ({
  ...jest.requireActual('./lib/community'),
  fetchCommunityStats: async () => null,
}))
jest.mock('./lib/words', () => {
  const real = jest.requireActual('./lib/words')
  return {
    ...real,
    puzzleDay: '2026-12-28',
    ...real.getWordOfDay(new Date(2026, 11, 28, 12)),
  }
})

const dialog = () => within(screen.getByRole('dialog'))
const click = (name: RegExp | string) =>
  fireEvent.click(dialog().getByRole('button', { name }))
const info = () =>
  fireEvent.click(screen.getByRole('button', { name: 'Kako igrati?' }))
beforeEach(() => {
  jest.useFakeTimers().setSystemTime(new Date(2026, 11, 28, 12))
  window.matchMedia = jest.fn().mockReturnValue({
    matches: false,
    addListener: jest.fn(),
    removeListener: jest.fn(),
  })
  localStorage.clear()
  localStorage.gameState = JSON.stringify({ solution, guesses: [] })
  localStorage.timeTrackingPreference = '"off"'
  localStorage.gameStats = JSON.stringify({
    totalGames: 1,
    successRate: 100,
    winDistribution: [0, 0, 1, 0, 0, 0],
    gamesFailed: 0,
    currentStreak: 1,
    bestStreak: 1,
    activity: { '2026-12-26': 3 },
  })
})
afterEach(() => {
  __resetForTests()
  localStorage.clear()
  jest.useRealTimers()
})

test('one invitation opens the feed without looping or marking articles as read', () => {
  const game = render(<App />)
  expect(screen.getAllByRole('dialog')).toHaveLength(1)
  expect(
    screen.getByRole('dialog', { name: 'Šta je novo u Bukvaru?' })
  ).toBeVisible()
  click('Pogledaj novosti')
  expect(dialog().queryByText('Šta je novo u Bukvaru?')).toBeNull()
  expect(dialog().getByText('Novo')).toBeVisible()
  expect(JSON.parse(localStorage.newsRead)).toEqual(['novosti-2026'])
  click(/^Novosti/)
  click(/Moj rječnik je tu/)
  expect(JSON.parse(localStorage.newsRead)).toEqual([
    'novosti-2026',
    'moj-rjecnik',
  ])
  click('Otvori moj rječnik')
  expect(trackEvent.mock.calls).toEqual([
    ['newsPopup', { props: { post: 'novosti-2026' } }],
    ['newsAction', { props: { post: 'novosti-2026', target: 'news' } }],
    ['newsOpen', { props: { source: 'popup' } }],
    ['newsArticle', { props: { post: 'moj-rjecnik' } }],
    ['newsAction', { props: { post: 'moj-rjecnik', target: 'dictionary' } }],
    ['featureOpen', { props: { source: 'news', feature: 'dictionary' } }],
  ])
  expect(
    screen.getByRole('dialog', { name: 'Moj rječnik' })
  ).toBeInTheDocument()
  expect(dialog().getByText('OTPOR')).toBeVisible()
  expect(localStorage.getItem('trophyShelf')).toBeNull()
  game.unmount()
  render(<App />)
  expect(screen.queryByRole('dialog')).toBeNull()
})

test.each(['first', 'consent', 'guess', 'timer', 'untimed', 'complete'])(
  'no popup over %s',
  (scenario) => {
    if (scenario === 'first') localStorage.clear()
    if (scenario === 'consent')
      localStorage.removeItem('timeTrackingPreference')
    if (scenario === 'guess' || scenario === 'complete')
      localStorage.gameState = JSON.stringify({
        solution,
        guesses: [scenario === 'guess' ? 'PILOT' : solution],
      })
    if (scenario === 'timer') {
      localStorage.timeTrackingPreference = '"on"'
      localStorage.gameTimer = JSON.stringify({
        solution,
        accumulatedMs: 1000,
        finished: false,
      })
    }
    if (scenario === 'untimed') localStorage.untimedPuzzleDay = '2026-12-28'
    render(<App />)
    expect(screen.queryAllByRole('dialog')).toHaveLength(
      ['first', 'consent'].includes(scenario) ? 1 : 0
    )
    expect(localStorage.getItem('newsRead')).toBeNull()
    expect(trackEvent).not.toHaveBeenCalledWith('newsPopup', expect.anything())
  }
)

test('a restored result waits for consent instead of stacking statistics on top', () => {
  localStorage.gameState = JSON.stringify({ solution, guesses: [solution] })
  localStorage.removeItem('timeTrackingPreference')
  render(<App />)
  act(() => {
    jest.advanceTimersByTime(6000)
  })
  expect(dialog().getByText('Mjerenje vremena')).toBeVisible()
  click('Ne, hvala')
  act(() => {
    jest.advanceTimersByTime(6000)
  })
  expect(dialog().getByText('Statistika')).toBeVisible()
  expect(localStorage.getItem('newsRead')).toBeNull()
})

test('newcomers can browse past releases without being prompted to read them', () => {
  localStorage.clear()
  render(<App />)
  click('Već znam igrati')
  click('Zaigraj!')
  expect(screen.queryByText('Ima nepročitanih novosti.')).toBeNull()
  info()
  click('Novosti')
  expect(dialog().getByText('Moj rječnik je tu!')).toBeVisible()
  expect(dialog().getByText('Sve je pročitano')).toBeVisible()
})

test('reading in another tab updates the notification dot without interrupting play', () => {
  localStorage.untimedPuzzleDay = '2026-12-28'
  render(<App />)
  expect(screen.getByText('Ima nepročitanih novosti.')).toBeInTheDocument()
  localStorage.newsRead = JSON.stringify([
    'moj-rjecnik',
    'trofeji',
    'kalendar',
    'decembar-2026',
  ])
  fireEvent(window, new StorageEvent('storage', { key: 'newsRead' }))
  expect(screen.queryByText('Ima nepročitanih novosti.')).toBeNull()
  expect(screen.queryByRole('dialog')).toBeNull()
})

test.each([true, false])(
  'hidden visits count only a visible, unseen invitation (other tab read: %s)',
  (otherTab) => {
    const hidden = jest.spyOn(document, 'hidden', 'get').mockReturnValue(true)
    try {
      render(<App />)
      expect(trackEvent).not.toHaveBeenCalled()
      expect(localStorage.getItem('newsRead')).toBeNull()
      if (otherTab) {
        localStorage.newsRead = JSON.stringify(['novosti-2026'])
        fireEvent(window, new StorageEvent('storage', { key: 'newsRead' }))
      }
      for (const value of [false, true, false]) {
        hidden.mockReturnValue(value)
        fireEvent(document, new Event('visibilitychange'))
      }
      expect(trackEvent).toHaveBeenCalledTimes(otherTab ? 0 : 1)
      expect(screen.queryAllByRole('dialog')).toHaveLength(otherTab ? 0 : 1)
    } finally {
      hidden.mockRestore()
    }
  }
)

test('dismissal is counted once and does not clear article notifications', () => {
  const game = render(<App />)
  click('Možda kasnije')
  expect(trackEvent.mock.calls).toEqual([
    ['newsPopup', { props: { post: 'novosti-2026' } }],
    ['newsAction', { props: { post: 'novosti-2026', target: 'dismiss' } }],
  ])
  game.unmount()
  render(<App />)
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(screen.getByText('Ima nepročitanih novosti.')).toBeInTheDocument()
})

test('manual discovery during play prevents a later popup even if analytics are blocked', () => {
  localStorage.untimedPuzzleDay = '2026-12-28'
  const game = render(<App />)
  info()
  trackEvent.mockImplementationOnce(() => {
    throw Error('blocked')
  })
  click(/^Novosti/)
  expect(trackEvent).toHaveBeenLastCalledWith('newsOpen', {
    props: { source: 'tab' },
  })
  expect(dialog().getByText('Moj rječnik je tu!')).toBeVisible()
  game.unmount()
  localStorage.removeItem('untimedPuzzleDay')
  render(<App />)
  expect(screen.queryByRole('dialog')).toBeNull()
})

test('dictionary interactions send actions, not query text, saved words or results', () => {
  render(<App />)
  click('Pogledaj novosti')
  click(/Moj rječnik je tu/)
  click('Otvori moj rječnik')
  trackEvent.mockClear()
  const input = dialog().getByRole('textbox')
  for (const value of ['privatno', 'privatno!', '', 'ot'])
    fireEvent.change(input, { target: { value } })
  click(/Dodaj u omiljene/)
  click(/^OTPOR/)
  expect(trackEvent.mock.calls).toEqual(
    ['search', 'favorite', 'detail'].map((action) => [
      'featureUse',
      { props: { feature: 'dictionary', action } },
    ])
  )
})

test('archive can be revisited, read individually and cleared without changing stats', () => {
  const stats = localStorage.gameStats
  localStorage.newsRead = 'broken'
  const view = render(<App />)
  expect(localStorage.getItem('newsRead:recovery')).toBe('broken')
  click('Možda kasnije')
  info()
  click(/^Novosti/)
  expect(screen.queryByText(/Sretna Nova/)).toBeNull()
  expect(screen.queryByText('Poruka od autora')).toBeNull()
  click(/Trofeji su stigli/)
  expect(JSON.parse(localStorage.newsRead)).toContain('trofeji')
  click('Nazad na novosti')
  click('Označi sve kao pročitano')
  expect(dialog().getByText('Sve je pročitano')).toBeVisible()
  expect(localStorage.gameStats).toBe(stats)
  view.unmount()
  render(<App />)
  expect(screen.queryByText('Ima nepročitanih novosti.')).toBeNull()
  info()
  click('Novosti')
  click(/Trofeji su stigli/)
  click('Pogledaj trofeje')
  expect(dialog().getByText('Otvori poklon')).toBeVisible()
  expect(localStorage.getItem('trophyShelf')).toBeNull()
  expect(trackEvent).not.toHaveBeenCalledWith('featureOpen', {
    props: { source: 'news', feature: 'trophies' },
  })
  click(/Otvori poklon/)
  expect(trackEvent).toHaveBeenLastCalledWith('featureOpen', {
    props: { source: 'gift', feature: 'trophies' },
  })
})
