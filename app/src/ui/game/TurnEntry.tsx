import { useRef } from 'react'
import { useGame } from '../../app/useGame'
import { pl } from '../../i18n/pl'
import { BONUSES, DRAW_PENALTY, MAX_DRAWS, MAX_TILE_SUM } from '../../rules'
import type { Bonus, Drawn } from '../../rules'
import { currentPlayer, draftScore, scores } from '../../state/selectors'
import { displayName, lineLabel, plain, signed } from '../format'
import { Cell, Group } from '../kit/Group'
import { Segmented } from '../kit/Segmented'
import { isSaveSwipe, markSwipeSave } from './swipe'
import { useSaveMove } from './useSaveMove'
import './turn.css'

const SUMS = Array.from({ length: MAX_TILE_SUM + 1 }, (_, n) => n)
const DRAWN = Array.from({ length: MAX_DRAWS + 1 }, (_, n) => n as Drawn)

export function TurnEntry() {
  const { state, dispatch } = useGame()
  const { canSave, save } = useSaveMove()
  const start = useRef<{ x: number; y: number } | null>(null)
  const game = state.app.game

  if (!game) {
    return (
      <section className="turn" aria-live="polite">
        <h2 className="turn-heading">{pl.game.needPlayers}</h2>
      </section>
    )
  }

  const player = currentPlayer(game)
  const name = displayName(game.players, player.id)
  const { draft } = game
  const score = draftScore(draft)
  const noMove = draft.tileSum === 'none'
  const from = scores(game)[player.id] ?? 0
  const tone = score ? (score.total < 0 ? 'neg' : 'pos') : ''

  return (
    <section
      className="turn"
      aria-live="polite"
      aria-labelledby="turn-heading"
      onPointerDown={(e) => {
        start.current = { x: e.clientX, y: e.clientY }
      }}
      onPointerCancel={() => {
        start.current = null
      }}
      onPointerUp={(e) => {
        const s = start.current
        start.current = null
        if (!s || !canSave) return
        if (isSaveSwipe(e.clientX - s.x, e.clientY - s.y)) {
          markSwipeSave()
          save()
        }
      }}
    >
      <h2 id="turn-heading" className="turn-heading">
        {pl.turn.heading} <span>{name}</span>
      </h2>

      <Group title={pl.turn.tileSum}>
        <div className="sums">
          {SUMS.map((n) => (
            <button
              key={n}
              type="button"
              className="sum"
              aria-pressed={draft.tileSum === n}
              onClick={() => dispatch({ type: 'selectSum', tileSum: n })}
            >
              {n}
            </button>
          ))}
          <button
            type="button"
            className="sum none"
            aria-pressed={noMove}
            onClick={() => dispatch({ type: 'selectSum', tileSum: 'none' })}
          >
            {pl.turn.noMove}
          </button>
        </div>
      </Group>

      <Group title={pl.turn.bonus}>
        <Segmented<Bonus>
          label={pl.turn.bonus}
          disabled={noMove}
          value={noMove ? 0 : draft.bonus}
          onChange={(bonus) => dispatch({ type: 'selectBonus', bonus })}
          options={BONUSES.map((b) => ({
            value: b,
            label: pl.turn.bonusNames[b],
            sub: b ? pl.turn.bonusHints[b] : undefined,
          }))}
        />
      </Group>

      <Group title={pl.turn.drawn} note={pl.turn.drawnNote}>
        <Segmented<Drawn>
          label={pl.turn.drawn}
          value={draft.drawn}
          onChange={(drawn) => dispatch({ type: 'selectDrawn', drawn })}
          options={DRAWN.map((n) => ({
            value: n,
            label: String(n),
            sub: n ? signed(-DRAW_PENALTY * n) : undefined,
          }))}
        />
      </Group>

      <Group title={pl.turn.summary}>
        {score ? (
          score.lines.map((line, i) => (
            <Cell key={i} className="line">
              <span>{lineLabel(line)}</span>
              <b className={line.points < 0 ? 'neg' : 'pos'}>
                {signed(line.points)}
              </b>
            </Cell>
          ))
        ) : (
          <p className="turn-empty">{pl.turn.pickFirst}</p>
        )}
        <Cell className="totrow">
          <span>
            {pl.turn.totalFor(
              name,
              plain(from),
              score ? plain(from + score.total) : null,
            )}
          </span>
          <b className={tone}>{score ? signed(score.total) : '—'}</b>
        </Cell>
      </Group>
    </section>
  )
}
