import { describe, expect, it } from 'vitest'
import {
  INTERACTION_RANGE_METERS,
  findNearestTargetInRange,
  type ProximityTarget,
} from './proximityInteraction'

const SAMPLE_TARGETS: readonly ProximityTarget[] = [
  { id: 'coffee', position: [0, 0, 0] },
  { id: 'snack', position: [1.7, 0, 0] },
  { id: 'far-sign', position: [10, 0, 0] },
]

describe('findNearestTargetInRange', () => {
  it('returns the nearest target within 3.5 m in XZ space', () => {
    const nearCoffee = findNearestTargetInRange([0.4, 0.85, 1.0], SAMPLE_TARGETS)
    expect(nearCoffee?.id).toBe('coffee')

    const nearSnack = findNearestTargetInRange([1.5, 0.85, 0.9], SAMPLE_TARGETS)
    expect(nearSnack?.id).toBe('snack')
  })

  it('includes exact boundary distance (3.5 m) and excludes targets beyond range', () => {
    const atBoundary = findNearestTargetInRange(
      [0, 0, INTERACTION_RANGE_METERS],
      SAMPLE_TARGETS,
    )
    expect(atBoundary?.id).toBe('coffee')

    const outOfRange = findNearestTargetInRange([5.3, 0, 0], SAMPLE_TARGETS)
    expect(outOfRange).toBeNull()
  })

  it('respects vertical tolerance when player is far above or below', () => {
    const tooHigh = findNearestTargetInRange([0, 4.2, 0], SAMPLE_TARGETS)
    expect(tooHigh).toBeNull()
  })
})
