import { Switch } from '@headlessui/react'
import { ChevronRightIcon, RefreshIcon } from '@heroicons/react/outline'
import { useState, useRef, useLayoutEffect } from 'react'
import { BackupPanel } from './BackupPanel'
import classNames from 'classnames'
import { BaseModal } from './BaseModal'
import type { Accessibility } from '../../lib/useAccessibility'
import {
  SETTINGS_TITLE,
  DARK_MODE_TEXT,
  TIME_TRACKING_SETTING_TEXT,
  TIME_TRACKING_SETTING_DESCRIPTION,
  REFRESH_SETTING_TEXT,
  REFRESH_SETTING_DESCRIPTION,
} from '../../constants/strings'

type Props = {
  isOpen: boolean
  handleClose: () => void
  isDarkMode: boolean
  handleDarkMode: (isDark: boolean) => void
  isTimeTrackingEnabled: boolean
  timingDeferred: boolean
  handleTimeTracking: (enabled: boolean) => void
  handleRefresh: () => void
  onRestore: () => void
  accessibility: Accessibility
  onAccessibilityChange: (key: keyof Accessibility, enabled: boolean) => void
}

const SettingToggle = ({
  label,
  description,
  enabled,
  onChange,
}: {
  label: string
  description?: string
  enabled: boolean
  onChange: (enabled: boolean) => void
}) => {
  return (
    <Switch.Group
      as="div"
      className="flex justify-between items-center gap-4 py-3"
    >
      <div className="text-left">
        <Switch.Label className="cursor-pointer text-base text-gray-800 dark:text-gray-200">
          {label}
        </Switch.Label>
        {description && (
          <Switch.Description className="text-xs text-gray-600 dark:text-gray-300 mt-0.5">
            {description}
          </Switch.Description>
        )}
      </div>
      <Switch
        checked={enabled}
        onChange={onChange}
        className={classNames(
          'relative inline-flex flex-shrink-0 h-6 w-11 border-2 border-transparent rounded-full cursor-pointer transition-colors ease-in-out duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500',
          enabled ? 'bg-indigo-600' : 'bg-gray-500'
        )}
      >
        <span
          aria-hidden="true"
          className={classNames(
            'pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow transform ring-0 transition ease-in-out duration-200',
            enabled ? 'translate-x-5' : 'translate-x-0'
          )}
        />
      </Switch>
    </Switch.Group>
  )
}

export const SettingsModal = ({
  isOpen,
  handleClose,
  isDarkMode,
  handleDarkMode,
  isTimeTrackingEnabled,
  timingDeferred,
  handleTimeTracking,
  handleRefresh,
  onRestore,
  accessibility,
  onAccessibilityChange,
}: Props) => {
  const [backup, setBackup] = useState(false)
  const entry = useRef<HTMLButtonElement>(null)
  useLayoutEffect(() => {
    if (!isOpen) setBackup(false)
  }, [isOpen])
  useLayoutEffect(() => {
    if (!backup) entry.current?.focus()
  }, [backup])
  return (
    <BaseModal
      title={backup ? 'Moji podaci' : SETTINGS_TITLE}
      isOpen={isOpen}
      handleClose={handleClose}
    >
      {backup ? (
        <BackupPanel back={() => setBackup(false)} restored={onRestore} />
      ) : (
        <div className="mt-2 divide-y divide-gray-200 dark:divide-gray-700">
          <SettingToggle
            label={DARK_MODE_TEXT}
            enabled={isDarkMode}
            onChange={handleDarkMode}
          />
          <SettingToggle
            label={TIME_TRACKING_SETTING_TEXT}
            description={
              isTimeTrackingEnabled && timingDeferred
                ? 'Igra je već počela. Mjerenje vremena počinje od sljedeće igre.'
                : TIME_TRACKING_SETTING_DESCRIPTION
            }
            enabled={isTimeTrackingEnabled}
            onChange={handleTimeTracking}
          />
          <SettingToggle
            label="Visoki kontrast"
            description="Oznake na ploči i tastaturi: ✓ pravo mjesto, • drugo mjesto, × nema podudaranja."
            enabled={accessibility.highContrast}
            onChange={(on) => onAccessibilityChange('highContrast', on)}
          />
          <SettingToggle
            label="Veća tastatura"
            description="Veća slova i veće tipke za lakši unos."
            enabled={accessibility.largeKeys}
            onChange={(on) => onAccessibilityChange('largeKeys', on)}
          />
          <SettingToggle
            label="Smanji kretanje"
            description="Isključi animacije, snijeg i konfete."
            enabled={accessibility.reduceMotion}
            onChange={(on) => onAccessibilityChange('reduceMotion', on)}
          />
          <button
            type="button"
            className="flex w-full justify-between items-center gap-4 py-3 text-left text-gray-800 dark:text-gray-200"
            aria-label="Moji podaci"
            ref={entry}
            onClick={() => setBackup(true)}
          >
            <span>
              Moji podaci
              <span className="block text-xs text-gray-600 dark:text-gray-300 mt-0.5">
                Sačuvaj ili vrati sigurnosnu kopiju igre.
              </span>
            </span>
            <ChevronRightIcon
              className="h-5 w-5 mr-2 shrink-0"
              aria-hidden="true"
            />
          </button>
          <div className="flex justify-between items-center gap-4 py-3">
            <div className="text-left">
              <p className="text-base text-gray-800 dark:text-gray-200">
                {REFRESH_SETTING_TEXT}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                {REFRESH_SETTING_DESCRIPTION}
              </p>
            </div>
            <button
              type="button"
              onClick={handleRefresh}
              aria-label={REFRESH_SETTING_TEXT}
              className="flex-shrink-0 rounded-md border border-gray-300 shadow-sm p-2 bg-white text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 dark:bg-gray-800 dark:text-gray-200 dark:border-gray-600 dark:hover:bg-gray-700"
            >
              <RefreshIcon className="h-5 w-5 dark:stroke-white" />
            </button>
          </div>
        </div>
      )}
    </BaseModal>
  )
}
