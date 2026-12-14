import { useGame } from '../../app/useGame'
import { pl } from '../../i18n/pl'
import { draftScore } from '../../state/selectors'
import { signed } from '../format'
import { Button } from '../kit/Button'
import { justSwipeSaved } from './swipe'
import { useSaveMove } from './useSaveMove'
import './turn.css'

/** Fixed above the tab bar: the total and "Zapisz ruch", always on screen. */
export function Dock() {
  const { state } = useGame()
  const { canSave, save } = useSaveMove()
  const game = state.app.game
  if (!game) return null
  const score = draftScore(game.draft)
  const tone = score ? (score.total < 0 ? 'neg' : 'pos') : ''

  return (
    <div className="dock">
      <div className="dock-total">
        <small>{pl.turn.total}</small>
        <b data-testid="dock-total" className={tone}>
          {score ? signed(score.total) : '—'}
        </b>
      </div>
      <Button
        variant="primary"
        className="dock-save"
        disabled={!canSave}
        onClick={() => {
          if (justSwipeSaved()) return
          save()
        }}
      >
        {pl.turn.save}
      </Button>
    </div>
  )
}
