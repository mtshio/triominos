import { useGame } from '../../app/useGame'
import { pl } from '../../i18n/pl'
import { Dock } from './Dock'
import { PlayerTile } from './PlayerTile'
import { TurnEntry } from './TurnEntry'
import './game.css'
import './turn.css'

export function GameView() {
  const { state } = useGame()
  const game = state.app.game

  if (!game) return <p className="game-empty">{pl.game.noPlayers}</p>

  return (
    <div className="game-layout">
      <div>
        <h2 className="game-heading">
          {game.limit ? pl.game.playersLimit(game.limit) : pl.game.players}
        </h2>
        <div className="tiles">
          {game.players.map((p) => (
            <PlayerTile key={p.id} playerId={p.id} />
          ))}
        </div>
        <p className="game-note">{pl.game.tapToSwitch}</p>
      </div>
      <TurnEntry />
      <Dock />
    </div>
  )
}
