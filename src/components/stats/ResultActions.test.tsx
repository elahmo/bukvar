import { act, fireEvent, render, screen } from '@testing-library/react'
import { ResultActions } from './ResultActions'
import { plausible } from '../../lib/analytics'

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
  'native share %s keeps a backup of the same result',
  async (mode) => {
    if (mode !== 'success')
      share.mockRejectedValue(new DOMException('error', mode))
    render(<ResultActions text={text} />)
    await act(async () => {
      click('Podijeli')
    })
    expect(share).toHaveBeenCalledWith({ text })
    expect(plausible.trackEvent).toHaveBeenCalledTimes(1)
    expect(plausible.trackEvent).toHaveBeenCalledWith('resultAction', {
      props: {
        action: 'share',
        clipboard: 'copied',
        native:
          mode === 'success'
            ? 'shared'
            : mode === 'AbortError'
            ? 'cancelled'
            : 'failed',
      },
    })
    expect(writeText).toHaveBeenCalledTimes(1)
    expect(writeText).toHaveBeenCalledWith(text)
    expect(Boolean(screen.queryByText(/Dijeljenje nije/))).toBe(
      mode === 'NotAllowedError'
    )
    expect(screen.getByText('Kopirano')).toBeInTheDocument()
  }
)

test('starts sharing on the same tap without waiting for clipboard permission', async () => {
  let done!: () => void
  writeText.mockReturnValue(
    new Promise<void>((resolve) => {
      done = resolve
    })
  )
  render(<ResultActions text={text} />)
  click('Podijeli')
  expect(share).toHaveBeenCalledWith({ text })
  expect(writeText.mock.invocationCallOrder[0]).toBeLessThan(
    share.mock.invocationCallOrder[0]
  )
  expect(screen.queryByText('Kopirano')).not.toBeInTheDocument()
  await act(async () => done())
  expect(screen.getByText('Kopirano')).toBeInTheDocument()
})

test.each(['AbortError', 'NotAllowedError'])(
  'share %s with rejected clipboard offers manual copy',
  async (mode) => {
    writeText.mockRejectedValue(new DOMException('Denied', 'NotAllowedError'))
    share.mockRejectedValue(new DOMException('Closed', mode))
    render(<ResultActions text={text} />)
    click('Podijeli')
    expect(await screen.findByRole('textbox')).toHaveValue(text)
    expect(screen.queryByText('Kopirano')).not.toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent(
      mode === 'AbortError'
        ? 'Kopiranje nije uspjelo'
        : 'Dijeljenje i kopiranje nisu uspjeli'
    )
  }
)

test('native share works without clipboard access', async () => {
  apis(undefined, share)
  render(<ResultActions text={text} />)
  await act(async () => {
    click('Podijeli')
  })
  expect(share).toHaveBeenCalledWith({ text })
  expect(screen.queryByText('Kopirano')).not.toBeInTheDocument()
  expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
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
