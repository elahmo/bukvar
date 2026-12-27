import { getGuessStatuses } from './statuses'
import { formatTime } from './timer'
import { solutionIndex } from './words'

export const buildShareText = (
  guesses: string[],
  lost: boolean,
  solveTimeMs: number | null
) => {
  const header = `Bukvar ${solutionIndex} ${lost ? 'X' : guesses.length}/6`
  const grid = generateEmojiGrid(guesses)
  const footer =
    solveTimeMs !== null && solveTimeMs > 0
      ? `\n\n⏱ ${formatTime(solveTimeMs)}`
      : ''
  return `${header}\n\n${grid}${footer}`
}

export function canShareResult(text: string) {
  try {
    return (
      typeof navigator.share === 'function' &&
      (typeof navigator.canShare !== 'function' || navigator.canShare({ text }))
    )
  } catch {
    return false
  }
}

export const generateEmojiGrid = (guesses: string[]) => {
  return guesses
    .map((guess) => {
      const status = getGuessStatuses(guess)
      return guess
        .split('')
        .map((_letter, i) => {
          switch (status[i]) {
            case 'correct':
              return '🟩'
            case 'present':
              return '🟨'
            default:
              return '⬜'
          }
        })
        .join('')
    })
    .join('\n')
}
