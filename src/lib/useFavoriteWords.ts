import { useEffect, useState } from 'react'
import { storage } from './storage'

const key = 'favoriteWords'

function loadFavorites(): Set<string> {
  const raw = storage.getItem(key)
  if (raw !== null) {
    try {
      const words: unknown = JSON.parse(raw)
      if (Array.isArray(words))
        return new Set(
          words.filter((word) => typeof word === 'string' && word.length === 5)
        )
    } catch {
      // Preserve a damaged collection separately from game history.
    }
    storage.preserve(key, raw)
  }
  return new Set()
}

export function useFavoriteWords() {
  const [words, setWords] = useState(loadFavorites)
  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key === key || event.key === null) setWords(loadFavorites())
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])

  function toggle(word: string) {
    const next = loadFavorites()
    if (next.has(word)) next.delete(word)
    else next.add(word)
    storage.setItem(key, JSON.stringify(Array.from(next)))
    setWords(next)
  }
  return { words, toggle }
}

export type FavoriteWords = ReturnType<typeof useFavoriteWords>
