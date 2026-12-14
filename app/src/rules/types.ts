export type PlayerId = string

/** Total score per player. */
export type Scores = Readonly<Record<PlayerId, number>>
