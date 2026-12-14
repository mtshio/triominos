# Arcade UI Parity (Phase 4a) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every screen of the current app (`project.md` §4) rebuilt in `app/` in the approved arcade style, working on phone, tablet and desktop, with an animated score counter and stored sound/motion settings (no celebration effects yet).

**Architecture:** React views in `src/ui/` read `useGame()` and dispatch the existing reducer actions; nothing in `state/` changes shape. New pure module `src/stats/` derives the board, ranking, records, stats table and crown from history. Look comes from CSS variables in `src/styles/` and plain CSS files next to each component; copy from `src/i18n/pl.ts`. Settings live in their own storage key with their own provider.

**Tech Stack:** React 19, TypeScript 6.0 (strict), Vite 8, Vitest 5 + Testing Library, Playwright, plain CSS. No new runtime dependencies.

**Spec:** `docs/superpowers/specs/2026-12-14-arcade-ui-design.md` (sections 1–3, 8.1, 8.4, 8.5, 9, 11, 12 "4a", 13), with the parity checklist in `docs/project.md` §4. The reference for look is `docs/design/arcade-fx-mockup.html`; the reference for copy and behaviour is the live app, `index.html` at the repo root (script from line 255).

## Global Constraints

- Runtime dependencies stay `react` and `react-dom` only.
- Font: Baloo 2, self-hosted woff2 (latin + latin-ext), weights 500–800. No request to `fonts.googleapis.com` or `fonts.gstatic.com` at run time. Never Fredoka.
- All UI copy in `src/i18n/pl.ts`, Polish, exactly as the live app unless this plan says otherwise. Minus signs in numbers are U+2212 (`−`).
- Colours: background light `#e9f1ff` / dark `#0b1022`; frame `#ffffff` / `#161d36` with dotted pattern; cards `#fff` / `#1c2442`; ink `#1d2340` / `#f4f6ff`; ink2 `#5a6283` / `#aab2d6`; accents red `#ff4d5e`, gold `#ffc531`, sky `#2f8cff`. Light and dark follow the system (`light-dark()`).
- Player colours by turn order start from `#2f8cff`, `#ff8a1f`, `#25b85a`, `#9b5cff`; white text on each tile colour must reach contrast 3:1 (darken the tone where it does not).
- Solid 3D shadows: `0 7px 0` a darker shade (≈ `color-mix(in srgb, <colour>, #000 28%)`); pressable buttons move down 5 px on press.
- Touch targets ≥ 44 px; visible focus rings; body text contrast 4.5:1.
- Layouts: phone portrait (≥ 360 px wide), tablet portrait and landscape, desktop (≥ 1024 px: players and turn entry side by side). The "Zapisz ruch" button is always on screen while the game tab shows a turn (fixed dock), on every layout.
- Reduced motion = `prefers-reduced-motion: reduce` OR setting `reduceMotion`; then counters jump to the new value with a short highlight, nothing scales or shakes.
- Browser baseline: current and previous major Safari, Chrome, Edge, Firefox.
- Pure modules (`rules/`, `state/`, `storage/`, `stats/`) import no React and touch no DOM (ESLint purity block).
- Commands run from `app/`. Local e2e: `PW_CHROMIUM_PATH=/opt/pw-browsers/chromium npm run e2e`.
- Every commit ends with the session's attribution trailer lines.

## Review Focus

1. **Empty player names** (allowed by `startGame`): every place that shows a name (tiles, turn heading, sheets, ranking, records, history) shows "Gracz N" (N = turn-order position). Pinned in Task 3 (`displayName`) and Task 6.
2. **Long names on a phone** (30 characters): text truncates with an ellipsis inside the tile and never widens the layout. Pinned in Task 11 e2e.
3. **Saving again while a counter is still counting, and undo right after saving:** the tile always settles on the stored score. Pinned in Task 6.
4. **Reload or first render:** counters show the saved score immediately, never counting up from 0. Pinned in Task 6.
5. **Vertical scrolling on the turn panel on a phone** must not count as the save swipe; a short or mostly vertical drag never saves. Pinned in Task 7 (`isSaveSwipe`).

---

## File map

```
app/src/
  styles/
    fonts/baloo2-latin.woff2, baloo2-latin-ext.woff2, OFL.txt
    fonts.css        @font-face
    tokens.css       colours, shadows, radii, spacing, font (CSS variables)
    base.css         element defaults, focus ring, reduced-motion rules
    palette.ts       PLAYER_COLORS (+ contrast test)
  i18n/pl.ts         every UI string and small copy formatters
  stats/             pure: board, ranking, crown, playerStats, records
  storage/settings.ts  load/save `triominos/settings`
  app/
    App.tsx          shell: top bar, title, view, tab bar, sheets, Enter key
    SettingsProvider.tsx, useSettings.ts, useReducedMotion.ts, useWakeLock.ts
  ui/
    format.ts        signed(), displayName(), describeEntry(), lineLabel()
    kit/             Button, Segmented, Switch, Group/Cell, Sheet (+ css)
    game/            GameView, PlayerTile, ScoreCounter, TurnEntry, Dock, swipe.ts
    sheets/          SetupSheet, EndRoundSheet, GameOverSheet
    rank/RankView.tsx, history/HistoryView.tsx, settings/SettingsView.tsx
  test/              renderApp.tsx, play.ts (test helpers)
app/e2e/             parity.spec.ts, layout.spec.ts, screens.spec.ts
```

