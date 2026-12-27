import { useEffect, useMemo, useRef } from 'react'
import { ENTER_TEXT, DELETE_TEXT } from '../../constants/strings'
import { KeyValue } from '../../lib/keyboard'
import { getStatuses } from '../../lib/statuses'
import { Key } from './Key'

type Props = {
  onChar: (value: string) => void
  onDelete: () => void
  onEnter: () => void
  guesses: string[]
  disabled: boolean
  showSnow?: boolean
  isDarkMode?: boolean
}

const rows: KeyValue[][] = [
  ['E', 'R', 'T', 'Z', 'U', 'I', 'O', 'P', 'Š', 'Đ', 'Ǆ'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', 'Ǉ', 'Č', 'Ć'],
  ['ENTER', 'C', 'V', 'B', 'N', 'Ǌ', 'M', 'Ž', 'DELETE'],
]

export const Keyboard = ({
  onChar,
  onDelete,
  onEnter,
  guesses,
  disabled,
  showSnow = false,
  isDarkMode = false,
}: Props) => {
  const charStatuses = useMemo(() => getStatuses(guesses), [guesses])
  const keyboard = useRef<HTMLDivElement>(null)

  const onClick = (value: KeyValue) => {
    if (disabled) return
    if (value === 'ENTER') onEnter()
    else if (value === 'DELETE') onDelete()
    else onChar(value)
  }

  useEffect(() => {
    if (disabled) return
    const listener = (e: KeyboardEvent) => {
      if (
        e.defaultPrevented ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        e.isComposing ||
        e.repeat
      )
        return
      const target = e.target instanceof HTMLElement ? e.target : null
      if (
        target?.closest(
          'input,textarea,select,[contenteditable],[role="dialog"]'
        )
      )
        return
      if (e.key === 'Enter') {
        // Enter already activates a focused button. Never submit twice.
        if (target?.closest('button,a')) return
        onEnter()
      } else if (e.key === 'Backspace' || /^[a-zčćšžđǄǇǊ]$/i.test(e.key)) {
        // Returning to physical typing after using a control: the next Enter
        // should submit the word, not reopen the control.
        if (target?.closest('button,a'))
          keyboard.current?.focus({ preventScroll: true })
        if (e.key === 'Backspace') onDelete()
        else onChar(e.key.toUpperCase())
      } else return
      e.preventDefault()
    }
    window.addEventListener('keydown', listener)
    return () => window.removeEventListener('keydown', listener)
  }, [onEnter, onDelete, onChar, disabled])

  return (
    <div
      ref={keyboard}
      role="group"
      aria-label="Tastatura"
      tabIndex={-1}
      className="game-keyboard mx-2 relative"
    >
      {rows.map((row, i) => (
        <div key={i} className="flex justify-center mb-1">
          {row.map((value) => {
            const enter = value === 'ENTER'
            const remove = value === 'DELETE'
            return (
              <Key
                key={value}
                value={value}
                width={enter || remove ? 65.4 : 40}
                onClick={onClick}
                status={
                  enter ? 'enter' : remove ? 'delete' : charStatuses[value]
                }
                showSnow={showSnow}
                isDarkMode={isDarkMode}
              >
                {enter ? ENTER_TEXT : remove ? DELETE_TEXT : value}
              </Key>
            )
          })}
        </div>
      ))}
    </div>
  )
}
