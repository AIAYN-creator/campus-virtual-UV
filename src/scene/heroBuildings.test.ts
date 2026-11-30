import { describe, expect, it } from 'vitest'
import { CAMPUS_BUILDINGS } from '../data/campusBuildings'
import { getHeroBuildingSpec, HERO_BUILDING_SPECS } from './HeroBuildings'

describe('HeroBuildings model & anchor mapping', () => {
  it('maps all 9 CAMPUS_BUILDINGS ids to distinct GLB model paths and valid anchors', () => {
    expect(CAMPUS_BUILDINGS).toHaveLength(9)
    expect(Object.keys(HERO_BUILDING_SPECS)).toHaveLength(9)

    const seenPaths = new Set<string>()

    for (const building of CAMPUS_BUILDINGS) {
      const spec = getHeroBuildingSpec(building.id)
      expect(spec).toBeDefined()
      if (!spec) continue

      expect(spec.modelPath).toBe(`/models/buildings/${building.id}.glb`)
      expect(seenPaths.has(spec.modelPath)).toBe(false)
      seenPaths.add(spec.modelPath)

      expect(building.anchor).toHaveLength(3)
      for (const coord of building.anchor) {
        expect(Number.isFinite(coord)).toBe(true)
      }

      expect(spec.colliderSize).toHaveLength(3)
      for (const dim of spec.colliderSize) {
        expect(Number.isFinite(dim)).toBe(true)
        expect(dim).toBeGreaterThan(0)
      }
    }
  })

  it('returns undefined for unknown building ids', () => {
    expect(getHeroBuildingSpec('etse')).toBeUndefined()
    expect(getHeroBuildingSpec('unknown-building')).toBeUndefined()
  })
})
