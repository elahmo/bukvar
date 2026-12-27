// A blocked read must never lead to overwriting an unreadable saved record.
// Keep only affected keys in memory; other keys (notably stats) may still work.
export function createStorage() {
  const temporary = new Map<string, string | null>()
  const listeners = new Set<() => void>()

  function fallback(key: string, value: string | null) {
    const firstFailure = temporary.size === 0
    temporary.set(key, value)
    if (firstFailure) {
      // A component may have discovered the problem while rendering.
      queueMicrotask(() => listeners.forEach((notify) => notify()))
    }
  }

  function write(key: string, value: string | null) {
    if (!temporary.has(key)) {
      try {
        if (value === null) localStorage.removeItem(key)
        else localStorage.setItem(key, value)
        return
      } catch {
        // SecurityError (blocked storage) or QuotaExceededError.
      }
    }
    fallback(key, value)
  }

  return {
    getItem(key: string) {
      if (temporary.has(key)) return temporary.get(key) ?? null
      try {
        return localStorage.getItem(key)
      } catch {
        fallback(key, null)
        return null
      }
    },
    setItem: write,
    removeItem: (key: string) => write(key, null),
    isTemporary: () => temporary.size > 0,
    onFailure(notify: () => void) {
      listeners.add(notify)
      return () => {
        listeners.delete(notify)
      }
    },
    // Preserve the original before allowing the game to replace a damaged save.
    preserve(key: string, raw: string) {
      try {
        localStorage.setItem(`${key}:recovery`, raw)
      } catch {
        fallback(key, null)
      }
    },
  }
}

export const storage = createStorage()
