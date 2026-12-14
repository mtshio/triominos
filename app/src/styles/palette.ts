/** Tile background per player, by turn order. White text must reach 3:1. */
export const PLAYER_COLORS = [
  '#2f8cff',
  '#d96a00',
  '#1b9a48',
  '#9b5cff',
] as const

/** Fills that carry small white text (mirrors --sky-ink, --red-ink). */
export const INK_FILLS = ['#1766cc', '#d02a3e'] as const

function channel(v: number): number {
  const s = v / 255
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
}

function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16)
  return (
    0.2126 * channel((n >> 16) & 255) +
    0.7152 * channel((n >> 8) & 255) +
    0.0722 * channel(n & 255)
  )
}

/** WCAG 2.x contrast ratio between two `#rrggbb` colours. */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}
