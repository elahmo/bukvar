import classNames from 'classnames'

type Props = {
  index: number
  size: number // your bar width contribution (0..~90)
  label: string
  communityCount?: number
  ghostSize?: number // community bar width (0..~90), drawn faintly behind
  highlight?: boolean // today's solved row -> orange
}

export const Progress = ({
  index,
  size,
  label,
  ghostSize,
  highlight,
  communityCount,
}: Props) => {
  return (
    <div
      role="img"
      aria-label={`Broj pokušaja: ${index + 1}. Tvoje pobjede: ${label}.${
        communityCount !== undefined ? ` Svi danas: ${communityCount}.` : ''
      }${highlight ? ' Tvoj današnji rezultat.' : ''}`}
      className="flex justify-left mx-1 my-0.5 items-center"
    >
      <div
        className={classNames('items-center justify-center w-2', {
          'text-orange-700 dark:text-orange-300 font-bold': highlight,
        })}
      >
        {index + 1}
      </div>
      <div className="relative rounded-full w-full ml-2">
        {ghostSize !== undefined && (
          <div
            style={{ width: `${5 + ghostSize}%` }}
            className="absolute inset-y-0 left-0 bg-slate-400 opacity-30 rounded-l-full"
          />
        )}
        <div
          style={{ width: `${5 + size}%` }}
          className={classNames(
            'relative text-xs font-medium text-center p-0.5 rounded-l-full',
            highlight ? 'bg-orange-700 text-white' : 'bg-blue-600 text-white'
          )}
        >
          {label}
        </div>
      </div>
    </div>
  )
}
