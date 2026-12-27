import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { SuggestWordModal } from './SuggestWordModal'

const originalFetch = global.fetch
const request = jest.fn()
const input = () => screen.getByRole('textbox')
const enter = (value: string) =>
  fireEvent.change(input(), { target: { value } })
const submit = () =>
  fireEvent.click(screen.getByRole('button', { name: 'Pošalji' }))

beforeEach(() => {
  request.mockReset()
  global.fetch = request
  render(<SuggestWordModal isOpen handleClose={() => {}} />)
})
afterEach(() => {
  global.fetch = originalFetch
})

test.each(['', '   ', 'malo', 'advokat', 'ruža!', 'abc1d', 'a bcd', 'planina'])(
  'blocks invalid submissions: %s',
  (word) => {
    enter(word)
    expect(screen.getByRole('button', { name: 'Pošalji' })).toBeDisabled()
    fireEvent.submit(input().closest('form')!)
    expect(request).not.toHaveBeenCalled()
  }
)

test.each(['ljubav', ' LJUBAV ', 'ǈubav', 'ǉubav'])(
  'counts %s as five and detects existing solutions',
  (word) => {
    enter(word)
    expect(screen.getByText('5/5')).toBeInTheDocument()
    submit()
    expect(screen.getByRole('status')).toHaveTextContent('već na listi')
    expect(request).not.toHaveBeenCalled()
  }
)

test.each([' DŽANJaK ', 'ǅaǌak', 'Dz\u030canjak'])(
  'sends %s once in ordinary spelling and clears on success',
  async (word) => {
    let finish!: (value: { ok: boolean }) => void
    request.mockReturnValue(
      new Promise((resolve) => {
        finish = resolve
      })
    )
    enter(word)
    submit()
    expect(screen.getByRole('button', { name: 'Slanje…' })).toBeDisabled()
    fireEvent.submit(input().closest('form')!)
    expect(request).toHaveBeenCalledTimes(1)
    expect(request.mock.calls[0][1].body).toBe(
      JSON.stringify({ value: 'džanjak' })
    )
    finish({ ok: true })
    expect(await screen.findByText('Hvala na prijedlogu!')).toBeInTheDocument()
    expect(input()).toHaveValue('')
  }
)

test('retains the suggestion after an error and allows retry', async () => {
  request
    .mockResolvedValueOnce({ ok: false })
    .mockResolvedValueOnce({ ok: true })
  enter('abcde')
  submit()
  await waitFor(() =>
    expect(screen.getByRole('status')).toHaveTextContent('nije uspjelo')
  )
  expect(input()).toHaveValue('abcde')
  submit()
  expect(await screen.findByText('Hvala na prijedlogu!')).toBeInTheDocument()
})
