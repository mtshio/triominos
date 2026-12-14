import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { pl } from '../i18n/pl'
import type { Tab } from '../state/types'
import { Button } from '../ui/kit/Button'
import { GameView } from '../ui/game/GameView'
import { HistoryView } from '../ui/history/HistoryView'
import { RankView } from '../ui/rank/RankView'
import { SettingsView } from '../ui/settings/SettingsView'
import { EndRoundSheet } from '../ui/sheets/EndRoundSheet'
import { GameOverSheet } from '../ui/sheets/GameOverSheet'
import { SetupSheet } from '../ui/sheets/SetupSheet'
import { useSaveMove } from '../ui/game/useSaveMove'
import '../ui/views.css'
import './shell.css'
import { useGame } from './useGame'
import { useWakeLock } from './useWakeLock'
import { WakeLockContext } from './wakeLockContext'

const TAB_ICONS: Record<Tab, ReactNode> = {
  game: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 3 21.5 19.5H2.5Z" />
      <path d="M12 9.5v.01M8.5 15.5v.01M15.5 15.5v.01" strokeWidth="2.6" />
    </svg>
  ),
  rank: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 20V13M10 20V6M16 20v-9M22 20H2" />
    </svg>
  ),
  history: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.5 2" />
    </svg>
  ),
  settings: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 7h10M18 7h2M4 17h2M10 17h10" />
      <circle cx="16" cy="7" r="2.2" />
      <circle cx="8" cy="17" r="2.2" />
    </svg>
  ),
}
const TABS: Tab[] = ['game', 'rank', 'history', 'settings']

export default function App() {
  const { state, dispatch, canUndo } = useGame()
  const { game, ui } = state.app
  const { canSave, save } = useSaveMove()
  /** A sheet is modal: the page behind it must not take focus or taps. */
  const modal = ui.sheet !== null
  // Once, for the whole app: the lock must outlive every tab.
  const wake = useWakeLock()

  useEffect(() => {
    if (!canSave) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || e.repeat) return
      if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return
      const el = e.target
      if (
        el instanceof HTMLElement &&
        (el.isContentEditable ||
          ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'].includes(el.tagName))
      ) {
        return
      }
      e.preventDefault()
      save()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [canSave, save])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [ui.tab])

  return (
    <WakeLockContext value={wake}>
      <div className="shell app-frame">
        <header className="shell-bar" inert={modal}>
          <div>
            <Button onClick={() => dispatch({ type: 'openNewGame' })}>
              {pl.shell.newGame}
            </Button>
          </div>
          <div className="shell-bar-mid">
            {game ? pl.shell.round(game.round) : ''}
          </div>
          <div className="shell-bar-right">
            <Button
              disabled={!canUndo}
              onClick={() => dispatch({ type: 'undo' })}
            >
              {pl.shell.undo}
            </Button>
            <Button
              variant="primary"
              disabled={!game}
              onClick={() => dispatch({ type: 'openEndRound' })}
            >
              {pl.shell.endRound}
            </Button>
          </div>
        </header>
        <h1 className="shell-title">{pl.shell.titles[ui.tab]}</h1>
        <main className="shell-main" data-view={ui.tab} inert={modal}>
          {ui.tab === 'game' && <GameView />}
          {ui.tab === 'rank' && <RankView />}
          {ui.tab === 'history' && <HistoryView />}
          {ui.tab === 'settings' && <SettingsView />}
        </main>
        <nav
          className="shell-tabbar"
          aria-label={pl.shell.tabsLabel}
          inert={modal}
        >
          {TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              className="shell-tab"
              aria-current={ui.tab === tab ? 'page' : undefined}
              onClick={() => dispatch({ type: 'switchTab', tab })}
            >
              {TAB_ICONS[tab]}
              {pl.shell.tabs[tab]}
            </button>
          ))}
        </nav>
        {ui.sheet === 'setup' && <SetupSheet />}
        {ui.sheet === 'endRound' && <EndRoundSheet />}
        {ui.sheet === 'gameOver' && <GameOverSheet />}
      </div>
    </WakeLockContext>
  )
}
