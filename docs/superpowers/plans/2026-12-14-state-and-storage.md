# State and Storage Implementation Plan (phase 3)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A pure, tested app state (reducer + undo + selectors), its persistence in `localStorage`, migration of the current app's saved data, and a React provider that ties them together. No UI views yet.

**Architecture:** `app/src/state/` holds the state shape, a pure reducer built on `app/src/rules/`, an undo wrapper and selectors. `app/src/storage/` validates, loads and saves a versioned document and migrates the v1 document of the current app. `app/src/app/GameProvider.tsx` exposes state and `dispatch` through React context and saves after every change.

**Tech Stack:** TypeScript (strict), React (`useReducer`, context), Vitest (+ Testing Library for the provider), Playwright (only to generate v1 fixtures).

**Spec:** `docs/project.md` §4 (parity checklist), §4.8, §6.4, §6.5, §7; `docs/game-rules.md` (R3, R5, R6, §10.3).

## Global Constraints

- Everything in English: code, comments, test names, commits. Polish UI copy is NOT part of this phase; the state stores raw values (e.g. empty names stay `''`; the UI shows "Gracz N" later).
- All scoring goes through `app/src/rules` (`scoreTurn`, `scoreRoundEnd`, `nextStarter`, `updateLimitReached`, `winners`). No scoring arithmetic in `state/` or `storage/`.
- Reducers and selectors are pure: no `Date`, `Math.random`, `crypto`, `localStorage` or DOM. Player ids are deterministic: `p1`…`p4` in setup order.
- `state/` and `storage/` must not import React. Add both folders to the ESLint purity block that already covers `src/rules/**` (no react imports; no `window`, `document`, `localStorage` globals). Storage functions take a `Storage` argument; only `main.tsx` passes `window.localStorage`.
- New storage key: `triominos/state`. Old key `triominos-licznik-v1` is read, never written or deleted. `triominos-wake` is not touched in this phase.
- Undo stack capped at **60** game snapshots (§4.7, §6.4).
- Runtime dependencies stay `react` and `react-dom` only (no schema library: hand-written guards).
- Tests for `state/` and `storage/` start with `// @vitest-environment node`, except the provider test.
- Cite rule IDs (`R5.4`, `E9`) and parity items (`§4.3`) in test names where they apply.

## Review Focus

1. A saved document that is malformed (not JSON, wrong version, wrong field types, unknown player id in history) → `loadState` returns `null` (fresh start) and never throws; the old key is left untouched (Task 4).
2. A v1 document with older shapes (history without `k/s/b/w`, old bonus labels "Podwójny sześciokąt"/"Potrójny sześciokąt", a draft without `sum`, `target: 0`) → migrates; scores derived from the migrated history equal the v1 player scores (Task 5).
3. `localStorage.setItem` throwing (quota, private mode) → `saveState` swallows it and returns `false`; the app keeps running (Task 4, Task 6).
4. Actions that make no sense in the current state (save with an empty draft, save while a sheet is open, end round with no game, undo with an empty stack, rack input that is not a number) → state unchanged (same object reference) (Tasks 2–3).
5. Limit reached by a move mid-round, then lost before the round ends → game-over sheet still opens at round end (R6.5, E9) (Task 3).

---

## File Structure

```
app/src/state/
  types.ts            AppState, GameState, HistoryEntry, TurnDraft, SetupForm, EndRoundForm, UiState
  initial.ts          initialAppState(), emptyDraft(), defaultSetup()
  actions.ts          Action union
  reducer.ts          appReducer (no undo)
  undo.ts             withUndo(reducer) → UndoableState reducer
  selectors.ts        scores, currentPlayer, draftTurn, draftScore, endRoundPreview, isGameOver
  *.test.ts
app/src/storage/
  schema.ts           SavedDocV2 type, isSavedDocV2 guard
  storage.ts          STORAGE_KEY, V1_KEY, loadState(storage), saveState(storage, state)
  v1.ts               V1 types (documented from the old index.html)
  migrateV1.ts        migrateV1(doc: unknown): UndoableState | null
  fixtures/*.json     v1 documents saved by the current app + hand-made older shapes
  *.test.ts
app/src/app/
  GameProvider.tsx    context, useGame() hook
  GameProvider.test.tsx
app/scripts/
  capture-v1-fixtures.mjs   drives the current app (repo root) and dumps localStorage (Task 5)
```

## Shared types (defined in Task 1, used by all tasks)

