import { CharStatus } from '../lib/statuses'

const feedback = {
  correct: { mark: '✓', label: 'na pravom mjestu' },
  present: { mark: '•', label: 'na drugom mjestu' },
  absent: { mark: '×', label: 'bez podudaranja' },
}

function feedbackFor(status?: CharStatus) {
  if (status && status !== 'enter' && status !== 'delete')
    return feedback[status]
}

export const letterLabel = (value: string, status?: CharStatus) => {
  // Read Bosnian digraphs as LJ, NJ and DŽ rather than Unicode ligatures.
  const letter = value.normalize('NFKC')
  const description = feedbackFor(status)?.label
  return description ? `${letter}: ${description}` : letter
}

export const LetterFeedback = ({ status }: { status?: CharStatus }) => {
  const mark = feedbackFor(status)?.mark
  return mark ? (
    <span className="feedback-mark" aria-hidden="true">
      {mark}
    </span>
  ) : null
}
