import { pl } from '../i18n/pl'
import { scoreTurn, type PlayerId, type ScoreLine } from '../rules'
import type { HistoryEntry, Player } from '../state/types'

const MINUS = '−'

/** '+12', '−25' (U+2212), '0'. */
export function signed(n: number): string {
  if (n > 0) return `+${n}`
  if (n < 0) return `${MINUS}${Math.abs(n)}`
  return '0'
}

/** '12', '−25' (U+2212): a score or total, no plus sign. */
export function plain(n: number): string {
  return n < 0 ? `${MINUS}${Math.abs(n)}` : String(Math.abs(n))
}

/** One decimal, '.' separator, U+2212 for negatives. */
export function decimal(n: number): string {
  const s = Math.abs(n).toFixed(1)
  return n < 0 && s !== '0.0' ? `${MINUS}${s}` : s
}

/** Trimmed name, or "Gracz N" (N = turn-order position). */
export function displayName(players: readonly Player[], id: PlayerId): string {
  const index = players.findIndex((p) => p.id === id)
  const name = index >= 0 ? players[index].name.trim() : ''
  return name || pl.fallbackName(index >= 0 ? index + 1 : 0)
}

export function lineLabel(line: ScoreLine): string {
  switch (line.kind) {
    case 'tile':
      return pl.historyLines.tile
    case 'bonus':
      return pl.turn.bonusNames[line.bonus]
    case 'noMovePenalty':
      return pl.historyLines.noMovePenalty
    case 'pass':
      return pl.historyLines.pass
    case 'draws':
      return pl.historyLines.draws(line.count)
  }
}

export function describeEntry(entry: HistoryEntry): string {
  switch (entry.kind) {
    case 'move':
      return scoreTurn(entry.turn)
        .lines.map((line) => `${lineLabel(line)} ${signed(line.points)}`)
        .join(' · ')
    case 'wentOut':
      return pl.historyLines.wentOut(entry.opponentsRacks)
    case 'blocked':
      return pl.historyLines.blocked
  }
}
