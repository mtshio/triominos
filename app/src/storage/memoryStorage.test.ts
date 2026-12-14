// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { createMemoryStorage } from './memoryStorage'

describe('createMemoryStorage', () => {
  it('stores, reads and removes items', () => {
    const s = createMemoryStorage()
    expect(s.getItem('a')).toBeNull()
    s.setItem('a', '1')
    expect(s.getItem('a')).toBe('1')
    expect(s.length).toBe(1)
    s.removeItem('a')
    expect(s.getItem('a')).toBeNull()
    expect(s.length).toBe(0)
  })

  it('coerces values to strings and overwrites', () => {
    const s = createMemoryStorage()
    s.setItem('a', 1 as unknown as string)
    s.setItem('a', '2')
    expect(s.getItem('a')).toBe('2')
    expect(s.length).toBe(1)
  })

  it('lists keys by index and clears', () => {
    const s = createMemoryStorage()
    s.setItem('a', '1')
    s.setItem('b', '2')
    expect(s.key(0)).toBe('a')
    expect(s.key(1)).toBe('b')
    expect(s.key(2)).toBeNull()
    s.clear()
    expect(s.length).toBe(0)
    expect(s.key(0)).toBeNull()
  })

  it('keeps separate instances independent', () => {
    const a = createMemoryStorage()
    const b = createMemoryStorage()
    a.setItem('k', 'v')
    expect(b.getItem('k')).toBeNull()
  })
})