```ts
// state/types.ts
import type { Bonus, Drawn, Limit, PlayerId, Turn } from '../rules'

type Player = { id: PlayerId; name: string }              // name may be '' (UI shows "Gracz N")
type TurnDraft = { tileSum: number | 'none' | null; bonus: Bonus; drawn: Drawn }
type HistoryEntry =
  | { kind: 'move'; round: number; playerId: PlayerId; turn: Turn; points: number }
  | { kind: 'wentOut'; round: number; playerId: PlayerId; points: number; opponentsRacks: number }
  | { kind: 'blocked'; round: number; playerId: PlayerId; points: number; rack: number }
type GameState = {
  players: Player[]                 // turn order, 2–4
  currentPlayerId: PlayerId
  limit: Limit
  round: number                     // starts at 1
  history: HistoryEntry[]           // oldest first
  draft: TurnDraft
  limitReachedThisRound: boolean    // R6.5
}
type SetupForm = { count: 2 | 3 | 4; names: [string, string, string, string]; limit: Limit; starter: number }
type EndRoundForm = { mode: PlayerId | 'blocked' | null; racks: Partial<Record<PlayerId, string>> } // raw input text
type Tab = 'game' | 'rank' | 'history' | 'settings'
type Sheet = 'setup' | 'endRound' | 'gameOver' | null
type UiState = { tab: Tab; sheet: Sheet; setup: SetupForm; endRound: EndRoundForm | null }
type AppState = { game: GameState | null; ui: UiState }
// undo.ts
type UndoableState = { app: AppState; past: GameState[] }  // past: newest last, max 60
```

Scores are **derived** from history (`scores(game)` = sum of `points` per player); they are never stored.

---

### Task 1: State types, new-game setup and basic selectors

**Files:**
- Create: `app/src/state/types.ts`, `initial.ts`, `actions.ts`, `reducer.ts`, `selectors.ts`, `reducer.setup.test.ts`, `selectors.test.ts`
- Modify: `app/eslint.config.js` (purity block covers `src/state/**`, `src/storage/**`)

**Interfaces:**
- Produces: the shared types above; `initialAppState(): AppState` (game `null`, tab `'game'`, sheet `'setup'`, setup = `defaultSetup()`); `defaultSetup(): SetupForm` = `{ count: 2, names: ['', '', '', ''], limit: 400, starter: 0 }`; `emptyDraft(): TurnDraft` = `{ tileSum: null, bonus: 0, drawn: 0 }`.
- Produces: `appReducer(state: AppState, action: Action): AppState` and these actions (later tasks add more to the same union):
  - `{ type: 'openNewGame' }`, `{ type: 'closeSheet' }`, `{ type: 'switchTab'; tab: Tab }`
  - `{ type: 'setupCount'; count: 2 | 3 | 4 }`, `{ type: 'setupName'; index: number; name: string }`, `{ type: 'setupMove'; from: number; to: number }`, `{ type: 'setupLimit'; limit: Limit }`, `{ type: 'setupStarter'; index: number }`
  - `{ type: 'startGame' }`
- Produces: `scores(game: GameState): Record<PlayerId, number>` (every player present, 0 if no entries); `currentPlayer(game: GameState): Player`.

- [ ] **Step 1: Write the failing tests** (`reducer.setup.test.ts`, `selectors.test.ts`):
  - `initial state opens the setup sheet with no game` (§4.1)
  - `startGame creates players p1..pN from setup, trims names, sets limit, round 1, empty history, empty draft, current = starter, closes sheet, tab game` — setup `{count: 3, names: [' Ania ', 'Bartek', '', 'x'], limit: 300, starter: 2}` → players `[{p1,'Ania'},{p2,'Bartek'},{p3,''}]`, `currentPlayerId 'p3'`, `limit 300`
  - `setupCount lowers starter to 0 when it no longer exists` (count 4, starter 3 → count 2 → starter 0)
  - `setupMove reorders names and the starter follows its player` (names `[A,B,C,'']`, count 3, starter 0 (A); move 0→2 → names `[B,C,A,'']`, starter 2)
  - `openNewGame prefills setup from the running game` (count, names, limit; starter 0)
  - `closeSheet does nothing when there is no game` (setup must stay open, §4.1) — same object reference
  - `closeSheet closes the sheet and clears endRound when a game exists`
  - `switchTab sets the tab`
  - `scores are 0 for a new game`; `scores sum history points per player` (hand-built history with entries for p1 +12, p2 −25, p1 +40 → `{p1: 52, p2: -25}`)
