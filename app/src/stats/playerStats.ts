import type { PlayerId } from '../rules'
import { scores } from '../state/selectors'
import type { GameState } from '../state/types'

export type PlayerStats = {
  playerId: PlayerId
  score: number
  moves: number
  movePoints: number
  average: number | null
  best: number | null
  tilePoints: number
  bonuses: Record<40 | 50 | 60 | 70, number>
  bonusCount: number
  bonusPoints: number
  drawn: number
  noMove: number
  roundsWon: number
}

/** Derived from history in turn order; blocked entries count only in score. */
export function playerStats(game: GameState): PlayerStats[] {
  const totals = scores(game)
  const stats: PlayerStats[] = game.players.map((p) => ({
    playerId: p.id,
    score: totals[p.id] ?? 0,
    moves: 0,
    movePoints: 0,
    average: null,
    best: null,
    tilePoints: 0,
    bonuses: { 40: 0, 50: 0, 60: 0, 70: 0 },
    bonusCount: 0,
    bonusPoints: 0,
    drawn: 0,
    noMove: 0,
    roundsWon: 0,
  }))
  const byId = new Map(stats.map((s) => [s.playerId, s]))

  for (const e of game.history) {
    const s = byId.get(e.playerId)
    if (!s) continue
    if (e.kind === 'wentOut') {
      s.roundsWon++
      continue
    }
    if (e.kind !== 'move') continue
    s.moves++
    s.movePoints += e.points
    if (s.best === null || e.points > s.best) s.best = e.points
    s.drawn += e.turn.drawn
    const { placement } = e.turn
    if (placement.kind === 'noTile') {
      s.noMove++
    } else {
      s.tilePoints += placement.tileSum
      if (placement.bonus !== 0) {
        s.bonuses[placement.bonus]++
        s.bonusCount++
        s.bonusPoints += placement.bonus
      }
    }
  }
  for (const s of stats) {
    s.average = s.moves > 0 ? s.movePoints / s.moves : null
  }
  return stats
}
