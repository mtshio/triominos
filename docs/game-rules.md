# Triominos — Game Rules

This is the rulebook the app implements. It is the reference for the scoring
logic and its tests: if the app and this document disagree, the document wins
(or gets changed first).

**Source:** the official Goliath rules, *Triominos Original* instruction sheet
(© 2025 Goliath, printed 2024). Goliath also publishes the *Voyager* travel
edition we play with, which uses the same bonuses, including the double and
triple hexagon. Where Goliath's sheet is silent, this document says so and
records the decision we made.

## 1. Components

- 56 triangular tiles. Each corner shows a number from 0 to 5; every
  combination of three numbers appears exactly once (no two tiles are alike).
- 4 racks.
- 2–4 players.

## 2. Setup

1. Shuffle all tiles face down. They form the **pool**.
2. Each player draws tiles onto their rack:

   | Players | Tiles each |
   |---------|------------|
   | 2       | 9          |
   | 3 or 4  | 7          |

3. **Who starts:** each player draws one tile from the pool. The player whose
   tile has the highest sum of its three numbers starts. On a tie, the tied
   players draw again. The drawn tiles go back into the pool.
4. Play then goes **clockwise**.

## 3. A turn

### 3.1 First move of a round

The starting player places any one tile from their rack face up and scores
its sum (the three numbers added). There is **no** extra bonus for the first
tile (Goliath's rules have none, even for a triple such as 5-5-5 or 0-0-0).

### 3.2 Later moves

A player places **one** tile next to a tile already on the table. A placement
is valid only when the new tile shares a full side with the tile it touches,
which means **both corner numbers on that side match**. Every side of the new
tile that touches another tile must match the same way.

The player scores the **sum of the three numbers** on the tile just placed,
plus any shape bonus (section 4).

### 3.3 Drawing

If a player cannot play (or chooses not to), they draw a tile from the pool
and may play it immediately. If they still cannot play, they draw a second
tile, then a third and last one.

| Situation | Points |
|-----------|--------|
| Each tile drawn | −5 |
| Still unable to play after drawing 3 tiles | −10 extra (−25 in total) |
| A tile drawn and then played | −5 per drawn tile, plus the tile's sum and any bonus |
| Must draw but the pool is empty | turn is skipped, 0 points |

## 4. Shape bonuses

The bonus is added on top of the tile's sum, in the same move. A move earns
**at most one** of these bonuses: the largest shape the tile completes.

| Shape | Bonus | Definition |
|-------|-------|------------|
| Bridge | +40 | The new tile matches one tile along a side, and the corner opposite that side also matches the corner of another tile, leaving a gap between them. |
| Hexagon | +50 | The new tile closes a ring of six tiles around a single point. |
| Double hexagon | +60 | The new tile closes two hexagons at once. |
| Triple hexagon | +70 | The new tile closes three hexagons at once. |

> **Decision (rules silent):** "at most one bonus per move" and "the largest
> shape wins" come from how the bonuses are listed (60 and 70 already cover
> the double and triple case). The app offers them as one exclusive choice.

**Example:** placing 0-5-5 to close a hexagon scores 0 + 5 + 5 + 50 = **60**.

## 5. End of a round

A round ends in one of two ways.

### 5.1 A player goes out

The player who places their last tile scores:

**+25**, plus the **sum of all numbers left on every opponent's rack**.

Opponents lose nothing.

> **Decision (rules silent):** the player who went out starts the next round.

### 5.2 Blocked round

If the pool is empty and nobody can play, the round ends. Each player
**subtracts** the sum of the numbers left on their own rack from their score.
Nobody gets the +25.

> **Decision (rules silent):** who starts the next round after a block is not
> specified. The app keeps the turn order and lets players tap to change it.

## 6. End of the game

- **Casual game:** play a single round; the highest score wins.
- **Official (tournament) game:** play to **400 points**, usually over 2–3
  rounds. When a player reaches the limit during a round, that round is the
  **last**: it is played to its end, and then the highest total score wins,
  even if that is not the player who crossed the limit.

> **Decision:** Goliath says "exceeds 400"; we treat **reaching** the limit
> (≥ 400) as the trigger, as most other rule sets do. The app also lets
> players pick another limit (200, 300, 500) or no limit.

> **Decision (rules silent):** on a tie for the highest score at the end, the
> tied players share the win.

## 7. Score sheet summary

| Event | Points |
|-------|--------|
| Tile placed | sum of its three numbers (0–15) |
| Bridge | +40 |
| Hexagon | +50 |
| Double hexagon | +60 |
| Triple hexagon | +70 |
| Tile drawn | −5 each (max 3 per turn) |
| No move after 3 draws | −10 extra |
| Empty pool, can't play | 0 (turn skipped) |
| Going out | +25 + sum of opponents' remaining tiles |
| Blocked round | − sum of own remaining tiles (each player) |
| Game limit | 400 (round in progress is finished) |

## 8. Differences from other rule sets

For reference only; the app does **not** implement these.

| Rule | Goliath (ours) | Pressman (US, classic) |
|------|----------------|------------------------|
| Bonus for a triple as first tile | none | +10 (more for 0-0-0, by edition) |
| Double / triple hexagon | +60 / +70 | not defined (hexagon +50 only) |
| Extending an existing bridge | not defined | +40 again |
| Blocked round | each player subtracts own tiles | lowest hand wins the difference |

## 9. How the app records this

The app does not track the tiles on the table; players enter each move by
hand. That means the app trusts players on:

- which tile was placed (the app only asks for its sum, 0–15),
- whether the placement was valid,
- which bonus, if any, was earned,
- the sums left on racks at the end of a round.

What the app enforces:

- one move per turn, in turn order (players can still tap to change whose
  turn it is),
- drawing penalties (0–3 tiles) and the −10 after three draws without a move,
- a bonus only on a move that placed a tile,
- the end-of-round scoring in section 5,
- the end-of-game check in section 6, after each round.
