import { Cell } from './Cell'

type Props = {
  guess: string
}

export const CurrentRow = ({ guess }: Props) => {
  return (
    <>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {guess &&
          `Unos: ${guess.split('').join(', ').normalize('NFKC')}. ${
            guess.length
          } od 5.`}
      </p>
      <div aria-hidden="true" className="flex justify-center mb-1">
        {Array.from({ length: 5 }, (_, i) => (
          <Cell key={i} value={guess[i]} />
        ))}
      </div>
    </>
  )
}
