import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { track } from '../../lib/analytics'
import {
  ArrowRightIcon,
  BookOpenIcon,
  ChevronLeftIcon,
  ClockIcon,
  PlayIcon,
  PlusCircleIcon,
} from '@heroicons/react/outline'
import {
  TIME_TRACKING_CONSENT_HINT,
  TIME_TRACKING_SETTING_TEXT,
} from '../../constants/strings'
import { solution } from '../../lib/words'
import book from './art/book.svg'
import trophy from './art/trophy.svg'
import './Guide.css'

// Both examples have the same feedback. Never use the live board, timer or
// guess handler, even when replaying the exercise halfway through a puzzle.
export function practiceWords(today: string) {
  return today === 'BIǇKA' || today === 'BUKVA'
    ? { guess: 'KǊIGA', answer: 'KUGLA' }
    : { guess: 'BIǇKA', answer: 'BUKVA' }
}
const { guess, answer } = practiceWords(solution)
const letters = Array.from(guess, (l) => l.normalize('NFKC'))
const feedback = ['correct', 'absent', 'absent', 'present', 'correct'] as const
const marks = { correct: '✓', present: '•', absent: '×' }
const explanations = letters.map((letter, i) => {
  switch (feedback[i]) {
    case 'correct':
      return `Slovo ${letter} je na pravom mjestu.`
    case 'present':
      return `Slovo ${letter} je u riječi, ali nije na četvrtom mjestu.`
    case 'absent':
      return `${
        letter.length > 1 ? `${letter} je jedno slovo. ` : ''
      }U traženoj riječi nema slova ${letter}.`
  }
})

// Move focus to the start of a new page in the same Headless UI dialog.
export function usePageFocus(page: string) {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const dialog = ref.current?.closest('[role="dialog"]')
    if (dialog) dialog.scrollTop = 0
    ref.current?.focus({ preventScroll: true })
  }, [page])
  return ref
}

export const Tiles = ({
  word,
  correct = false,
}: {
  word: string
  correct?: boolean
}) => (
  <span
    className="guide-tiles"
    role="img"
    aria-label={word.normalize('NFKC').replace(/_/g, ' – ')}
  >
    {Array.from(word, (letter, i) => (
      <span
        key={i}
        aria-hidden="true"
        className={`guide-tile ${
          letter === '_' && word.indexOf('_') === i ? 'next' : ''
        } ${letter.normalize('NFKC').length > 1 ? 'wide' : ''}`}
        data-status={correct && letter !== '_' ? 'correct' : undefined}
      >
        {letter === '_' ? '' : letter.normalize('NFKC')}
      </span>
    ))}
  </span>
)

function Digraphs() {
  return (
    <div className="guide-note">
      <BookOpenIcon aria-hidden="true" />
      <p>
        <strong>DŽ, LJ i NJ</strong> zauzimaju po jedno polje. Zato{' '}
        {letters.join('')} ima pet slova.
      </p>
    </div>
  )
}

function Feedback() {
  const [picked, setPicked] = useState<number | null>(null)
  return (
    <>
      <div className="guide-tiles guide-reveal">
        {letters.map((letter, i) => (
          <button
            key={i}
            type="button"
            className={`guide-tile ${letter.length > 1 ? 'wide' : ''}`}
            data-status={feedback[i]}
            aria-label={explanations[i]}
            aria-pressed={picked === i}
            onClick={() => setPicked(i)}
          >
            {letter}
            <small aria-hidden="true">{marks[feedback[i]]}</small>
          </button>
        ))}
      </div>
      <ul className="guide-legend">
        <li>
          <span data-status="correct" aria-hidden="true">
            ✓
          </span>
          <p>
            <strong>{letters[0]}</strong> i <strong>{letters[4]}</strong> su na
            pravom mjestu.
          </p>
        </li>
        <li>
          <span data-status="present" aria-hidden="true">
            •
          </span>
          <p>
            <strong>{letters[3]}</strong> je u riječi, ali ne ovdje.
          </p>
        </li>
        <li>
          <span data-status="absent" aria-hidden="true">
            ×
          </span>
          <p>
            U riječi nema <strong>{letters[2]}</strong> ni{' '}
            <strong>{letters[1]}</strong>.
          </p>
        </li>
      </ul>
      <p className="guide-hint" role="status">
        {picked === null
          ? 'Dodirni slovo za dodatno objašnjenje.'
          : explanations[picked]}
      </p>
    </>
  )
}

