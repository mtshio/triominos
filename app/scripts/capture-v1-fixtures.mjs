// Drives the current (v1) app in the repo root with Playwright and dumps the
// document it saves to localStorage into src/storage/fixtures/.
//
//   cd app && PW_CHROMIUM_PATH=/opt/pw-browsers/chromium \
//     node scripts/capture-v1-fixtures.mjs
import { createServer } from 'node:http'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = join(here, '..', '..')
const outDir = join(here, '..', 'src', 'storage', 'fixtures')
const V1_KEY = 'triominos-licznik-v1'
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
}

const server = createServer(async (req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname
  const rel = normalize(path === '/' ? '/index.html' : path)
  if (rel.includes('..')) {
    res.writeHead(400).end()
    return
  }
  try {
    const body = await readFile(join(repoRoot, rel))
    res.writeHead(200, { 'content-type': TYPES[extname(rel)] ?? 'text/plain' })
    res.end(body)
  } catch {
    res.writeHead(404).end()
  }
})
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const url = `http://127.0.0.1:${server.address().port}/`

const browser = await chromium.launch({
  executablePath: process.env.PW_CHROMIUM_PATH || undefined,
})

/** Runs one scenario in a fresh browser context; returns the saved v1 doc. */
async function scenario(steps) {
  const context = await browser.newContext({ serviceWorkers: 'block' })
  const page = await context.newPage()
  await page.goto(url)
  const ui = {
    click: (a, v) =>
      page.evaluate(
        ([a, v]) =>
          document
            .querySelector(
              `[data-a="${a}"]` + (v === undefined ? '' : `[data-v="${v}"]`),
            )
            .click(),
        [a, v === undefined ? undefined : String(v)],
      ),
    fill: (id, value) => page.fill(`#${id}`, value),
    move: async ({ sum, bonus = 0, draws = 0 }) => {
      await ui.click('sum', sum)
      if (bonus) await ui.click('bonus', bonus)
      if (draws) await ui.click('draws', draws)
      await ui.click('save')
    },
    setup: async ({ names, limit, start }) => {
      await ui.click('sn', names.length)
      for (const [i, name] of names.entries()) await ui.fill(`nm${i}`, name)
      await ui.click('stg', limit)
      if (start !== undefined) await ui.click('sst', start)
      await ui.click('go')
    },
  }
  await steps(ui)
  const raw = await page.evaluate((k) => localStorage.getItem(k), V1_KEY)
  await context.close()
  return JSON.parse(raw)
}

const fixtures = {
  // 3 players, limit 400, four moves, Bartek's draft half-entered (sum 7).
  'v1-mid-round': async (ui) => {
    await ui.setup({ names: ['Ania', 'Bartek', 'Celina'], limit: 400 })
    await ui.move({ sum: 12, bonus: 40, draws: 1 }) // Ania: Most, 1 draw
    await ui.move({ sum: 9 }) // Bartek
    await ui.move({ sum: 'x', draws: 3 }) // Celina: "Brak ruchu", 3 draws
    await ui.move({ sum: 15, bonus: 50 }) // Ania: Sześciokąt
    await ui.click('sum', 7) // Bartek: draft left unsaved
  },
  // Same game, then the round ends: Ania went out, racks 17 and 10.
  'v1-after-round': async (ui) => {
    await ui.setup({ names: ['Ania', 'Bartek', 'Celina'], limit: 400 })
    await ui.move({ sum: 12, bonus: 40, draws: 1 })
    await ui.move({ sum: 9 })
    await ui.move({ sum: 'x', draws: 3 })
    await ui.move({ sum: 15, bonus: 50 })
    await ui.click('end')
    await ui.click('em', 0)
    await ui.fill('rm1', '17')
    await ui.fill('rm2', '10')
    await ui.click('esave')
  },
  // 2 players, no limit, two moves, then a blocked round (racks 12 and 23).
  'v1-blocked-no-limit': async (ui) => {
    await ui.setup({ names: ['Dorota', 'Edek'], limit: 0 })
    await ui.move({ sum: 8, bonus: 60 })
    await ui.move({ sum: 5, draws: 2 })
    await ui.click('end')
    await ui.click('em', 'block')
    await ui.fill('rm0', '12')
    await ui.fill('rm1', '23')
    await ui.click('esave')
  },
  // 2 players, limit 200; Kasia passes 200, then she goes out: game-over sheet.
  'v1-game-over': async (ui) => {
    await ui.setup({ names: ['Kasia', 'Leon'], limit: 200 })
    for (let i = 0; i < 3; i++) {
      await ui.move({ sum: 15, bonus: 70 }) // Kasia +85
      if (i < 2) await ui.move({ sum: 10 }) // Leon +10
    }
    await ui.click('end')
    await ui.click('em', 0)
    await ui.fill('rm1', '5')
    await ui.click('esave')
  },
}

try {
  await mkdir(outDir, { recursive: true })
  for (const [name, steps] of Object.entries(fixtures)) {
    const doc = await scenario(steps)
    await writeFile(
      join(outDir, `${name}.json`),
      JSON.stringify(doc, null, 2) + '\n',
    )
    console.log(
      `${name}: sheet=${doc.st.sheet} round=${doc.st.round} undo=${doc.undo.length}`,
    )
  }
} finally {
  await browser.close()
  server.close()
}
