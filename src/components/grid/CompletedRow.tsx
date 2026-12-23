import { getGuessStatuses } from '../../lib/statuses'
import { Cell } from './Cell'
import { letterLabel } from '../LetterFeedback'

type Props = {
  guess: string
  attempt: number
}

export const CompletedRow = ({ guess, attempt }: Props) => {
  const statuses = getGuessStatuses(guess)

  return (
    <div>
      <p className="sr-only">
        Pokušaj {attempt} od 6. {guess.normalize('NFKC')}.{' '}
        {guess
          .split('')
          .map((letter, i) => letterLabel(letter, statuses[i]))
          .join('. ')}
      </p>
      <div aria-hidden="true" className="flex justify-center mb-1">
        {guess.split('').map((letter, i) => (
          <Cell key={i} value={letter} status={statuses[i]} />
        ))}
      </div>
    </div>
  )
}
