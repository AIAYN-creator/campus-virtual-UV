import type { CameraMode } from '../state/useCampusStore'

export const PLAYER_CAPSULE_HALF_HEIGHT = 0.53
export const PLAYER_CAPSULE_RADIUS = 0.32
export const PLAYER_EYE_HEIGHT_OFFSET = 0.68
export const PLAYER_THIRD_PERSON_LOOK_HEIGHT = 0.55
export const PLAYER_THIRD_PERSON_DISTANCE = 4.5
export const PLAYER_CAMERA_MIN_DISTANCE = 0.7

export const PLAYER_WALK_SPEED = 5.5
export const PLAYER_SPRINT_SPEED = 9.5
export const PLAYER_JUMP_VELOCITY = 5.8
export const PLAYER_GROUND_RAY_LENGTH =
  PLAYER_CAPSULE_HALF_HEIGHT + PLAYER_CAPSULE_RADIUS + 0.18
export const PLAYER_GROUND_PROBE_OFFSET = PLAYER_CAPSULE_RADIUS * 0.55

export const PLAYER_MIN_PITCH = -Math.PI / 2.4
export const PLAYER_MAX_PITCH = Math.PI / 2.4
export const PLAYER_DEFAULT_PITCH = -0.26
export const PLAYER_LOOK_SENSITIVITY = 0.0025
export const PLAYER_CAMERA_AUTO_FOLLOW_COOLDOWN_SEC = 1.0
export const PLAYER_CAMERA_AUTO_FOLLOW_RATE = 3.0

export const POSITION_SYNC_INTERVAL_SEC = 0.08
export const POSITION_SYNC_EPSILON = 0.02
export const YAW_SYNC_EPSILON = 0.02

export interface MovementInput {
  forward: boolean
  backward: boolean
  left: boolean
  right: boolean
  sprint: boolean
  jump: boolean
}

export type PlayerKeyAction =
  | 'forward'
  | 'backward'
  | 'left'
  | 'right'
  | 'sprint'
  | 'jump'
  | 'toggleCamera'
  | 'toggleBike'

export interface Vec2XZ {
  x: number
  z: number
}

export interface CameraPose {
  position: [number, number, number]
  target: [number, number, number]
}

export function createEmptyMovementInput(): MovementInput {
  return {
    forward: false,
    backward: false,
    left: false,
    right: false,
    sprint: false,
    jump: false,
  }
}

export function mapKeyToAction(code: string): PlayerKeyAction | null {
  switch (code) {
    case 'KeyW':
    case 'ArrowUp':
      return 'forward'
    case 'KeyS':
    case 'ArrowDown':
      return 'backward'
    case 'KeyA':
    case 'ArrowLeft':
      return 'left'
    case 'KeyD':
    case 'ArrowRight':
      return 'right'
    case 'ShiftLeft':
    case 'ShiftRight':
      return 'sprint'
    case 'Space':
      return 'jump'
    case 'KeyV':
      return 'toggleCamera'
    case 'KeyB':
      return 'toggleBike'
    default:
      return null
  }
}

export function isMovementAction(action: PlayerKeyAction): action is keyof MovementInput {
  return action !== 'toggleCamera' && action !== 'toggleBike'
}

export interface DiscreteActionHandlers {
  toggleCameraMode: () => void
  isRidingValenbisi: boolean
  setRidingValenbisi: (riding: boolean) => void
}

/**
 * Executes discrete one-shot keyboard actions (camera toggle, Valenbisi toggle).
 * Returns true if the action was handled as a discrete trigger.
 */
export function triggerDiscretePlayerAction(
  action: PlayerKeyAction,
  repeat: boolean,
  handlers: DiscreteActionHandlers,
): boolean {
  if (action === 'toggleCamera') {
    if (!repeat) {
      handlers.toggleCameraMode()
    }
    return true
  }
  if (action === 'toggleBike') {
    if (!repeat) {
      handlers.setRidingValenbisi(!handlers.isRidingValenbisi)
    }
    return true
  }
  return false
}

export function clampPitch(pitch: number): number {
  return Math.max(PLAYER_MIN_PITCH, Math.min(PLAYER_MAX_PITCH, pitch))
}

export function lerpAngle(current: number, target: number, t: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI
  if (diff < -Math.PI) diff += Math.PI * 2
  return current + diff * t
}

export interface AutoFollowCameraParams {
  currentYaw: number
  movementYaw: number | null
  dt: number
  isDragging: boolean
  dragCooldownRemaining: number
  cameraMode: CameraMode
  allowFollow?: boolean
}

/**
 * Smoothly aligns third-person camera yaw behind the player's movement direction
 * once mouse-drag and its cooldown have elapsed.
 */
