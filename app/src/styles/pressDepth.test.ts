import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'

// Vitest's CSS import is empty, so read the stylesheets as text.
function cssFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory()
      ? cssFiles(join(dir, e.name))
      : e.name.endsWith('.css')
        ? [join(dir, e.name)]
        : [],
  )
}

it('base.css zeroes --press-depth for both reduced-motion paths', () => {
  const css = readFileSync('src/styles/base.css', 'utf8')
  expect(css).toMatch(
    /@media \(prefers-reduced-motion: reduce\) \{\s*:root \{\s*--press-depth: 0px;?\s*\}\s*\}/,
  )
  expect(css).toMatch(
    /:root\[data-reduce-motion\] \{\s*--press-depth: 0px;?\s*\}/,
  )
})

it('no component restates the reduced-motion press depth', () => {
  for (const file of cssFiles('src/ui').concat(cssFiles('src/app'))) {
    expect(readFileSync(file, 'utf8'), file).not.toMatch(/--press-depth:/)
  }
})

it('every :active press rule moves by var(--press-depth)', () => {
  const pressRules: string[] = []
  for (const file of cssFiles('src')) {
    const css = readFileSync(file, 'utf8')
    for (const m of css.matchAll(/([^{}]*:active[^{}]*)\{([^{}]*)\}/g)) {
      pressRules.push(`${file}: ${m[1]!.trim()}`)
      expect(m[2], `${file}: ${m[1]!.trim()}`).toContain('var(--press-depth)')
    }
  }
  // Kit buttons, tiles and sum buttons at least.
  expect(pressRules.length).toBeGreaterThanOrEqual(4)
})
