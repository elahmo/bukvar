import { fireEvent, render, screen } from '@testing-library/react'
import { Grid } from '../grid/Grid'
import { Keyboard } from './Keyboard'

jest.mock('../../lib/words', () => ({ solution: 'TAČKA' }))

const input = () => ({
  onChar: jest.fn(),
  onEnter: jest.fn(),
  onDelete: jest.fn(),
  disabled: false,
  guesses: ['TAKSI'],
})

test('board and keyboard communicate letter feedback without colour', () => {
  const props = input()
  render(
    <>
      <Grid guesses={props.guesses} currentGuess="ǇA" />
      <Keyboard {...props} />
    </>
  )
  const log = screen.getByRole('log', { name: 'Pokušaji' })
  expect(log).toHaveTextContent('Pokušaj 1 od 6. TAKSI.')
  expect(screen.getByText('Unos: LJ, A. 2 od 5.')).toHaveAttribute(
    'aria-live',
    'polite'
  )
  for (const [label, mark] of [
    ['T: na pravom mjestu', '✓'],
    ['K: na drugom mjestu', '•'],
    ['S: bez podudaranja', '×'],
  ]) {
    expect(log).toHaveTextContent(label)
    expect(screen.getByRole('button', { name: label })).toHaveTextContent(mark)
  }
  fireEvent.click(screen.getByRole('button', { name: 'Obriši slovo' }))
  expect(props.onDelete).toHaveBeenCalledTimes(1)
})

test('native button activation keeps focus and never submits a second time', () => {
  const props = input()
  render(<Keyboard {...props} />)
  const key = screen.getByRole('button', { name: 'NJ' })
  key.focus()
  fireEvent.keyDown(key, { key: 'Enter' })
  fireEvent.click(key, { detail: 0 })
  expect(key).toHaveFocus()
  expect(props.onChar).toHaveBeenCalledWith('Ǌ')
  expect(props.onEnter).not.toHaveBeenCalled()
  fireEvent.keyDown(key, { key: 'a' })
  expect(screen.getByRole('group', { name: 'Tastatura' })).toHaveFocus()
  fireEvent.keyDown(document.activeElement!, { key: 'Enter' })
  expect(props.onEnter).toHaveBeenCalledTimes(1)
})

test('shortcuts, text inputs and dialogs do not type into the game', () => {
  const props = input()
  const { rerender } = render(
    <>
      <input />
      <Keyboard {...props} />
    </>
  )
  fireEvent.keyDown(screen.getByRole('textbox'), { key: 'b' })
  fireEvent.keyDown(window, { key: 'r', ctrlKey: true })
  fireEvent.keyDown(window, { key: 'c', metaKey: true })
  rerender(<Keyboard {...props} disabled />)
  fireEvent.keyDown(window, { key: 'd' })
  fireEvent.click(screen.getByRole('button', { name: 'D' }))
  expect(props.onChar).not.toHaveBeenCalled()
})
