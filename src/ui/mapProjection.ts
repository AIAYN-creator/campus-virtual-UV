import type { CampusBuildingCategory } from '../data/campusBuildings'

export interface MapBounds {
  readonly minX: number
  readonly maxX: number
  readonly minZ: number
  readonly maxZ: number
}

export interface NormalizedMapPoint {
  readonly x: number
  readonly y: number
  readonly inBounds: boolean
}

export type CompassDirection = 'N' | 'NE' | 'E' | 'SE' | 'S' | 'SO' | 'O' | 'NO'

export interface CategoryVisualMeta {
  readonly label: string
  readonly color: string
}

/**
 * Square 600 m × 600 m bounding box around the Burjassot-Paterna campus in local
 * Three.js meters (+X = East, -Z = North, +Z = South).
 * Covers player spawn [0, 0] and all 9 CAMPUS_BUILDINGS with uniform X/Z scale.
 */
export const BURJASSOT_MAP_BOUNDS: MapBounds = {
  minX: -350,
  maxX: 250,
  minZ: -50,
  maxZ: 550,
}

export const BUILDING_CATEGORY_META: Readonly<
  Record<CampusBuildingCategory, CategoryVisualMeta>
> = {
  Facultad: { label: 'Facultad', color: '#3b82f6' },
  Aulario: { label: 'Aulario', color: '#a855f7' },
  Servicio: { label: 'Servicio', color: '#f59e0b' },
  Instalación: { label: 'Instalación', color: '#10b981' },
}

const COMPASS_SECTORS: readonly CompassDirection[] = [
  'N',
  'NE',
  'E',
  'SE',
  'S',
  'SO',
  'O',
  'NO',
]

export function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0
  if (value <= 0) return 0
  if (value >= 1) return 1
  return value
}

export function isWithinMapBounds(
  x: number,
  z: number,
  bounds: MapBounds = BURJASSOT_MAP_BOUNDS,
): boolean {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return false
  return x >= bounds.minX && x <= bounds.maxX && z >= bounds.minZ && z <= bounds.maxZ
}

/**
 * Extracts horizontal [x, z] coordinates from a 3D [x, y, z] position tuple.
 */
export function anchorToXZ(
  position: readonly [number, number, number],
): readonly [number, number] {
  return [position[0], position[2]]
}

/**
 * Projects 3D world [x, z] coordinates into normalized [0..1, 0..1] 2D map
 * coordinates, clamped safely to [0, 1].
 * Map orientation: x = 0 (West) .. 1 (East), y = 0 (North / -Z) .. 1 (South / +Z).
 */
export function worldToMapNormalized(
  coords: readonly [number, number],
  bounds: MapBounds = BURJASSOT_MAP_BOUNDS,
): NormalizedMapPoint {
  const [worldX, worldZ] = coords
  const spanX = bounds.maxX - bounds.minX
  const spanZ = bounds.maxZ - bounds.minZ

  if (
    !Number.isFinite(worldX) ||
    !Number.isFinite(worldZ) ||
    !Number.isFinite(spanX) ||
    !Number.isFinite(spanZ) ||
    spanX <= 0 ||
    spanZ <= 0
  ) {
    return { x: 0.5, y: 0.5, inBounds: false }
  }

  const rawX = (worldX - bounds.minX) / spanX
  const rawY = (worldZ - bounds.minZ) / spanZ

  return {
    x: clamp01(rawX),
    y: clamp01(rawY),
    inBounds: isWithinMapBounds(worldX, worldZ, bounds),
  }
}

export function distanceMeters2D(
  from: readonly [number, number],
  to: readonly [number, number],
): number {
  const dx = to[0] - from[0]
  const dz = to[1] - from[1]
  if (!Number.isFinite(dx) || !Number.isFinite(dz)) return 0
  return Math.hypot(dx, dz)
}

/**
 * Computes the Spanish 8-wind compass direction from `from` [x, z] to `to` [x, z].
 * World axes: +X = East (E), -X = West (O), -Z = North (N), +Z = South (S).
 */
export function getCompassDirection(
  from: readonly [number, number],
  to: readonly [number, number],
): CompassDirection {
  const dx = to[0] - from[0]
  const dz = to[1] - from[1]
  if (!Number.isFinite(dx) || !Number.isFinite(dz) || (dx === 0 && dz === 0)) {
    return 'N'
  }
  const angleRad = Math.atan2(dx, -dz)
  const angleDeg = ((angleRad * 180) / Math.PI + 360) % 360
  const index = Math.round(angleDeg / 45) % COMPASS_SECTORS.length
  return COMPASS_SECTORS[index]
}

export function formatDistanceMeters(meters: number): string {
  if (!Number.isFinite(meters) || meters <= 0) return '0 m'
  if (meters < 1000) return `${Math.round(meters)} m`
  return `${(meters / 1000).toFixed(1)} km`
}

export function formatDistanceAndCompass(
  from: readonly [number, number],
  to: readonly [number, number],
): string {
  const dist = distanceMeters2D(from, to)
  if (dist < 1) return 'Aquí (0 m)'
  const dir = getCompassDirection(from, to)
  return `${formatDistanceMeters(dist)} ${dir}`
}

/**
 * Converts Three.js `playerYaw` in radians (0 = looking toward -Z / North,
 * +yaw = turning left / West) into clockwise SVG rotation degrees in [0, 360)
 * where 0 deg points up (North), +90 deg points right (East), 180 deg South,
 * and 270 deg West.
 */
export function yawToMapRotationDeg(yaw: number): number {
  if (!Number.isFinite(yaw)) return 0
  const rawDeg = (-yaw * 180) / Math.PI
  const normalized = ((rawDeg % 360) + 360) % 360
  return normalized === 360 ? 0 : normalized + 0
}
