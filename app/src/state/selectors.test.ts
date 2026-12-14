// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { appReducer } from './reducer'
import { initialAppState } from './initial'
import { currentPlayer, endRoundPreview, parseRack, scores } from './selectors'
import type { GameState } from './types'

function newGame(): GameState {
  const s = appReducer(initialAppState(), { type: 'startGame' })
  if (!s.game) throw new Error('no game')
  return s.game
}

describe('selectors', () => {
  it('scores are 0 for a new game', () => {
    expect(scores(newGame())).toEqual({ p1: 0, p2: 0 })
  })

  it('scores sum history points per player', () => {
    const game = newGame()
    const move = (playerId: string, points: number) => ({
      kind: 'move' as const,
      round: 1,
      playerId,
      points,
      turn: { placement: { kind: 'noTile' as const }, drawn: 0 as const },
    })
    const withHistory: GameState = {
      ...game,
      history: [move('p1', 12), move('p2', -25), move('p1', 40)],
    }
    expect(scores(withHistory)).toEqual({ p1: 52, p2: -25 })
  })

  it('currentPlayer returns the player whose turn it is', () => {
    const game = { ...newGame(), currentPlayerId: 'p2' }
    expect(currentPlayer(game)).toEqual({ id: 'p2', name: '' })
  })

  it('parseRack rejects values above 999 and huge digit strings', () => {
    expect(parseRack('999')).toBe(999)
    expect(parseRack('1000')).toBeNull()
    expect(parseRack('9'.repeat(400))).toBeNull()
  })

  it('endRoundPreview never throws on huge rack input', () => {
    const game = newGame()
    const form = {
      mode: 'p1',
      racks: { p2: '9'.repeat(400) },
    }
    expect(endRoundPreview(game, form)).toBeNull()
  })
})
