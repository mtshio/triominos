# Triominos — Game Rules

This is the authoritative rulebook for the app. The scoring logic, its tests
and any AI assistant working on this repo must follow it.

- If the app and this document disagree, this document wins. Change the
  document first, then the code.
- Every rule has an ID (`R1.1`, `R4.2`, …). Code comments, tests and commit
  messages should cite the ID they implement, e.g. `// R3.4`.
- Lines marked **Decision** are not in the official rules; they are choices
  we made where the rulebook is silent or ambiguous.

**Source:** the official Goliath rules, *Triominos Original* instruction sheet
(© 2025 Goliath, Hattem, NL; printed 2024; figures A–I). Goliath also
publishes the *Voyager* travel edition we play with. It uses the same
bonuses, including the double and triple hexagon.

---

## 1. Components

- **R1.1** 56 triangular tiles. Each corner shows a number from 0 to 5.
- **R1.2** Every combination of three numbers (order ignored) appears exactly
  once: 6 triples (`0-0-0` … `5-5-5`), 30 tiles with one pair (`0-0-1`,
  `0-0-2`, …) and 20 tiles with three different numbers.
- **R1.3** On tiles with three different numbers, the numbers read
  **clockwise in ascending order** (`1-2-3` exists, `1-3-2` does not). This
  only matters for physical play; the app never sees tile orientation.
- **R1.4** 4 racks. 2–4 players.

### 1.1 Tile set facts

Useful for validation and tests.

| Fact | Value |
|------|-------|
| Lowest tile sum | 0 (`0-0-0`) |
| Highest tile sum | 15 (`5-5-5`) |
| Sum of all 56 tiles | 420 |
| Tiles showing a given number | 28 per number (0–5) |

How many tiles have each sum:

| Sum | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|-----|---|---|---|---|---|---|---|---|---|---|----|----|----|----|----|----|
| Tiles | 1 | 1 | 2 | 3 | 4 | 5 | 6 | 6 | 6 | 6 | 5 | 4 | 3 | 2 | 1 | 1 |

<details>
<summary>All 56 tiles</summary>

```
Triples (6):   0-0-0 1-1-1 2-2-2 3-3-3 4-4-4 5-5-5
One pair (30): 0-0-1 0-0-2 0-0-3 0-0-4 0-0-5 0-1-1 0-2-2 0-3-3 0-4-4 0-5-5
               1-1-2 1-1-3 1-1-4 1-1-5 1-2-2 1-3-3 1-4-4 1-5-5
               2-2-3 2-2-4 2-2-5 2-3-3 2-4-4 2-5-5
               3-3-4 3-3-5 3-4-4 3-5-5
               4-4-5 4-5-5
All different (20):
               0-1-2 0-1-3 0-1-4 0-1-5 0-2-3 0-2-4 0-2-5 0-3-4 0-3-5 0-4-5
               1-2-3 1-2-4 1-2-5 1-3-4 1-3-5 1-4-5
               2-3-4 2-3-5 2-4-5
               3-4-5
```

</details>

---

## 2. Setup

- **R2.1** Shuffle all tiles face down. They form the **pool**.
- **R2.2** Each player draws tiles onto their rack:

  | Players | Tiles each | Left in the pool |
  |---------|------------|------------------|
  | 2       | 9          | 38               |
  | 3       | 7          | 35               |
  | 4       | 7          | 28               |

- **R2.3** **Who starts:** each player draws one tile from the pool. The
  player whose tile has the highest sum starts. On a tie for the highest sum,
  the tied players draw again. All drawn tiles go back into the pool.
- **R2.4** Play goes **clockwise**.

---

## 3. A turn

On each turn a player does exactly one of these: places a tile (3.1–3.2),
draws (3.3), or passes because the pool is empty (3.4).

### 3.1 First move of a round

- **R3.1** The starting player places any one tile face up and scores its sum.
- **R3.2** There is **no** extra bonus for the first tile, not even for a
  triple such as `5-5-5` or `0-0-0`. (Pressman's US rules have one; Goliath's
  do not. See section 9.)

### 3.2 Placing a tile

