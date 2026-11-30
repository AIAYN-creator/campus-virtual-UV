import { describe, expect, it } from 'vitest'
import { CAMPUS_ORIGIN, latLonToLocal } from './campusConfig'
import {
  benches,
  fountains,
  streetLamps,
  trees,
  type CampusProp,
} from './campusProps'

const MAX_CAMPUS_RADIUS_M = 650

function assertValidCategory(name: string, props: readonly CampusProp[]) {
  expect(props.length, `${name} should be non-empty`).toBeGreaterThan(0)

  const ids = new Set<string>()
  const originLocal = latLonToLocal(CAMPUS_ORIGIN.lat, CAMPUS_ORIGIN.lon)

  for (const prop of props) {
    expect(prop.id).toMatch(/^[a-z0-9-]+$/)
    expect(ids.has(prop.id)).toBe(false)
    ids.add(prop.id)

    expect(prop.position).toHaveLength(3)
    const [x, y, z] = prop.position
    expect(Number.isFinite(x)).toBe(true)
    expect(Number.isFinite(y)).toBe(true)
    expect(Number.isFinite(z)).toBe(true)
    expect(y).toBeGreaterThanOrEqual(0)

    const dx = x - originLocal.x
    const dz = z - originLocal.z
    expect(Math.abs(dx)).toBeLessThanOrEqual(MAX_CAMPUS_RADIUS_M)
    expect(Math.abs(dz)).toBeLessThanOrEqual(MAX_CAMPUS_RADIUS_M)

    if (prop.scale !== undefined) {
      expect(Number.isFinite(prop.scale)).toBe(true)
      expect(prop.scale).toBeGreaterThan(0)
    }
  }
}

describe('campusProps catalog', () => {
  it('contains valid, non-empty props near CAMPUS_ORIGIN for all categories', () => {
    assertValidCategory('trees', trees)
    assertValidCategory('streetLamps', streetLamps)
    assertValidCategory('benches', benches)
    assertValidCategory('fountains', fountains)
  })

  it('places props inside the Burjassot campus footprint', () => {
    const allProps = [...trees, ...streetLamps, ...benches, ...fountains]
    const inMainCampus = allProps.filter(
      ({ position: [x, , z] }) => x >= -260 && x <= 190 && z >= 140 && z <= 540,
    )
    expect(inMainCampus.length).toBeGreaterThan(20)
  })
})
