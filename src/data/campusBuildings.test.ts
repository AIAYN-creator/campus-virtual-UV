import { describe, expect, it } from 'vitest'
import { CAMPUS_BUILDINGS, getCampusBuildingById } from './campusBuildings'

describe('CAMPUS_BUILDINGS catalog', () => {
  it('contains the 9 approved Burjassot buildings including hivernacles-biblioteca and excluding ETSE', () => {
    const ids = CAMPUS_BUILDINGS.map((b) => b.id)

    expect(ids).toHaveLength(9)
    expect(new Set(ids).size).toBe(9)
    expect(ids).not.toContain('etse')
    expect(ids).toContain('hivernacles-biblioteca')
    expect(ids).toContain('biblioteca-eduard-bosca')
    expect(ids).toContain('aulario-interfacultativo')
    expect(ids).toContain('fac-farmacia')
    expect(ids).toContain('fac-biologia')
    expect(ids).toContain('fac-quimica')
    expect(ids).toContain('fac-fisica')
    expect(ids).toContain('fac-matematiques')
    expect(ids).toContain('cafeteria-campus')
  })

  it('has valid kebab-case ids and finite local anchors', () => {
    for (const building of CAMPUS_BUILDINGS) {
      expect(building.id).toMatch(/^[a-z0-9-]+$/)
      expect(building.anchor).toHaveLength(3)
      for (const coord of building.anchor) {
        expect(Number.isFinite(coord)).toBe(true)
      }
      expect(getCampusBuildingById(building.id)).toBe(building)
    }
  })
})
