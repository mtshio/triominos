import type { Limit } from '../rules'
import type { Tab } from './types'

export type Action =
  | { type: 'openNewGame' }
  | { type: 'closeSheet' }
  | { type: 'switchTab'; tab: Tab }
  | { type: 'setupCount'; count: 2 | 3 | 4 }
  | { type: 'setupName'; index: number; name: string }
  | { type: 'setupMove'; from: number; to: number }
  | { type: 'setupLimit'; limit: Limit }
  | { type: 'setupStarter'; index: number }
  | { type: 'startGame' }
