export const SETTINGS_KEY = 'triominos/settings'

export type Settings = {
  sound: boolean
  volume: number
  reduceMotion: boolean
}

export const DEFAULT_SETTINGS: Settings = {
  sound: true,
  volume: 0.7,
  reduceMotion: false,
}

/** Never throws; every missing or mistyped field falls back to its default. */
export function loadSettings(storage: Storage): Settings {
  try {
    const raw = storage.getItem(SETTINGS_KEY)
    if (raw === null) return { ...DEFAULT_SETTINGS }
    const doc: unknown = JSON.parse(raw)
    if (typeof doc !== 'object' || doc === null) return { ...DEFAULT_SETTINGS }
    const d = doc as Record<string, unknown>
    if (d.version !== 1) return { ...DEFAULT_SETTINGS }
    return {
      sound: typeof d.sound === 'boolean' ? d.sound : DEFAULT_SETTINGS.sound,
      volume:
        typeof d.volume === 'number' && Number.isFinite(d.volume)
          ? Math.min(1, Math.max(0, d.volume))
          : DEFAULT_SETTINGS.volume,
      reduceMotion:
        typeof d.reduceMotion === 'boolean'
          ? d.reduceMotion
          : DEFAULT_SETTINGS.reduceMotion,
    }
  } catch {
    return { ...DEFAULT_SETTINGS }
  }
}

/** Never throws. */
export function saveSettings(storage: Storage, s: Settings): void {
  try {
    storage.setItem(SETTINGS_KEY, JSON.stringify({ version: 1, ...s }))
  } catch {
    // Settings are best effort.
  }
}
