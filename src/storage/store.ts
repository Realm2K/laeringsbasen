import { useSyncExternalStore } from 'react'
import { type AppData, emptyData, migrate } from './schema'

export const STORAGE_KEY = 'laeringsbasen:data'

let data: AppData = emptyData()
let storageOk = true
let loadError: string | null = null
const listeners = new Set<() => void>()

function safeGet(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY)
  } catch {
    storageOk = false
    return null
  }
}

function safeSet(value: string): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, value)
    storageOk = true
    return true
  } catch {
    storageOk = false
    return false
  }
}

export function loadData(): void {
  const raw = safeGet()
  if (!raw) {
    data = emptyData()
    return
  }
  try {
    data = migrate(JSON.parse(raw))
    loadError = null
  } catch (e) {
    // Behold en kopi af de ulæselige data, så intet går tabt
    try {
      window.localStorage.setItem(`${STORAGE_KEY}:backup-${Date.now()}`, raw)
    } catch {
      /* ignorer */
    }
    loadError = e instanceof Error ? e.message : String(e)
    data = emptyData()
  }
}

export function getData(): AppData {
  return data
}

export function storageStatus(): { ok: boolean; loadError: string | null } {
  return { ok: storageOk, loadError }
}

export function setData(next: AppData): void {
  data = next
  safeSet(JSON.stringify(data))
  for (const l of listeners) l()
}

export function update(fn: (d: AppData) => AppData): void {
  setData(fn(data))
}

export function subscribe(l: () => void): () => void {
  listeners.add(l)
  return () => listeners.delete(l)
}

export function useData<T>(selector: (d: AppData) => T): T {
  return useSyncExternalStore(
    subscribe,
    () => selector(data),
    () => selector(data),
  )
}

/** Simpel hash til PIN – kun for at holde børn ude, ikke sikkerhed. */
export function hashPin(pin: string): string {
  let h = 5381
  for (let i = 0; i < pin.length; i++) h = (Math.imul(h, 33) + pin.charCodeAt(i)) >>> 0
  return `p${h.toString(36)}`
}

export function exportJson(): string {
  return JSON.stringify({ ...data, exportedAt: new Date().toISOString(), app: 'laeringsbasen' }, null, 2)
}

/** Importér JSON. Returnerer fejlbesked eller null. */
export function importJson(text: string): string | null {
  try {
    const parsed: unknown = JSON.parse(text)
    const next = migrate(parsed)
    setData(next)
    return null
  } catch (e) {
    return e instanceof Error ? e.message : 'Ukendt fejl'
  }
}

export function newId(): string {
  try {
    return crypto.randomUUID()
  } catch {
    return `id-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e9).toString(36)}`
  }
}
