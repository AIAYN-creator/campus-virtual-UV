export interface ValenbisiStation {
  readonly id: string
  readonly name: string
  /** Local campus coordinates [x, y, z] in meters (Y-up, ground y = 0). */
  readonly position: readonly [number, number, number]
  /** Y-axis rotation in radians (0 = rack faces -Z North, +PI/2 = -X West). */
  readonly heading: number
  /** Number of bike docks on the station rack. */
  readonly dockCount: number
}

export const VALENBISI_STATIONS: readonly ValenbisiStation[] = [
  {
    id: 'valenbisi-tranvia-burjassot',
    name: 'Acceso Tranvía/Burjassot',
    position: [6, 0, 8],
    heading: Math.PI * 0.75,
    dockCount: 6,
  },
  {
    id: 'valenbisi-plaza-biblioteca-aulario',
    name: 'Plaza Biblioteca/Aulario',
    position: [-160, 0, 265],
    heading: -Math.PI / 2,
    dockCount: 6,
  },
  {
    id: 'valenbisi-zona-farmacia',
    name: 'Zona Farmacia',
    position: [-98, 0, 316],
    heading: 0,
    dockCount: 6,
  },
] as const

export function getValenbisiStationById(id: string): ValenbisiStation | undefined {
  return VALENBISI_STATIONS.find((station) => station.id === id)
}

export interface NearestValenbisiStation {
  readonly station: ValenbisiStation
  readonly distance: number
}

/**
 * Finds the closest Valenbisi station to `position` within `maxDistance` meters
 * in horizontal XZ space (with vertical tolerance).
 */
export function findNearestValenbisiStation(
  position: readonly [number, number, number],
  maxDistance = Infinity,
  maxVerticalDelta = 3.5,
): NearestValenbisiStation | null {
  let best: NearestValenbisiStation | null = null

  for (const station of VALENBISI_STATIONS) {
    const dy = Math.abs(position[1] - station.position[1])
    if (dy > maxVerticalDelta) continue

    const dx = position[0] - station.position[0]
    const dz = position[2] - station.position[2]
    const distance = Math.hypot(dx, dz)

    if (distance <= maxDistance && (best === null || distance < best.distance)) {
      best = { station, distance }
    }
  }

  return best
}
