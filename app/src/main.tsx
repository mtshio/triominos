import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './app/App.tsx'
import { GameProvider } from './app/GameProvider.tsx'
import { createMemoryStorage } from './storage/memoryStorage.ts'
import './styles/fonts.css'
import './styles/tokens.css'
import './styles/base.css'

/** Accessing `window.localStorage` can throw (private mode, blocked storage). */
function getStorage(): Storage {
  try {
    return window.localStorage
  } catch {
    return createMemoryStorage()
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <GameProvider storage={getStorage()}>
      <App />
    </GameProvider>
  </StrictMode>,
)
