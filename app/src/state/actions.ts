import type { Bonus, Drawn, Limit, PlayerId } from '../rules'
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
  | { type: 'selectSum'; tileSum: number | 'none' }
  | { type: 'selectBonus'; bonus: Bonus }
  | { type: 'selectDrawn'; drawn: Drawn }
  | { type: 'setCurrentPlayer'; playerId: PlayerId }
  | { type: 'saveMove' }
  | { type: 'openEndRound' }
  | { type: 'endRoundMode'; mode: PlayerId | 'blocked' }
  | { type: 'endRoundRack'; playerId: PlayerId; value: string }
  | { type: 'saveEndRound' }
  | { type: 'undo' }
