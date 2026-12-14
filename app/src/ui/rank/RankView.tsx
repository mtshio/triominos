import type { CSSProperties } from 'react'
import { useGame } from '../../app/useGame'
import { pl } from '../../i18n/pl'
import {
  playerStats,
  ranking,
  records,
  type GameRecord,
  type PlayerStats,
} from '../../stats'
import { DRAW_PENALTY } from '../../rules'
import { PLAYER_COLORS } from '../../styles/palette'
import { Group } from '../kit/Group'
import { decimal, displayName, plain, signed } from '../format'
import './rank.css'

const rowValues: {
  label: string
  value: (s: PlayerStats) => string
}[] = [
  { label: pl.rank.rows.points, value: (s) => plain(s.score) },
  { label: pl.rank.rows.moves, value: (s) => String(s.moves) },
  {
    label: pl.rank.rows.average,
    value: (s) => (s.average === null ? pl.rank.none : decimal(s.average)),
  },
  {
    label: pl.rank.rows.best,
    value: (s) => (s.best === null ? pl.rank.none : signed(s.best)),
  },
  { label: pl.rank.rows.tileSum, value: (s) => plain(s.tilePoints) },
  { label: pl.rank.rows.bridges, value: (s) => String(s.bonuses[40]) },
  { label: pl.rank.rows.hexagons, value: (s) => String(s.bonuses[50]) },
  {
    label: pl.rank.rows.doubleTriple,
    value: (s) => `${s.bonuses[60]} / ${s.bonuses[70]}`,
  },
  {
    label: pl.rank.rows.bonusPoints,
    value: (s) => (s.bonusPoints ? `+${s.bonusPoints}` : '0'),
  },
  {
    label: pl.rank.rows.drawn,
    value: (s) => (s.drawn ? `${s.drawn} (−${DRAW_PENALTY * s.drawn})` : '0'),
  },
  { label: pl.rank.rows.noMove, value: (s) => String(s.noMove) },
  { label: pl.rank.rows.roundWins, value: (s) => String(s.roundsWon) },
]

function recordValue(r: GameRecord): string {
  if (r.value === null) return pl.rank.none
  return r.kind === 'bestMove'
    ? signed(r.value)
    : r.kind === 'bestAverage'
      ? decimal(r.value)
      : String(r.value)
}

export function RankView() {
  const { state } = useGame()
  const game = state.app.game
  if (!game || game.players.length === 0) {
    return <p className="views-empty">{pl.rank.needPlayers}</p>
  }

  const stats = playerStats(game)
  const byId = new Map(stats.map((s) => [s.playerId, s]))
  const order = ranking(game)
  const ranked = order.map((id) => byId.get(id)!)
  const top = Math.max(1, ranked[0]?.score ?? 0)
  const colourOf = (id: string) =>
    PLAYER_COLORS[
      game.players.findIndex((p) => p.id === id) % PLAYER_COLORS.length
    ]
  const name = (id: string) => displayName(game.players, id)

  return (
    <div className="views">
      <Group title={pl.rank.heading(game.round, game.limit)}>
        {ranked.map((s, i) => (
          <div className="rank-row" key={s.playerId}>
            <span className="rank-pos">{i + 1}</span>
            <span className="rank-name">{name(s.playerId)}</span>
            <span className="rank-bar" aria-hidden="true">
              <i
                style={
                  {
                    width: `${Math.max(2, (s.score / top) * 100)}%`,
                    '--bar': colourOf(s.playerId),
                  } as CSSProperties
                }
              />
            </span>
            <span className="rank-score">{plain(s.score)}</span>
          </div>
        ))}
      </Group>

      <section className="kit-group">
        <h3 className="kit-group-title">{pl.rank.records}</h3>
        <div className="rank-recs">
          {records(stats).map((r) => (
            <div className="rank-rec" key={r.kind}>
              <small>{pl.rank.recordLabels[r.kind]}</small>
              <b>
                {r.holders.length > 2
                  ? pl.rank.tie
                  : r.holders.map(name).join(' i ')}
              </b>
              <span>{recordValue(r)}</span>
            </div>
          ))}
        </div>
      </section>

      <Group title={pl.rank.statsHeading} note={pl.rank.statsNote}>
        <div className="rank-scroll">
          <table className="rank-table">
            <thead>
              <tr>
                <td />
                {ranked.map((s) => (
                  <th key={s.playerId} scope="col">
                    {name(s.playerId)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rowValues.map((row) => (
                <tr key={row.label}>
                  <th scope="row">{row.label}</th>
                  {ranked.map((s) => (
                    <td key={s.playerId}>{row.value(s)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Group>
    </div>
  )
}
