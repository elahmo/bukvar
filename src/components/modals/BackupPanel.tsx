import { useRef, useState } from 'react'
import {
  ChevronLeftIcon,
  DownloadIcon,
  UploadIcon,
  ShareIcon,
  ReplyIcon,
  ExclamationIcon,
} from '@heroicons/react/outline'
import {
  Backup,
  completed,
  createBackup,
  maxBackupBytes,
  parseBackup,
  previousBackupKey,
  restoreBackup,
} from '../../lib/backup'
import { formatPuzzleDay, localDay } from '../../lib/puzzleDate'
import { storage } from '../../lib/storage'
import { getTrophies } from '../../lib/trophies'
import { puzzleDay } from '../../lib/words'
import { usePageFocus } from '../guide/Guide'

const primary = 'guide-primary disabled:opacity-50 disabled:cursor-not-allowed'
const secondary = 'guide-secondary'
const muted = 'text-sm text-slate-600 dark:text-slate-300'
const alert =
  'flex gap-2 rounded-xl p-3 text-sm text-amber-900 bg-amber-50 dark:text-amber-100 dark:bg-amber-900/40'

function fileFor(data: Backup) {
  return new File([JSON.stringify(data)], `Bukvar-${data.day}.json`, {
    type: 'application/json',
  })
}
function canShareFile() {
  try {
    return (
      typeof navigator.share === 'function' &&
      !!navigator.canShare?.({
        files: [new File(['{}'], 'Bukvar.json', { type: 'application/json' })],
      })
    )
  } catch {
    return false
  }
}
function download(file: File) {
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = file.name
  document.body.appendChild(link)
  try {
    link.click()
  } finally {
    link.remove()
    // Give mobile browsers time to start reading the Blob.
    window.setTimeout(() => URL.revokeObjectURL(url), 60000)
  }
}
function readFile(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = reader.onabort = () =>
      reject(new Error('Datoteku nije moguće otvoriti.'))
    reader.readAsText(file)
  })
}

function summary(copy: Backup) {
  return [
    copy.stats.totalGames,
    copy.stats.currentStreak,
    copy.stats.bestStreak,
    Object.keys(copy.stats.activity ?? {}).length,
    copy.favoriteWords.length,
    getTrophies(copy.stats).filter((t) => t.earned).length,
  ]
}
function today(copy: Backup) {
  if (copy.day !== puzzleDay) return 'Nije započeta'
  if (completed(copy)) return 'Završena'
  if (
    copy.game.guesses.length ||
    copy.game.elapsedMs !== null ||
    copy.game.untimed
  )
    return 'U toku'
  return 'Nije započeta'
}
type Preview = { current: Backup; incoming: Backup }
function Comparison({ current, incoming }: Preview) {
  const a = summary(current),
    b = summary(incoming)
  const labels = [
    'Odigrano',
    'Trenutni niz',
    'Najduži niz',
    'Dani u kalendaru',
    'Omiljene riječi',
    'Trofeji',
  ]
  const losesToday =
    today(current) !== 'Nije započeta' &&
    (incoming.day !== puzzleDay ||
      today(incoming) !== today(current) ||
      current.game.guesses.join() !== incoming.game.guesses.join())
  const created = new Date(incoming.createdAt)
  return (
    <>
      <h3 className="font-semibold">Pregled kopije</h3>
      <p className={muted}>
        <time dateTime={incoming.createdAt}>
          {formatPuzzleDay(localDay(created))} u{' '}
          {created.toTimeString().slice(0, 5)}
        </time>
      </p>
      <table className="w-full text-sm text-right tabular-nums">
        <thead>
          <tr className="text-xs text-slate-600 dark:text-slate-300">
            <th className="text-left py-2" scope="col">
              Pregled
            </th>
            <th scope="col">Na uređaju</th>
            <th scope="col">U kopiji</th>
          </tr>
        </thead>
        <tbody>
          {labels.map((label, i) => (
            <tr
              key={label}
              className="border-t border-slate-200 dark:border-slate-600"
            >
              <th className="text-left font-normal py-1.5" scope="row">
                {label}
              </th>
              <td>{a[i]}</td>
              <td className="font-bold text-blue-800 dark:text-blue-200">
                {b[i]}
              </td>
            </tr>
          ))}
          <tr className="border-t border-slate-200 dark:border-slate-600">
            <th className="text-left font-normal py-1.5" scope="row">
              Današnja igra
            </th>
            <td className="text-xs pl-2">{today(current)}</td>
            <td className="text-xs pl-2">{today(incoming)}</td>
          </tr>
        </tbody>
      </table>
      <div className={alert}>
        <ExclamationIcon className="w-5 h-5 shrink-0" aria-hidden="true" />
        <div>
          {b.some((n, i) => n < a[i]) && (
            <p className="font-bold mb-1">Dio tvog napretka nije u kopiji.</p>
          )}
          {losesToday && (
            <p className="font-bold mb-1">
              Današnja igra na uređaju bit će zamijenjena.
            </p>
          )}
          Rezultati se ne spajaju. Do sljedeće zamjene ovdje možeš vratiti
          prethodne podatke.
        </div>
      </div>
    </>
  )
}

