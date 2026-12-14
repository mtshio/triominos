import { act, fireEvent, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { play, startedGame } from '../test/play'
import { renderApp } from '../test/renderApp'

afterEach(() => {
  Reflect.deleteProperty(navigator, 'wakeLock')
})

function stubWakeLock(request: () => Promise<unknown>) {
  Object.defineProperty(navigator, 'wakeLock', {
    value: { request },
    configurable: true,
  })
}

const tab = (name: string) =>
  fireEvent.click(screen.getByRole('button', { name }))

it('holds the wake lock on the game tab and across tab switches', async () => {
  const release = vi.fn(() => Promise.resolve())
  const request = vi.fn(() =>
    Promise.resolve({ release, addEventListener: () => {} }),
  )
  stubWakeLock(request)
  renderApp(play(startedGame(['Ala', 'Ola'])))
  // On the game tab, Settings was never mounted.
  await vi.waitFor(() => expect(request).toHaveBeenCalledWith('screen'))
  expect(request).toHaveBeenCalledTimes(1)
  tab('Ranking')
  tab('Historia')
  tab('Ustawienia')
  await act(async () => {})
  tab('Gra')
  expect(release).not.toHaveBeenCalled()
  expect(request).toHaveBeenCalledTimes(1)
  tab('Ustawienia')
  expect(screen.getByText('Ekran nie zgaśnie podczas gry')).toBeInTheDocument()
})

it('shows the pending text until the request resolves', async () => {
  stubWakeLock(() => new Promise(() => {}))
  renderApp(play(startedGame(['Ala', 'Ola'])))
  tab('Ustawienia')
  expect(
    screen.getByText('Włączy się po dotknięciu ekranu'),
  ).toBeInTheDocument()
  fireEvent.click(screen.getByRole('switch', { name: /Nie wygaszaj ekranu/ }))
  expect(screen.getByText('Ekran gaśnie jak zwykle')).toBeInTheDocument()
})

it('a stale failed request does not drop the live sentinel', async () => {
  const release = vi.fn(() => Promise.resolve())
  const calls: Array<{ ok(): void; fail(): void }> = []
  const request = vi.fn(
    () =>
      new Promise((resolve, reject) => {
        calls.push({
          ok: () => resolve({ release, addEventListener: () => {} }),
          fail: () => reject(new Error('denied')),
        })
      }),
  )
  stubWakeLock(request)
  renderApp(play(startedGame(['Ala', 'Ola'])))
  tab('Ustawienia')
  const sw = screen.getByRole('switch', { name: /Nie wygaszaj ekranu/ })
  fireEvent.click(sw) // off: generation bumps, request #1 is stale
  fireEvent.click(sw) // on: request #2
  expect(request).toHaveBeenCalledTimes(2)
  await act(async () => calls[1]!.ok())
  expect(screen.getByText('Ekran nie zgaśnie podczas gry')).toBeInTheDocument()
  await act(async () => calls[0]!.fail())
  expect(screen.getByText('Ekran nie zgaśnie podczas gry')).toBeInTheDocument()
  // A tap must not request again: the live sentinel survived.
  fireEvent.pointerDown(document.body)
  expect(request).toHaveBeenCalledTimes(2)
})
