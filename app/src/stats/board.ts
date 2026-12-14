import type { PlayerId } from '../rules'
import { scores } from '../state/selectors'
import type { GameState } from '../state/types'

export type Gap =
  | { kind: 'lead'; by: number }
  | { kind: 'tied' }
  | { kind: 'behind'; by: number }

export type BoardRow = {
  playerId: PlayerId
  score: number
  rank: number
  gap: Gap
  barPercent: number
}

const clamp = (n: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, n))

/** One row per player in turn order. */
export function board(game: GameState): BoardRow[] {
  const totals = scores(game)
  const values = game.players.map((p) => totals[p.id] ?? 0)
  const top = Math.max(...values)
  const topCount = values.filter((v) => v === top).length
  const second = Math.max(...values.filter((v) => v < top), -Infinity)

  return game.players.map((p, i) => {
    const score = values[i] ?? 0
    const rank = 1 + values.filter((v) => v > score).length
    let gap: Gap
    if (score === top) {
      gap =
        topCount > 1
          ? { kind: 'tied' }
          : { kind: 'lead', by: top - (second === -Infinity ? top : second) }
    } else {
      gap = { kind: 'behind', by: top - score }
    }
    const barPercent =
      game.limit !== null
        ? clamp((score / game.limit) * 100, 0, 100)
        : top > 0
          ? Math.max(0, (score / top) * 100)
          : 0
    return { playerId: p.id, score, rank, gap, barPercent }
  })
}

/** Score descending; ties keep turn order. */
export function ranking(game: GameState): PlayerId[] {
  const totals = scores(game)
  return game.players
    .map((p, i) => ({ id: p.id, i, score: totals[p.id] ?? 0 }))
    .sort((a, b) => b.score - a.score || a.i - b.i)
    .map((x) => x.id)
}

/** Leader rule: the last sole leader after each step of the history. */
export function crownHolder(game: GameState): PlayerId | null {
  const totals: Record<PlayerId, number> = {}
  for (const p of game.players) totals[p.id] = 0
  let holder: PlayerId | null = null

  const settle = () => {
    const values = game.players.map((p) => totals[p.id] ?? 0)
    const top = Math.max(...values)
    const leaders = game.players.filter((p) => totals[p.id] === top)
    if (leaders.length === 1 && leaders[0]) holder = leaders[0].id
  }

  const { history } = game
  for (let i = 0; i < history.length; i++) {
    const e = history[i]
    if (!e) continue
    totals[e.playerId] = (totals[e.playerId] ?? 0) + e.points
    if (e.kind === 'blocked') {
      const next = history[i + 1]
      if (next && next.kind === 'blocked' && next.round === e.round) continue
    }
    settle()
  }
  return holder
}

/** Everyone sharing the top score once a crown holder exists. */
export function crowned(game: GameState): PlayerId[] {
  if (crownHolder(game) === null) return []
  const totals = scores(game)
  const top = Math.max(...game.players.map((p) => totals[p.id] ?? 0))
  return game.players.filter((p) => totals[p.id] === top).map((p) => p.id)
}