---

### Task 1: Design foundation and document updates

**Files:**
- Create: `app/src/styles/fonts/baloo2-latin.woff2`, `app/src/styles/fonts/baloo2-latin-ext.woff2`, `app/src/styles/fonts/OFL.txt`, `app/src/styles/fonts.css`, `app/src/styles/tokens.css`, `app/src/styles/base.css`, `app/src/styles/palette.ts`, `app/src/styles/palette.test.ts`
- Modify: `app/src/main.tsx` (import the three CSS files), `app/index.html` (`<meta name="color-scheme" content="light dark">`), `docs/project.md`, `docs/superpowers/specs/2026-12-14-arcade-ui-design.md`, `CLAUDE.md`
- Test: `app/src/styles/palette.test.ts`, `app/e2e/smoke.spec.ts`

**Interfaces:**
- Produces: `PLAYER_COLORS: readonly [string, string, string, string]` (tile background hex, turn order); `contrastRatio(a: string, b: string): number` (WCAG 2.x, hex input); CSS variables `--bg --frame --dot --card --ink --ink2 --red --gold --sky --font --shadow-depth` and `.app-frame` dotted background; font family name `"Baloo 2"`.

- [ ] **Step 1: Write the failing tests**

`palette.test.ts`:
```ts
it('measures WCAG contrast', () => {
  expect(contrastRatio('#ffffff', '#000000')).toBeCloseTo(21, 0)
  expect(contrastRatio('#ffffff', '#ffffff')).toBeCloseTo(1, 5)
})
it.each(PLAYER_COLORS.map((c, i) => [i + 1, c]))(
  'player %i colour %s carries white large text (3:1)',
  (_, c) => expect(contrastRatio('#ffffff', c)).toBeGreaterThanOrEqual(3),
)
it('keeps four distinct player colours', () => {
  expect(new Set(PLAYER_COLORS).size).toBe(4)
})
```
`e2e/smoke.spec.ts` (replace the title test's body, keep its name):
```ts
test('loads the self-hosted font with Polish letters', async ({ page }) => {
  const external: string[] = []
  page.on('request', (r) => {
    if (/fonts\.(googleapis|gstatic)\.com/.test(r.url())) external.push(r.url())
  })
  await page.goto('/triominos/')
  await page.evaluate(() => document.fonts.ready)
  expect(
    await page.evaluate(() =>
      document.fonts.check('700 30px "Baloo 2"', 'ąćęłńóśźżĄĆĘŁŃÓŚŹŻ'),
    ),
  ).toBe(true)
  expect(external).toEqual([])
})
```
The font check passes only once some text uses the font; render a hidden-free element: the existing `<h1>Triominos</h1>` with `font-family: var(--font)` is enough.

- [ ] **Step 2: Run them to see them fail**

Run: `npx vitest run src/styles` → FAIL (module not found). E2E fails on the font check.

- [ ] **Step 3: Fetch the font and write the styles**

Download the two variable woff2 files (same file serves weights 500–800):
`https://fonts.gstatic.com/s/baloo2/v23/wXKrE3kTposypRyd51jcAM4olXc.woff2` → `baloo2-latin.woff2`,
`https://fonts.gstatic.com/s/baloo2/v23/wXKrE3kTposypRyd51bcAM4olXcLtA.woff2` → `baloo2-latin-ext.woff2`,
licence `https://raw.githubusercontent.com/google/fonts/main/ofl/baloo2/OFL.txt` → `OFL.txt`.
`fonts.css`: two `@font-face` rules, `font-family: "Baloo 2"`, `font-weight: 400 800`, `font-display: swap`, and the `unicode-range` values Google serves for latin and latin-ext. Then write `tokens.css` (Global Constraints values; `--font: "Baloo 2", -apple-system, system-ui, sans-serif`), `base.css` (body background/ink/font, `button { font: inherit }`, `:focus-visible` ring `3px solid var(--sky)` offset 3px, and `@media (prefers-reduced-motion: reduce)` plus `[data-reduce-motion]` on `<html>` disabling animations and transitions), and `palette.ts` (darken the orange and green until the test passes; keep their hue).

- [ ] **Step 4: Update the documents**

- `docs/project.md`, following spec §13: §1/§3 phone, tablet and desktop equally important and the browser baseline; §2 goal 1 "parity of behaviour, look per the arcade design" and the anti-goal "the look drifts from the approved arcade style" (replacing iPadOS); §4.2 counter (count-up, glow, bump, +N pop), §4.3 game over shows every winner on a tie, §4.6 new "Efekty i dźwięk" settings, §4.7 arcade style instead of Liquid Glass; §6.2 add `moments/` and `fx/`; §6.7 rewritten to point at the spec; §8 phase 4 split into 4a–4c; §10 remove the gamification item and link the spec; §4.8 note R6.7 fixed in phase 4.
- Spec §12, 4a bullet: the counter in 4a is count-up, glow, bump and the +N/−N pop; its stars and tick sound arrive with the engine in 4b.
- `CLAUDE.md` "Current state": mention `src/stats/`, `src/ui/`, `src/styles/`, `src/i18n/`, and the `triominos/settings` key.

- [ ] **Step 5: Run tests, typecheck, lint, format, e2e**

Run: `npx vitest run src/styles && npm run typecheck && npm run lint && npm run format && PW_CHROMIUM_PATH=/opt/pw-browsers/chromium npm run e2e`
Expected: all PASS.

- [ ] **Step 6: Commit**

`git add` the files above; message "Add the arcade design tokens and self-hosted Baloo 2".

---

### Task 2: Stats module

**Files:**
- Create: `app/src/stats/index.ts`, `app/src/stats/board.ts`, `app/src/stats/playerStats.ts`, `app/src/stats/records.ts`, `app/src/stats/board.test.ts`, `app/src/stats/playerStats.test.ts`, `app/src/stats/records.test.ts`
- Modify: `app/eslint.config.js` (add `src/stats/**/*.ts` to the purity block), `app/vite.config.ts` only if the node environment is set per folder there (match how `rules/` tests choose node)

**Interfaces:**
- Consumes: `GameState`, `HistoryEntry` (`src/state/types.ts`), `scores(game)` (`src/state/selectors.ts`), `Bonus`, `PlayerId` (`src/rules`).
- Produces (all from `src/stats`):
  - `type Gap = { kind: 'lead'; by: number } | { kind: 'tied' } | { kind: 'behind'; by: number }`
  - `type BoardRow = { playerId: PlayerId; score: number; rank: number; gap: Gap; barPercent: number }`
  - `board(game: GameState): BoardRow[]` (turn order)
  - `ranking(game: GameState): PlayerId[]` (score desc; ties keep turn order)
  - `crownHolder(game: GameState): PlayerId | null` and `crowned(game: GameState): PlayerId[]`
  - `type PlayerStats = { playerId: PlayerId; score: number; moves: number; movePoints: number; average: number | null; best: number | null; tilePoints: number; bonuses: Record<40 | 50 | 60 | 70, number>; bonusCount: number; bonusPoints: number; drawn: number; noMove: number; roundsWon: number }`
  - `playerStats(game: GameState): PlayerStats[]` (turn order)
  - `type RecordKind = 'bestMove' | 'mostBonuses' | 'bestAverage' | 'mostDrawn'`
  - `type GameRecord = { kind: RecordKind; holders: PlayerId[]; value: number | null }`
  - `records(stats: PlayerStats[]): GameRecord[]` (in that kind order)

Definitions (from the live app's `renderBoard` and `stats()`, `index.html` 290–415):
- rank = 1 + number of players with a strictly higher score.
- gap: sole top → `lead` by top − second; tied at top → `tied`; else `behind` by top − score.
- barPercent: with a limit, `clamp(score / limit * 100, 0, 100)`; without, `top > 0 ? max(0, score / top * 100) : 0`.
- Stats count only `move` entries, except `roundsWon` (count of `wentOut` entries); `blocked` entries count nowhere but `score`. `noMove` counts moves with placement `noTile` (pass or no-move penalty). `average = movePoints / moves` or null. `best` = highest `points` of a move or null.
- Records: value = the best value among players (null when no player has one); holders = everyone with that value, turn order; `bestMove`/`bestAverage` ignore players with null.
- Crown (spec §5.1 leader rule): walk the history in order, applying each entry's points; treat a run of consecutive `blocked` entries of one round as one step. After each step, if exactly one player has the top score they become the crown holder. `crownHolder` is the holder after the last step (null if never). `crowned` = `[]` when there is no holder, else every player with the top score, turn order.

- [ ] **Step 1: Write the failing tests**

Build games with a helper inside each test file (or `src/test/play.ts` from Task 4 is not ready yet; write a local `game(players, entries, limit = 400)` that returns a `GameState`). Required cases, with exact expectations:
```ts
// board
expect(board(g([100, 60, 60]))).toMatchObject([
  { rank: 1, gap: { kind: 'lead', by: 40 }, barPercent: 25 },
  { rank: 2, gap: { kind: 'behind', by: 40 }, barPercent: 15 },
  { rank: 2, gap: { kind: 'behind', by: 40 } },
])
expect(board(g([80, 80])).map((r) => r.gap)).toEqual([{ kind: 'tied' }, { kind: 'tied' }])
expect(board(g([450, -20], 400)).map((r) => r.barPercent)).toEqual([100, 0])
expect(board(g([50, 100], null)).map((r) => r.barPercent)).toEqual([50, 100])
expect(board(g([0, 0], null)).map((r) => r.barPercent)).toEqual([0, 0])
// ranking keeps turn order on ties
expect(ranking(g([10, 30, 30]))).toEqual(['p2', 'p3', 'p1'])
// crown
expect(crownHolder(fresh)).toBeNull(); expect(crowned(fresh)).toEqual([])
// p1 +10 → holder p1; p2 +10 → tie, holder stays p1, crowned [p1,p2]; p2 +5 → holder p2
// blocked round entries applied together do not crown a transient leader
// stats: moves, average 1 decimal source value, best, tilePoints, bonuses per value,
// drawn, noMove (pass and −25 both count), roundsWon from wentOut, blocked ignored
// records: holders for a tie, value null for bestMove when nobody moved
```
Write each line above as its own `it` with a descriptive name.

- [ ] **Step 2: Run them to see them fail**

Run: `npx vitest run src/stats` → FAIL (module not found).

- [ ] **Step 3: Implement the functions in the files listed, per the definitions above**

- [ ] **Step 4: Run tests, typecheck, lint**

Run: `npx vitest run src/stats && npm run typecheck && npm run lint` → PASS.

- [ ] **Step 5: Commit** — "Add the stats module for the board, ranking, crown and records"

---

### Task 3: Copy and formatting

**Files:**
- Create: `app/src/i18n/pl.ts`, `app/src/ui/format.ts`, `app/src/ui/format.test.ts`

**Interfaces:**
- Consumes: `Player`, `HistoryEntry` (`state/types`), `scoreTurn`, `ScoreLine` (`rules`).
- Produces:
  - `pl` (a `const` object; every string used by Tasks 4–10, grouped by view; strings with values are functions, e.g. `round: (n: number) => \`Runda ${n}\``)
  - `signed(n: number): string` → `'+12'`, `'−25'` (U+2212), `'0'`
  - `displayName(players: readonly Player[], id: PlayerId): string` → trimmed name or `Gracz N`
  - `lineLabel(line: ScoreLine): string` → `Kamień`, `Most`/`Sześciokąt`/`Podwójny`/`Potrójny`, `Brak ruchu po 3 dobraniach`, `Pas`, `Dobrane kamienie (n)`
  - `describeEntry(entry: HistoryEntry): string`
  - `decimal(n: number): string` → one decimal, comma not used, U+2212 for negatives (`'12.5'`, `'−3.0'`)

Copy is the live app's, verbatim (`index.html` lines 255–565 and the markup above it), plus the new strings from the spec: settings section "Efekty i dźwięk" with "Dźwięk", "Głośność", "Ogranicz ruch" and its note "Ruch ogranicza się też, gdy włączysz to w systemie."; end-round invalid input note "Wpisz sumy jako liczby całkowite."; game over title with several winners `Wygrywają ${names.join(' i ')}`.

- [ ] **Step 1: Write the failing tests**

```ts
expect(signed(12)).toBe('+12'); expect(signed(-25)).toBe('−25'); expect(signed(0)).toBe('0')
expect(displayName([{ id: 'p1', name: '' }, { id: 'p2', name: ' Ola ' }], 'p1')).toBe('Gracz 1')
expect(displayName([{ id: 'p1', name: '' }, { id: 'p2', name: ' Ola ' }], 'p2')).toBe('Ola')
expect(describeEntry(move({ tileSum: 12, bonus: 40, drawn: 1 }))).toBe('Kamień +12 · Most +40 · Dobrane kamienie (1) −5')
expect(describeEntry(move({ noTile: true, drawn: 3 }))).toBe('Brak ruchu po 3 dobraniach −10 · Dobrane kamienie (3) −15')
expect(describeEntry(move({ noTile: true, drawn: 0 }))).toBe('Pas 0')
expect(describeEntry({ kind: 'wentOut', round: 2, playerId: 'p1', points: 52, opponentsRacks: 27 })).toBe('Koniec rundy: +25 i kamienie rywali 27')
expect(describeEntry({ kind: 'blocked', round: 2, playerId: 'p1', points: -7, rack: 7 })).toBe('Blokada, pozostałe kamienie')
expect(decimal(12.46)).toBe('12.5'); expect(decimal(-3)).toBe('−3.0')
```
(`move(...)` is a small local builder of a `move` entry using `scoreTurn` for `points`.)

- [ ] **Step 2: Run to fail** — `npx vitest run src/ui/format.test.ts`

- [ ] **Step 3: Implement `pl.ts` and `format.ts`**

- [ ] **Step 4: Run to pass**, then `npm run typecheck && npm run lint`

- [ ] **Step 5: Commit** — "Add Polish copy and formatting helpers"

---

### Task 4: Settings, wake lock and reduced motion

**Files:**
- Create: `app/src/storage/settings.ts`, `app/src/storage/settings.test.ts`, `app/src/app/SettingsProvider.tsx`, `app/src/app/useSettings.ts`, `app/src/app/useReducedMotion.ts`, `app/src/app/useWakeLock.ts`, `app/src/app/settings.test.tsx`
- Modify: `app/src/main.tsx` (wrap `<App/>` in `<SettingsProvider storage={…}>`)

**Interfaces:**
- Produces:
  - `SETTINGS_KEY = 'triominos/settings'`; `type Settings = { sound: boolean; volume: number; reduceMotion: boolean }`; `DEFAULT_SETTINGS = { sound: true, volume: 0.7, reduceMotion: false }`
  - `loadSettings(storage: Storage): Settings` (missing, unparsable, wrong version or wrong field types → defaults per field; `volume` clamped to 0–1); `saveSettings(storage: Storage, s: Settings): void` writes `{ version: 1, ...s }`, swallowing storage errors
  - `<SettingsProvider storage>`; `useSettings(): { settings: Settings; update(patch: Partial<Settings>): void; storage: Storage }` (the provider's storage, also used by the wake lock)
  - `useReducedMotion(): boolean` = media query `(prefers-reduced-motion: reduce)` OR `settings.reduceMotion`; also sets/removes `data-reduce-motion` on `<html>`
  - `WAKE_KEY = 'triominos-wake'`; `useWakeLock(): { supported: boolean; wanted: boolean; active: boolean; setWanted(on: boolean): void }` — wanted unless the key is `'0'`; requests `navigator.wakeLock.request('screen')` when wanted and visible, re-requests on `visibilitychange` to visible and on the first `pointerdown` while not active; writes `'1'`/`'0'` (live app lines 540–559)

- [ ] **Step 1: Write the failing tests**

```ts
it('falls back to defaults per field', () => {
  const s = createMemoryStorage()
  s.setItem(SETTINGS_KEY, JSON.stringify({ version: 1, sound: false, volume: 'x' }))
  expect(loadSettings(s)).toEqual({ sound: false, volume: 0.7, reduceMotion: false })
})
it('clamps volume', () => { /* volume 3 → 1, −1 → 0 */ })
it('ignores another version', () => { /* version 2 → defaults */ })
it('round-trips', () => { /* save then load equals input */ })
it('survives a throwing storage', () => { /* setItem throws → no throw */ })
// settings.test.tsx
it('update() persists and re-renders', …)
it('reduced motion follows the setting and the media query', …) // stub matchMedia
it('wake lock: unsupported when navigator.wakeLock is missing', …)
it('wake lock: wanted=false when the key is "0", setWanted(true) writes "1"', …)
```

- [ ] **Step 2: Run to fail**; **Step 3: implement**; **Step 4: run to pass** — `npx vitest run src/storage/settings.test.ts src/app/settings.test.tsx`, then typecheck and lint.

- [ ] **Step 5: Commit** — "Store sound and motion settings and keep the screen awake"

---

### Task 5: App shell and UI kit

**Files:**
- Create: `app/src/ui/kit/Button.tsx`, `Segmented.tsx`, `Switch.tsx`, `Group.tsx` (Group, Cell), `Sheet.tsx`, `kit.css`, `app/src/ui/kit/kit.test.tsx`, `app/src/test/play.ts`, `app/src/test/renderApp.tsx`, `app/src/app/shell.css`
- Modify: `app/src/app/App.tsx`, `app/src/app/App.test.tsx`

**Interfaces:**
- Consumes: `useGame()`, `pl`, `useSettings`, `useReducedMotion`.
- Produces:
  - `play(actions: Action[], from?: UndoableState): UndoableState` — folds actions through `withUndo(appReducer)` from `initialUndoableState()`
  - `startedGame(names: string[], limit?: Limit): Action[]` — the setup actions plus `startGame`
  - `renderApp(state?: UndoableState): RenderResult & { storage: Storage }` — seeds a memory storage with `saveState`, renders `<SettingsProvider><GameProvider><App/></GameProvider></SettingsProvider>`
  - `<Button variant="primary" | "plain" | "danger">` (3D press), `<Segmented label options value onChange disabled>` (role `radiogroup`, buttons role `radio` with `aria-checked`, optional sub-label), `<Switch label checked onChange disabled description>` (`role="switch"`), `<Group>`/`<Cell>`, `<Sheet title left right onClose wide>` (role `dialog`, `aria-modal`, `aria-labelledby`; backdrop click and Escape call `onClose` when provided; focuses the dialog on open)
  - Shell regions: top bar (left "Nowa gra"; middle `Runda N`; right "Cofnij" disabled when `!canUndo`, "Koniec rundy" disabled with no game), large `<h1>` title per tab (Triominos/Ranking/Historia/Ustawienia), the current view, the floating tab bar (`nav` labelled "Sekcje", four buttons with the live app's icons, current one `aria-current="page"`), the sheet for `ui.sheet`. Switching tab scrolls to top. Views are placeholders until their task.

- [ ] **Step 1: Write the failing tests** (`App.test.tsx`, `kit.test.tsx`)

```ts
it('opens the setup sheet when there is no game', () => {
  renderApp(); expect(screen.getByRole('dialog', { name: 'Nowa gra' })).toBeVisible()
})
it('switches tabs and titles', async () => { /* click "Ranking" → h1 "Ranking", aria-current moves */ })
it('disables undo until something can be undone', …)
it('closes a sheet on backdrop click and Escape only when a game exists', …)
it('Segmented exposes a radiogroup with aria-checked', …)
it('Switch exposes role switch', …)
```

- [ ] **Step 2: Run to fail**; **Step 3: implement**; **Step 4: run** `npx vitest run src/app src/ui/kit` to pass, then typecheck, lint, format.

- [ ] **Step 5: Commit** — "Add the arcade app shell and UI kit"

---

### Task 6: Player tiles and score counter

**Files:**
- Create: `app/src/ui/game/GameView.tsx`, `PlayerTile.tsx`, `ScoreCounter.tsx`, `Crown.tsx`, `game.css`, `app/src/ui/game/tiles.test.tsx`
- Modify: `app/src/app/App.tsx` (game tab renders `GameView`)

**Interfaces:**
- Consumes: `board`, `crowned` (`stats`), `displayName`, `signed`, `pl`, `PLAYER_COLORS`, `useReducedMotion`.
- Produces:
  - `<ScoreCounter value={number} />`: first render shows `value`; on change counts from the shown number to the new one over `min(1800, 700 + |Δ| × 12)` ms, ease-out cubic, adds class `up` (glow) or `dn` (red tint, shake), ends with a bump, and shows a `+N`/`−N` pop; a new value mid-count restarts from the currently shown number; reduced motion sets the value at once with a 700 ms highlight; exposes `data-value` = the target value.
  - `<PlayerTile playerId>`: colour from `PLAYER_COLORS[index]`, rank `N.`, name (one line, ellipsis), "Teraz" pill on the current player, crown when in `crowned(game)`, counter, gap text (`+N przewagi` / `remis na czele` / `N do lidera`), progress bar `barPercent`; the whole tile is a button dispatching `setCurrentPlayer`; accessible name includes name and score.
  - `<GameView>`: heading `Gracze · gra do {limit} pkt` or `Gracze`, tiles grid (one column on phones ≤ 480 px with compact tiles, otherwise 2–4 columns), footnote "Stuknij gracza, żeby zmienić, czyja jest kolej.", empty state "Brak graczy"; the turn entry slot (Task 7).

- [ ] **Step 1: Write the failing tests** (`tiles.test.tsx`, fake timers and a stubbed `requestAnimationFrame` driven by the fake clock)

```ts
it('shows the saved score at once on first render', …)          // Review Focus 4
it('settles on the stored score after a second save mid-count', …) // Review Focus 3
it('settles on the lower score after undo', …)                    // Review Focus 3
it('jumps without counting when motion is reduced', …)
it('shows Gracz N for an empty name', …)                          // Review Focus 1
it('shows the crown on the sole leader and on tied leaders', …)
it('shows gap texts', …) // '+40 przewagi', 'remis na czele', '40 do lidera'
it('tapping a tile makes it the current player', …)
```

- [ ] **Step 2: Run to fail**; **Step 3: implement**; **Step 4: run** `npx vitest run src/ui/game` to pass, then typecheck, lint, format.

- [ ] **Step 5: Commit** — "Add player tiles with the animated score counter"

---

### Task 7: Turn entry, dock, swipe and Enter

**Files:**
- Create: `app/src/ui/game/TurnEntry.tsx`, `Dock.tsx`, `swipe.ts`, `turn.css`, `app/src/ui/game/turn.test.tsx`, `app/src/ui/game/swipe.test.ts`
- Modify: `app/src/ui/game/GameView.tsx`, `app/src/app/App.tsx` (Enter key)

**Interfaces:**
- Consumes: `draftScore`, `currentPlayer`, `scores` (`state/selectors`), `lineLabel`, `signed`, `displayName`, `pl`, kit `Segmented`, `Button`.
- Produces:
  - `isSaveSwipe(dx: number, dy: number): boolean` = `dx < -70 && Math.abs(dx) > 1.5 * Math.abs(dy)`
  - `<TurnEntry>` (`section` with `aria-live="polite"`): heading `Ruch: {name}`; "Suma na kamieniu" grid 0–15 plus "Brak ruchu"; "Premia" segmented Brak/Most +40/Sześciokąt +50/Podwójny +60/Potrójny +70, disabled while "Brak ruchu"; "Dobrane kamienie" 0–3 with −5/−10/−15; the footnote; "Podsumowanie" lines (`lineLabel`, `signed`) or "Wybierz sumę albo „Brak ruchu”.", and `Razem · {name} {score} → {new}`. With no game: "Ustaw graczy, żeby zacząć".
  - `<Dock>`: fixed above the tab bar, "Razem" + signed total (or "—") + "Zapisz ruch" (disabled until a sum or "Brak ruchu").
  - Saving (button, swipe on the turn panel, or Enter when no sheet is open and focus is not in an input or button) dispatches `saveMove` and scrolls the window to the top (`smooth`, or `auto` with reduced motion). A click within 350 ms after a swipe-save is ignored.

- [ ] **Step 1: Write the failing tests**

```ts
it.each([[-71, 0, true], [-70, 0, false], [-100, 60, true], [-100, 70, false], [80, 0, false], [-20, -300, false]])(
  'isSaveSwipe(%i, %i) is %s', (dx, dy, ok) => expect(isSaveSwipe(dx, dy)).toBe(ok)) // Review Focus 5
it('save is disabled until a tile sum or Brak ruchu is chosen', …)
it('bonus is disabled for Brak ruchu', …)
it('shows the breakdown and total for 12 + Most + 1 draw: +47', …)
it('saving passes the turn and clears the entry', …)
it('Enter saves, but not while typing in an input', …)
```

- [ ] **Step 2: Run to fail**; **Step 3: implement**; **Step 4: run** `npx vitest run src/ui/game` to pass, then typecheck, lint, format.

- [ ] **Step 5: Commit** — "Add turn entry with the save dock, swipe and Enter"

---

### Task 8: New game sheet

**Files:**
- Create: `app/src/ui/sheets/SetupSheet.tsx`, `sheets.css`, `app/src/ui/sheets/setup.test.tsx`
- Modify: `app/src/app/App.tsx` (render for `sheet === 'setup'`)

**Interfaces:**
- Consumes: actions `setupCount`, `setupName`, `setupMove`, `setupLimit`, `setupStarter`, `startGame`, `closeSheet`; `pl`; kit.
- Produces: `<SetupSheet>`: title "Nowa gra", left "Anuluj" only with a game, right "Zacznij"; "Liczba graczy" (2 "po 9 kamieni", 3 "po 7", 4 "po 7"); "Gracze w kolejności ruchów" rows `N.` + input (placeholder `Gracz N`, `autocomplete="off"`) + grip; footnote; "Gramy do" ∞/200/300/400/500; "Zaczyna" list with ✓ on the chosen one and the footnote. Reorder by dragging the grip with pointer events (live app lines 511–538; dispatch one `setupMove(from, to)` on release) and with the keyboard: the grip is a focusable button labelled "Przeciągnij, aby zmienić kolejność"; ArrowUp/ArrowDown dispatch `setupMove` by one and keep focus on the moved grip.

- [ ] **Step 1: Write the failing tests**

```ts
it('starts a 3-player game with the chosen limit and starter', …)
it('reorders with ArrowDown on the grip and keeps the starter on the same name', …)
it('reorders by dragging the grip one row down', …) // fireEvent pointerDown/Move/Up with clientY steps
it('hides Anuluj without a game', …)
it('starting over an existing game can be undone', …)
```

- [ ] **Step 2–4:** fail, implement, pass (`npx vitest run src/ui/sheets`), typecheck, lint, format.

- [ ] **Step 5: Commit** — "Add the new game sheet"

---

### Task 9: End of round and game over sheets

**Files:**
- Create: `app/src/ui/sheets/EndRoundSheet.tsx`, `GameOverSheet.tsx`, `app/src/ui/sheets/endRound.test.tsx`
- Modify: `app/src/app/App.tsx`

**Interfaces:**
- Consumes: `endRoundPreview`, `parseRack`, `gameWinners`, `scores`; `ranking`; actions `endRoundMode`, `endRoundRack`, `saveEndRound`, `closeSheet`, `openNewGame`.
- Produces:
  - `<EndRoundSheet>`: title `Koniec rundy {round}`, "Anuluj", right "Zapisz" disabled until the preview exists; "Kto wyłożył ostatni kamień?" with each player and "Blokada – nikt nie może zagrać" and its footnote; once chosen, "Suma liczb na pozostałych kamieniach" inputs (`inputmode="numeric"`, placeholder 0) for the opponents (went out) or everyone (blocked); preview `{name} dostaje +{25+s} (25 + {s}).` or `{name} −{n} · …`; while a rack is invalid, the note "Wpisz sumy jako liczby całkowite." instead of the preview.
  - `<GameOverSheet>`: title "Koniec gry", left "Anuluj" (keeps playing), right "Nowa gra"; `Wygrywa {name}` or `Wygrywają {a} i {b}` (all `gameWinners`); `Wyniki po {round − 1}. rundzie` ranking with scores; footnote "„Anuluj” wraca do gry, jeśli chcecie grać dalej.".

- [ ] **Step 1: Write the failing tests**

```ts
it('went out: preview and save give 25 + racks', …)        // racks 17 and 10 → "+52 (25 + 27)"
it('blocked: everyone loses their rack', …)
it('an invalid rack disables Zapisz and shows the note', …) // value "abc"
it('reaching the limit opens game over with the winner', …)
it('a tie for the win names every winner', …)             // R6.7
it('Anuluj on game over returns to the game', …)
```

- [ ] **Step 2–4:** fail, implement, pass, typecheck, lint, format.

- [ ] **Step 5: Commit** — "Add the end of round and game over sheets"

---

### Task 10: Ranking, History and Settings views

**Files:**
- Create: `app/src/ui/rank/RankView.tsx`, `rank.css`, `app/src/ui/history/HistoryView.tsx`, `app/src/ui/settings/SettingsView.tsx`, `views.css`, `app/src/ui/views.test.tsx`
- Modify: `app/src/app/App.tsx`

**Interfaces:**
- Consumes: `ranking`, `playerStats`, `records`, `scores`; `describeEntry`, `signed`, `decimal`, `displayName`; `useSettings`, `useWakeLock`; actions `openNewGame`, `openEndRound`, `undo`.
- Produces:
  - `<RankView>`: no game → "Ustaw graczy, żeby zobaczyć ranking."; "Ranking · runda {round}[ · gra do {limit}]" rows (position, name, bar `max(2, score / max(1, top) × 100)`%, score); "Rekordy" cards ("Najlepszy ruch", "Najwięcej premii", "Najwyższa średnia", "Najwięcej dobranych"; holders joined " i ", "Remis" for more than two; values `signed`/count/`decimal`/count, "—" when null); "Statystyki graczy" table in ranking order with the live app's rows and formats (`index.html` 386–388) inside a horizontally scrollable group; footnote.
  - `<HistoryView>`: heading "Wszystkie zapisane ruchy"; entries newest first: name, `· runda {r}`, `describeEntry`, signed points coloured by sign; empty "Tu pojawią się zapisane ruchy.".
  - `<SettingsView>`: "Ekran" (switch "Nie wygaszaj ekranu" with the four status texts and the footnote), new "Efekty i dźwięk" (Dźwięk switch, Głośność range 0–100 % in 5 % steps, disabled while sound is off, Ogranicz ruch switch and its note), "Gra" shortcuts (Nowa gra, Zakończ rundę, Cofnij ostatni zapis — disabled as in the top bar), "Zasady punktacji" rows (live app markup).

- [ ] **Step 1: Write the failing tests**

```ts
it('ranks players and shows records with ties', …)          // two tied → "Ania i Bartek"; three → "Remis"
it('shows the stats table rows for a played game', …)       // Mosty, Podwójne / potrójne "1 / 0", Dobrane "2 (−10)"
it('lists history newest first with descriptions', …)
it('settings: toggling Dźwięk disables Głośność and persists', …)
it('settings: Ogranicz ruch sets data-reduce-motion on <html>', …)
it('settings: wake lock unsupported text', …)               // "Ta przeglądarka tego nie obsługuje"
```

- [ ] **Step 2–4:** fail, implement, pass (`npx vitest run src/ui`), typecheck, lint, format.

- [ ] **Step 5: Commit** — "Add the ranking, history and settings views"

---

### Task 11: End-to-end parity and layouts

**Files:**
- Create: `app/e2e/parity.spec.ts`, `app/e2e/layout.spec.ts`, `app/e2e/screens.spec.ts`, `app/e2e/helpers.ts`
- Modify: `app/playwright.config.ts` (add project `desktop`: `devices['Desktop Chrome']`, viewport 1280×800; all projects `reducedMotion: 'reduce'` except where a test sets it), `.github/workflows/*.yml` (upload `app/test-results/screens` as an artifact)

**Interfaces:**
- Consumes: the whole app.
- Produces: `newGame(page, names: string[], limit?: string)` and `saveMove(page, sum: number | 'Brak ruchu', opts?: { bonus?: string; drawn?: number })` helpers.

- [ ] **Step 1: Write the tests**

`parity.spec.ts` (all projects): one test per `project.md` §4 item group, using the helpers:
```ts
test('a full game: moves, bonus, draws, end round, game over, undo', …)
test('swipe left on the turn panel saves the move', …)   // touch projects only
test('Enter saves on desktop', …)                         // desktop only
test('state survives a reload', …)
test('a v1 saved game is migrated and shown', …)          // seed localStorage['triominos-licznik-v1'] from src/storage/fixtures before goto
test('dark mode renders', …)                              // colorScheme 'dark', background is #0b1022
```
`layout.spec.ts`:
```ts
test('Zapisz ruch stays on screen after choosing a sum', …) // all projects: button in viewport without scrolling
test('a 30-character name truncates inside its tile', …)   // Review Focus 2: name element scrollWidth > clientWidth, tile clientWidth unchanged, no horizontal page scroll
test('desktop shows players and turn entry side by side', …) // desktop: turn section's top < players section's bottom
test('touch targets are at least 44 px', …)               // every button/role=radio in the game tab
```
`screens.spec.ts`: for every tab and every sheet, light and dark, save `test-results/screens/{project}-{scheme}-{name}.png` (no assertions on pixels).

- [ ] **Step 2: Run** `PW_CHROMIUM_PATH=/opt/pw-browsers/chromium npm run e2e`; fix the app (not the tests) until all pass in `ipad`, `phone` and `desktop`.

- [ ] **Step 3: Full check** — `npm run typecheck && npm run lint && npm run format && npm test && PW_CHROMIUM_PATH=/opt/pw-browsers/chromium npm run e2e` → all PASS.

- [ ] **Step 4: Commit** — "Cover parity and layouts end to end"
