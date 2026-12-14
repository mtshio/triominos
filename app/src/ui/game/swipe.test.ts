// @vitest-environment node
import { isSaveSwipe } from './swipe'

// Review Focus 5: vertical scrolling must never count as the save swipe.
it.each([
  [-71, 0, true],
  [-70, 0, false],
  [-100, 60, true],
  [-100, 70, false],
  [80, 0, false],
  [-20, -300, false],
])('isSaveSwipe(%i, %i) is %s', (dx, dy, ok) => {
  expect(isSaveSwipe(dx, dy)).toBe(ok)
})