- **R3.3** A player places **one** tile next to a tile already on the table.
- **R3.4** **Matching:** wherever the new tile shares a side with another
  tile, **both corner numbers on that side must match**, corner to corner
  (Fig. B, C). Every side that touches another tile must match.
- **R3.5** Where the new tile touches another tile **only at a corner**, the
  numbers at that point must also match.
- **R3.6** **Score of a placement** = sum of the three numbers on the tile +
  shape bonus, if any (section 4).

Valid and invalid matches (old tile `1-3-4` already on the table):

![Fig. A, B, C: valid placements](img/rules/fig-a-b-c.png)
![Fig. D, E: invalid placements](img/rules/fig-d-e.png)

| Fig. | New tile | What happens | Result |
|------|----------|--------------|--------|
| A | `1-3-4` | first tile of the round | scores 1+3+4 = 8 |
| B | `1-2-3` | its 1 meets the old 1, its 3 meets the old 3 | **valid**, scores 1+2+3 = 6 |
| C | `2-2-3` | next to B: its 2 meets B's 2, its 3 meets B's 3 (and A's 3 at a point) | **valid**, scores 3+2+2 = 7 |
| D | `1-3-5` | right numbers, but crossed: its 3 meets the old 1 and its 1 meets the old 3 | **invalid** |
| E | `0-3-5` | shares only the number 3 with the old tile; a side needs two matching corners | **invalid** |

Exact positions of every tile: Appendix A, figures C, F, G, H, I.

### 3.3 Drawing

- **R3.7** A player who cannot play, **or chooses not to**, draws one tile from
  the pool and immediately tries to place it.
- **R3.8** If it cannot be placed, they draw again: at most **3** tiles per
  turn.
- **R3.9** Each tile drawn costs **−5**.
- **R3.10** If after the third draw the player still cannot place a tile, they
  lose **−10** more (−25 in total) and the turn ends.
- **R3.11** If a drawn tile is placed, the turn scores
  `−5 × tiles drawn + tile sum + bonus`.
- **Decision R3.12** Goliath says the player tries to place the tile they just
  drew. The app does not check which tile was placed, so this is up to the
  players.

### 3.4 Empty pool

- **R3.13** If a player must draw and the pool is empty, they skip their turn.
  Their score does not change (0 points).
- **Decision R3.14** If the pool runs out after 1 or 2 draws and the player
  still cannot play, they pay −5 for each tile actually drawn, **without** the
  extra −10 (that applies only after three draws).

---

## 4. Shape bonuses

- **R4.1** A bonus is added to the tile's sum, in the same move.
- **R4.2** Bonus values:

  | Shape | Bonus | Rulebook example |
  |-------|-------|------------------|
  | Bridge | +40 | `3-4-4` → 3+4+4+40 = **51** (Fig. F) |
  | Hexagon | +50 | `1-5-5` → 5+5+1+50 = **61** (Fig. G) |
  | Double hexagon | +60 | `3-4-5` → 5+3+4+60 = **72** (Fig. H) |
  | Triple hexagon | +70 | `1-1-3` → 1+1+3+70 = **75** (Fig. I) |

- **Decision R4.3** A move earns **at most one** bonus. If one tile forms
  several shapes, the highest bonus counts. The app offers the bonus as a
  single choice: none / 40 / 50 / 60 / 70.

### 4.1 Bridge (+40)

- **R4.4** The new tile shares a full side with exactly one tile, and the
  corner **opposite that side** touches (and matches) another tile only at a
  point. Between the two, next to the new tile, a space stays empty: the tile
  "bridges" the gap.

![Fig. F: bridge](img/rules/fig-f.png)

In Fig. F the new tile `3-4-4` (shaded) shares its right side (3–4) with
`3-3-4`. The opposite corner, its bottom-left 4, touches the 4 of `4-5-5` at
a single point across an empty space. Score 3+4+4+40 = **51**.
(Appendix A, Fig. F.)

### 4.2 Hexagon (+50)

- **R4.5** Six tiles around one point form a hexagon. All six show the same
  number at that point. The tile that **closes** the ring (the sixth) scores
  the bonus.

![Fig. G: hexagon](img/rules/fig-g.png)

In Fig. G six tiles meet at a point showing 1. The new tile `1-5-5` (shaded)
closes the ring. Score 5+5+1+50 = **61**. (Appendix A, Fig. G.)

### 4.3 Double and triple hexagon (+60, +70)

- **R4.6** **Double hexagon:** the new tile closes **two** hexagons at once,
  around two of its own corners.
- **R4.7** **Triple hexagon:** the new tile closes **three** hexagons at once,
  one around each of its corners.
- **R4.8** Hexagons may share tiles. Only rings closed by **this** tile count:
  closing one hexagon next to an older one is a plain hexagon (+50).

![Fig. H: double hexagon](img/rules/fig-h.png)

In Fig. H the new tile `3-4-5` (shaded, the one pointing down) closes the
hexagon around 5 and the hexagon around 3. Score 5+3+4+60 = **72**.
(Appendix A, Fig. H.)

![Fig. I: triple hexagon](img/rules/fig-i.png)

In Fig. I the new tile `1-1-3` (shaded) closes three hexagons, around its 1,
its other 1 and its 3. Score 1+1+3+70 = **75**. (Appendix A, Fig. I.)

---

## 5. End of a round

A round ends in one of two ways.

### 5.1 A player goes out

- **R5.1** When a player places their **last** tile, that move is scored as
  usual (tile sum + bonus), and then the round ends.
- **R5.2** That player also scores **+25** plus the **sum of all numbers left
  on every opponent's rack**.
- **R5.3** Opponents lose nothing.
- **Decision R5.4** The player who went out starts the next round.

### 5.2 Blocked round

- **R5.5** If the pool is empty and no player can place a tile (everyone in
  turn has to pass), the round ends.
- **R5.6** Each player **subtracts** the sum of the numbers left on their own
  rack from their score. Nobody gets the +25.
- **Decision R5.7** Turn order simply continues into the next round. Players
  can change who starts.

### 5.3 Next round

- **Decision R5.8** All tiles are shuffled and dealt again as in section 2.
  Scores carry over. The first move of the new round follows R3.1–R3.2.

---

## 6. End of the game

- **R6.1** **Casual game:** a single round. The highest score wins.
- **R6.2** **Official (tournament) game:** play to **400** points, usually over
  2–3 rounds. When a player reaches the limit during a round, that round is
  the **last**. It is played to its end, and then the highest total wins.
- **R6.3** The player who reached the limit does not automatically win. If
  penalties later take them below the limit, it is still the last round.
- **Decision R6.4** Goliath says "exceeds 400". We treat **reaching** it
  (≥ 400) as the trigger, as most other rule sets do.
- **R6.5** The limit counts as reached if **any** player's score is at or
  above it at **any** point during the round: after any move, or after the
  round-end scoring. The game ends when that round ends, even if every score
  has dropped below the limit by then (R6.3). The app remembers that the
  limit was reached in the current round; it does not only look at the
  scores after the round.
- **Decision R6.6** The limit is chosen when a game starts: 400 by default,
  or 200, 300, 500, or no limit. With no limit, the game ends when the
  players decide. The rules use whatever limit the game was started with.
- **Decision R6.7** On a tie for the highest final score, the tied players
  share the win.

---

## 7. Edge cases

Each answer cites the rule it follows from.

| # | Situation | Ruling |
|---|-----------|--------|
| E1 | A player could play but wants to draw instead. | Allowed (R3.7). Each draw costs −5. |
| E2 | A player draws 1, places the drawn tile with a hexagon. | −5 + sum + 50 (R3.11). |
| E3 | Three draws, the third tile is placed. | −15 + sum (+ bonus). No −10 (R3.10 applies only if nothing is placed). |
| E4 | Pool empty at the start of a turn. | Skip, 0 points (R3.13). |
| E5 | Pool runs out after 2 draws, nothing placed. | −10 only (R3.14). |
| E6 | A tile forms a bridge and a hexagon at once. | Only the higher bonus: +50 (R4.3). |
| E7 | The last tile of a player closes a hexagon. | Move: sum + 50. Then round end: +25 + opponents' racks (R5.1–R5.2). |
| E8 | A score goes below zero. | Allowed. Scores can be negative. |
| E9 | A player passes 400, then loses points in the same round and ends it below 400. | Still the last round; the game ends when it does (R6.3, R6.5). |
| E10 | Two players pass 400 in the same round. | Finish the round. The highest total wins (R6.2). |
| E11 | Equal highest score at the end. | Shared win (R6.7). |
| E12 | Blocked round, one player has an empty rack (0). | They subtract 0 (R5.6). |
| E13 | First tile of a round is `0-0-0`. | 0 points (R3.1–R3.2). |
| E14 | Someone notices a wrong entry later. | Not a game rule. The app offers undo (section 10). |

---

## 8. Worked examples

These are score-only fixtures: they check the arithmetic and do not model
which tiles are physically on the table or in each rack.

### 8.1 Single moves

| Move | Calculation | Points |
|------|-------------|--------|
| Plays `2-3-4` | 2+3+4 | **+9** |
| Plays `0-0-0` | 0 | **0** |
| Plays `5-5-5` closing a hexagon | 15 + 50 | **+65** |
| Draws 1, plays `1-2-4` | −5 + 7 | **+2** |
| Draws 2, plays `3-4-5` with a bridge | −10 + 12 + 40 | **+42** |
| Draws 3, plays `1-1-1` | −15 + 3 | **−12** |
| Draws 3, cannot play | −15 − 10 | **−25** |
| Must draw, pool empty | — | **0** |
| Draws 2, pool empty, cannot play | −10 | **−10** |

### 8.2 One full round (3 players)

Players in turn order: **Ana, Ben, Cy**. Game to 400. All start at 0.
Ana drew the highest start tile, so she starts.

| # | Player | Move | Points | Ana | Ben | Cy |
|---|--------|------|--------|-----|-----|----|
| 1 | Ana | `3-4-5` (first tile) | +12 | 12 | 0 | 0 |
| 2 | Ben | `2-3-4` | +9 | 12 | 9 | 0 |
| 3 | Cy | draws 1, plays `1-2-4` | −5+7 = +2 | 12 | 9 | 2 |
| 4 | Ana | `2-2-4` + bridge | 8+40 = +48 | 60 | 9 | 2 |
| 5 | Ben | draws 3, cannot play | −15−10 = −25 | 60 | −16 | 2 |
| 6 | Cy | `0-1-2` + hexagon | 3+50 = +53 | 60 | −16 | 55 |
| 7 | Ana | `5-5-5` | +15 | 75 | −16 | 55 |
| 8 | Ben | draws 2, plays `0-5-5` | −10+10 = 0 | 75 | −16 | 55 |
| 9 | Cy | `2-4-5` | +11 | 75 | −16 | 66 |
| 10 | Ana | last tile `1-1-5` + double hexagon | 7+60 = +67 | 142 | −16 | 66 |
| — | Ana | **goes out**: Ben holds 17, Cy holds 10 | 25+17+10 = +52 | **194** | **−16** | **66** |

Nobody has reached 400, so a new round starts. Ana starts it (R5.4).

### 8.3 Blocked round

Before: Ana 194, Ben −16, Cy 66. The pool is empty and nobody can play.
Racks: Ana 12, Ben 0, Cy 23.

| Player | Change | After |
|--------|--------|-------|
| Ana | −12 | 182 |
| Ben | −0 | −16 |
| Cy | −23 | 43 |

### 8.4 The last round

Ana reaches 410 during round 3, so round 3 is the last (R6.2). Later in the
same round she draws 3 and cannot play: −25 → 385 (still the last round,
R6.3). Cy then goes out and finishes on 402. **Cy wins**, with Ana second.

---

## 9. Other rule sets (not implemented)

For reference only.

| Rule | Goliath (ours) | Pressman (US, classic) |
|------|----------------|------------------------|
| Bonus for a triple as first tile | none | +10 (more for `0-0-0`, by edition) |
| Double / triple hexagon | +60 / +70 | not defined (hexagon +50 only) |
| Extending an existing bridge | not defined | +40 again |
| Blocked round | each player subtracts own tiles | lowest hand wins the difference |

---

## 10. What the app records

The app is a **score keeper**, not a game engine. It does not know which
tiles are on the table, in the pool or in each rack. Players enter each move
by hand.

### 10.1 The app trusts the players on

- which tile was placed (it asks only for the sum, 0–15),
- whether the placement was valid (R3.4–R3.5),
- which bonus was earned (R4),
- whether the pool is empty (R3.13),
- the sums left on racks at the end of a round (R5.2, R5.6).

### 10.2 The app enforces

- one entry per turn, in turn order (R2.4); players can change whose turn it
  is,
- a move = tile sum (0–15) **or** no move; 0–3 tiles drawn (R3.8),
- −5 per drawn tile (R3.9), −10 after three draws with no move (R3.10),
- a bonus only on a move that placed a tile, at most one (R4.3),
- going out: +25 + opponents' racks to the player who went out (R5.2), who
  then starts (R5.4),
- blocked round: each player minus their own rack (R5.6),
- the end-of-game check after every round (R6.2, R6.5),
- undo of recent entries, one at a time (E14).

### 10.3 One turn as data

A turn entry has these fields, which map directly onto the rules:

| Field | Values | Rule |
|-------|--------|------|
| `tileSum` | 0–15, or *none* (no tile placed) | R3.6 |
| `bonus` | 0, 40, 50, 60, 70 (0 if no tile) | R4.2–R4.3 |
| `drawn` | 0–3 | R3.8 |

```
points(turn) =
  if tileSum is a number:  tileSum + bonus − 5 × drawn
  else if drawn == 3:      −5 × 3 − 10              (= −25)
  else:                    −5 × drawn                (pass / empty pool)
```

A round end is entered separately:

| Field | Values | Rule |
|-------|--------|------|
| `outcome` | the player who went out, or *blocked* | R5.1, R5.5 |
| `racks` | remaining sum per player (≥ 0) | R5.2, R5.6 |

---

## 11. Glossary

Use these terms in the code, tests and UI copy.

| Term | Meaning |
|------|---------|
| tile | One triangular piece (a "Triomino"). |
| tile sum | The three numbers on a tile added together (0–15). |
| pool | Face-down tiles players draw from. |
| rack | A player's own tiles, hidden from the others. |
| move / turn | One player's entry: a placement, a draw, or a pass. |
| draw | Taking a tile from the pool (−5 each). |
| pass | A turn with no tile placed (pool empty or after three draws). |
| bonus | Extra points for a shape: bridge, hexagon, double or triple hexagon. |
| bridge | Shape from R4.4 (+40). |
| hexagon | Six tiles around one point (+50); double +60, triple +70. |
| going out | Placing your last tile; ends the round (R5.1). |
| blocked round | Pool empty and nobody can play (R5.5). |
| round | From dealing the tiles until someone goes out or play is blocked. |
| game | Rounds played until the limit is reached (R6.2). |
| limit / target | The score that makes the current round the last (400 by default). |

---

## Appendix A. Rulebook figures as data

The figures above, written out tile by tile so they can be read without the
pictures and turned into tests. Every figure here was checked by a script:
all touching corners match, and the hexagon and bridge counts match the
rulebook's scores.

### A.1 Coordinates

Tiles sit in a triangular grid of rows `r` (top = 0, downwards) and columns
`c` (left to right). Neighbouring cells in a row alternate between pointing
up and pointing down:

- **up** (▲) when `r + c` is even, **down** (▼) when `r + c` is odd.

Corner names and the order in which values are listed:

- **up** tile: `[top, bottom-left, bottom-right]`
- **down** tile: `[top-left, top-right, bottom]`

Which tiles share a side:

- `(r, c)` and `(r, c−1)`, `(r, c+1)`: the cells left and right in the same row;
- an **up** tile `(r, c)` and the **down** tile `(r+1, c)` below it;
- a **down** tile `(r, c)` and the **up** tile `(r−1, c)` above it.

Every grid point where corners meet is shared by up to six tiles. A full
hexagon is six tiles around one point. With the vertex numbering

- **up** `(r, c)`: top `(r, c+1)`, bottom-left `(r+1, c)`, bottom-right `(r+1, c+2)`
- **down** `(r, c)`: top-left `(r, c)`, top-right `(r, c+2)`, bottom `(r+1, c+1)`

all corners at the same vertex must show the same number (R3.4, R3.5).

### A.2 Figures

`*` marks the tile just placed. Empty cells are not listed.

**Fig. C** (valid placements, score 7)

| Cell | Shape | Corners |
|------|-------|---------|
| (0,0) | ▲ | [1, 4, 3] |
| (0,1) | ▼ | [1, 2, 3] |
| (0,2) * | ▲ | [2, 3, 2] |

**Fig. F** (bridge, score 3+4+4+40 = 51)

| Cell | Shape | Corners |
|------|-------|---------|
| (0,0) | ▲ | [0, 0, 5] |
| (0,1) | ▼ | [0, 1, 5] |
| (0,2) | ▲ | [1, 5, 3] |
| (0,3) | ▼ | [1, 3, 3] |
| (0,4) | ▲ | [3, 3, 3] |
| (1,0) | ▼ | [0, 5, 5] |
| (1,1) | ▲ | [5, 5, 4] |
| (1,2) | ▼ | *empty* |
| (1,3) * | ▲ | [3, 4, 4] |
| (1,4) | ▼ | [3, 3, 4] |

The new tile shares a side only with (1,4). Its bottom-left corner, opposite
that side, meets (1,1) at a point across the empty (1,2).

**Fig. G** (hexagon, score 5+5+1+50 = 61)

| Cell | Shape | Corners |
|------|-------|---------|
| (0,1) | ▼ | [2, 2, 1] |
| (0,2) | ▲ | [2, 1, 1] |
| (0,3) | ▼ | [2, 3, 1] |
| (0,4) | ▲ | [3, 1, 5] |
| (0,5) | ▼ | [3, 3, 5] |
| (1,2) | ▼ | [1, 1, 1] |
| (1,3) | ▲ | [1, 1, 5] |
| (1,4) * | ▼ | [1, 5, 5] |

Hexagon around vertex (1,4), number 1: cells (0,2) (0,3) (0,4) (1,2) (1,3) (1,4).

**Fig. H** (double hexagon, score 5+3+4+60 = 72)

| Cell | Shape | Corners |
|------|-------|---------|
| (0,0) | ▲ | [0, 0, 5] |
| (0,1) | ▼ | [0, 1, 5] |
| (0,2) | ▲ | [1, 5, 3] |
| (0,3) | ▼ | [1, 3, 3] |
| (0,4) | ▲ | [3, 3, 3] |
| (1,0) | ▼ | [0, 5, 5] |
| (1,1) | ▲ | [5, 5, 4] |
| (1,2) * | ▼ | [5, 3, 4] |
| (1,3) | ▲ | [3, 4, 4] |
| (1,4) | ▼ | [3, 3, 4] |

Hexagons closed: around vertex (1,2), number 5: cells (0,0)–(0,2) and
(1,0)–(1,2); around vertex (1,4), number 3: cells (0,2)–(0,4) and (1,2)–(1,4).

**Fig. I** (triple hexagon, score 1+1+3+70 = 75)

| Cell | Shape | Corners |
|------|-------|---------|
| (0,2) | ▲ | [2, 1, 1] |
| (0,3) | ▼ | [2, 2, 1] |
| (0,4) | ▲ | [2, 1, 3] |
| (1,1) | ▲ | [1, 0, 1] |
| (1,2) | ▼ | [1, 1, 1] |
| (1,3) * | ▲ | [1, 1, 3] |
| (1,4) | ▼ | [1, 3, 3] |
| (1,5) | ▲ | [3, 3, 3] |
| (2,1) | ▼ | [0, 1, 0] |
| (2,2) | ▲ | [1, 0, 4] |
| (2,3) | ▼ | [1, 3, 4] |
| (2,4) | ▲ | [3, 4, 4] |
| (2,5) | ▼ | [3, 3, 4] |

Hexagons closed, one around each corner of the new tile:
around vertex (1,4), number 1: cells (0,2)–(0,4) and (1,2)–(1,4);
around vertex (2,3), number 1: cells (1,1)–(1,3) and (2,1)–(2,3);
around vertex (2,5), number 3: cells (1,3)–(1,5) and (2,3)–(2,5).

### A.3 Figure images

The images in `docs/img/rules/` are cropped from Goliath's *Triominos
Original* instruction sheet and are © Goliath. They are here as a reference
for this project only.

