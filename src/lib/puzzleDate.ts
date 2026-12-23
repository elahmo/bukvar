// Calendar dates follow the player's local clock, not the UTC date.
export const localDay = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
    2,
    '0'
  )}-${String(date.getDate()).padStart(2, '0')}`

// Each tab owns its puzzle date. A shared last-visit flag lets the first tab
// to roll over hide the date change from every other tab.
export const watchPuzzleDate = (day: string, reload: () => void) => {
  let reloading = false
  const check = () => {
    if (!reloading && localDay(new Date()) !== day) {
      reloading = true
      reload()
    }
  }
  const now = new Date()
  const midnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1
  )
  const timeout = window.setTimeout(check, midnight.getTime() - now.getTime())
  const interval = window.setInterval(check, 60000) // clock/time zone changes
  document.addEventListener('visibilitychange', check)
  window.addEventListener('focus', check)
  window.addEventListener('pageshow', check)
  check()
  return () => {
    window.clearTimeout(timeout)
    window.clearInterval(interval)
    document.removeEventListener('visibilitychange', check)
    window.removeEventListener('focus', check)
    window.removeEventListener('pageshow', check)
  }
}
