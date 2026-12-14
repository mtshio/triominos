// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { scores } from '../state/selectors'
import { isSavedDocV2, toSavedDoc } from './schema'
import { migrateV1 } from './migrateV1'
import { STORAGE_KEY, V1_KEY, loadState } from './storage'
import midRound from './fixtures/v1-mid-round.json'
import afterRound from './fixtures/v1-after-round.json'
import blockedNoLimit from './fixtures/v1-blocked-no-limit.json'
import gameOver from './fixtures/v1-game-over.json'
import legacy from './fixtures/v1-legacy-shapes.json'

const fixtures = {
  'mid-round': midRound,
  'after-round': afterRound,
  'blocked-no-limit': blockedNoLimit,
  'game-over': gameOver,
  'legacy-shapes': legacy,
}

function fakeStorage(initial: Record<string, string> = {}): Storage {
  const data = new Map(Object.entries(initial))
  return {
    get length() {
      return data.size
    },
    clear: () => data.clear(),
    getItem: (k) => data.get(k) ?? null,
    key: (i) => [...data.keys()][i] ?? null,
    removeItem: (k) => void data.delete(k),
    setItem: (k, v) => void data.set(k, String(v)),
  }
}

function migrated(doc: unknown) {
  const result = migrateV1(doc)
  if (!result || !result.app.game) throw new Error('migration failed')
  return { result, game: result.app.game }
}

/** A minimal v1 document built by hand. */
function v1Doc(over: Record<string, unknown> = {}, undo: string[] = []) {
  return {
    st: {
      players: [
        { name: 'A', score: 0 },
        { name: 'B', score: 0 },
      ],
      cur: 0,
      target: 200,
      round: 1,
      hist: [],
      t: { sum: null, draws: 0, bonus: 0 },
      sheet: null,
      setup: { n: 2, names: ['A', 'B', '', ''], target: 200, start: 0 },
      end: null,
      ...over,
    },
    undo,
  }
}

function move(r: number, n: string, d: number, s: number) {
  return { r, n, d, x: `Kamień +${s}`, k: 'm', s, b: 0, w: 0 }
}

describe.each(Object.entries(fixtures))('v1 fixture %s', (_name, doc) => {
  it('migrated scores equal the v1 player scores', () => {
    const { game } = migrated(doc)
    const derived = scores(game)
    doc.st.players.forEach((p, i) => {
      expect(derived[`p${i + 1}`]).toBe(p.score)
    })
  })

  it('migrates to a document that passes the v2 guard', () => {
    const result = migrateV1(doc)
    expect(result).not.toBeNull()
    expect(isSavedDocV2(toSavedDoc(result!))).toBe(true)
  })
})

describe('migrateV1 on real fixtures', () => {
  it('mid-round: history oldest first with kinds and turns, draft kept', () => {
    const { result, game } = migrated(midRound)
    expect(game.players.map((p) => [p.id, p.name])).toEqual([
      ['p1', 'Ania'],
      ['p2', 'Bartek'],
      ['p3', 'Celina'],
    ])
    expect(game.limit).toBe(400)
    expect(game.round).toBe(1)
    expect(game.history).toEqual([
      {
        kind: 'move',
        round: 1,
        playerId: 'p1',
        turn: { placement: { kind: 'tile', tileSum: 12, bonus: 40 }, drawn: 1 },
        points: 47,
      },
      {
        kind: 'move',
        round: 1,
        playerId: 'p2',
        turn: { placement: { kind: 'tile', tileSum: 9, bonus: 0 }, drawn: 0 },
        points: 9,
      },
      {
        kind: 'move',
        round: 1,
        playerId: 'p3',
        turn: { placement: { kind: 'noTile' }, drawn: 3 },
        points: -25,
      },
      {
        kind: 'move',
        round: 1,
        playerId: 'p1',
        turn: { placement: { kind: 'tile', tileSum: 15, bonus: 50 }, drawn: 0 },
        points: 65,
      },
    ])
    expect(game.currentPlayerId).toBe('p2')
    expect(game.draft).toEqual({ tileSum: 7, bonus: 0, drawn: 0 })
    expect(game.limitReachedThisRound).toBe(false)
    // v1 keeps one snapshot per saved move
    const snapshots = midRound.undo.filter((u) => {
      try {
        JSON.parse(u)
        return true
      } catch {
        return false
      }
    })
    expect(result.past).toHaveLength(Math.min(snapshots.length, 60))
    expect(result.app.ui.sheet).toBeNull()
    expect(result.app.ui.tab).toBe('game')
  })

  it('after-round: went-out entry, round 2, winner starts', () => {
    const { game } = migrated(afterRound)
    expect(game.history.at(-1)).toEqual({
      kind: 'wentOut',
      round: 1,
      playerId: 'p1',
      points: 52,
      opponentsRacks: 27,
    })
    expect(game.round).toBe(2)
    expect(game.currentPlayerId).toBe('p1')
  })

  it('blocked-no-limit: limit null and blocked entries with racks', () => {
    const { game } = migrated(blockedNoLimit)
    expect(game.limit).toBeNull()
    expect(game.limitReachedThisRound).toBe(false)
    const blocked = game.history.filter((h) => h.kind === 'blocked')
    expect(
      blocked.map((h) => [h.playerId, h.kind === 'blocked' && h.rack]),
    ).toEqual([
      ['p1', 12],
      ['p2', 23],
    ])
  })

  it('game-over: the game-over sheet is open', () => {
    const { result } = migrated(gameOver)
    expect(result.app.ui.sheet).toBe('gameOver')
  })
})

