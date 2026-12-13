import { describe, expect, it } from 'vitest'
import {
  LAST_ACTIVITY_STORAGE_KEY,
  SESSION_TIMEOUT_MINUTES,
  SESSION_TIMEOUT_MS,
  clearLastActivity,
  getRemainingSessionMs,
  isSessionExpired,
  readLastActivity,
  writeLastActivity,
} from '../sessionTimeout'

function createMemoryStorage() {
  const map = new Map<string, string>()
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value)
    },
    removeItem: (key: string) => {
      map.delete(key)
    },
  }
}

describe('sessionTimeout', () => {
  it('defaults to 30 minutes', () => {
    expect(SESSION_TIMEOUT_MINUTES).toBe(30)
    expect(SESSION_TIMEOUT_MS).toBe(30 * 60 * 1000)
  })

  it('persists, reads, and clears last activity timestamp', () => {
    const storage = createMemoryStorage()
    expect(readLastActivity(storage)).toBeNull()

    const ts = 1_700_000_000_000
    writeLastActivity(ts, storage)
    expect(storage.getItem(LAST_ACTIVITY_STORAGE_KEY)).toBe(String(ts))
    expect(readLastActivity(storage)).toBe(ts)

    clearLastActivity(storage)
    expect(readLastActivity(storage)).toBeNull()
  })

  it('ignores invalid stored values', () => {
    const storage = createMemoryStorage()
    storage.setItem(LAST_ACTIVITY_STORAGE_KEY, 'not-a-number')
    expect(readLastActivity(storage)).toBeNull()

    storage.setItem(LAST_ACTIVITY_STORAGE_KEY, '-5')
    expect(readLastActivity(storage)).toBeNull()
  })

  it('computes remaining time and expiration accurately', () => {
    const start = 1_700_000_000_000

    expect(isSessionExpired(null, start)).toBe(false)
    expect(getRemainingSessionMs(null, start)).toBe(SESSION_TIMEOUT_MS)

    // 10 minutes elapsed -> 20 minutes remaining
    const after10m = start + 10 * 60 * 1000
    expect(isSessionExpired(start, after10m)).toBe(false)
    expect(getRemainingSessionMs(start, after10m)).toBe(20 * 60 * 1000)

    // Exactly 30 minutes elapsed -> expired
    const after30m = start + SESSION_TIMEOUT_MS
    expect(isSessionExpired(start, after30m)).toBe(true)
    expect(getRemainingSessionMs(start, after30m)).toBe(0)

    // 45 minutes elapsed -> expired
    const after45m = start + 45 * 60 * 1000
    expect(isSessionExpired(start, after45m)).toBe(true)
    expect(getRemainingSessionMs(start, after45m)).toBe(0)
  })
})
