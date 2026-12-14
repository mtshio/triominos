import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { PLAYER_COLORS, contrastRatio } from './palette'

// Vitest's CSS import is empty, so read tokens.css as text.
const tokensCss = readFileSync('src/styles/tokens.css', 'utf8')
type Scheme = 'light' | 'dark'

function token(name: string, scheme: Scheme): string {
  const m = new RegExp(`--${name}:\\s*([^;]+);`).exec(tokensCss)
  if (!m) throw new Error(`token --${name} is missing from tokens.css`)
  const value = m[1]!.trim()
  const pair =
    /^light-dark\(\s*(#[0-9a-f]{6})\s*,\s*(#[0-9a-f]{6})\s*\)$/i.exec(value)
  if (pair) return pair[scheme === 'light' ? 1 : 2]!
  if (/^#[0-9a-f]{6}$/i.test(value)) return value
  throw new Error(`--${name}: unsupported value ${value}`)
}

/** [foreground, background, minimum ratio]; tokens by name. */
const PAIRS: Array<[string, string, number]> = [
  // Body and secondary text on the card and the page.
  ['ink', 'card', 4.5],
  ['ink2', 'card', 4.5],
  ['ink', 'bg', 4.5],
  ['ink2', 'bg', 4.5],
  // Links and positive history points; the selection tick.
  ['link-ink', 'card', 4.5],
  // Negative amounts (turn panel, dock, history).
  ['neg-ink', 'card', 4.5],
  // White small text on filled controls and pills.
  ['on-fill', 'sky-ink', 4.5],
  ['on-fill', 'red-ink', 4.5],
  ['on-fill', 'chip-ink', 4.5],
  // "Teraz" pill: ink on white.
  ['chip-ink', 'on-fill', 4.5],
]

describe.each<Scheme>(['light', 'dark'])(
  'tokens.css contrast, %s',
  (scheme) => {
    it.each(PAIRS)('--%s on --%s reaches %f:1', (fg, bg, min) => {
      expect(
        contrastRatio(token(fg, scheme), token(bg, scheme)),
      ).toBeGreaterThanOrEqual(min)
    })
  },
)

it('white large text on every player colour reaches 3:1', () => {
  for (const c of PLAYER_COLORS) {
    expect(contrastRatio(token('on-fill', 'light'), c)).toBeGreaterThanOrEqual(
      3,
    )
  }
})

it('--sky-ink is a fill only, never a text colour', () => {
  const dirs = ['src/ui', 'src/app']
  const walk = (d: string): string[] =>
    readdirSync(d, { withFileTypes: true }).flatMap((e) =>
      e.isDirectory()
        ? walk(join(d, e.name))
        : e.name.endsWith('.css')
          ? [join(d, e.name)]
          : [],
    )
  for (const file of dirs.flatMap(walk)) {
    const css = readFileSync(file, 'utf8')
    // `color:` (not background-color / accent-color / outline-color).
    expect(css, file).not.toMatch(/(^|[\s;{])color:\s*var\(--sky-ink\)/m)
  }
})

it('the selection tick uses the link ink pair', () => {
  const css = readFileSync('src/ui/sheets/sheets.css', 'utf8')
  expect(css).toMatch(/\.setup-check \{[^}]*color: var\(--link-ink\)/)
})

it('negative amounts use one token in the turn panel and history', () => {
  const turn = readFileSync('src/ui/game/turn.css', 'utf8')
  const history = readFileSync('src/ui/history/history.css', 'utf8')
  expect(turn).toMatch(/color: var\(--neg-ink\)/)
  expect(history).toMatch(/\.history-points\.neg \{[^}]*var\(--neg-ink\)/)
  expect(history).toMatch(/\.history-points\.pos \{[^}]*var\(--link-ink\)/)
})
