import { render } from '@testing-library/react'
import type { RenderResult } from '@testing-library/react'
import App from '../app/App'
import { GameProvider } from '../app/GameProvider'
import { SettingsProvider } from '../app/SettingsProvider'
import { createMemoryStorage } from '../storage/memoryStorage'
import { saveState } from '../storage/storage'
import type { UndoableState } from '../state/undo'

/** Renders the whole app on a memory storage, optionally seeded with a state. */
export function renderApp(
  state?: UndoableState,
): RenderResult & { storage: Storage } {
  const storage = createMemoryStorage()
  if (state) saveState(storage, state)
  const result = render(
    <SettingsProvider storage={storage}>
      <GameProvider storage={storage}>
        <App />
      </GameProvider>
    </SettingsProvider>,
  )
  return { ...result, storage }
}
