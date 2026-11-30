export const WAYFINDING_ARRIVAL_RADIUS_M = 12
export const WAYFINDING_FOOTPRINT_MARGIN_M = 2.5
export const WAYFINDING_CHEVRON_COUNT = 10
export const WAYFINDING_CHEVRON_SPACING_M = 3.8
export const WAYFINDING_CHEVRON_SPEED_MPS = 3.5
export const WAYFINDING_PLAYER_FOOT_OFFSET_M = 0.85

export interface ChevronPose {
  readonly x: number
  readonly y: number
  readonly z: number
  readonly yaw: number
  readonly opacity: number
  readonly visible: boolean
}

export interface WayfindingPathFrame {
  readonly distanceMeters: number
  readonly yaw: number
  readonly lineMidpoint: readonly [number, number, number]
  readonly lineLength: number
  readonly chevrons: readonly ChevronPose[]
  readonly ringRadius: number
}

/**
 * Returns true when the player is within ~12 m of the destination anchor
 * or within a tight margin of its building collider footprint.
 */
export function hasArrivedAtDestination(
  playerPosition: readonly [number, number, number],
  destAnchor: readonly [number, number, number],
  colliderSize?: readonly [number, number, number],
): boolean {
  const dx = playerPosition[0] - destAnchor[0]
  const dz = playerPosition[2] - destAnchor[2]
  if (!Number.isFinite(dx) || !Number.isFinite(dz)) return false

  if (Math.hypot(dx, dz) <= WAYFINDING_ARRIVAL_RADIUS_M) {
    return true
  }

  if (colliderSize) {
    const hx = Math.max(0, colliderSize[0] / 2)
    const hz = Math.max(0, colliderSize[2] / 2)
    const clampedDx = Math.max(0, Math.abs(dx) - hx)
    const clampedDz = Math.max(0, Math.abs(dz) - hz)
    return Math.hypot(clampedDx, clampedDz) <= WAYFINDING_FOOTPRINT_MARGIN_M
  }

  return false
}

/**
 * Computes the 3D ground beacon ring radius around a destination building anchor.
 */
export function computeBeaconRingRadius(
  colliderSize?: readonly [number, number, number],
): number {
  if (!colliderSize) return 8
  const halfDiag = Math.hypot(colliderSize[0] / 2, colliderSize[2] / 2)
  return Math.max(8, Number((halfDiag + 1.5).toFixed(2)))
}

/**
 * Computes frame-by-frame ground guide line & animated chevron transforms from
 * `playerPosition` toward `destAnchor`. Local chevron forward points along +Z.
 */
export function computeWayfindingPath(
  playerPosition: readonly [number, number, number],
  destAnchor: readonly [number, number, number],
  elapsedSec: number,
  colliderSize?: readonly [number, number, number],
  chevronCount: number = WAYFINDING_CHEVRON_COUNT,
): WayfindingPathFrame {
  const dx = destAnchor[0] - playerPosition[0]
  const dz = destAnchor[2] - playerPosition[2]
  const distanceMeters = Number.isFinite(dx) && Number.isFinite(dz) ? Math.hypot(dx, dz) : 0
  const ringRadius = computeBeaconRingRadius(colliderSize)

  const playerGroundY = Math.max(0, playerPosition[1] - WAYFINDING_PLAYER_FOOT_OFFSET_M)
  const destGroundY = destAnchor[1]

  if (distanceMeters < 0.05) {
    return {
      distanceMeters,
      yaw: 0,
      lineMidpoint: [destAnchor[0], destGroundY + 0.09, destAnchor[2]],
      lineLength: 0,
      chevrons: Array.from({ length: chevronCount }, () => ({
        x: destAnchor[0],
        y: destGroundY + 0.14,
        z: destAnchor[2],
        yaw: 0,
        opacity: 0,
        visible: false,
      })),
      ringRadius,
    }
  }

  const dirX = dx / distanceMeters
  const dirZ = dz / distanceMeters
  const yaw = Math.atan2(dirX, dirZ)

  const startOffset = 2.0
  const endMargin = Math.min(distanceMeters * 0.35, 3.0)
  const usableLength = Math.max(0, distanceMeters - startOffset - endMargin)

  const lineStartDist = Math.min(distanceMeters, startOffset)
  const lineEndDist = Math.max(lineStartDist, distanceMeters - endMargin)
  const lineLength = Math.max(0, lineEndDist - lineStartDist)
  const midDist = (lineStartDist + lineEndDist) / 2
  const midT = midDist / distanceMeters

  const lineMidpoint: readonly [number, number, number] = [
    playerPosition[0] + dirX * midDist,
    playerGroundY + (destGroundY - playerGroundY) * midT + 0.09,
    playerPosition[2] + dirZ * midDist,
  ]

  const safeTime = Number.isFinite(elapsedSec) ? Math.max(0, elapsedSec) : 0
  const flowShift =
    (safeTime * WAYFINDING_CHEVRON_SPEED_MPS) % WAYFINDING_CHEVRON_SPACING_M

  const chevrons: ChevronPose[] = []
  for (let i = 0; i < chevronCount; i += 1) {
    const alongUsable = i * WAYFINDING_CHEVRON_SPACING_M + flowShift
    if (usableLength <= 0.5 || alongUsable > usableLength) {
      chevrons.push({
        x: playerPosition[0],
        y: playerGroundY + 0.14,
        z: playerPosition[2],
        yaw,
        opacity: 0,
        visible: false,
      })
      continue
    }

    const distFromPlayer = startOffset + alongUsable
    const t = distFromPlayer / distanceMeters
    const fadeIn = Math.min(1, alongUsable / 2.2)
    const fadeOut = Math.min(1, (usableLength - alongUsable) / 3.0)
    const opacity = Math.max(0.15, Math.min(1, fadeIn * fadeOut))

    chevrons.push({
      x: playerPosition[0] + dirX * distFromPlayer,
      y: playerGroundY + (destGroundY - playerGroundY) * t + 0.15,
      z: playerPosition[2] + dirZ * distFromPlayer,
      yaw,
      opacity,
      visible: true,
    })
  }

  return {
    distanceMeters,
    yaw,
    lineMidpoint,
    lineLength,
    chevrons,
    ringRadius,
  }
}