- [ ] **Step 2:** Run `cd app && npx vitest run src/state`. Expected: FAIL.
- [ ] **Step 3:** Implement the files. `startGame` builds the game from `ui.setup`; it does not handle undo (Task 2 wraps it).
- [ ] **Step 4:** Extend the ESLint purity block to `src/state/**/*.ts` and `src/storage/**/*.ts`.
- [ ] **Step 5:** Run `cd app && npm test && npm run typecheck && npm run lint && npm run format`. Expected: all pass.
- [ ] **Step 6: Commit** — "Add app state types, new-game setup and score selectors".

### Task 2: Turn entry, save move and undo

**Files:**
- Create: `app/src/state/undo.ts`, `reducer.turn.test.ts`, `undo.test.ts`
- Modify: `app/src/state/actions.ts`, `reducer.ts`, `selectors.ts`

**Interfaces:**
- Consumes: `scoreTurn`, `updateLimitReached` from rules; Task 1 types.
- Produces actions: `{ type: 'selectSum'; tileSum: number | 'none' }`, `{ type: 'selectBonus'; bonus: Bonus }`, `{ type: 'selectDrawn'; drawn: Drawn }`, `{ type: 'setCurrentPlayer'; playerId: PlayerId }`, `{ type: 'saveMove' }`, `{ type: 'undo' }`.
- Produces selectors: `draftTurn(draft: TurnDraft): Turn | null` (null while `tileSum` is `null`); `draftScore(draft): TurnScore | null`.
- Produces: `withUndo(reducer: (s: AppState, a: Action) => AppState): (s: UndoableState, a: Action) => UndoableState`; `initialUndoableState(): UndoableState`; `UNDO_LIMIT = 60`; `canUndo(s: UndoableState): boolean`.

Behaviour (parity §4.2, §4.7):
- `selectSum 'none'` sets bonus to 0; `selectBonus` is ignored while `tileSum` is `'none'`.
- `setCurrentPlayer` sets the player and resets the draft (`emptyDraft()`).
- `saveMove` (only with a game, no sheet open, `tileSum !== null`): appends `{kind:'move', round, playerId: current, turn: draftTurn, points: scoreTurn(...).total}`; sets `limitReachedThisRound = updateLimitReached(prev, scores after, limit)`; advances current to the next player in order (wrapping); resets the draft.
- `withUndo`: before `saveMove`, `saveEndRound` (Task 3) and `startGame` **when a game already exists**, push the current game onto `past` (drop the oldest beyond 60) — only if the inner reducer actually changed the game. `undo`: pop the last snapshot into `app.game`, set `ui.sheet = null`, `ui.endRound = null`; the restored game keeps its draft (so the undone move reappears in the entry form). `undo` with an empty stack returns the same state.

- [ ] **Step 1: Write the failing tests:**
  - `R3.6 saveMove records the move and its points` (p1 plays tile 12 + bonus 40, drawn 1 → entry points 47, `scores.p1 === 47`)
  - `R3.10 three draws with no tile scores -25` (tileSum 'none', drawn 3)
  - `saveMove passes the turn to the next player and wraps` (3 players, current p3 → p1)
  - `saveMove resets the draft`
  - `saveMove with an empty draft does nothing` (same reference); `saveMove while a sheet is open does nothing`; `saveMove with no game does nothing`
  - `selectSum none clears the bonus`; `selectBonus is ignored after none`
  - `setCurrentPlayer changes the turn and clears the draft` (§4.2)
  - `R6.5 limit reached by a move sets limitReachedThisRound` (limit 200, p1 at 190 via history, plays 15 → flag true); `the flag stays true after scores drop` (next move −25 for p1 → still true)
  - undo: `undo restores the game before the last move with its draft`; `undo closes any sheet`; `undo with an empty stack does nothing`; `the stack keeps at most 60 snapshots` (61 saves → length 60, oldest dropped); `startGame over a running game can be undone` (§4.1); `startGame without a game pushes nothing`; `draft-only actions push nothing`
- [ ] **Step 2:** Run `cd app && npx vitest run src/state`. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `cd app && npm test && npm run typecheck && npm run lint`. Expected: pass.
- [ ] **Step 5: Commit** — "Add turn entry, save move and undo".

### Task 3: End of round and game over

**Files:**
- Create: `app/src/state/reducer.round.test.ts`
- Modify: `actions.ts`, `reducer.ts`, `selectors.ts`, `undo.ts` (push before `saveEndRound`)

