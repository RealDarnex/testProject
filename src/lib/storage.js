import { generateId } from './utils'

const STORAGE_KEYS = {
  USERS: 'users',
  LEVELS: 'levels',
  SUBMISSIONS: 'submissions',
  VERIFICATIONS: 'verifications',
  PACKS: 'packs',
  COUNTRIES: 'countries',
  CLANS: 'clans',
  BADGES: 'badges',
  SETTINGS: 'settings',
  AUDIT_LOG: 'audit_log',
}

const DEFAULT_DATA = {
  [STORAGE_KEYS.USERS]: [],
  [STORAGE_KEYS.LEVELS]: [],
  [STORAGE_KEYS.SUBMISSIONS]: [],
  [STORAGE_KEYS.VERIFICATIONS]: [],
  [STORAGE_KEYS.PACKS]: [],
  [STORAGE_KEYS.COUNTRIES]: [],
  [STORAGE_KEYS.CLANS]: [],
  [STORAGE_KEYS.BADGES]: [],
  [STORAGE_KEYS.SETTINGS]: {},
  [STORAGE_KEYS.AUDIT_LOG]: [],
}

class Storage {
  constructor() {
    this.isBrowser = typeof window !== 'undefined'
    this.isCloudflare = typeof KV !== 'undefined'
    this.kv = null
    this.cache = new Map()
    this.initialized = false
  }

  async init(kvNamespace = null) {
    if (this.initialized) return
    
    if (kvNamespace) {
      this.kv = kvNamespace
      this.isCloudflare = true
    }
    
    this.initialized = true
    
    if (!this.isCloudflare && this.isBrowser) {
      await this.loadFromLocalStorage()
    }
    
    await this.ensureDefaults()
  }

  async loadFromLocalStorage() {
    try {
      for (const key of Object.values(STORAGE_KEYS)) {
        const stored = localStorage.getItem(`scl_${key}`)
        if (stored) {
          this.cache.set(key, JSON.parse(stored))
        }
      }
    } catch (e) {
      console.warn('Failed to load from localStorage:', e)
    }
  }

  async saveToLocalStorage(key) {
    if (!this.isBrowser || this.isCloudflare) return
    try {
      const data = this.cache.get(key)
      if (data !== undefined) {
        localStorage.setItem(`scl_${key}`, JSON.stringify(data))
      }
    } catch (e) {
      console.warn('Failed to save to localStorage:', e)
    }
  }

  async getFromKV(key) {
    if (!this.kv) return null
    try {
      const data = await this.kv.get(key, { type: 'json' })
      return data
    } catch (e) {
      console.warn(`KV get failed for ${key}:`, e)
      return null
    }
  }

  async putToKV(key, value) {
    if (!this.kv) return
    try {
      await this.kv.put(key, JSON.stringify(value))
    } catch (e) {
      console.warn(`KV put failed for ${key}:`, e)
    }
  }

  async get(key) {
    if (this.cache.has(key)) {
      return this.cache.get(key)
    }

    if (this.isCloudflare) {
      const data = await this.getFromKV(key)
      if (data !== null) {
        this.cache.set(key, data)
        return data
      }
    }

    return DEFAULT_DATA[key] || []
  }

  async set(key, value) {
    this.cache.set(key, value)
    
    if (this.isCloudflare) {
      await this.putToKV(key, value)
    } else {
      await this.saveToLocalStorage(key)
    }
  }

  async push(key, item) {
    const data = await this.get(key)
    const newItem = { ...item, id: item.id || generateId(), createdAt: new Date().toISOString() }
    data.push(newItem)
    await this.set(key, data)
    return newItem
  }

  async find(key, predicate) {
    const data = await this.get(key)
    return data.find(predicate)
  }

  async findIndex(key, predicate) {
    const data = await this.get(key)
    return data.findIndex(predicate)
  }

  async update(key, predicate, updates) {
    const data = await this.get(key)
    const index = data.findIndex(predicate)
    if (index === -1) return null
    data[index] = { ...data[index], ...updates, updatedAt: new Date().toISOString() }
    await this.set(key, data)
    return data[index]
  }

  async remove(key, predicate) {
    const data = await this.get(key)
    const index = data.findIndex(predicate)
    if (index === -1) return false
    data.splice(index, 1)
    await this.set(key, data)
    return true
  }

  async filter(key, predicate) {
    const data = await this.get(key)
    return data.filter(predicate)
  }

  async ensureDefaults() {
    for (const [key, defaultValue] of Object.entries(DEFAULT_DATA)) {
      const existing = await this.get(key)
      if (!existing || existing.length === 0) {
        await this.set(key, defaultValue)
      }
    }
  }

  async logAudit(action, userId, details) {
    const logs = await this.get(STORAGE_KEYS.AUDIT_LOG)
    logs.unshift({
      id: generateId(),
      action,
      userId,
      details,
      timestamp: new Date().toISOString(),
    })
    if (logs.length > 1000) logs.length = 1000
    await this.set(STORAGE_KEYS.AUDIT_LOG, logs)
  }

  clearCache() {
    this.cache.clear()
  }
}

export const storage = new Storage()
export { STORAGE_KEYS }