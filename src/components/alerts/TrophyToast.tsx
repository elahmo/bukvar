import { Transition } from '@headlessui/react'
import { SparklesIcon } from '@heroicons/react/solid'
import type { Trophy } from '../../lib/trophies'
import './TrophyToast.css'

type Props = {
  trophies: Trophy[]
  details: string
  isOpen: boolean
}

export const TrophyToast = ({ trophies, details, isOpen }: Props) => {
  const [first, ...more] = trophies
  return (
    <div
      role="status"
      aria-atomic="true"
      className="trophy-toast fixed inset-x-0 mx-auto pointer-events-none"
    >
      <Transition
        show={isOpen}
        appear
        enter="transition ease-out duration-300"
        enterFrom="opacity-0 -translate-y-2"
        enterTo="opacity-100 translate-y-0"
        leave="transition ease-in duration-150"
        leaveFrom="opacity-100"
        leaveTo="opacity-0"
      >
        <div className="trophy-prize flex items-center gap-3 rounded-2xl border px-3 py-2 shadow-lg">
          <span className="trophy-prize-icon" aria-hidden="true">
            {first.icon}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1 text-[11px] font-bold tracking-wider uppercase text-amber-800 dark:text-amber-300">
              <SparklesIcon className="w-4 h-4" aria-hidden="true" />
              {more.length ? 'Novi trofeji!' : 'Novi trofej!'}
            </div>
            <strong className="block text-base leading-tight">
              {first.name}
            </strong>
            {more.length > 0 && (
              <span className="sr-only">
                , {more.map((t) => t.name).join(', ')}
              </span>
            )}
            {details && (
              <p className="mt-0.5 whitespace-pre-line text-xs">{details}</p>
            )}
          </div>
          {more.length > 0 && (
            <span
              aria-hidden="true"
              className="rounded-full bg-amber-200 px-2 py-1 text-sm font-bold text-amber-900"
            >
              +{more.length}
            </span>
          )}
        </div>
      </Transition>
    </div>
  )
}
