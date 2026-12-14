# Scaffold and Rules Module Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Stand up the new React + Vite + TypeScript app next to the current one, with lint, tests and CI, and implement the pure scoring rules module tested against `docs/game-rules.md`.

**Architecture:** The new app lives in `app/` so the live single-file app at the repo root keeps working until phase 5. Phase 1 gives a placeholder screen plus all tooling. Phase 2 adds `app/src/rules/`: pure functions with no React, DOM or storage, each citing the rule IDs it implements.

**Tech Stack:** Node 22, npm, Vite, React, TypeScript (strict), Vitest, Playwright, ESLint (flat config, typescript-eslint, react-hooks), Prettier, GitHub Actions.

**Spec:** `docs/project.md` (phases 1–2, §6, §7) and `docs/game-rules.md` (rules R*, edge cases E*, examples §8, data model §10.3).

## Global Constraints

- Everything in English: code, comments, test names, commits. (UI copy comes in phase 4.)
- `docs/game-rules.md` is the source of truth; cite rule IDs in code comments and test names (`R3.10`, `E5`).
- TypeScript `strict: true`; no `any`.
- Runtime dependencies: `react` and `react-dom` only.
- Current stable versions at scaffold time. If typescript-eslint does not yet support the newest TypeScript major, pin `typescript` to the newest version it supports.
- Do not modify the live app at the repo root: `index.html`, `sw.js`, `manifest.webmanifest`, `icon-*.png`, `.nojekyll`.
- Vite `base` is `/triominos/`.
- Commits end with the session's attribution lines (see the conversation's git instructions).

## Review Focus

1. A tile sum outside 0–15, non-integer or NaN reaching `scoreTurn` → throws `RangeError`, never a wrong score (Task 3).
2. Drawn count outside 0–3 or non-integer → throws `RangeError` (Task 3).
3. Rack sums at round end that are missing (treated as 0, as the current app does), negative, non-integer or for an unknown player → missing is 0, the rest throw `RangeError` (Task 4).
4. The going-out player's own rack value is ignored, even if non-zero (Task 4).
5. No limit (`null`) is never reached; a tie at the top, including all-equal or negative scores, returns every tied player (Task 5).

---

## File Structure

```
app/
  package.json            scripts, devDependencies
  index.html              Vite entry
  vite.config.ts          base, React plugin, Vitest config
  tsconfig*.json          strict TS
  eslint.config.js
  .prettierrc.json
  playwright.config.ts
  e2e/smoke.spec.ts
  src/
    main.tsx              mounts <App/>
    app/App.tsx           placeholder screen (phase 1)
    app/App.test.tsx
    rules/
      constants.ts        rule values
      turn.ts             Turn types, scoreTurn
      turn.test.ts
      roundEnd.ts         RoundEnd types, scoreRoundEnd, nextStarter
      roundEnd.test.ts
      game.ts             Limit, limitReached, updateLimitReached, winners
      game.test.ts
      examples.test.ts    game-rules.md §8 worked examples
      index.ts            public exports
.github/workflows/ci.yml
```

---

### Task 1: Scaffold the app with lint, format, typecheck and unit tests

**Files:**
- Create: everything under `app/` except `playwright.config.ts`, `e2e/` and `src/rules/`
- Modify: `CLAUDE.md` (add a "Commands" section), `docs/project.md` (§8 decision: new app lives in `app/`)

**Interfaces:**
- Produces: npm scripts run from `app/`: `dev`, `build` (`tsc -b && vite build`), `preview`, `typecheck` (`tsc -b`), `lint` (`eslint .`), `format` (`prettier --check .`), `test` (`vitest run`), `e2e` (Task 2).
- Produces: `App` component, default export of `app/src/app/App.tsx`.

