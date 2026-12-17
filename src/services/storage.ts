/**
 * Resilient storage wrapper with automatic in-memory fallback.
 *
 * Guarantees Open Access operation even when browser `localStorage` is disabled,
 * blocked (incognito / strict Zalo WebView / third-party iframe), or full (QuotaExceededError).
 * Never throws; skips redundant writes when serialized value has not changed.
 */

const memoryStorage = new Map<string, string>();

function getNativeLocalStorage(): Storage | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return null;
    }
    return window.localStorage;
  } catch {
    return null;
  }
}

export function safeGetStorage(key: string): string | null {
  const native = getNativeLocalStorage();
  if (native) {
    try {
      const value = native.getItem(key);
      if (value !== null) {
        memoryStorage.set(key, value);
        return value;
      }
    } catch {
      // Fall back to in-memory storage silently
    }
  }
  return memoryStorage.has(key) ? (memoryStorage.get(key) ?? null) : null;
}

export function safeSetStorage(key: string, value: string): boolean {
  const previousMem = memoryStorage.get(key);
  memoryStorage.set(key, value);

  const native = getNativeLocalStorage();
  if (!native) {
    return false;
  }

  try {
    const existing = previousMem !== undefined ? previousMem : native.getItem(key);
    if (existing === value) {
      return true;
    }
    native.setItem(key, value);
    return true;
  } catch {
    // QuotaExceededError or SecurityError: keep in-memory copy without breaking app
    return false;
  }
}

export function safeRemoveStorage(key: string): void {
  memoryStorage.delete(key);
  const native = getNativeLocalStorage();
  if (!native) return;
  try {
    native.removeItem(key);
  } catch {
    // Ignore restricted storage environments
  }
}

export function readValidatedArrayCache<T>(
  key: string,
  validator: (item: unknown) => item is T
): T[] | null {
  try {
    const raw = safeGetStorage(key);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return null;
    if (!parsed.every(validator)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function readValidatedStringCache(
  key: string,
  validator?: (value: string) => boolean
): string | null {
  const raw = safeGetStorage(key);
  if (!raw) return null;
  if (validator && !validator(raw)) return null;
  return raw;
}

/** Test-only helper to clear the in-memory fallback store between test cases */
export function resetMemoryStorageForTests(): void {
  memoryStorage.clear();
}