**Interfaces:**
- Consumes: `scoreRoundEnd`, `nextStarter`, `updateLimitReached`, `winners` from rules.
- Produces actions: `{ type: 'openEndRound' }`, `{ type: 'endRoundMode'; mode: PlayerId | 'blocked' }`, `{ type: 'endRoundRack'; playerId: PlayerId; value: string }`, `{ type: 'saveEndRound' }`.
- Produces selectors: `parseRack(value: string | undefined): number | null` (empty/undefined → 0; non-negative integer text → number; anything else → `null`); `endRoundPreview(game, form): Record<PlayerId, number> | null` (deltas, or null while mode is unset or any relevant rack is invalid); `gameWinners(game): PlayerId[]`.

Behaviour (parity §4.3, rules §5–§6):
- `openEndRound` (only with a game): `ui.endRound = { mode: null, racks: {} }`, `ui.sheet = 'endRound'`.
- `endRoundRack` stores the raw text. Relevant racks: opponents of the player who went out, or everyone when blocked.
- `saveEndRound` (only when `endRoundPreview` is not null): for `wentOut` append one entry `{kind:'wentOut', playerId, points, opponentsRacks}`; for `blocked` append one `{kind:'blocked', playerId, points: -rack, rack}` per player, in player order. Then: `limitReachedThisRound = updateLimitReached(flag, scores after, limit)`; current player = `nextStarter(...)` (R5.4, R5.7); `round + 1`; draft reset; `ui.endRound = null`; `ui.sheet = flag ? 'gameOver' : null`; then reset the flag to `false` for the new round.
- `closeSheet` on `'gameOver'` returns to the game (play may continue, §4.3).

- [ ] **Step 1: Write the failing tests:**
  - `R5.2 going out adds 25 plus opponents' racks` (p1 out, racks p2 '17', p3 '10' → p1 +52; one history entry kind wentOut, opponentsRacks 27)
  - `R5.4 the player who went out starts the next round`; `R5.7 after a block the current player stays`
  - `R5.6 blocked round subtracts each player's own rack` (one entry per player)
  - `round number goes up and the draft resets`
  - `saveEndRound without a mode does nothing`; `with an invalid rack ('-1', '2.5', 'abc') does nothing`; `empty rack counts as 0`
  - `R6.2 game over sheet opens when a score reaches the limit at round end`
  - `R6.5 E9 game over sheet opens when the limit was reached mid-round and lost again` (limit 200: p1 reaches 205 by a move, then −25 → 180; round ends by p2 going out with p2 below 200 → sheet `'gameOver'`)
  - `no limit never opens game over` (limit null, scores 10 000)
  - `the limit flag resets for the next round`
  - `closeSheet from game over returns to the game`
  - `saveEndRound can be undone`
  - `gameWinners returns tied players in turn order` (R6.7)
  - `endRoundPreview` for wentOut and blocked; `parseRack` cases `''→0`, `'7'→7`, `' 7 '→7`, `'-1'→null`, `'2.5'→null`, `'x'→null`
- [ ] **Step 2:** Run `cd app && npx vitest run src/state`. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `cd app && npm test && npm run typecheck && npm run lint`. Expected: pass.
- [ ] **Step 5: Commit** — "Add end of round and game over".

### Task 4: Versioned storage (v2)

**Files:**
- Create: `app/src/storage/schema.ts`, `storage.ts`, `storage.test.ts`, `schema.test.ts`

**Interfaces:**
- Consumes: `UndoableState` and state types; `BONUSES`, `LIMIT_OPTIONS`, `UNDO_LIMIT`. Validation uses explicit type guards, not `scoreTurn` in a try/catch.
- Produces:
  ```ts
  const STORAGE_KEY = 'triominos/state'
  const V1_KEY = 'triominos-licznik-v1'
  type SavedDocV2 = { version: 2; app: AppState; past: GameState[] }
  function isSavedDocV2(x: unknown): x is SavedDocV2
  function toSavedDoc(s: UndoableState): SavedDocV2
  function fromSavedDoc(d: SavedDocV2): UndoableState
  function saveState(storage: Storage, s: UndoableState): boolean       // false on any error
  function loadState(storage: Storage): UndoableState | null            // new key only in this task; Task 5 adds the v1 fallback
  ```
