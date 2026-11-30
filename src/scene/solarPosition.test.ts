import { describe, expect, it } from 'vitest'
import { getTimes } from 'suncalc'
import { CAMPUS_ORIGIN } from '../data/campusConfig'
import {
  computeSolarState,
  dateForBurjassotHour,
  formatHourHHMM,
} from './solarPosition'

describe('solarPosition (Burjassot)', () => {
  it('places midday sun above the horizon with streetlamps off', () => {
    const midday = new Date('2026-06-21T12:00:00Z')
    const state = computeSolarState(midday)

    expect(state.direction[1]).toBeGreaterThan(0)
    expect(state.altitudeDeg).toBeGreaterThan(60)
    expect(state.isNight).toBe(false)
    expect(state.streetLampsOn).toBe(false)
    expect(state.sunIntensity).toBeGreaterThan(1)
  })

  it('places midnight sun below the horizon and activates streetlamps', () => {
    const midnight = new Date('2026-06-21T00:00:00Z')
    const state = computeSolarState(midnight)

    expect(state.direction[1]).toBeLessThanOrEqual(0)
    expect(state.altitudeDeg).toBeLessThan(0)
    expect(state.isNight).toBe(true)
    expect(state.streetLampsOn).toBe(true)
    expect(state.sunIntensity).toBe(0)
  })

  it('activates streetlamps during dusk around sunset', () => {
    const times = getTimes(
      new Date('2026-06-21T12:00:00Z'),
      CAMPUS_ORIGIN.lat,
      CAMPUS_ORIGIN.lon,
    )
    expect(times.sunset).not.toBeNull()
    const duskState = computeSolarState(times.sunset!)

    expect(duskState.isDusk).toBe(true)
    expect(duskState.streetLampsOn).toBe(true)
  })

  it('produces deterministic output for a given Date', () => {
    const instant = new Date('2026-03-20T15:30:00Z')
    const first = computeSolarState(instant)
    const second = computeSolarState(new Date(instant.getTime()))

    expect(first).toEqual(second)

    const len = Math.hypot(...first.direction)
    expect(len).toBeCloseTo(1, 6)
  })

  it('maps Burjassot wall-clock hours cleanly and formats HH:MM', () => {
    const ref = new Date('2026-06-21T12:00:00Z')
    const noonDate = dateForBurjassotHour(14, ref)
    const noonState = computeSolarState(noonDate)

    expect(noonState.isNight).toBe(false)
    expect(noonState.direction[1]).toBeGreaterThan(0.8)
    expect(formatHourHHMM(9.5)).toBe('09:30')
    expect(formatHourHHMM(23.9833)).toBe('23:59')
  })
})
