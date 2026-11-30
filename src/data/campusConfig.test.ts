import { describe, expect, it } from 'vitest'
import { getPosition } from 'suncalc'
import { BURJASSOT_CAMPUS } from './campusConfig'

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
})