- Validation (`isSavedDocV2`) checks every field: version 2; 2–4 players with unique ids and string names; `currentPlayerId` is a player; `limit` in `LIMIT_OPTIONS`; `round` integer ≥ 1; history entries well-formed, with known `playerId`, integer points, valid `turn` (tileSum 0–15 integer or `noTile`, bonus in `BONUSES`, drawn 0–3); draft valid; ui fields valid (tab, sheet, setup, endRound); `past` is an array of valid `GameState` (max 60). `game` may be `null`.

- [ ] **Step 1: Write the failing tests** (use a small in-memory `Storage` fake in the test file):
  - `round-trips a state through save and load` (deep equal)
  - `returns null when nothing is saved`
  - `returns null for invalid JSON`, `for version 1`, `for an unknown player id in history`, `for bonus 45`, `for limit 0`, `for more than 60 undo snapshots`
  - `saveState returns false when setItem throws` and does not throw
  - `loadState never throws when getItem throws` → null
  - `loadState never writes or removes any key` (spy on `setItem`/`removeItem`)
- [ ] **Step 2:** Run `cd app && npx vitest run src/storage`. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `cd app && npm test && npm run typecheck && npm run lint`. Expected: pass.
- [ ] **Step 5: Commit** — "Add versioned state storage".

### Task 5: v1 fixtures and migration

**Files:**
- Create: `app/scripts/capture-v1-fixtures.mjs`, `app/src/storage/fixtures/v1-*.json`, `app/src/storage/v1.ts`, `migrateV1.ts`, `migrateV1.test.ts`
- Modify: `storage.ts` (`loadState` falls back to `V1_KEY`)

**Interfaces:**
- Consumes: `scores`, `emptyDraft`, `defaultSetup`, `UNDO_LIMIT`, `updateLimitReached`, rules constants.
- Produces: `migrateV1(raw: unknown): UndoableState | null`.

The v1 document (from the root `index.html`, function `load`/`save`/`act`) is `{ st, undo }`:
- `st.players: {name, score}[]`, `st.cur` (index), `st.target` (0 = no limit), `st.round`, `st.hist` (**newest first**) of `{r, n (name), d (points), x (text), k?: 'm'|'w'|'b', s?: number|null, b?: number, w?: number}`, `st.t: {sum: null|number|'x', draws, bonus}` (`sum` may be missing in old saves), `st.sheet: 'setup'|'end'|'over'|null`, `st.setup: {n, names[4], target, start}`, `st.end: {mode: null|index|'block', rem: {index: string}} | null`, `st.view?: 'game'|'rank'|'hist'|'set'`.
- `undo`: array of JSON **strings**, each a full `st`.

Mapping (decisions from `docs/project.md` §6.5):
- Players → `p1…pN`. History entries → player by **name, first match** (two players with the same name: entries go to the first).
- History is reversed to oldest-first. `kind` = `k`, or inferred from `x`: starts with "Koniec rundy" → `wentOut`; starts with "Blokada" → `blocked`; else `move`.
- Move turn: use `s/b/w` when present; else parse `x`: `/Kamień \+?(\d+)/` → tileSum (absent → `noTile`); bonus label `/(Potrójny sześciokąt|Podwójny sześciokąt|Sześciokąt|Most|Podwójny|Potrójny) \+/` → 70/60/50/40/60/70; `/Dobrane kamienie \((\d)\)/` → drawn. `points` = stored `d`.
- `wentOut`: `opponentsRacks = d − 25`. `blocked`: `rack = −d`.
- `target 0` → `null`; a target not in `LIMIT_OPTIONS` → `DEFAULT_LIMIT`.
- Draft: `sum 'x'` → `'none'`; missing `sum` → `null`; draws/bonus copied when valid, else 0.
- `limitReachedThisRound`: replay current-round entries starting from (final scores − current-round points); true if any intermediate total reaches the limit.
- UI: `view` → tab (`hist`→`history`, `set`→`settings`, `rank`, `game`; default `game`); sheet `end`→`endRound`, `over`→`gameOver`, `setup`→`setup`; setup copied (`n`→count, `target` 0→null, `start`→starter); `end.mode` index → player id, `'block'` → `'blocked'`; `rem` keys index → player id.
- `undo` strings: each parsed and migrated as a game; failures dropped; keep the newest 60, in order (v1 pushes newest last).
- Anything else malformed (no `st`, players not an array, …) → `null`.
- Scores are derived: if derived scores differ from v1 `players[i].score`, migration still succeeds (history is the record) — the fixture tests prove they match for real data.