export function BackupPanel({
  back,
  restored,
}: {
  back: () => void
  restored: () => void
}) {
  const [preview, setPreview] = useState<Preview | null>(null)
  const [confirmed, setConfirmed] = useState(false)
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const [shareable] = useState(canShareFile)
  const [previous] = useState(() => storage.getItem(previousBackupKey))
  const input = useRef<HTMLInputElement>(null)
  const page = usePageFocus(preview ? 'preview' : 'backup')
  const temporary = storage.isTemporary()
  function clear() {
    setError('')
    setStatus('')
    setConfirmed(false)
  }
  function cancel() {
    clear()
    setPreview(null)
  }
  async function save(share: boolean) {
    clear()
    let copy: Backup
    try {
      copy = createBackup()
    } catch (e) {
      setError((e as Error).message)
      return
    }
    try {
      const file = fileFor(copy)
      if (share) {
        setBusy(true)
        await navigator.share({ files: [file] })
      } else {
        download(file)
        setStatus('Preuzimanje je pokrenuto. Provjeri je li kopija sačuvana.')
      }
    } catch (e) {
      if ((e as Error).name !== 'AbortError')
        setError(
          share
            ? 'Kopiju nije moguće podijeliti. Pokušaj je preuzeti.'
            : 'Kopiju nije moguće sačuvati. Provjeri podatke i dozvole preglednika.'
        )
    } finally {
      setBusy(false)
    }
  }
  async function inspect(source: File | string) {
    clear()
    setBusy(true)
    try {
      if (typeof source !== 'string' && source.size > maxBackupBytes)
        throw new Error(
          'Datoteka je prevelika. Odaberi kopiju Bukvara do 1 MB.'
        )
      const incoming = parseBackup(
        typeof source === 'string' ? source : await readFile(source)
      )
      setPreview({ incoming, current: createBackup() })
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  function apply() {
    if (!preview || !confirmed) return
    try {
      restoreBackup(preview.incoming, preview.current)
    } catch (e) {
      setError((e as Error).message)
      setConfirmed(false)
      return
    }
    restored()
  }
  return (
    <div
      ref={page}
      tabIndex={-1}
      className="news-page space-y-3 text-left text-gray-900 dark:text-gray-100"
    >
      <button
        type="button"
        className="absolute top-1.5 left-1.5 p-2.5 rounded-full"
        aria-label={preview ? 'Nazad na moje podatke' : 'Nazad na postavke'}
        onClick={preview ? cancel : back}
      >
        <ChevronLeftIcon className="h-6 w-6" aria-hidden="true" />
      </button>
      {preview ? (
        <>
          <Comparison {...preview} />
          <label className="flex gap-3 items-center py-1 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(event) => setConfirmed(event.target.checked)}
              className="shrink-0 h-5 w-5"
            />
            Želim da kopija zamijeni podatke i postavke na ovom uređaju.
          </label>
          {error && (
            <p role="alert" className={alert}>
              {error}
            </p>
          )}
          <button
            type="button"
            className={primary}
            disabled={!confirmed || temporary}
            onClick={apply}
          >
            Potvrdi zamjenu
          </button>
          <button type="button" className="guide-link" onClick={cancel}>
            Odustani
          </button>
        </>
      ) : (
        <>
          <p className={muted}>
            Prenesi statistiku, nizove, kalendar, trofeje, rječnik i postavke na
            drugi uređaj. Kopija čuva i potvrđene pokušaje iz današnje igre.
          </p>
          {temporary && (
            <p role="alert" className={alert}>
              Podaci se čuvaju privremeno. Možeš preuzeti kopiju, ali vraćanje
              nije dostupno.
            </p>
          )}
          <button
            type="button"
            className={primary}
            disabled={busy}
            onClick={() => save(false)}
          >
            <DownloadIcon aria-hidden="true" /> Sačuvaj podatke
          </button>
          {shareable && (
            <button
              type="button"
              className={secondary}
              disabled={busy}
              onClick={() => save(true)}
            >
              <ShareIcon aria-hidden="true" />
              Podijeli kopiju
            </button>
          )}
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Čuvaj datoteku na sigurnom. Bukvar je ne šalje na server.
          </p>
          <div className="border-t border-slate-200 dark:border-slate-600 pt-4 space-y-3">
            <p className={muted}>
              Odaberi datoteku Bukvara (.json). Prije zamjene vidjet ćeš pregled
              podataka.
            </p>
            <input
              hidden
              ref={input}
              type="file"
              accept=".json,application/json"
              aria-label="Sigurnosna kopija Bukvara"
              onChange={(event) => {
                const file = event.target.files?.[0]
                event.target.value = ''
                if (file) inspect(file)
              }}
            />
            <button
              type="button"
              className={secondary}
              disabled={busy || temporary}
              onClick={() => input.current?.click()}
            >
              <UploadIcon aria-hidden="true" />
              Vrati podatke
            </button>
            {previous && (
              <button
                type="button"
                className="guide-link"
                disabled={busy || temporary}
                onClick={() => inspect(previous)}
              >
                <ReplyIcon className="w-5 h-5" aria-hidden="true" />
                Vrati prethodne podatke
              </button>
            )}
          </div>
          {error && (
            <p role="alert" className={alert}>
              {error}
            </p>
          )}
          <p role="status" className={muted}>
            {busy ? 'Sačekaj…' : status}
          </p>
        </>
      )}
    </div>
  )
}
