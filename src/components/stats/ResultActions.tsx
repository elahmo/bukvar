import { useEffect, useRef, useState } from 'react'
import {
  CheckIcon,
  ClockIcon,
  DuplicateIcon,
  ShareIcon,
} from '@heroicons/react/outline'
import Countdown from 'react-countdown'
import {
  GAME_COPIED_MESSAGE,
  NEW_WORD_TEXT,
  SHARE_TEXT,
} from '../../constants/strings'
import { canShareResult } from '../../lib/share'
import { track } from '../../lib/analytics'
import { tomorrow } from '../../lib/words'

type Feedback =
  | 'idle'
  | 'pending'
  | 'copied'
  | 'manual'
  | 'shareFailed'
  | 'shareFailedCopied'

async function copyResult(text: string) {
  try {
    if (typeof navigator.clipboard?.writeText !== 'function') return false
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

async function shareResult(text: string) {
  try {
    await navigator.share({ text })
    return 'shared'
  } catch (error) {
    return (error as Error)?.name === 'AbortError' ? 'cancelled' : 'failed'
  }
}

const button =
  'flex flex-1 items-center justify-center gap-2 min-h-[44px] rounded-lg font-semibold disabled:opacity-70'
const primary = 'bg-indigo-600 text-white hover:bg-indigo-700'

export const ResultActions = ({ text }: { text: string }) => {
  const [feedback, setFeedback] = useState<Feedback>('idle')
  const field = useRef<HTMLTextAreaElement>(null)
  const mounted = useRef(true)
  const shareable = canShareResult(text)
  const copied = feedback === 'copied' || feedback === 'shareFailedCopied'
  const manual = feedback === 'manual' || feedback === 'shareFailed'
  const CopyIcon = copied ? CheckIcon : DuplicateIcon
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])
  useEffect(() => {
    if (!copied) return
    const id = setTimeout(() => setFeedback('idle'), 2500)
    return () => clearTimeout(id)
  }, [copied])

  async function send(action: 'copy' | 'share') {
    setFeedback('pending')
    // Start both on the tap: share can consume user activation, and waiting
    // for either promise before starting the other can lose it on mobile.
    const [didCopy, shareOutcome] = await Promise.all([
      copyResult(text),
      action === 'share' ? shareResult(text) : null,
    ])
    track('resultAction', {
      action,
      clipboard: didCopy ? 'copied' : 'unavailable',
      native: shareOutcome ?? 'unused',
    })
    if (!mounted.current) return
    if (shareOutcome === 'failed') {
      setFeedback(didCopy ? 'shareFailedCopied' : 'shareFailed')
    } else if (didCopy) {
      setFeedback('copied')
    } else {
      setFeedback(shareOutcome === 'shared' ? 'idle' : 'manual')
    }
  }

  const copyStyle = copied
    ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
    : shareable
    ? 'border border-slate-300 text-slate-900 bg-slate-100 dark:border-slate-600 dark:bg-slate-900 dark:text-white'
    : primary
  return (
    <div className="mt-3 text-slate-700 dark:text-slate-300">
      <div className="flex justify-center items-center gap-2 text-sm mb-2">
        <ClockIcon aria-hidden="true" className="w-5 h-5" />
        {NEW_WORD_TEXT}
        <Countdown
          className="text-base font-bold tabular-nums text-gray-900 dark:text-gray-100"
          date={tomorrow}
          daysInHours
        />
      </div>
      <div className="flex gap-2">
        <button
          type="button"
          className={`${button} ${copyStyle}`}
          disabled={feedback === 'pending'}
          onClick={() => send('copy')}
        >
          <CopyIcon aria-hidden="true" className="w-5 h-5" />
          {copied ? GAME_COPIED_MESSAGE : 'Kopiraj'}
        </button>
        {shareable && (
          <button
            type="button"
            className={`${button} ${primary}`}
            disabled={feedback === 'pending'}
            aria-label={SHARE_TEXT}
            title="Podijeli rezultat i pokušaj ga kopirati"
            onClick={() => send('share')}
          >
            <ShareIcon aria-hidden="true" className="w-5 h-5" />
            {SHARE_TEXT}
          </button>
        )}
      </div>
      <div role="status" className="text-sm text-left">
        {feedback === 'copied' && (
          <span className="sr-only">Rezultat je kopiran.</span>
        )}
        {feedback === 'shareFailedCopied' && (
          <p className="mt-2">
            Dijeljenje nije uspjelo, ali je rezultat kopiran.
          </p>
        )}
        {feedback === 'shareFailed' && (
          <p className="mt-2">
            Dijeljenje i kopiranje nisu uspjeli. Označi tekst i kopiraj ga
            ručno.
          </p>
        )}
        {feedback === 'manual' && (
          <p className="mt-2">
            Kopiranje nije uspjelo. Označi tekst i kopiraj ga ručno.
          </p>
        )}
      </div>
      {manual && (
        <div className="text-left">
          <textarea
            readOnly
            ref={field}
            aria-label="Rezultat za kopiranje"
            dir="ltr"
            value={text}
            rows={text.split('\n').length}
            className="block w-full mt-2 rounded-lg border border-slate-400 p-2 text-base text-slate-900 bg-slate-100 dark:bg-slate-900 dark:text-white select-text"
          />
          <button
            type="button"
            className="min-h-[44px] text-sm font-semibold text-indigo-700 dark:text-indigo-200"
            onClick={() => {
              field.current?.focus()
              field.current?.select()
            }}
          >
            Označi tekst
          </button>
        </div>
      )}
    </div>
  )
}