export function computeAutoFollowCameraYaw({
  currentYaw,
  movementYaw,
  dt,
  isDragging,
  dragCooldownRemaining,
  cameraMode,
  allowFollow = true,
}: AutoFollowCameraParams): number {
  if (
    cameraMode !== 'third' ||
    !allowFollow ||
    isDragging ||
    dragCooldownRemaining > 0 ||
    movementYaw === null ||
    !Number.isFinite(dt) ||
    dt <= 0
  ) {
    return currentYaw
  }

  const blend = 1 - Math.exp(-PLAYER_CAMERA_AUTO_FOLLOW_RATE * dt)
  return lerpAngle(currentYaw, movementYaw, blend)
}

/**
 * Computes desired horizontal XZ velocity relative to camera yaw.
 * At yaw = 0, forward points along -Z and right points along +X.
 */
export function computeHorizontalVelocity(
  input: Pick<MovementInput, 'forward' | 'backward' | 'left' | 'right' | 'sprint'>,
  yaw: number,
  speedOverride?: number,
): Vec2XZ {
  const forwardAxis = (input.forward ? 1 : 0) - (input.backward ? 1 : 0)
  const rightAxis = (input.right ? 1 : 0) - (input.left ? 1 : 0)

  if (forwardAxis === 0 && rightAxis === 0) {
    return { x: 0, z: 0 }
  }

  const sinYaw = Math.sin(yaw)
  const cosYaw = Math.cos(yaw)

  // Forward unit vector: (-sinYaw, -cosYaw), Right unit vector: (cosYaw, -sinYaw)
  const rawX = -sinYaw * forwardAxis + cosYaw * rightAxis
  const rawZ = -cosYaw * forwardAxis - sinYaw * rightAxis
  const length = Math.hypot(rawX, rawZ)
  if (length === 0) {
    return { x: 0, z: 0 }
  }

  const speed = speedOverride ?? (input.sprint ? PLAYER_SPRINT_SPEED : PLAYER_WALK_SPEED)
  return {
    x: (rawX / length) * speed,
    z: (rawZ / length) * speed,
  }
}

/**
 * Computes Y-axis rotation for a character mesh whose local front faces -Z.
 */
export function computeMeshYawFromVelocity(vx: number, vz: number): number | null {
  if (vx * vx + vz * vz < 1e-4) {
    return null
  }
  return Math.atan2(-vx, -vz)
}

export function canPlayerJump(
  grounded: boolean,
  verticalVelocity: number,
  jumpCooldownRemaining: number,
): boolean {
  return grounded && jumpCooldownRemaining <= 0 && verticalVelocity <= 1.2
}

/**
 * Computes camera position and look-at target for first-person and third-person modes.
 */
export function computeCameraPose(
  playerPosition: readonly [number, number, number],
  yaw: number,
  pitch: number,
  mode: CameraMode,
  distance: number = PLAYER_THIRD_PERSON_DISTANCE,
): CameraPose {
  const clampedPitch = clampPitch(pitch)
  const cosPitch = Math.cos(clampedPitch)
  const lookX = -Math.sin(yaw) * cosPitch
  const lookY = Math.sin(clampedPitch)
  const lookZ = -Math.cos(yaw) * cosPitch

  if (mode === 'first') {
    const eyeX = playerPosition[0]
    const eyeY = playerPosition[1] + PLAYER_EYE_HEIGHT_OFFSET
    const eyeZ = playerPosition[2]
    return {
      position: [eyeX, eyeY, eyeZ],
      target: [eyeX + lookX, eyeY + lookY, eyeZ + lookZ],
    }
  }

  const targetX = playerPosition[0]
  const targetY = playerPosition[1] + PLAYER_THIRD_PERSON_LOOK_HEIGHT
  const targetZ = playerPosition[2]

  return {
    position: [
      targetX - lookX * distance,
      targetY - lookY * distance,
      targetZ - lookZ * distance,
    ],
    target: [targetX, targetY, targetZ],
  }
}

export function shouldSyncPlayerPosition(
  lastSynced: readonly [number, number, number],
  current: readonly [number, number, number],
  elapsedSinceSync: number,
): boolean {
  if (elapsedSinceSync < POSITION_SYNC_INTERVAL_SEC) {
    return false
  }
  const dx = current[0] - lastSynced[0]
  const dy = current[1] - lastSynced[1]
  const dz = current[2] - lastSynced[2]
  return dx * dx + dy * dy + dz * dz >= POSITION_SYNC_EPSILON * POSITION_SYNC_EPSILON
}

export function shouldSyncPlayerYaw(
  lastSyncedYaw: number,
  currentYaw: number,
  elapsedSinceSync: number,
): boolean {
  if (elapsedSinceSync < POSITION_SYNC_INTERVAL_SEC) {
    return false
  }
  let diff = ((currentYaw - lastSyncedYaw + Math.PI) % (Math.PI * 2)) - Math.PI
  if (diff < -Math.PI) diff += Math.PI * 2
  return Math.abs(diff) >= YAW_SYNC_EPSILON
}
