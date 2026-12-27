import type { GameStats } from './localStorage'
import { getWordOfDay } from './words'

export const groups = ['Vještina', 'Upornost', 'Kalendar'] as const
export type TrophyGroup = typeof groups[number]

export type Trophy = {
  id: string
  group: TrophyGroup
  icon: string
  name: string
  hint: string
  progress: number
  goal: number
  earned: boolean
}

// A game is dated in the player's local calendar. Count calendar days, not
// 24-hour intervals, and never award tenure just for opening the page.
const dayNumber = (day: string) => Date.parse(day + 'T00:00:00Z') / 86400000

// An unopened gift may include older achievements. Only celebrate what
// changed on this turn, independently of whether the shelf has been opened.
export function newlyEarnedTrophies(before: GameStats, after: GameStats) {
  const previous = new Set(
    getTrophies(before)
      .filter((t) => t.earned)
      .map((t) => t.id)
  )
  return getTrophies(after).filter((t) => t.earned && !previous.has(t.id))
}

export function getTrophies(stats: GameStats): Trophy[] {
  const { winDistribution: dist, bestStreak, totalGames, bestTimeMs } = stats
  const wins = dist.reduce((sum, count) => sum + count, 0)
  const activity = stats.activity ?? {}
  const days = Object.keys(activity).sort()
  // Before the calendar shipped we only stored totals. With one puzzle a
  // day, N completed games establish at least N - 1 days of playing history.
  const recordedSpan = days.length
    ? dayNumber(days[days.length - 1]) - dayNumber(days[0])
    : 0
  const span = Math.max(totalGames - 1, recordedSpan)
  const wonDays = days.filter((day) => activity[day] > 0)
  const weekend = days.some(
    (day, i) =>
      i > 0 &&
      new Date(day + 'T12:00:00').getDay() === 0 &&
      dayNumber(day) - dayNumber(days[i - 1]) === 1
  )
  // Only inspect completed wins, never the current unsolved puzzle. Stop as
  // soon as both language badges can be awarded.
  let digraph = false
  let accents = false
  for (const day of wonDays) {
    const { solution } = getWordOfDay(new Date(day + 'T12:00:00'))
    digraph ||= /[ǇǊǄ]/.test(solution)
    accents ||= /[ČĆŠŽĐ]/.test(solution)
    if (digraph && accents) break
  }

  function badge(
    group: TrophyGroup,
    id: string,
    icon: string,
    name: string,
    hint: string,
    value: number | boolean,
    goal = 1
  ): Trophy {
    const progress = Math.min(Number(value), goal)
    return {
      group,
      id,
      icon,
      name,
      hint,
      progress,
      goal,
      earned: progress >= goal,
    }
  }

  return [
    badge(
      'Vještina',
      'first',
      '🎯',
      'Prvi pogodak',
      'Pogodi prvu riječ.',
      wins
    ),
    badge(
      'Vještina',
      'one',
      '🤯',
      'Iz prve',
      'Pogodi iz prvog pokušaja.',
      dist[0]
    ),
    badge(
      'Vještina',
      'two',
      '✌️',
      'Druga sreća',
      'Pogodi iz drugog pokušaja.',
      dist[1]
    ),
    badge(
      'Vještina',
      'six',
      '😮‍💨',
      'Za dlaku',
      'Pogodi iz šestog pokušaja.',
      dist[5]
    ),
    badge(
      'Vještina',
      'quick',
      '⚡',
      'Munja',
      'Pogodi za manje od 30 sekundi uz mjerenje vremena.',
      bestTimeMs !== undefined && bestTimeMs > 0 && bestTimeMs < 30000
    ),
    badge(
      'Vještina',
      'three-or-less',
      '🦊',
      'Lukava lisica',
      'Pogodi 10 riječi u najviše tri pokušaja po riječi.',
      dist[0] + dist[1] + dist[2],
      10
    ),

    badge(
      'Upornost',
      'streak3',
      '🌱',
      'Dobar početak',
      'Pobijedi 3 puta zaredom.',
      bestStreak,
      3
    ),
    badge(
      'Upornost',
      'streak7',
      '🔥',
      'U formi',
      'Pobijedi 7 puta zaredom.',
      bestStreak,
      7
    ),
    badge(
      'Upornost',
      'streak30',
      '💪',
      'Nezaustavljiv',
      'Pobijedi 30 puta zaredom.',
      bestStreak,
      30
    ),
    badge(
      'Upornost',
      'streak100',
      '👑',
      'Kruna niza',
      'Pobijedi 100 puta zaredom.',
      bestStreak,
      100
    ),
    badge(
      'Upornost',
      'wins50',
      '📖',
      'Knjigoljubac',
      'Pogodi 50 riječi.',
      wins,
      50
    ),
    badge(
      'Upornost',
      'wins250',
      '📚',
      'Znalac',
      'Pogodi 250 riječi.',
      wins,
      250
    ),

    badge(
      'Kalendar',
      'games7',
      '🗓️',
      'Sedam dana',
      'Završi 7 igara.',
      totalGames,
      7
    ),
    badge(
      'Kalendar',
      'games100',
      '💯',
      'Stotka',
      'Završi 100 igara.',
      totalGames,
      100
    ),
    badge(
      'Kalendar',
      'games500',
      '🏔️',
      'Visine',
      'Završi 500 igara.',
      totalGames,
      500
    ),
    badge(
      'Kalendar',
      'days30',
      '🌙',
      'Stari znanci',
      'Zaigraj opet nakon 30 dana.',
      span,
      30
    ),
    badge(
      'Kalendar',
      'days365',
      '🎂',
      'Prvi rođendan',
      'Zaigraj opet nakon 365 dana.',
      span,
      365
    ),
    badge(
      'Kalendar',
      'days730',
      '🌳',
      'Duboki korijeni',
      'Zaigraj opet nakon 730 dana.',
      span,
      730
    ),

    badge(
      'Vještina',
      'digraph',
      '🇧🇦',
      'Bosanski majstor',
      'Pogodi riječ koja sadrži LJ, NJ ili DŽ.',
      digraph
    ),
    badge(
      'Vještina',
      'accents',
      '✍️',
      'Naša slova',
      'Pogodi riječ koja sadrži Č, Ć, Š, Ž ili Đ.',
      accents
    ),
    badge(
      'Kalendar',
      'new-year',
      '🎆',
      'Nova godina',
      'Pogodi riječ 1. januara.',
      wonDays.some((day) => day.endsWith('-01-01'))
    ),
    badge(
      'Kalendar',
      'weekend',
      '☕',
      'Vikend uz Bukvar',
      'Završi igru i u subotu i u nedjelju istog vikenda.',
      weekend
    ),
    badge(
      'Upornost',
      'comeback',
      '🪃',
      'Povratak',
      'Pobijedi u prvoj igri nakon poraza.',
      days.some(
        (day, i) => i > 0 && activity[days[i - 1]] === 0 && activity[day] > 0
      )
    ),
    badge(
      'Upornost',
      'rainbow',
      '🌈',
      'Sve boje',
      'Pobijedi barem jednom u svakom od šest redova.',
      dist.filter((n) => n > 0).length,
      6
    ),
  ]
}