export function Instructions({
  replay,
  about,
}: {
  replay: () => void
  about: () => void
}) {
  return (
    <div className="guide">
      <p>
        Pogodi riječ od pet slova u šest pokušaja. Nakon svakog pokušaja boje
        pokazuju gdje je koje slovo.
      </p>
      <Feedback />
      <Digraphs />
      <p className="guide-small">
        Za oznake na ploči i tastaturi uključi visoki kontrast u postavkama.
      </p>
      <p className="guide-small">
        Novu riječ možeš predložiti pomoću dugmeta{' '}
        <PlusCircleIcon
          aria-label="Predloži novu riječ"
          className="inline h-5 w-5"
        />{' '}
        iznad ploče.
      </p>
      <button className="guide-secondary mt-4" type="button" onClick={replay}>
        <PlayIcon aria-hidden="true" />
        Isprobaj primjer
      </button>
      <button className="guide-link" type="button" onClick={about}>
        O igri
      </button>
    </div>
  )
}

function Practice({ send }: { send: () => void }) {
  const [entered, setEntered] = useState(0)
  const [mistake, setMistake] = useState(false)
  const word =
    answer.slice(0, entered + 1) + '_'.repeat(3 - entered) + answer[4]
  const choices = [answer[2], answer[3], answer[1]]
  const controls = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (entered > 0)
      controls.current
        ?.querySelector<HTMLButtonElement>('button:not(:disabled)')
        ?.focus()
  }, [entered])
  function choose(letter: string) {
    const correct = answer[entered + 1] === letter
    setMistake(!correct)
    if (correct) setEntered(entered + 1)
  }
  return (
    <>
      <h3>Šta kažu boje?</h3>
      <Feedback />
      <div className="guide-practice" ref={controls}>
        <h4>Sad složi riječ {answer}.</h4>
        <p>Dodirni slova redom da popuniš polja.</p>
        <Tiles word={word} correct />
        {entered === 3 ? (
          <button className="guide-primary" type="button" onClick={send}>
            Pošalji
          </button>
        ) : (
          <>
            <div className="flex justify-center gap-2">
              {choices.map((letter) => (
                <button
                  type="button"
                  key={letter}
                  className="guide-choice"
                  disabled={word.includes(letter)}
                  onClick={() => choose(letter)}
                >
                  {letter}
                </button>
              ))}
            </div>
            <p className="guide-small" role="status">
              {mistake
                ? `Probaj slovo ${answer[entered + 1]}.`
                : `Popunjeno: ${entered}/3`}
            </p>
          </>
        )}
      </div>
    </>
  )
}

