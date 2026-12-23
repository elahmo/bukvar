import classnames from 'classnames'
import { CharStatus } from '../../lib/statuses'
import { LetterFeedback } from '../LetterFeedback'

type Props = {
  value?: string
  status?: CharStatus
}

export const Cell = ({ value, status }: Props) => {
  const classes = classnames(
    'game-cell relative border-solid border-2 flex items-center justify-center mx-0.5 font-bold rounded dark:text-white',
    {
      'bg-white dark:bg-slate-900': !status,
      'border-slate-400 dark:border-slate-500': !status && !value,
      'border-black dark:border-slate-100': value && !status,
      'bg-slate-500 dark:bg-slate-700 text-white border-slate-500 dark:border-slate-700':
        status === 'absent',
      'bg-blue-600 text-white border-blue-600': status === 'correct',
      'bg-orange-700 text-white border-orange-700': status === 'present',
      'cell-animation': !!value,
    }
  )

  return (
    <div className={classes} data-status={status}>
      {value}
      <LetterFeedback status={status} />
    </div>
  )
}
