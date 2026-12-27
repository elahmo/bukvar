import { useEffect, useState } from 'react'
import { storage } from './storage'

const defaults = { highContrast: false, largeKeys: false, reduceMotion: false }
export type Accessibility = typeof defaults

function load(): Accessibility {
  try {
    const saved = JSON.parse(storage.getItem('accessibility') || '{}')
    return {
      highContrast: saved.highContrast === true,
      largeKeys: saved.largeKeys === true,
      reduceMotion: saved.reduceMotion === true,
    }
  } catch {
    return defaults
  }
}

export function useAccessibility() {
  const [settings, setSettings] = useState(load)
  useEffect(() => {
    // Dialogs (including the example tiles) render outside the app root.
    const root = document.documentElement.classList
    root.toggle('high-contrast', settings.highContrast)
    root.toggle('large-keys', settings.largeKeys)
    root.toggle('reduce-motion', settings.reduceMotion)
    return () => root.remove('high-contrast', 'large-keys', 'reduce-motion')
  }, [settings])

  function update(key: keyof Accessibility, enabled: boolean) {
    const next = { ...settings, [key]: enabled }
    setSettings(next)
    storage.setItem('accessibility', JSON.stringify(next))
  }
  return { settings, update }
}
