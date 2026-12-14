import { useGame } from '../../app/useGame'
import { pl } from '../../i18n/pl'
import { PlayerTile } from './PlayerTile'
import './game.css'

export function GameView() {
  const { state } = useGame()
  const game = state.app.game

  if (!game) return <p className="game-empty">{pl.game.noPlayers}</p>

  return (
    <>
      <h2 className="game-heading">
        {game.limit ? pl.game.playersLimit(game.limit) : pl.game.players}
      </h2>
      <div className="tiles">
        {game.players.map((p) => (
          <PlayerTile key={p.id} playerId={p.id} />
        ))}
      </div>
      <p className="game-note">{pl.game.tapToSwitch}</p>
      {/* Task 7: the turn entry panel goes here. */}
    </>
  )
}
