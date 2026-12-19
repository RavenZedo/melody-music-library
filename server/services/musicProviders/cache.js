export class TtlCache {
  constructor({ ttlMs = 120_000, maxEntries = 200 } = {}) {
    this.ttlMs = ttlMs
    this.maxEntries = maxEntries
    this.store = new Map()
  }

  get(key) {
    const entry = this.store.get(key)
    if (!entry) return null
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key)
      return null
    }
    return entry.value
  }

  set(key, value, customTtlMs = this.ttlMs) {
    if (this.store.size >= this.maxEntries) {
      const oldestKey = this.store.keys().next().value
      if (oldestKey !== undefined) {
        this.store.delete(oldestKey)
      }
    }
    this.store.set(key, {
      value,
      expiresAt: Date.now() + customTtlMs,
    })
  }

  clear() {
    this.store.clear()
  }
}
