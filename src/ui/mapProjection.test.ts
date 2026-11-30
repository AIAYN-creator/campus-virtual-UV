import { describe, expect, it } from 'vitest'
import { CAMPUS_BUILDINGS } from '../data/campusBuildings'
import {
  anchorToXZ,
  BURJASSOT_MAP_BOUNDS,
  clamp01,
  distanceMeters2D,
  formatDistanceAndCompass,
  formatDistanceMeters,
  getCompassDirection,
  worldToMapNormalized,
  yawToMapRotationDeg,
  type MapBounds,
} from './mapProjection'

describe('mapProjection', () => {
  it('clamps values cleanly into [0, 1]', () => {
    expect(clamp01(-0.5)).toBe(0)
    expect(clamp01(0)).toBe(0)
    expect(clamp01(0.42)).toBe(0.42)
    expect(clamp01(1)).toBe(1)
    expect(clamp01(1.8)).toBe(1)
    expect(clamp01(Number.NaN)).toBe(0)
    expect(clamp01(Number.POSITIVE_INFINITY)).toBe(0)
  })

  it('projects world [x, z] bounds corners and center accurately', () => {
    const bounds: MapBounds = { minX: -100, maxX: 100, minZ: -50, maxZ: 150 }

    expect(worldToMapNormalized([-100, -50], bounds)).toEqual({
      x: 0,
      y: 0,
      inBounds: true,
    })
    expect(worldToMapNormalized([100, 150], bounds)).toEqual({
      x: 1,
      y: 1,
      inBounds: true,
    })
    expect(worldToMapNormalized([0, 50], bounds)).toEqual({
      x: 0.5,
      y: 0.5,
      inBounds: true,
    })
  })

  it('clamps out-of-bounds and non-finite coordinates safely', () => {
    const westNorth = worldToMapNormalized([-9999, -9999])
    expect(westNorth).toEqual({ x: 0, y: 0, inBounds: false })

    const eastSouth = worldToMapNormalized([9999, 9999])
    expect(eastSouth).toEqual({ x: 1, y: 1, inBounds: false })

    const nanPoint = worldToMapNormalized([Number.NaN, 100])
    expect(nanPoint).toEqual({ x: 0.5, y: 0.5, inBounds: false })

    const badBounds: MapBounds = { minX: 10, maxX: 10, minZ: 0, maxZ: 100 }
    expect(worldToMapNormalized([10, 50], badBounds)).toEqual({
      x: 0.5,
      y: 0.5,
      inBounds: false,
    })
  })

  it('places origin [0, 0] and all 9 CAMPUS_BUILDINGS inside BURJASSOT_MAP_BOUNDS', () => {
    const origin = worldToMapNormalized([0, 0], BURJASSOT_MAP_BOUNDS)
    expect(origin.inBounds).toBe(true)
    expect(origin.x).toBeGreaterThan(0)
    expect(origin.x).toBeLessThan(1)
    expect(origin.y).toBeGreaterThan(0)
    expect(origin.y).toBeLessThan(1)

    for (const building of CAMPUS_BUILDINGS) {
      const xz = anchorToXZ(building.anchor)
      const pt = worldToMapNormalized(xz, BURJASSOT_MAP_BOUNDS)
      expect(pt.inBounds).toBe(true)
      expect(pt.x).toBeGreaterThanOrEqual(0)
      expect(pt.x).toBeLessThanOrEqual(1)
      expect(pt.y).toBeGreaterThanOrEqual(0)
      expect(pt.y).toBeLessThanOrEqual(1)
    }
  })

  it('computes Spanish 8-wind compass bearings using -Z North and +X East', () => {
    const origin: readonly [number, number] = [0, 0]
    expect(getCompassDirection(origin, [0, -50])).toBe('N')
    expect(getCompassDirection(origin, [50, -50])).toBe('NE')
    expect(getCompassDirection(origin, [50, 0])).toBe('E')
    expect(getCompassDirection(origin, [50, 50])).toBe('SE')
    expect(getCompassDirection(origin, [0, 50])).toBe('S')
    expect(getCompassDirection(origin, [-50, 50])).toBe('SO')
    expect(getCompassDirection(origin, [-50, 0])).toBe('O')
    expect(getCompassDirection(origin, [-50, -50])).toBe('NO')
    expect(getCompassDirection(origin, origin)).toBe('N')
  })

  it('formats horizontal distances and compass labels cleanly', () => {
    expect(distanceMeters2D([0, 0], [3, 4])).toBe(5)
    expect(formatDistanceMeters(-12)).toBe('0 m')
    expect(formatDistanceMeters(0)).toBe('0 m')
    expect(formatDistanceMeters(145.6)).toBe('146 m')
    expect(formatDistanceMeters(1240)).toBe('1.2 km')

    expect(formatDistanceAndCompass([10, 20], [10.4, 20.2])).toBe('Aquí (0 m)')
    expect(formatDistanceAndCompass([0, 0], [-100, 0])).toBe('100 m O')
    expect(formatDistanceAndCompass([0, 0], [0, 250])).toBe('250 m S')
  })

  it('converts Three.js playerYaw into 2D SVG clockwise rotation degrees', () => {
    // 0 = looking North (-Z) -> 0 deg (up)
    expect(yawToMapRotationDeg(0)).toBe(0)
    // -PI/2 = turning right / East (+X) -> +90 deg
    expect(yawToMapRotationDeg(-Math.PI / 2)).toBeCloseTo(90, 6)
    // PI or -PI = looking South (+Z) -> 180 deg
    expect(yawToMapRotationDeg(Math.PI)).toBeCloseTo(180, 6)
    expect(yawToMapRotationDeg(-Math.PI)).toBeCloseTo(180, 6)
    // +PI/2 = turning left / West (-X) -> 270 deg (-90 deg)
    expect(yawToMapRotationDeg(Math.PI / 2)).toBeCloseTo(270, 6)
    // Intercardinal angles
    expect(yawToMapRotationDeg(-Math.PI / 4)).toBeCloseTo(45, 6)
    expect(yawToMapRotationDeg(Math.PI / 4)).toBeCloseTo(315, 6)
    // Full turns and non-finite inputs
    expect(yawToMapRotationDeg(Math.PI * 2)).toBeCloseTo(0, 6)
    expect(yawToMapRotationDeg(-Math.PI * 2.5)).toBeCloseTo(90, 6)
    expect(yawToMapRotationDeg(Number.NaN)).toBe(0)
    expect(yawToMapRotationDeg(Number.POSITIVE_INFINITY)).toBe(0)
  })
})
