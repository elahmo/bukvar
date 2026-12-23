export const isNewYear = (date: Date) =>
  (date.getMonth() === 11 && date.getDate() === 31) ||
  (date.getMonth() === 0 && date.getDate() === 1)

// December 1 through January 10 inclusive, in the player's local time.
export const isWinterThemeActive = (date: Date) => {
  const month = date.getMonth()
  return month === 11 || (month === 0 && date.getDate() <= 10)
}
