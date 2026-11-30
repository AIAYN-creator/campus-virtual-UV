import type { MovementInput, Vec2XZ } from './playerMovement'

export const VALENBISI_CRUISE_SPEED = 11.5
export const VALENBISI_MAX_SPEED = 14.0
export const VALENBISI_PEDAL_ACCEL = 6.2
export const VALENBISI_SPRINT_ACCEL = 8.8
export const VALENBISI_ROLLING_FRICTION = 1.3
export const VALENBISI_AIR_DRAG = 0.02
export const VALENBISI_BRAKE_DECEL = 16.5

export const VALENBISI_MAX_STEER_RATE = 2.15
export const VALENBISI_STEER_REF_SPEED = 3.8
export const VALENBISI_MIN_STEER_SPEED = 0.05
export const VALENBISI_WHEEL_RADIUS = 0.33
export const VALENBISI_MAX_LEAN_RAD = 0.26

export interface ValenbisiInput {
  readonly pedal: boolean
  readonly brake: boolean
  readonly steerLeft: boolean
  readonly steerRight: boolean
  readonly sprint: boolean
}

export interface ValenbisiState {
  /** Forward speed in m/s (>= 0). */
  readonly speed: number
  /** Heading in radians around +Y (0 = -Z North, +PI/2 = -X West). */
  readonly heading: number
  /** Visual roll lean angle in radians (+ = lean left). */
  readonly leanAngle: number
  /** Cumulative wheel rotation angle in radians. */
  readonly wheelSpin: number
}

export function createInitialValenbisiState(heading = 0): ValenbisiState {
  return {
    speed: 0,
    heading: normalizeAngle(heading),
    leanAngle: 0,
    wheelSpin: 0,
  }
}

export function movementInputToValenbisiInput(input: MovementInput): ValenbisiInput {
  return {
    pedal: input.forward,
    brake: input.backward || input.jump,
    steerLeft: input.left,
    steerRight: input.right,
    sprint: input.sprint,
  }
}

export function normalizeAngle(angle: number): number {
  let wrapped = (angle + Math.PI) % (Math.PI * 2)
  if (wrapped < 0) wrapped += Math.PI * 2
  return wrapped - Math.PI
}

/**
 * Computes angular turn rate (rad/s) scaled by forward speed:
 * 0 when nearly stationary, ramping smoothly up to VALENBISI_STEER_REF_SPEED,
 * with gentle high-speed stability damping above 7.5 m/s.
 */
export function computeSteerRate(speed: number): number {
  if (!Number.isFinite(speed) || speed <= VALENBISI_MIN_STEER_SPEED) {
    return 0
  }
  const speedScale = Math.min(1, speed / VALENBISI_STEER_REF_SPEED)
  const highSpeedStability = 1 / (1 + Math.max(0, speed - 7.5) * 0.06)
  return VALENBISI_MAX_STEER_RATE * speedScale * highSpeedStability
}

/**
 * Converts scalar bike speed and heading into XZ horizontal velocity.
 */
export function computeValenbisiVelocity(speed: number, heading: number): Vec2XZ {
  if (speed <= 0) {
    return { x: 0, z: 0 }
  }
  return {
    x: -Math.sin(heading) * speed,
    z: -Math.cos(heading) * speed,
  }
}

/**
 * Advances Valenbisi bicycle dynamics by `dt` seconds.
 * Handles pedal acceleration, sprint cap, rolling/aero coasting friction,
 * S/Space braking, speed-scaled steering, lean banking, and wheel spin.
 */
export function stepValenbisiPhysics(
  state: ValenbisiState,
  input: ValenbisiInput,
  rawDt: number,
): ValenbisiState {
  if (!Number.isFinite(rawDt) || rawDt <= 0) {
    return state
  }

  const dt = Math.min(rawDt, 0.25)
  let nextSpeed = Math.max(0, state.speed)

  if (input.brake) {
    nextSpeed = Math.max(0, nextSpeed - VALENBISI_BRAKE_DECEL * dt)
  } else if (input.pedal) {
    const targetMax = input.sprint ? VALENBISI_MAX_SPEED : VALENBISI_CRUISE_SPEED
    const accel = input.sprint ? VALENBISI_SPRINT_ACCEL : VALENBISI_PEDAL_ACCEL

    if (nextSpeed < targetMax) {
      nextSpeed = Math.min(targetMax, nextSpeed + accel * dt)
    } else if (nextSpeed > targetMax) {
      const coastDecel = VALENBISI_ROLLING_FRICTION + VALENBISI_AIR_DRAG * nextSpeed * nextSpeed
      nextSpeed = Math.max(targetMax, nextSpeed - coastDecel * dt)
    }
  } else if (nextSpeed > 0) {
    const coastDecel = VALENBISI_ROLLING_FRICTION + VALENBISI_AIR_DRAG * nextSpeed * nextSpeed
    nextSpeed = Math.max(0, nextSpeed - coastDecel * dt)
  }

  nextSpeed = Math.min(VALENBISI_MAX_SPEED, Math.max(0, nextSpeed))

  const steerDir = (input.steerLeft ? 1 : 0) - (input.steerRight ? 1 : 0)
  const avgSpeed = (state.speed + nextSpeed) * 0.5
  const steerRate = computeSteerRate(avgSpeed)
  const nextHeading = normalizeAngle(state.heading + steerDir * steerRate * dt)

  const targetLean =
    steerDir * VALENBISI_MAX_LEAN_RAD * Math.min(1, nextSpeed / VALENBISI_CRUISE_SPEED)
  const leanBlend = 1 - Math.exp(-10 * dt)
  const nextLean = state.leanAngle + (targetLean - state.leanAngle) * leanBlend

  const nextWheelSpin = state.wheelSpin + (nextSpeed * dt) / VALENBISI_WHEEL_RADIUS

  return {
    speed: nextSpeed,
    heading: nextHeading,
    leanAngle: nextLean,
    wheelSpin: nextWheelSpin,
  }
}
