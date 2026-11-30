import { describe, expect, it } from 'vitest'
import { CAMPUS_BUILDINGS } from './campusBuildings'
import {
  findNearestValenbisiStation,
  getValenbisiStationById,
  VALENBISI_STATIONS,
} from './valenbisiStations'

describe('VALENBISI_STATIONS catalog', () => {
  it('defines the 3 Burjassot Valenbisi stations with unique kebab-case ids', () => {
    expect(VALENBISI_STATIONS).toHaveLength(3)

    const ids = VALENBISI_STATIONS.map((s) => s.id)
    expect(new Set(ids).size).toBe(3)

    const names = VALENBISI_STATIONS.map((s) => s.name)
    expect(names).toEqual([
      'Acceso Tranvía/Burjassot',
      'Plaza Biblioteca/Aulario',
      'Zona Farmacia',
    ])

    for (const station of VALENBISI_STATIONS) {
      expect(station.id).toMatch(/^[a-z0-9-]+$/)
      expect(station.position).toHaveLength(3)
      for (const coord of station.position) {
        expect(Number.isFinite(coord)).toBe(true)
      }
      expect(station.position[1]).toBe(0)
      expect(Number.isFinite(station.heading)).toBe(true)
      expect(station.dockCount).toBeGreaterThanOrEqual(4)
      expect(getValenbisiStationById(station.id)).toBe(station)
    }
  })

  it('places stations clear of building centers and inside campus bounds', () => {
    for (const station of VALENBISI_STATIONS) {
      const [sx, , sz] = station.position
      expect(Math.abs(sx)).toBeLessThanOrEqual(650)
      expect(Math.abs(sz)).toBeLessThanOrEqual(650)

      for (const building of CAMPUS_BUILDINGS) {
        const dist = Math.hypot(sx - building.anchor[0], sz - building.anchor[2])
        expect(dist).toBeGreaterThan(15)
      }
    }
  })

  it('finds the nearest station within radius and respects maxDistance', () => {
    const farmacia = VALENBISI_STATIONS[2]
    const nearFarmacia = findNearestValenbisiStation(
      [farmacia.position[0] + 1.5, 0.85, farmacia.position[2] - 1.0],
      4.5,
    )
    expect(nearFarmacia).not.toBeNull()
    expect(nearFarmacia!.station.id).toBe(farmacia.id)
    expect(nearFarmacia!.distance).toBeCloseTo(Math.hypot(1.5, -1.0), 5)

    const tooFar = findNearestValenbisiStation([999, 0, 999], 10)
    expect(tooFar).toBeNull()
  })
})
