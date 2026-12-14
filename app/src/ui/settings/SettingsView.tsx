import { useId } from 'react'
import { useGame } from '../../app/useGame'
import { useSettings } from '../../app/useSettings'
import { useWakeLockState } from '../../app/wakeLockContext'
import { pl } from '../../i18n/pl'
import { Cell, Group } from '../kit/Group'
import { Switch } from '../kit/Switch'
import './settings.css'

export function SettingsView() {
  const { state, dispatch, canUndo } = useGame()
  const { settings, update } = useSettings()
  const wake = useWakeLockState()
  const volumeId = useId()
  const percent = Math.round(settings.volume * 100)

  const wakeText = !wake.supported
    ? pl.settings.wake.unsupported
    : wake.active
      ? pl.settings.wake.active
      : wake.wanted
        ? pl.settings.wake.pending
        : pl.settings.wake.off

  return (
    <div className="views">
      <Group title={pl.settings.screen} note={pl.settings.keepAwakeNote}>
        <Cell>
          <Switch
            label={pl.settings.keepAwake}
            description={wakeText}
            checked={wake.wanted}
            disabled={!wake.supported}
            onChange={wake.setWanted}
          />
        </Cell>
      </Group>

      <Group title={pl.settings.effects}>
        <Cell>
          <Switch
            label={pl.settings.sound}
            checked={settings.sound}
            onChange={(sound) => update({ sound })}
          />
        </Cell>
        <Cell className="settings-volume">
          <label htmlFor={volumeId}>{pl.settings.volume}</label>
          <input
            id={volumeId}
            type="range"
            min={0}
            max={100}
            step={5}
            value={percent}
            disabled={!settings.sound}
            onChange={(e) => update({ volume: Number(e.target.value) / 100 })}
          />
          <output htmlFor={volumeId}>{percent}%</output>
        </Cell>
        <Cell>
          <Switch
            label={pl.settings.reduceMotion}
            description={pl.settings.reduceMotionNote}
            checked={settings.reduceMotion}
            onChange={(reduceMotion) => update({ reduceMotion })}
          />
        </Cell>
      </Group>

      <Group title={pl.settings.game}>
        <Cell>
          <button
            type="button"
            className="settings-link"
            onClick={() => dispatch({ type: 'openNewGame' })}
          >
            {pl.settings.newGame}
          </button>
        </Cell>
        <Cell>
          <button
            type="button"
            className="settings-link"
            disabled={!state.app.game}
            onClick={() => dispatch({ type: 'openEndRound' })}
          >
            {pl.settings.endRound}
          </button>
        </Cell>
        <Cell>
          <button
            type="button"
            className="settings-link"
            disabled={!canUndo}
            onClick={() => dispatch({ type: 'undo' })}
          >
            {pl.settings.undoLast}
          </button>
        </Cell>
      </Group>

      <Group title={pl.rules.heading}>
        {pl.rules.rows.map(([name, value]) => (
          <Cell className="settings-rule" key={name}>
            <span>{name}</span>
            <span>{value}</span>
          </Cell>
        ))}
      </Group>
    </div>
  )
}
