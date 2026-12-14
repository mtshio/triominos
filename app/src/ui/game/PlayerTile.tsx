import type { CSSProperties } from 'react'
import { useGame } from '../../app/useGame'
import { pl } from '../../i18n/pl'
import type { PlayerId } from '../../rules'
import { board, crowned, type Gap } from '../../stats'
import { PLAYER_COLORS } from '../../styles/palette'
import { displayName, plain } from '../format'
import { Crown } from './Crown'
import { ScoreCounter } from './ScoreCounter'

function gapText(gap: Gap): string {
  switch (gap.kind) {
    case 'lead':
      return pl.game.lead(gap.by)
    case 'tied':
      return pl.game.tied
    case 'behind':
      return pl.game.toLeader(gap.by)
  }
}

export function PlayerTile({ playerId }: { playerId: PlayerId }) {
  const { state, dispatch } = useGame()
  const game = state.app.game
  if (!game) return null
  const index = game.players.findIndex((p) => p.id === playerId)
  const row = board(game).find((r) => r.playerId === playerId)
  if (index < 0 || !row) return null

  const name = displayName(game.players, playerId)
  const current = game.currentPlayerId === playerId
  const colour = PLAYER_COLORS[index % PLAYER_COLORS.length]
  const crowns = crowned(game).includes(playerId)
  const label = [
    name,
    plain(row.score),
    crowns && pl.game.leading.toLowerCase(),
    current && pl.game.now,
  ]
    .filter((part) => part !== false)
    .join(', ')

  return (
    <button
      type="button"
      className={`tile${current ? ' cur' : ''}`}
      style={{ '--c': colour } as CSSProperties}
      aria-label={label}
      aria-pressed={current}
      onClick={() => dispatch({ type: 'setCurrentPlayer', playerId })}
    >
      {crowns && <Crown />}
      <span className="nm">
        <span className="rank">{row.rank}.</span>
        <span className="name">{name}</span>
        {current && <span className="now">{pl.game.now}</span>}
      </span>
      <ScoreCounter value={row.score} animate={game.history.length > 0} />
      <span className="gap">{gapText(row.gap)}</span>
      <span className="pr" aria-hidden="true">
        <i style={{ width: `${row.barPercent}%` }} />
      </span>
    </button>
  )
}
