import { useState } from 'react'
import { isWordPresent } from '../../lib/words'
import { BaseModal } from './BaseModal'

type Props = {
  isOpen: boolean
  handleClose: () => void
}

type Submission = 'idle' | 'duplicate' | 'pending' | 'sent' | 'failed'

export const SuggestWordModal = ({ isOpen, handleClose }: Props) => {
  const [word, setWord] = useState('')
  const [state, setState] = useState<Submission>('idle')
  const pending = state === 'pending'
  // Use one character per Bosnian letter for counting and dictionary lookup.
  const key = word
    .trim()
    .normalize('NFC')
    .toLowerCase()
    .replace(/lj/g, 'ǉ')
    .replace(/nj/g, 'ǌ')
    .replace(/dž/g, 'ǆ')
  const invalid = /[^abcčćdǆđefghijklǉmnǌoprsštuvzž]/.test(key)
  const valid = !invalid && key.length === 5

  async function submit() {
    if (!valid || pending || state === 'duplicate') return
    if (isWordPresent(key)) {
      setState('duplicate')
      return
    }
    setState('pending')
    // Keep the existing API payload in everyday spelling, including digraphs.
    const value = key
      .replace(/ǉ/g, 'lj')
      .replace(/ǌ/g, 'nj')
      .replace(/ǆ/g, 'dž')
    try {
      const response = await fetch('https://forms.novalic.xyz/words', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ value }),
      })
      if (!response.ok) throw new Error('Submission failed')
      setWord('')
      setState('sent')
    } catch {
      setState('failed')
    }
  }

  const error = invalid
    ? 'Koristi samo slova bosanske abecede.'
    : key.length > 5
    ? 'Riječ je preduga. Unesi pet slova.'
    : state === 'duplicate'
    ? 'Ova riječ je već na listi.'
    : state === 'failed'
    ? 'Slanje nije uspjelo. Pokušaj ponovo.'
    : ''

  return (
    <BaseModal
      title="Predloži novu riječ"
      isOpen={isOpen}
      handleClose={handleClose}
    >
      <p
        id="suggest-hint"
        className="mt-3 text-sm text-left text-slate-600 dark:text-slate-300"
      >
        Unesi riječ od pet slova. DŽ, LJ i NJ računaju se kao jedno slovo.
      </p>
      <form
        className="mt-4 flex gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          submit()
        }}
      >
        <div className="relative min-w-0 flex-1">
          <input
            type="text"
            required
            aria-label="Unesi novu riječ"
            aria-describedby="suggest-hint suggest-count suggest-feedback"
            aria-invalid={invalid || key.length > 5 || state === 'duplicate'}
            placeholder="Nova riječ"
            value={word}
            readOnly={pending}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            onChange={(event) => {
              setWord(event.target.value)
              setState('idle')
            }}
            className="w-full min-h-[44px] pl-3 pr-12 border rounded-lg bg-slate-100 text-slate-900 placeholder:text-slate-500 border-slate-400 dark:text-white dark:bg-slate-900 dark:border-slate-500 dark:placeholder:text-slate-400"
          />
          <span
            id="suggest-count"
            className="absolute inset-y-0 right-3 flex items-center text-xs tabular-nums text-slate-600 dark:text-slate-300 pointer-events-none"
            aria-live="polite"
          >
            {invalid ? '–' : key.length}/5
          </span>
        </div>
        <button
          type="submit"
          disabled={!valid || pending || state === 'duplicate'}
          className="min-h-[44px] px-4 font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {pending ? 'Slanje…' : 'Pošalji'}
        </button>
      </form>
      <div role="status" id="suggest-feedback" className="text-left text-sm">
        {error && (
          <p className="mt-2 text-red-700 dark:text-orange-300">{error}</p>
        )}
        {state === 'sent' && (
          <p className="mt-2 text-green-800 dark:text-green-300">
            Hvala na prijedlogu!
          </p>
        )}
      </div>
    </BaseModal>
  )
}
