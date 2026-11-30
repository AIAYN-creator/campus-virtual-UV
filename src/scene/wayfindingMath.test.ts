import { describe, expect, it } from 'vitest'
import {
  computeBeaconRingRadius,
  computeWayfindingPath,
  hasArrivedAtDestination,
  WAYFINDING_ARRIVAL_RADIUS_M,
} from './wayfindingMath'

describe('wayfindingMath', () => {
  it('detects arrival within 12 m of destination anchor or tight building footprint', () => {
    const dest: readonly [number, number, number] = [100, 0, 100]

    expect(hasArrivedAtDestination([100, 1, 100], dest)).toBe(true)
    expect(hasArrivedAtDestination([100 + WAYFINDING_ARRIVAL_RADIUS_M, 1, 100], dest)).toBe(true)
    expect(hasArrivedAtDestination([100 + 13, 1, 100], dest)).toBe(false)

    // Large building collider (e.g. Aulario 40m x 25m): standing right at entrance wall
    const aularioSize: readonly [number, number, number] = [40, 13.5, 25]
    expect(hasArrivedAtDestination([100, 1, 114], dest, aularioSize)).toBe(true)
    expect(hasArrivedAtDestination([100, 1, 120], dest, aularioSize)).toBe(false)

    expect(hasArrivedAtDestination([Number.NaN, 0, 100], dest)).toBe(false)
  })

  it('computes yaw and chevron placements pointing from player toward destination', () => {
    // Destination due East (+X)
    const eastPath = computeWayfindingPath([0, 0.85, 0], [50, 0, 0], 0.5)
    expect(eastPath.distanceMeters).toBeCloseTo(50, 5)
    expect(eastPath.yaw).toBeCloseTo(Math.PI / 2, 5)
    expect(eastPath.lineLength).toBeGreaterThan(40)
    expect(eastPath.chevrons.some((c) => c.visible && c.x > 0 && Math.abs(c.z) < 1e-5)).toBe(true)

    // Destination due North (-Z)
    const northPath = computeWayfindingPath([0, 0.85, 0], [0, 0, -40], 0.5)
    expect(northPath.yaw).toBeCloseTo(Math.PI, 5)
    expect(northPath.chevrons.some((c) => c.visible && c.z < 0 && Math.abs(c.x) < 1e-5)).toBe(true)
  })

  it('scales beacon ring radius outside building footprint', () => {
    expect(computeBeaconRingRadius()).toBe(8)
    expect(computeBeaconRingRadius([40, 13.5, 25])).toBeGreaterThan(20)
  })
})
