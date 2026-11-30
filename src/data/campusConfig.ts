export interface CampusCoordinates {
  readonly latitude: number
  readonly longitude: number
}

export interface LatLon {
  readonly lat: number
  readonly lon: number
}

export interface LocalPoint {
  readonly x: number
  readonly y: number
  readonly z: number
}

export interface CampusConfig {
  readonly id: 'burjassot'
  readonly name: string
  readonly coordinates: CampusCoordinates
}

export const CAMPUS_ORIGIN: LatLon = {
  lat: 39.51225,
  lon: -0.41935,
} as const

export const BURJASSOT_CAMPUS: CampusConfig = {
  id: 'burjassot',
  name: 'Campus de Burjassot-Paterna (UV)',
  coordinates: {
    latitude: CAMPUS_ORIGIN.lat,
    longitude: CAMPUS_ORIGIN.lon,
  },
}

const METERS_PER_DEGREE_LAT = 111320

/**
 * Converts WGS84 geographic coordinates (lat, lon) into local Y-up Three.js
 * coordinates in meters centered at CAMPUS_ORIGIN:
 * +X = East, -X = West, +Y = Up, -Z = North, +Z = South.
 */
export function latLonToLocal(lat: number, lon: number, elevation = 0): LocalPoint {
  const lat0Rad = (CAMPUS_ORIGIN.lat * Math.PI) / 180
  const x = (lon - CAMPUS_ORIGIN.lon) * Math.cos(lat0Rad) * METERS_PER_DEGREE_LAT
  const z = -(lat - CAMPUS_ORIGIN.lat) * METERS_PER_DEGREE_LAT
  return { x, y: elevation, z }
}
