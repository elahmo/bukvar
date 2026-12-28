import { render, screen, fireEvent } from '@testing-library/react'
import { SettingsModal } from './SettingsModal'
import {
  createBackup,
  previousBackupKey,
  maxBackupBytes,
} from '../../lib/backup'
import {
  SETTINGS_TITLE,
  DARK_MODE_TEXT,
  TIME_TRACKING_SETTING_TEXT,
  REFRESH_SETTING_TEXT,
} from '../../constants/strings'

const renderModal = (overrides = {}) => {
  const props = {
    isOpen: true,
    handleClose: jest.fn(),
    isDarkMode: false,
    handleDarkMode: jest.fn(),
    isTimeTrackingEnabled: false,
    timingDeferred: false,
    handleTimeTracking: jest.fn(),
    handleRefresh: jest.fn(),
    onRestore: jest.fn(),
    accessibility: {
      highContrast: false,
      largeKeys: false,
      reduceMotion: false,
    },
    onAccessibilityChange: jest.fn(),
    ...overrides,
  }
  render(<SettingsModal {...props} />)
  return props
}

describe('SettingsModal', () => {
  test('renders title and preferences when open', () => {
    renderModal()
    expect(screen.getByText(SETTINGS_TITLE)).toBeInTheDocument()
    expect(screen.getByText(DARK_MODE_TEXT)).toBeInTheDocument()
    expect(screen.getByText(TIME_TRACKING_SETTING_TEXT)).toBeInTheDocument()
  })

  test.each([
    ['Visoki kontrast', 'highContrast'],
    ['Veća tastatura', 'largeKeys'],
    ['Smanji kretanje', 'reduceMotion'],
  ])(
    '%s has an accessible description and toggles independently',
    (name, key) => {
      const props = renderModal()
      const toggle = screen.getByRole('switch', { name })
      expect(toggle).toHaveAccessibleDescription()
      fireEvent.click(toggle)
      expect(props.onAccessibilityChange).toHaveBeenCalledWith(key, true)
    }
  )

  test('does not render when closed', () => {
    renderModal({ isOpen: false })
    expect(screen.queryByText(SETTINGS_TITLE)).not.toBeInTheDocument()
  })

  test('dark mode toggle calls handleDarkMode with the flipped value', () => {
    const props = renderModal({ isDarkMode: false })
    fireEvent.click(screen.getByRole('switch', { name: DARK_MODE_TEXT }))
    expect(props.handleDarkMode).toHaveBeenCalledWith(true)
  })

  test('dark mode toggle turns off when currently on', () => {
    const props = renderModal({ isDarkMode: true })
    fireEvent.click(screen.getByRole('switch', { name: DARK_MODE_TEXT }))
    expect(props.handleDarkMode).toHaveBeenCalledWith(false)
  })

  test('time tracking toggle calls handleTimeTracking with the flipped value', () => {
    const props = renderModal({ isTimeTrackingEnabled: false })
    fireEvent.click(
      screen.getByRole('switch', { name: TIME_TRACKING_SETTING_TEXT })
    )
    expect(props.handleTimeTracking).toHaveBeenCalledWith(true)
  })

  test('time tracking toggle turns off when currently on', () => {
    const props = renderModal({ isTimeTrackingEnabled: true })
    fireEvent.click(
      screen.getByRole('switch', { name: TIME_TRACKING_SETTING_TEXT })
    )
    expect(props.handleTimeTracking).toHaveBeenCalledWith(false)
  })

  test('toggles reflect the current state via aria-checked', () => {
    renderModal({ isDarkMode: true, isTimeTrackingEnabled: false })
    expect(
      screen.getByRole('switch', { name: DARK_MODE_TEXT })
    ).toHaveAttribute('aria-checked', 'true')
    expect(
      screen.getByRole('switch', { name: TIME_TRACKING_SETTING_TEXT })
    ).toHaveAttribute('aria-checked', 'false')
  })

  test('renders the refresh row and calls handleRefresh on click', () => {
    const props = renderModal()
    fireEvent.click(screen.getByRole('button', { name: REFRESH_SETTING_TEXT }))
    expect(props.handleRefresh).toHaveBeenCalledTimes(1)
  })
})

describe('Moji podaci', () => {
  const button = (name: string) => screen.getByRole('button', { name })
  function open() {
    const props = renderModal()
    fireEvent.click(button('Moji podaci'))
    return props
  }
  function select(text: string) {
    const file = new File([text], 'Bukvar.json', { type: 'application/json' })
    fireEvent.change(screen.getByLabelText('Sigurnosna kopija Bukvara'), {
      target: { files: [file] },
    })
  }
  afterEach(() => localStorage.clear())
  test('file preview, cancellation and repeated selection never write until explicitly confirmed', async () => {
    const props = open()
    const file = JSON.stringify({ ...createBackup(), theme: 'dark' })
    select(file)
    await screen.findByText('Pregled kopije')
    expect(button('Potvrdi zamjenu')).toBeDisabled()
    fireEvent.click(screen.getByRole('checkbox'))
    fireEvent.click(button('Odustani'))
    expect(localStorage.length).toBe(0)
    select(file)
    await screen.findByText('Pregled kopije')
    expect(screen.getByRole('checkbox')).not.toBeChecked()
    fireEvent.click(screen.getByRole('checkbox'))
    fireEvent.click(button('Potvrdi zamjenu'))
    expect(props.onRestore).toHaveBeenCalledTimes(1)
    expect(localStorage.theme).toBe('dark')
    expect(
      JSON.parse(localStorage.getItem(previousBackupKey)!).theme
    ).toBeNull()
  })
  test('undo uses the same preview and explicit confirmation', () => {
    localStorage.setItem(previousBackupKey, JSON.stringify(createBackup()))
    localStorage.setItem('theme', 'light')
    open()
    fireEvent.click(button('Vrati prethodne podatke'))
    expect(button('Potvrdi zamjenu')).toBeDisabled()
    fireEvent.click(button('Nazad na moje podatke'))
    fireEvent.click(button('Nazad na postavke'))
    expect(button('Moji podaci')).toHaveFocus()
    expect(localStorage.theme).toBe('light')
  })
  test('rejects oversized and corrupted files without exposing contents or touching storage', async () => {
    open()
    select(' '.repeat(maxBackupBytes + 1))
    expect(screen.getByRole('alert')).toHaveTextContent(/prevelika/)
    select('private invalid data')
    await screen.findByText(/nije ispravna/)
    expect(screen.queryByText(/private/)).toBeNull()
    expect(localStorage.length).toBe(0)
  })
})