type Step = 'welcome' | 'example' | 'practice' | 'won' | 'ready'
type Props = { replay: boolean; finish: (timed: boolean) => void }
export function Guide({ replay, finish }: Props) {
  const [step, setStep] = useState<Step>(replay ? 'example' : 'welcome')
  const [timed, setTimed] = useState(false)
  const welcome = step === 'welcome'
  const final = step === 'won' || step === 'ready'
  const progress = welcome ? 1 : final ? 3 : 2
  const page = usePageFocus(step)
  const source = replay ? 'replay' : 'onboarding'
  // Count each milestone once, even if a player goes back and tries again.
  const visited = useRef(new Set<Step>())
  useEffect(() => {
    if (visited.current.has(step)) return
    visited.current.add(step)
    track('guideStep', { source, step: step === 'ready' ? 'skipped' : step })
  }, [source, step])
  function previous() {
    if (replay && step === 'example') return skip()
    setStep(
      step === 'practice' ? 'example' : step === 'won' ? 'practice' : 'welcome'
    )
  }
  function skip() {
    if (replay) {
      track('guideStep', { source, step: 'skipped' })
      finish(false)
    } else setStep('ready')
  }
  return (
    <div
      className="guide guide-flow"
      tabIndex={-1}
      ref={page}
      onKeyDown={(event) => {
        if (
          step !== 'practice' ||
          event.repeat ||
          event.ctrlKey ||
          event.metaKey ||
          event.altKey ||
          event.key.length !== 1
        )
          return
        const keys =
          event.currentTarget.querySelectorAll<HTMLButtonElement>(
            '.guide-choice'
          )
        const match = Array.from(keys).find(
          (key) => key.textContent === event.key.toUpperCase()
        )
        if (match) {
          event.preventDefault()
          match.click()
        }
      }}
    >
      <div className="guide-top">
        {!welcome && (
          <button type="button" aria-label="Nazad" onClick={previous}>
            <ChevronLeftIcon aria-hidden="true" />
          </button>
        )}
        <div
          className="guide-progress"
          role="img"
          aria-label={`Korak ${progress} od 3`}
        >
          {[1, 2, 3].map((n) => (
            <span
              key={n}
              className={
                n === progress ? 'current' : n < progress ? 'complete' : ''
              }
            />
          ))}
        </div>
        {!welcome && !final && (
          <button type="button" onClick={skip}>
            {replay ? 'Završi' : 'Preskoči'}
          </button>
        )}
      </div>
      {welcome && (
        <>
          <img className="guide-art" src={book} alt="" />
          <h3>Dobro došli u Bukvar!</h3>
          <p className="text-base">
            Svaki dan jedna nova riječ.
            <br />
            Pet slova. Šest pokušaja.
          </p>
          <button
            type="button"
            className="guide-primary mt-6"
            onClick={() => setStep('example')}
          >
            Isprobaj igru <ArrowRightIcon aria-hidden="true" />
          </button>
          <button type="button" className="guide-link mt-1" onClick={skip}>
            Već znam igrati
          </button>
        </>
      )}
      {step === 'example' && (
        <>
          <h3>Probaj jedan potez</h3>
          <p>
            Prva riječ je već upisana. Pošalji je i pogledaj šta otkrivaju boje.
          </p>
          <Tiles word={guess} />
          <Digraphs />
          <button
            type="button"
            className="guide-primary mt-4"
            onClick={() => setStep('practice')}
          >
            Pošalji
          </button>
          <p className="guide-small">
            Ovo je vježba. Ne utiče na tvoju statistiku.
          </p>
        </>
      )}
      {step === 'practice' && <Practice send={() => setStep('won')} />}
      {final && (
        <>
          <img
            className="guide-art small"
            alt=""
            src={step === 'won' ? trophy : book}
          />
          <h3>{step === 'won' ? 'Odlično!' : 'Sve je spremno!'}</h3>
          {step === 'won' ? (
            <div className="guide-reveal">
              <Tiles word={answer} correct />
              <p>Pogodak iz drugog pokušaja!</p>
            </div>
          ) : (
            <p>Nova riječ te čeka svaki dan.</p>
          )}
          {replay ? (
            <button
              type="button"
              className="guide-primary mt-4"
              onClick={() => finish(false)}
            >
              Nazad na upute
            </button>
          ) : (
            <>
              <button
                type="button"
                className="guide-timer"
                role="switch"
                aria-checked={timed}
                aria-label={TIME_TRACKING_SETTING_TEXT}
                aria-describedby="guide-clock"
                onClick={() => setTimed(!timed)}
              >
                <ClockIcon aria-hidden="true" />
                <span className="flex-1">
                  <strong>{TIME_TRACKING_SETTING_TEXT}</strong>
                  <span
                    id="guide-clock"
                    className="block mt-1 text-xs text-slate-600 dark:text-slate-300"
                  >
                    Štoperica kreće s prvim slovom. Pauzira kad napustiš igru.
                  </span>
                </span>
                <span className="guide-switch" aria-hidden="true" />
              </button>
              <button
                type="button"
                className="guide-primary"
                onClick={() => {
                  track('guideStep', { source, step: 'play' })
                  finish(timed)
                }}
              >
                Zaigraj!
              </button>
              <p className="guide-small">{TIME_TRACKING_CONSENT_HINT}</p>
            </>
          )}
        </>
      )}
    </div>
  )
}
