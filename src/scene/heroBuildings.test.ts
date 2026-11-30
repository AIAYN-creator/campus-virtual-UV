import { describe, expect, it } from 'vitest'
import { CAMPUS_BUILDINGS } from '../data/campusBuildings'
import {
  computeLabelVisualState,
  FADE_START_DISTANCE,
  getBuildingLabelAnchor,
  LABEL_HEIGHT_OFFSET,
  MAX_LABEL_DISTANCE,
  MAX_LABEL_SCALE,
  MIN_LABEL_SCALE,
} from './BuildingLabels'
import { getHeroBuildingSpec, HERO_BUILDING_SPECS, resolveModelUrl } from './HeroBuildings'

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
      expect(resolveModelUrl(spec.modelPath)).toContain(`models/buildings/${building.id}.glb`)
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

  it('computes valid 3D label anchors above each building and clamps distance scaling', () => {
    for (const building of CAMPUS_BUILDINGS) {
      const spec = getHeroBuildingSpec(building.id)
      const labelAnchor = getBuildingLabelAnchor(building, spec)

      expect(labelAnchor).toHaveLength(3)
      expect(labelAnchor[0]).toBe(building.anchor[0])
      expect(labelAnchor[2]).toBe(building.anchor[2])
      if (spec) {
        expect(labelAnchor[1]).toBeCloseTo(
          building.anchor[1] + spec.colliderSize[1] + LABEL_HEIGHT_OFFSET,
          2,
        )
      }
    }

    const near = computeLabelVisualState(10)
    expect(near.visible).toBe(true)
    expect(near.opacity).toBe(1)
    expect(near.scale).toBeLessThanOrEqual(MAX_LABEL_SCALE)
    expect(near.scale).toBeGreaterThanOrEqual(MIN_LABEL_SCALE)

    const midFade = computeLabelVisualState((FADE_START_DISTANCE + MAX_LABEL_DISTANCE) / 2)
    expect(midFade.visible).toBe(true)
    expect(midFade.opacity).toBeGreaterThan(0)
    expect(midFade.opacity).toBeLessThan(1)

    const far = computeLabelVisualState(MAX_LABEL_DISTANCE + 20)
    expect(far.visible).toBe(false)
    expect(far.opacity).toBe(0)
  })

  it('returns undefined for unknown building ids', () => {
    expect(getHeroBuildingSpec('etse')).toBeUndefined()
    expect(getHeroBuildingSpec('unknown-building')).toBeUndefined()
  })
})