- [ ] **Step 1:** Run `npm create vite@latest app -- --template react-ts` from the repo root. Remove the template's demo assets, CSS and counter code.
- [ ] **Step 2:** Add devDependencies `vitest`, `@testing-library/react`, `@testing-library/jest-dom`, `jsdom`, `prettier`, `eslint-plugin-react-hooks` (keep the template's ESLint setup). Configure Vitest in `vite.config.ts` (`environment: 'jsdom'`, setup file importing `@testing-library/jest-dom/vitest`, `include: ['src/**/*.test.{ts,tsx}']`). Set `base: '/triominos/'`. Prettier: `{ "singleQuote": true, "semi": false }`, ignore `dist`, `playwright-report`, `test-results`.
- [ ] **Step 3: Write the failing test** `app/src/app/App.test.tsx`:

```tsx
it('renders the app title', () => {
  render(<App />)
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Triominos')
})
```

- [ ] **Step 4:** Run `cd app && npm test`. Expected: FAIL (no heading).
- [ ] **Step 5:** Make `App` render `<h1>Triominos</h1>`; `main.tsx` mounts it into `#root`. Set `<html lang="pl">` and `<title>Triominos</title>` in `app/index.html`.
- [ ] **Step 6:** Run `cd app && npm test && npm run typecheck && npm run lint && npm run format && npm run build`. Expected: all pass; `app/dist/` created.
- [ ] **Step 7:** Add to `CLAUDE.md` a "Commands" section listing the scripts above ("run from `app/`"). In `docs/project.md` §8, extend the phases 1–4 decision: "The new app lives in `app/`."
- [ ] **Step 8: Commit** `app/`, `CLAUDE.md`, `docs/project.md` — "Scaffold React + Vite + TS app in app/".

### Task 2: End-to-end smoke test and CI

**Files:**
- Create: `app/playwright.config.ts`, `app/e2e/smoke.spec.ts`, `.github/workflows/ci.yml`
- Modify: `app/package.json` (script `e2e`: `playwright test --trace off`; devDependency `@playwright/test`)

**Interfaces:**
- Consumes: `build` and `preview` scripts from Task 1.
- Produces: CI job `ci` that later phases extend.

- [ ] **Step 1: Write the failing test** `app/e2e/smoke.spec.ts`:

```ts
test('shows the app title', async ({ page }) => {
  await page.goto('/triominos/')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Triominos')
})
```

- [ ] **Step 2:** `playwright.config.ts`: `webServer` runs `npm run build && npm run preview -- --port 4173 --strictPort`, `baseURL: 'http://localhost:4173'`; projects `ipad` (`devices['iPad Pro 11']`) and `phone` (`devices['iPhone 15']`), both with `browserName: 'chromium'`. Locally, do **not** run `playwright install` (Chromium is preinstalled; if `@playwright/test` cannot find it, set `launchOptions.executablePath` from `PW_CHROMIUM_PATH` when that env var is set, and export `PW_CHROMIUM_PATH=/opt/pw-browsers/chromium` locally).
- [ ] **Step 3:** Run `cd app && npm run e2e`. Expected: 2 passed (ipad, phone). (Fails first only if the title is wrong; the test documents the base path.)
- [ ] **Step 4:** `.github/workflows/ci.yml`: on `push` and `pull_request`; `ubuntu-latest`; `actions/setup-node` with Node 22 and npm cache keyed on `app/package-lock.json`; `working-directory: app`; steps `npm ci`, `npm run typecheck`, `npm run lint`, `npm run format`, `npm test`, `npx playwright install --with-deps chromium`, `npm run e2e`.
- [ ] **Step 5: Commit** — "Add Playwright smoke test and CI".

### Task 3: Turn scoring

**Files:**
- Create: `app/src/rules/constants.ts`, `app/src/rules/turn.ts`, `app/src/rules/turn.test.ts`, `app/src/rules/index.ts`

**Interfaces:**
- Produces, in `constants.ts`:
  - `BONUSES = [0, 40, 50, 60, 70] as const`; `type Bonus = (typeof BONUSES)[number]` — R4.2
  - `MIN_TILE_SUM = 0`, `MAX_TILE_SUM = 15` — R1.1, §1.1
  - `MAX_DRAWS = 3` — R3.8; `DRAW_PENALTY = 5` — R3.9; `NO_MOVE_PENALTY = 10` — R3.10
  - `GO_OUT_BONUS = 25` — R5.2
  - `DEFAULT_LIMIT = 400`; `LIMIT_OPTIONS = [null, 200, 300, 400, 500] as const` — R6.2, R6.6
  - `TILES_PER_PLAYER = { 2: 9, 3: 7, 4: 7 } as const` — R2.2
- Produces, in `turn.ts`:
  ```ts
  type Drawn = 0 | 1 | 2 | 3
  type Placement =
    | { kind: 'tile'; tileSum: number; bonus: Bonus }
    | { kind: 'noTile' }
  type Turn = { placement: Placement; drawn: Drawn }
  type ScoreLine =
    | { kind: 'tile'; points: number }
    | { kind: 'bonus'; bonus: 40 | 50 | 60 | 70; points: number }
    | { kind: 'draws'; count: 1 | 2 | 3; points: number }
    | { kind: 'noMovePenalty'; points: -10 }
    | { kind: 'pass'; points: 0 }
  type TurnScore = { total: number; lines: ScoreLine[] }
  function scoreTurn(turn: Turn): TurnScore
  ```
- `index.ts` re-exports everything public from `constants`, `turn`, `roundEnd`, `game`.

- [ ] **Step 1: Write the failing tests** in `turn.test.ts`, one `it` per row, names starting with the rule ID:

| Test | Input | `total` | `lines` (kind:points) |
|------|-------|---------|------------------------|
| R3.6 tile only | tile 9, bonus 0, drawn 0 | 9 | tile:9 |
| E13 tile 0-0-0 | tile 0, bonus 0, drawn 0 | 0 | tile:0 |
| R4.2 tile with hexagon | tile 15, bonus 50, drawn 0 | 65 | tile:15, bonus:50 |
| R3.11 one draw then tile | tile 7, bonus 0, drawn 1 | 2 | tile:7, draws:−5 (count 1) |
| R3.11 two draws, bridge | tile 12, bonus 40, drawn 2 | 42 | tile:12, bonus:40, draws:−10 |
| E3 three draws, tile placed | tile 3, bonus 0, drawn 3 | −12 | tile:3, draws:−15 |
| R3.10 three draws, no tile | noTile, drawn 3 | −25 | noMovePenalty:−10, draws:−15 |
| R3.13 empty pool | noTile, drawn 0 | 0 | pass:0 |
| E5 R3.14 two draws, pool ran out | noTile, drawn 2 | −10 | pass:0, draws:−10 |
| E2 one draw, hexagon | tile 11, bonus 50, drawn 1 | 56 | tile:11, bonus:50, draws:−5 |

Plus Review Focus 1–2: `scoreTurn` throws `RangeError` for tile sums `-1`, `16`, `2.5`, `NaN`, and for drawn `4`, `-1`, `1.5` (cast through `as Drawn`).

- [ ] **Step 2:** Run `cd app && npx vitest run src/rules/turn.test.ts`. Expected: FAIL (module missing).
- [ ] **Step 3:** Implement `constants.ts` and `scoreTurn` in `turn.ts`. Line order: tile, bonus (only if non-zero), draws (only if drawn > 0); for `noTile`: `noMovePenalty` if drawn is 3, else `pass`, then draws. Validate with `Number.isInteger` and the constants; throw `RangeError` naming the bad field.
- [ ] **Step 4:** Run the same command. Expected: PASS.
- [ ] **Step 5: Commit** — "Add turn scoring (R3, R4)".

### Task 4: Round end

**Files:**
- Create: `app/src/rules/roundEnd.ts`, `app/src/rules/roundEnd.test.ts`

**Interfaces:**
- Consumes: `GO_OUT_BONUS` from Task 3.
- Produces:
  ```ts
  type PlayerId = string
  type Racks = Partial<Record<PlayerId, number>>   // missing = 0
  type RoundEnd =
    | { kind: 'wentOut'; playerId: PlayerId; racks: Racks }
    | { kind: 'blocked'; racks: Racks }
  function scoreRoundEnd(end: RoundEnd, playerIds: readonly PlayerId[]): Record<PlayerId, number>  // delta per player, every id present
  function nextStarter(end: RoundEnd, currentPlayer: PlayerId): PlayerId
  ```

- [ ] **Step 1: Write the failing tests** (players `['ana', 'ben', 'cy']`):
  - `R5.2 went out`: ana out, racks `{ ben: 17, cy: 10 }` → `{ ana: 52, ben: 0, cy: 0 }`
  - `R5.3 opponents lose nothing`: same input, ben and cy deltas are `0`
  - `Review focus: own rack ignored`: ana out, racks `{ ana: 9, ben: 17, cy: 10 }` → ana `52`
  - `R5.6 blocked`: racks `{ ana: 12, ben: 0, cy: 23 }` → `{ ana: -12, ben: 0, cy: -23 }`
  - `E12 blocked with empty rack`: ben `0` → delta `0`
  - `Missing rack counts as 0`: ana out, racks `{ ben: 17 }` → ana `42`
  - throws `RangeError`: rack `-1`, `2.5`, `NaN`; rack for `'zoe'` (not a player); `wentOut` with `playerId: 'zoe'`
  - `R5.4 next starter after going out`: `nextStarter(wentOut ben, 'cy')` → `'ben'`
  - `R5.7 next starter after a block`: `nextStarter(blocked, 'cy')` → `'cy'`
- [ ] **Step 2:** Run `cd app && npx vitest run src/rules/roundEnd.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement in `roundEnd.ts`; export from `index.ts`.
- [ ] **Step 4:** Run the same command. Expected: PASS.
- [ ] **Step 5: Commit** — "Add round-end scoring (R5)".

### Task 5: Limit and winners

**Files:**
- Create: `app/src/rules/game.ts`, `app/src/rules/game.test.ts`

**Interfaces:**
- Consumes: `PlayerId` from Task 4.
- Produces:
  ```ts
  type Limit = number | null                       // null = no limit (R6.6)
  function limitReached(scores: Readonly<Record<PlayerId, number>>, limit: Limit): boolean          // any score >= limit (R6.4)
  function updateLimitReached(alreadyReached: boolean, scores: Readonly<Record<PlayerId, number>>, limit: Limit): boolean  // R6.5: once true, stays true for the round
  function winners(scores: Readonly<Record<PlayerId, number>>): PlayerId[]   // all ids with the top score, in input order (R6.7)
  ```

- [ ] **Step 1: Write the failing tests:**
  - `R6.4 reaching counts`: `{ ana: 400, ben: 10 }`, 400 → `true`; `{ ana: 399 }`, 400 → `false`
  - `R6.6 custom limit`: `{ ana: 200 }`, 200 → `true`
  - `R6.6 no limit`: `{ ana: 10000 }`, `null` → `false`
  - `R6.5 E9 stays reached`: `updateLimitReached(true, { ana: 385 }, 400)` → `true`; `updateLimitReached(false, { ana: 385 }, 400)` → `false`; `updateLimitReached(false, { ana: 410 }, 400)` → `true`
  - `R6.2 single winner`: `{ ana: 385, ben: 200, cy: 402 }` → `['cy']`
  - `R6.7 E11 tie`: `{ ana: 300, ben: 300, cy: 10 }` → `['ana', 'ben']`
  - `Review focus: all equal / negative`: `{ ana: -5, ben: -5 }` → `['ana', 'ben']`
  - `winners` of an empty record → `[]`
- [ ] **Step 2:** Run `cd app && npx vitest run src/rules/game.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement in `game.ts`; export from `index.ts`.
- [ ] **Step 4:** Run the same command. Expected: PASS.
- [ ] **Step 5: Commit** — "Add limit and winner rules (R6)".

### Task 6: Worked examples from the rulebook

**Files:**
- Create: `app/src/rules/examples.test.ts`

**Interfaces:**
- Consumes: `scoreTurn`, `scoreRoundEnd`, `nextStarter`, `updateLimitReached`, `winners` (Tasks 3–5), imported from `./index`.

- [ ] **Step 1: Write the tests**, each replaying `docs/game-rules.md` §8 with a small local helper that applies a `TurnScore.total` or a round-end delta map to a running `Record<PlayerId, number>`:
  - `§8.1 single moves`: the nine rows of the table, totals `9, 0, 65, 2, 42, -12, -25, 0, -10`.
  - `§8.2 full round`: the ten moves in order; assert the running scores after every row as in the table (e.g. after move 5: `{ ana: 60, ben: -16, cy: 2 }`); then ana goes out with racks `{ ben: 17, cy: 10 }` → `{ ana: 194, ben: -16, cy: 66 }`; `nextStarter` → `'ana'`; with limit 400 the round's `updateLimitReached` stays `false`.
  - `§8.3 blocked round`: from `{ ana: 194, ben: -16, cy: 66 }`, racks `{ ana: 12, ben: 0, cy: 23 }` → `{ ana: 182, ben: -16, cy: 43 }`.
  - `§8.4 last round` (limit 400; start `{ ana: 370, ben: 300, cy: 360 }`, flag `false`):
    1. ana: tile 0 + bridge → +40 → ana 410; `updateLimitReached` → `true`
    2. ana (a later turn): draws 3, no tile → −25 → ana 385; flag stays `true` (E9)
    3. cy: tile 12 → cy 372
    4. cy goes out, racks `{ ana: 5, ben: 0 }` → cy +30 → 402
    5. assert final `{ ana: 385, ben: 300, cy: 402 }`, flag `true`, `winners` → `['cy']`
- [ ] **Step 2:** Run `cd app && npx vitest run src/rules/examples.test.ts`. Expected: PASS (all rules exist). A failure means the code or the document is wrong: fix the code, or stop and report a document error; do not change an expected number to make it pass.
- [ ] **Step 3:** Run the whole suite and checks: `cd app && npm test && npm run typecheck && npm run lint && npm run format`. Expected: all pass.
- [ ] **Step 4: Commit** — "Test rules against the rulebook's worked examples (§8)".
