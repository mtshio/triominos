import { useGame } from '../../app/useGame'
import { pl } from '../../i18n/pl'
import { GO_OUT_BONUS } from '../../rules'
import {
  endRoundPreview,
  parseRack,
  roundEndFromForm,
} from '../../state/selectors'
import { displayName } from '../format'
import { Button } from '../kit/Button'
import { Cell, Group } from '../kit/Group'
import { Sheet } from '../kit/Sheet'
import './sheets.css'

export function EndRoundSheet() {
  const { state, dispatch } = useGame()
  const { game, ui } = state.app
  const form = ui.endRound
  if (!game || !form) return null

  const close = () => dispatch({ type: 'closeSheet' })
  const name = (id: string) => displayName(game.players, id)
  const end = roundEndFromForm(game, form)
  const preview = endRoundPreview(game, form)
  const rackers =
    form.mode === null
      ? []
      : game.players.filter(
          (p) => form.mode === 'blocked' || p.id !== form.mode,
        )
  const invalid = rackers.some((p) => parseRack(form.racks[p.id]) === null)

  let previewText: string | null = null
  if (preview && end) {
    previewText =
      end.kind === 'wentOut'
        ? pl.endRound.previewWentOut(
            name(end.playerId),
            preview[end.playerId],
            GO_OUT_BONUS,
            preview[end.playerId] - GO_OUT_BONUS,
          )
        : pl.endRound.previewBlocked(
            game.players.map((p) => ({
              name: name(p.id),
              rack: -preview[p.id],
            })),
          )
  }

  return (
    <Sheet
      title={pl.endRound.title(game.round)}
      onClose={close}
      left={<Button onClick={close}>{pl.shell.cancel}</Button>}
      right={
        <Button
          variant="primary"
          disabled={!preview}
          onClick={() => dispatch({ type: 'saveEndRound' })}
        >
          {pl.endRound.save}
        </Button>
      }
    >
      <Group title={pl.endRound.whoWent} note={pl.endRound.note}>
        <div role="group" aria-label={pl.endRound.whoWent}>
          {[
            ...game.players.map((p) => ({ id: p.id, label: name(p.id) })),
            { id: 'blocked', label: pl.endRound.blocked },
          ].map((o) => (
            <Cell key={o.id} className="setup-starter-cell">
              <button
                type="button"
                className="endround-choice"
                aria-pressed={form.mode === o.id}
                onClick={() => dispatch({ type: 'endRoundMode', mode: o.id })}
              >
                <span>{o.label}</span>
                <span className="setup-check" aria-hidden="true">
                  {form.mode === o.id ? '✓' : ''}
                </span>
              </button>
            </Cell>
          ))}
        </div>
      </Group>

      {form.mode !== null && (
        <Group title={pl.endRound.racks}>
          {rackers.map((p) => (
            <Cell key={p.id} className="setup-starter-cell">
              <label className="endround-rack">
                <span>{name(p.id)}</span>
                <input
                  className="setup-input endround-input"
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder={pl.endRound.rackPlaceholder}
                  value={form.racks[p.id] ?? ''}
                  onChange={(e) =>
                    dispatch({
                      type: 'endRoundRack',
                      playerId: p.id,
                      value: e.target.value,
                    })
                  }
                />
              </label>
            </Cell>
          ))}
          <p className="endround-note" role="status">
            {invalid ? pl.endRound.invalid : previewText}
          </p>
        </Group>
      )}
    </Sheet>
  )
}
