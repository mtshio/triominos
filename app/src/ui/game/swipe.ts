/** A left swipe saves the move; vertical scrolling must never count. */
export function isSaveSwipe(dx: number, dy: number): boolean {
  return dx < -70 && Math.abs(dx) > 1.5 * Math.abs(dy)
}

/** Some browsers fire a click after a pointer gesture; ignore it briefly. */
export const CLICK_GUARD_MS = 350

let swipeSavedAt = Number.NEGATIVE_INFINITY

export function markSwipeSave(): void {
  swipeSavedAt = performance.now()
}

export function justSwipeSaved(): boolean {
  return performance.now() - swipeSavedAt < CLICK_GUARD_MS
}
