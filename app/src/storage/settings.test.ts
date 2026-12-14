// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { createMemoryStorage } from './memoryStorage'
import {
  DEFAULT_SETTINGS,
  SETTINGS_KEY,
  loadSettings,
  saveSettings,
} from './settings'

describe('settings storage', () => {
  it('returns defaults when nothing is stored or it is unparsable', () => {
    const s = createMemoryStorage()
    expect(loadSettings(s)).toEqual(DEFAULT_SETTINGS)
    s.setItem(SETTINGS_KEY, '{nope')
    expect(loadSettings(s)).toEqual(DEFAULT_SETTINGS)
  })
  it('falls back to defaults per field', () => {
    const s = createMemoryStorage()
    s.setItem(
      SETTINGS_KEY,
      JSON.stringify({ version: 1, sound: false, volume: 'x' }),
    )
    expect(loadSettings(s)).toEqual({
      sound: false,
      volume: 0.7,
      reduceMotion: false,
    })
  })
  it('clamps volume', () => {
    const s = createMemoryStorage()
    s.setItem(SETTINGS_KEY, JSON.stringify({ version: 1, volume: 3 }))
    expect(loadSettings(s).volume).toBe(1)
    s.setItem(SETTINGS_KEY, JSON.stringify({ version: 1, volume: -1 }))
    expect(loadSettings(s).volume).toBe(0)
  })
  it('ignores another version', () => {
    const s = createMemoryStorage()
    s.setItem(SETTINGS_KEY, JSON.stringify({ version: 2, sound: false }))
    expect(loadSettings(s)).toEqual(DEFAULT_SETTINGS)
  })
  it('round-trips', () => {
    const s = createMemoryStorage()
    const v = { sound: false, volume: 0.25, reduceMotion: true }
    saveSettings(s, v)
    expect(loadSettings(s)).toEqual(v)
    expect(JSON.parse(s.getItem(SETTINGS_KEY)!).version).toBe(1)
  })
  it('survives a throwing storage', () => {
    const s = createMemoryStorage()
    s.setItem = () => {
      throw new Error('full')
    }
    s.getItem = () => {
      throw new Error('blocked')
    }
    expect(() => saveSettings(s, DEFAULT_SETTINGS)).not.toThrow()
    expect(loadSettings(s)).toEqual(DEFAULT_SETTINGS)
  })
})
