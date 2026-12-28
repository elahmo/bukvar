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
    // A restore must reach disk in full, never spill into the per-key fallback.
    // Snapshot everything before writing and undo in reverse order on failure.
    replace(updates: Record<string, string | null>) {
      if (temporary.size)
        throw new Error('Trajno čuvanje podataka nije dostupno.')
      const undo: [string, string | null][] = []
      function persist(key: string, value: string | null) {
        if (value === null) localStorage.removeItem(key)
        else localStorage.setItem(key, value)
        if (localStorage.getItem(key) !== value) throw new Error()
      }
      try {
        const changes = Object.entries(updates).map(([key, value]) => ({
          key,
          value,
          old: localStorage.getItem(key),
        }))
        for (const { key, value, old } of changes) {
          if (value === old) continue
          undo.push([key, old])
          persist(key, value)
        }
      } catch {
        let failed = false
        for (const [key, old] of undo.reverse()) {
          try {
            if (localStorage.getItem(key) !== old) persist(key, old)
          } catch {
            failed = true
          }
        }
        if (failed)
          throw new Error(
            'Vraćanje je prekinuto. Provjeri podatke i postavke preglednika.'
          )
        throw new Error(
          'Podaci nisu zamijenjeni. Provjeri slobodan prostor i postavke preglednika.'
        )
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
