import { act, fireEvent, render, screen } from '@testing-library/react'
import { ResultActions } from './ResultActions'

const text = 'Bukvar 1073 1/6\n\n🟩🟩🟩🟩🟩\n\n⏱ 1:15'
const writeText = jest.fn()
const share = jest.fn()
function apis(clipboard: unknown, native: unknown, canShare?: unknown) {
  for (const [key, value] of Object.entries({
    clipboard,
    share: native,
    canShare,
  })) {
    Object.defineProperty(navigator, key, { value, configurable: true })
  }
}
const click = (name: string) =>
  fireEvent.click(screen.getByRole('button', { name }))
beforeEach(() => {
  writeText.mockReset().mockResolvedValue(undefined)
  share.mockReset().mockResolvedValue(undefined)
  apis({ writeText }, share)
})
afterEach(() => {
  for (const key of ['clipboard', 'share', 'canShare'])
    Reflect.deleteProperty(navigator, key)
})

test('only confirms a resolved clipboard write, without sharing', async () => {
  let done!: () => void
  writeText.mockReturnValue(
    new Promise<void>((resolve) => {
      done = resolve
    })
  )
  render(<ResultActions text={text} />)
  click('Kopiraj')
  expect(writeText).toHaveBeenCalledWith(text)
  expect(screen.queryByText('Kopirano')).not.toBeInTheDocument()
  await act(async () => done())
  expect(screen.getByText('Kopirano')).toBeInTheDocument()
  expect(share).not.toHaveBeenCalled()
})

test.each(['denied', 'missing', 'throws'])(
  'copy %s: show selectable text with line breaks',
  async (mode) => {
    if (mode === 'missing') apis(undefined, undefined)
    if (mode === 'denied')
      writeText.mockRejectedValue(new DOMException('Denied', 'NotAllowedError'))
    if (mode === 'throws')
      writeText.mockImplementation(() => {
        throw Error()
      })
    render(<ResultActions text={text} />)
    click('Kopiraj')
    const field = (await screen.findByRole('textbox')) as HTMLTextAreaElement
    expect(field.value).toBe(text)
    expect(field.readOnly).toBe(true)
    click('Označi tekst')
    expect(field.selectionStart).toBe(0)
    expect(field.selectionEnd).toBe(text.length)
    expect(screen.queryByText('Kopirano')).not.toBeInTheDocument()
    expect(share).not.toHaveBeenCalled()
  }
)

test.each(['success', 'AbortError', 'NotAllowedError'])(
  'native share %s never changes the clipboard',
  async (mode) => {
    if (mode !== 'success')
      share.mockRejectedValue(new DOMException('error', mode))
    render(<ResultActions text={text} />)
    await act(async () => {
      click('Podijeli')
    })
    expect(share).toHaveBeenCalledWith({ text })
    expect(writeText).not.toHaveBeenCalled()
    expect(Boolean(screen.queryByText(/Dijeljenje nije/))).toBe(
      mode === 'NotAllowedError'
    )
    expect(screen.queryByText('Kopirano')).not.toBeInTheDocument()
  }
)

test('native share works without clipboard access', async () => {
  apis(undefined, share)
  render(<ResultActions text={text} />)
  await act(async () => {
    click('Podijeli')
  })
  expect(share).toHaveBeenCalledWith({ text })
})

test.each(['absent', 'unsupported', 'throws'])(
  'native API %s: copy remains available',
  (mode) => {
    apis({ writeText }, mode === 'absent' ? undefined : share, () => {
      if (mode === 'throws') throw Error()
      return false
    })
    render(<ResultActions text={text} />)
    expect(screen.queryByText('Podijeli')).not.toBeInTheDocument()
    expect(screen.getByText('Kopiraj')).toBeEnabled()
  }
)
