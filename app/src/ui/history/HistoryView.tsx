import { useGame } from '../../app/useGame'
import { pl } from '../../i18n/pl'
import { describeEntry, displayName, signed } from '../format'
import { Group } from '../kit/Group'
import './history.css'

export function HistoryView() {
  const { state } = useGame()
  const game = state.app.game
  const entries = game ? [...game.history].reverse() : []

  return (
    <div className="views">
      <Group title={pl.history.heading}>
        {entries.length === 0 || !game ? (
          <p className="history-empty">{pl.history.empty}</p>
        ) : (
          <ul className="history-list">
            {entries.map((e, i) => (
              <li className="history-item" key={entries.length - i}>
                <span className="history-who">
                  {displayName(game.players, e.playerId)}{' '}
                  <span className="history-round">
                    · {pl.history.inRound(e.round)}
                  </span>
                </span>
                <span className="history-desc">{describeEntry(e)}</span>
                <b
                  className={`history-points${e.points > 0 ? ' pos' : e.points < 0 ? ' neg' : ''}`}
                >
                  {signed(e.points)}
                </b>
              </li>
            ))}
          </ul>
        )}
      </Group>
    </div>
  )
}
