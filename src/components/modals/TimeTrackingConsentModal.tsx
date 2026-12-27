import { BaseModal } from './BaseModal'
import {
  TIME_TRACKING_CONSENT_TITLE,
  TIME_TRACKING_CONSENT_BODY,
  TIME_TRACKING_CONSENT_HINT,
  TIME_TRACKING_CONSENT_ENABLE,
  TIME_TRACKING_CONSENT_DISABLE,
} from '../../constants/strings'

type Props = {
  isOpen: boolean
  handleEnable: () => void
  handleDisable: () => void
}

export const TimeTrackingConsentModal = ({
  isOpen,
  handleEnable,
  handleDisable,
}: Props) => {
  return (
    <BaseModal
      title={TIME_TRACKING_CONSENT_TITLE}
      isOpen={isOpen}
      handleClose={() => {}}
      dismissible={false}
    >
      <p className="mx-auto mt-3 max-w-xs text-sm text-slate-600 dark:text-slate-300">
        {TIME_TRACKING_CONSENT_BODY}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={handleDisable}
          className="flex-1 min-h-[44px] rounded-lg border border-slate-300 px-2 py-2 bg-slate-100 font-semibold text-slate-900 hover:bg-slate-200 dark:bg-slate-900 dark:text-white dark:border-slate-600 dark:hover:bg-slate-700"
        >
          {TIME_TRACKING_CONSENT_DISABLE}
        </button>
        <button
          type="button"
          onClick={handleEnable}
          className="flex-1 min-h-[44px] rounded-lg px-2 py-2 bg-indigo-600 font-semibold text-white hover:bg-indigo-700"
        >
          {TIME_TRACKING_CONSENT_ENABLE}
        </button>
      </div>
      <p className="text-xs text-slate-600 mt-3 dark:text-slate-300">
        {TIME_TRACKING_CONSENT_HINT}
      </p>
    </BaseModal>
  )
}
