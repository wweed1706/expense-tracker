export const SESSION_TIMEOUT_MINUTES = 30
export const SESSION_TIMEOUT_MS = SESSION_TIMEOUT_MINUTES * 60 * 1000
export const ACTIVITY_THROTTLE_MS = 15 * 1000
export const LAST_ACTIVITY_STORAGE_KEY = 'expenseflow_last_activity_at'

function getSafeStorage(storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null) {
  if (storage !== undefined) return storage
  if (typeof window === 'undefined') return null
  try {
    return window.localStorage
  } catch {
    return null
  }
}

export function readLastActivity(
  storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null,
): number | null {
  const store = getSafeStorage(storage)
  if (!store) return null
  try {
    const raw = store.getItem(LAST_ACTIVITY_STORAGE_KEY)
    if (!raw) return null
    const parsed = Number(raw)
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null
  } catch {
    return null
  }
}

export function writeLastActivity(
  now = Date.now(),
  storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null,
): number {
  const store = getSafeStorage(storage)
  if (store) {
    try {
      store.setItem(LAST_ACTIVITY_STORAGE_KEY, String(now))
    } catch {
      // Ignore storage quota or privacy mode errors
    }
  }
  return now
}

export function clearLastActivity(
  storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null,
): void {
  const store = getSafeStorage(storage)
  if (!store) return
  try {
    store.removeItem(LAST_ACTIVITY_STORAGE_KEY)
  } catch {
    // Ignore storage errors
  }
}

export function getRemainingSessionMs(
  lastActivityAt: number | null,
  now = Date.now(),
  timeoutMs = SESSION_TIMEOUT_MS,
): number {
  if (lastActivityAt === null) return timeoutMs
  const elapsed = Math.max(0, now - lastActivityAt)
  return Math.max(0, timeoutMs - elapsed)
}

export function isSessionExpired(
  lastActivityAt: number | null,
  now = Date.now(),
  timeoutMs = SESSION_TIMEOUT_MS,
): boolean {
  if (lastActivityAt === null) return false
  return now - lastActivityAt >= timeoutMs
}
