import { StarIcon } from '@heroicons/react/outline'
import type { FavoriteWords } from '../lib/useFavoriteWords'
import { track } from '../lib/analytics'

export const FavoriteWordButton = ({
  word,
  favorites,
}: {
  word: string
  favorites: FavoriteWords
}) => {
  const saved = favorites.words.has(word)
  const label = saved ? 'Ukloni iz omiljenih' : 'Dodaj u omiljene'
  return (
    <button
      type="button"
      className="flex shrink-0 items-center justify-center w-11 h-11 rounded-lg hover:bg-slate-200/50 dark:hover:bg-slate-700/50"
      aria-pressed={saved}
      aria-label={`${label}: ${word.normalize('NFKC')}`}
      title={label}
      onClick={() => {
        track('featureUse', {
          feature: 'dictionary',
          action: saved ? 'unfavorite' : 'favorite',
        })
        favorites.toggle(word)
      }}
    >
      <StarIcon
        aria-hidden="true"
        className={`w-[22px] h-[22px] ${
          saved
            ? 'fill-amber-400 text-amber-700 dark:text-amber-300'
            : 'text-slate-500 dark:text-slate-400'
        }`}
      />
    </button>
  )
}