describe('migrateV1 on legacy shapes', () => {
  it('parses bonuses from text, defaults the draft, limit and tab', () => {
    const { result, game } = migrated(legacy)
    const turns = game.history.map((h) => (h.kind === 'move' ? h.turn : null))
    expect(turns[0]).toEqual({
      placement: { kind: 'tile', tileSum: 10, bonus: 60 },
      drawn: 0,
    })
    expect(turns[1]).toEqual({
      placement: { kind: 'tile', tileSum: 8, bonus: 70 },
      drawn: 1,
    })
    expect(turns[2]).toEqual({ placement: { kind: 'noTile' }, drawn: 3 })
    expect(game.history[3]).toMatchObject({
      kind: 'wentOut',
      playerId: 'p2',
      points: 37,
      opponentsRacks: 12,
    })
    expect(game.history[4]).toMatchObject({ kind: 'move', playerId: 'p2' })
    expect(game.draft.tileSum).toBeNull()
    expect(game.limit).toBeNull()
    expect(result.app.ui.tab).toBe('game')
    expect(result.app.ui.setup.limit).toBeNull()
  })

  it('drops the undo string that is not valid JSON', () => {
    const { result } = migrated(legacy)
    expect(legacy.undo).toHaveLength(2)
    expect(result.past).toHaveLength(1)
    expect(scores(result.past[0])).toEqual({ p1: 45, p2: 110 })
  })
})

describe('migrateV1 undo snapshots', () => {
  it('drops one invalid snapshot and keeps the rest (§6.5)', () => {
    const bad = JSON.parse(midRound.undo[1])
    const entry = bad.hist.find((h: { s: number | null }) => h.s !== null)
    entry.s = 16 // out-of-range tile sum
    const undo = midRound.undo.map((u, i) =>
      i === 1 ? JSON.stringify(bad) : u,
    )
    const { result } = migrated({ ...midRound, undo })
    const baseline = migrated(midRound).result
    expect(result.past).toHaveLength(baseline.past.length - 1)
  })
})

