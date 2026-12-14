// The document saved by the current app (root index.html: load/save/act).
// Documented, not validated: every field may be missing or malformed in
// old saves, so migrateV1 treats the input as `unknown`.

/** One history entry; the list is newest first. */
export type V1HistoryEntry = {
  /** Round number. */
  r: number
  /** Player name (the only link to a player). */
  n: string
  /** Points of the entry. */
  d: number
  /** Display text, e.g. "Kamień +12 · Most +40 · Dobrane kamienie (1) −5". */
  x: string
  /** 'm' move, 'w' went out, 'b' blocked; missing in old saves. */
  k?: 'm' | 'w' | 'b'
  /** Tile sum, null for "Brak ruchu"; missing in old saves. */
  s?: number | null
  /** Bonus 0/40/50/60/70; missing in old saves. */
  b?: number
  /** Tiles drawn; missing in old saves. */
  w?: number
}

export type V1State = {
  players: { name: string; score: number }[]
  /** Index of the current player. */
  cur: number
  /** Game limit; 0 means none. */
  target: number
  round: number
  hist: V1HistoryEntry[]
  /** The move being entered; `sum` is missing in old saves, 'x' = no tile. */
  t: { sum?: number | 'x' | null; draws: number; bonus: number }
  sheet: 'setup' | 'end' | 'over' | null
  setup: { n: number; names: string[]; target: number; start: number }
  /** mode: player index, 'block' or null; rem: raw rack text by index. */
  end: { mode: number | 'block' | null; rem: Record<string, string> } | null
  view?: 'game' | 'rank' | 'hist' | 'set'
}

/** Saved under the key "triominos-licznik-v1". */
export type V1Doc = {
  st: V1State
  /** Full `st` snapshots as JSON strings, newest last, at most 60. */
  undo: string[]
}
