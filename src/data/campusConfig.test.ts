import { describe, expect, it } from 'vitest'
import { getPosition } from 'suncalc'
import { BURJASSOT_CAMPUS, CAMPUS_ORIGIN, latLonToLocal } from './campusConfig'

describe('BURJASSOT_CAMPUS config', () => {
  it('defines Burjassot coordinates and produces valid solar altitude at noon', () => {
    expect(BURJASSOT_CAMPUS.id).toBe('burjassot')
    expect(BURJASSOT_CAMPUS.coordinates.latitude).toBeCloseTo(39.512, 3)
    expect(BURJASSOT_CAMPUS.coordinates.longitude).toBeCloseTo(-0.419, 3)

    const solarNoonUtc = new Date('2026-06-21T12:00:00Z')
    const position = getPosition(
      solarNoonUtc,
      BURJASSOT_CAMPUS.coordinates.latitude,
      BURJASSOT_CAMPUS.coordinates.longitude,
    )
    expect(position.altitude).toBeGreaterThan(0)
  })

  it('exports CAMPUS_ORIGIN matching dec-campus-data', () => {
    expect(CAMPUS_ORIGIN.lat).toBe(39.51225)
    expect(CAMPUS_ORIGIN.lon).toBe(-0.41935)
  })
})

describe('latLonToLocal', () => {
  it('maps CAMPUS_ORIGIN to (0, 0, 0)', () => {
    const p = latLonToLocal(CAMPUS_ORIGIN.lat, CAMPUS_ORIGIN.lon)
    expect(p.x).toBeCloseTo(0, 6)
    expect(p.y).toBeCloseTo(0, 6)
    expect(p.z).toBeCloseTo(0, 6)
  })

  it('maps North to -Z, South to +Z, East to +X, West to -X', () => {
    const north = latLonToLocal(CAMPUS_ORIGIN.lat + 0.001, CAMPUS_ORIGIN.lon)
    const south = latLonToLocal(CAMPUS_ORIGIN.lat - 0.001, CAMPUS_ORIGIN.lon)
    const east = latLonToLocal(CAMPUS_ORIGIN.lat, CAMPUS_ORIGIN.lon + 0.001)
    const west = latLonToLocal(CAMPUS_ORIGIN.lat, CAMPUS_ORIGIN.lon - 0.001)

    expect(north.x).toBeCloseTo(0, 6)
    expect(north.z).toBeLessThan(0)
    expect(north.z).toBeCloseTo(-111.32, 2)

    expect(south.z).toBeGreaterThan(0)
    expect(south.z).toBeCloseTo(111.32, 2)

    expect(east.z).toBeCloseTo(0, 6)
    expect(east.x).toBeGreaterThan(0)
    const expectedEast = 0.001 * Math.cos((CAMPUS_ORIGIN.lat * Math.PI) / 180) * 111320
    expect(east.x).toBeCloseTo(expectedEast, 2)

    expect(west.x).toBeLessThan(0)
    expect(west.x).toBeCloseTo(-expectedEast, 2)
  })

  it('preserves optional elevation on Y axis', () => {
    const p = latLonToLocal(CAMPUS_ORIGIN.lat, CAMPUS_ORIGIN.lon, 4.5)
    expect(p.y).toBe(4.5)
  })
})