describe('migrateV1 mapping rules', () => {
  it('a view that is an Object.prototype key falls back to the game tab', () => {
    const { result } = migrated(v1Doc({ view: 'constructor' }))
    expect(result.app.ui.tab).toBe('game')
  })

  it('returns null for garbage', () => {
    for (const bad of [
      null,
      {},
      { st: 5 },
      'text',
      7,
      [],
      { st: { players: 'x' } },
    ]) {
      expect(migrateV1(bad)).toBeNull()
    }
  })

  it('no players: no game and the setup sheet', () => {
    const result = migrateV1(v1Doc({ players: [], sheet: 'setup' }))
    expect(result?.app.game).toBeNull()
    expect(result?.app.ui.sheet).toBe('setup')
  })

  it('returns null when a history name matches no player', () => {
    const doc = v1Doc({ hist: [move(1, 'Nobody', 5, 5)] })
    expect(migrateV1(doc)).toBeNull()
  })

  it('duplicate names: entries go to the first player', () => {
    const doc = v1Doc({
      players: [
        { name: 'Sam', score: 8 },
        { name: 'Sam', score: 0 },
      ],
      hist: [move(1, 'Sam', 3, 3), move(1, 'Sam', 5, 5)],
    })
    const { game } = migrated(doc)
    expect(game.history.map((h) => h.playerId)).toEqual(['p1', 'p1'])
  })

  it('maps a limit outside the options to the default and 0 to null', () => {
    expect(migrated(v1Doc({ target: 123 })).game.limit).toBe(400)
    expect(migrated(v1Doc({ target: 0 })).game.limit).toBeNull()
  })

  it('maps view, sheet, setup and the end-of-round form', () => {
    const { result } = migrated(
      v1Doc({
        view: 'hist',
        sheet: 'end',
        end: { mode: 'block', rem: { 0: '7', 1: '' } },
        setup: { n: 3, names: ['A', 'B', 'C', ''], target: 0, start: 2 },
      }),
    )
    expect(result.app.ui.tab).toBe('history')
    expect(result.app.ui.sheet).toBe('endRound')
    expect(result.app.ui.endRound).toEqual({
      mode: 'blocked',
      racks: { p1: '7', p2: '' },
    })
    expect(result.app.ui.setup).toEqual({
      count: 3,
      names: ['A', 'B', 'C', ''],
      limit: null,
      starter: 2,
    })
    const winner = migrated(
      v1Doc({ view: 'set', sheet: 'end', end: { mode: 1, rem: {} } }),
    )
    expect(winner.result.app.ui.tab).toBe('settings')
    expect(winner.result.app.ui.endRound?.mode).toBe('p2')
  })

  it('end sheet without st.end becomes no sheet', () => {
    const { result } = migrated(v1Doc({ sheet: 'end', end: null }))
    expect(result.app.ui.sheet).toBeNull()
    expect(result.app.ui.endRound).toBeNull()
  })

  it('draft: x becomes none, missing sum becomes null, draws kept', () => {
    const { game } = migrated(v1Doc({ t: { sum: 'x', draws: 2, bonus: 0 } }))
    expect(game.draft).toEqual({ tileSum: 'none', bonus: 0, drawn: 2 })
    const bad = migrated(v1Doc({ t: { sum: 4, draws: 9, bonus: 55 } }))
    expect(bad.game.draft).toEqual({ tileSum: 4, bonus: 0, drawn: 0 })
  })

  it('keeps only the newest 60 undo snapshots, in order', () => {
    const snaps = Array.from({ length: 65 }, (_, i) =>
      JSON.stringify(v1Doc({ round: 1, hist: [], cur: i % 2 }).st),
    )
    const { result } = migrated(v1Doc({}, snaps))
    expect(result.past).toHaveLength(60)
    expect(result.past[59].currentPlayerId).toBe('p1')
    expect(result.past[0].currentPlayerId).toBe('p2')
  })

  it('limitReachedThisRound is rebuilt from the current round', () => {
    // limit 200: p1 reaches 210 mid-round, then drops to 185 at round end
    const doc = v1Doc({
      round: 2,
      players: [
        { name: 'A', score: 185 },
        { name: 'B', score: 0 },
      ],
      hist: [
        { r: 2, n: 'A', d: -25, x: 'x', k: 'm', s: null, b: 0, w: 3 },
        {
          r: 2,
          n: 'A',
          d: 60,
          x: 'Kamień +10 · Sześciokąt +50',
          k: 'm',
          s: 10,
          b: 50,
          w: 0,
        },
        move(1, 'A', 150, 15),
      ],
    })
    // 150 before the round, +60 = 210 (reached), -25 = 185
    const { game } = migrated(doc)
    expect(game.limitReachedThisRound).toBe(true)
    const below = migrated({
      ...doc,
      st: { ...doc.st, target: 400 },
    })
    expect(below.game.limitReachedThisRound).toBe(false)
  })

  it('limitReachedThisRound ignores earlier rounds', () => {
    const doc = v1Doc({
      round: 2,
      players: [
        { name: 'A', score: 150 },
        { name: 'B', score: 0 },
      ],
      hist: [move(1, 'A', 150, 15)],
    })
    expect(migrated(doc).game.limitReachedThisRound).toBe(false)
  })
})

describe('loadState with the v1 key', () => {
  const v1Raw = JSON.stringify(midRound)

  it('falls back to v1 when the new key is missing', () => {
    const s = loadState(fakeStorage({ [V1_KEY]: v1Raw }))
    if (s.status !== 'migrated') throw new Error(s.status)
    expect(s.state.app.game?.players.map((p) => p.name)).toEqual([
      'Ania',
      'Bartek',
      'Celina',
    ])
  })

  it('prefers the new key when both exist', () => {
    const fromV1 = migrateV1(afterRound)!
    const v2 = JSON.stringify(toSavedDoc(fromV1))
    const s = loadState(fakeStorage({ [V1_KEY]: v1Raw, [STORAGE_KEY]: v2 }))
    expect(s).toEqual({ status: 'loaded', state: fromV1 })
  })

  it('malformed v2 with v1 present is unreadable; v1 is not migrated or touched', () => {
    const storage = fakeStorage({
      [V1_KEY]: v1Raw,
      [STORAGE_KEY]: '{"version":2}',
    })
    expect(loadState(storage)).toEqual({
      status: 'unreadable',
      raw: '{"version":2}',
    })
    expect(storage.getItem(V1_KEY)).toBe(v1Raw)
  })

  it('is empty when neither key holds a valid document', () => {
    expect(loadState(fakeStorage({ [V1_KEY]: 'nope' }))).toEqual({
      status: 'empty',
    })
    expect(loadState(fakeStorage())).toEqual({ status: 'empty' })
  })

  it('never modifies either key', () => {
    const storage = fakeStorage({ [V1_KEY]: v1Raw })
    loadState(storage)
    expect(storage.getItem(V1_KEY)).toBe(v1Raw)
    expect(storage.getItem(STORAGE_KEY)).toBeNull()
    expect(storage.length).toBe(1)
  })
})
