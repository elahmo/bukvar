import { useEffect, useState } from 'react'

export function usePrefersReducedMotion() {
  const [query] = useState(() =>
    window.matchMedia('(prefers-reduced-motion: reduce)')
  )
  const [reduced, setReduced] = useState(query.matches)

  useEffect(() => {
    const update = () => setReduced(query.matches)
    if (typeof query.addEventListener === 'function') {
      query.addEventListener('change', update)
      return () => query.removeEventListener('change', update)
    }
    // Safari < 14
    query.addListener(update)
    return () => query.removeListener(update)
  }, [query])

  return reduced
}