- [ ] **Step 1:** Write `app/scripts/capture-v1-fixtures.mjs`: serve the repo root (static server on a free port), drive the old app with Playwright (`executablePath` from `PW_CHROMIUM_PATH` when set) through these scenarios, and write `JSON.parse(localStorage['triominos-licznik-v1'])` to `app/src/storage/fixtures/`:
  - `v1-mid-round.json`: 3 players (Ania, Bartek, Celina), limit 400; moves: Ania 12 + Most + 1 draw; Bartek 9; Celina 'Brak ruchu' + 3 draws; Ania 15 + Sześciokąt; current = Bartek, draft half-entered (sum 7).
  - `v1-after-round.json`: continue: end round, Ania went out, racks Bartek 17, Celina 10.
  - `v1-blocked-no-limit.json`: 2 players, limit ∞, two moves, blocked round with racks 12 and 23.
  - `v1-game-over.json`: 2 players, limit 200, moves until a player passes 200, end round → over sheet open.
  Run it with `node app/scripts/capture-v1-fixtures.mjs` and commit the outputs.
- [ ] **Step 2:** Hand-write `v1-legacy-shapes.json`: history entries **without** `k/s/b/w` (text only, using "Podwójny sześciokąt +60" and "Potrójny sześciokąt +70"), `st.t` without `sum`, `target: 0`, no `view`, one undo string that is not valid JSON.
- [ ] **Step 3: Write the failing tests** (`migrateV1.test.ts`), each fixture:
  - `migrated scores equal the v1 player scores` (for every fixture, `scores(game)[p_i] === st.players[i].score`)
  - `mid-round`: 4 history entries oldest first with correct kinds and turns; current `p2`; draft tileSum 7; undo length 4
  - `after-round`: last entry wentOut `p1` points 52 opponentsRacks 27; round 2; current `p1`
  - `blocked-no-limit`: limit `null`; blocked entries with racks 12 and 23
  - `game-over`: sheet `'gameOver'`
  - `legacy shapes`: bonuses 60 and 70 parsed from text; draft tileSum null; limit null; tab `game`; the broken undo string dropped
  - `returns null for garbage` (`null`, `{}`, `{st: 5}`, a string)
  - `duplicate names: entries go to the first player`
  - `limitReachedThisRound is rebuilt from the current round` (hand-built v1 doc: limit 200, p1 210 then 185 in the current round → true)
  - `loadState falls back to v1 when the new key is missing`; `prefers the new key when both exist`; `never modifies the v1 key`
- [ ] **Step 4:** Run `cd app && npx vitest run src/storage`. Expected: FAIL.
- [ ] **Step 5:** Implement `v1.ts` (types only) and `migrateV1.ts`; add the fallback to `loadState`.
- [ ] **Step 6:** Run `cd app && npm test && npm run typecheck && npm run lint && npm run format`. Expected: pass.
- [ ] **Step 7: Commit** — "Migrate saved games from the current app".

### Task 6: GameProvider

**Files:**
- Create: `app/src/app/GameProvider.tsx`, `app/src/app/GameProvider.test.tsx`
- Modify: `app/src/main.tsx` (wrap `<App/>` in `<GameProvider storage={window.localStorage}>`)

**Interfaces:**
- Consumes: `withUndo(appReducer)`, `initialUndoableState`, `loadState`, `saveState`, `canUndo`.
- Produces:
  ```tsx
  function GameProvider(props: { storage: Storage; children: React.ReactNode }): JSX.Element
  function useGame(): { state: UndoableState; dispatch: (a: Action) => void; canUndo: boolean }
  ```
  `useGame` outside the provider throws an `Error` with a clear message.
- Init: `loadState(storage) ?? initialUndoableState()` (lazy `useReducer` initializer). After every state change, `saveState(storage, state)` in an effect.

- [ ] **Step 1: Write the failing tests** (jsdom, in-memory `Storage` fake):
  - `starts from the saved state`
  - `starts fresh with the setup sheet when nothing is saved`
  - `saves after a dispatch` (dispatch `setupCount 3` → stored doc has count 3)
  - `keeps working when saving throws` (setItem throws; dispatch still updates state)
  - `useGame outside the provider throws`
- [ ] **Step 2:** Run `cd app && npx vitest run src/app`. Expected: FAIL.
- [ ] **Step 3:** Implement; wire it in `main.tsx`.
- [ ] **Step 4:** Run `cd app && npm test && npm run typecheck && npm run lint && npm run format && PW_CHROMIUM_PATH=/opt/pw-browsers/chromium npm run e2e`. Expected: all pass.
- [ ] **Step 5: Commit** — "Add GameProvider with persistence".
