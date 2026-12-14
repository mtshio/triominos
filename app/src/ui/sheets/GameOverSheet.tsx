import { useGame } from '../../app/useGame'
import { pl } from '../../i18n/pl'
import { ranking } from '../../stats'
import { gameWinners, scores } from '../../state/selectors'
import { displayName, plain } from '../format'
import { Button } from '../kit/Button'
import { Cell, Group } from '../kit/Group'
import { Sheet } from '../kit/Sheet'
import './sheets.css'

export function GameOverSheet() {
  const { state, dispatch } = useGame()
  const { game } = state.app
  if (!game) return null

  const close = () => dispatch({ type: 'closeSheet' })
  const name = (id: string) => displayName(game.players, id)
  // R6.7: a tie at the top names every winner, in turn order.
  const names = gameWinners(game).map(name)
  const totals = scores(game)

  return (
    <Sheet
      title={pl.gameOver.title}
      onClose={close}
      left={<Button onClick={close}>{pl.shell.cancel}</Button>}
      right={
        <Button
          variant="primary"
          onClick={() => dispatch({ type: 'openNewGame' })}
        >
          {pl.gameOver.newGame}
        </Button>
      }
    >
      <h3 className="gameover-winner">
        {names.length === 1
          ? pl.gameOver.winner(names[0])
          : pl.gameOver.winners(names)}
      </h3>
      <Group
        title={pl.gameOver.results(game.round - 1)}
        note={pl.gameOver.note}
      >
        <ol className="gameover-list">
          {ranking(game).map((id) => (
            <li key={id}>
              <Cell>
                <span className="gameover-name">{name(id)}</span>
                <span className="gameover-score">{plain(totals[id] ?? 0)}</span>
              </Cell>
            </li>
          ))}
        </ol>
      </Group>
    </Sheet>
  )
}
