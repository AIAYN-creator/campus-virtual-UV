import { describe, expect, it } from 'vitest'
import { createEmptyMovementInput } from './playerMovement'
import {
  computeSteerRate,
  computeValenbisiVelocity,
  createInitialValenbisiState,
  movementInputToValenbisiInput,
  stepValenbisiPhysics,
  VALENBISI_CRUISE_SPEED,
  VALENBISI_MAX_SPEED,
  type ValenbisiInput,
} from './valenbisiPhysics'

const IDLE_INPUT: ValenbisiInput = {
  pedal: false,
  brake: false,
  steerLeft: false,
  steerRight: false,
  sprint: false,
}

describe('valenbisiPhysics', () => {
  it('accelerates forward on pedal and caps at cruise and max sprint speeds', () => {
    let state = createInitialValenbisiState(0)

    // Pedal without sprint for 5 seconds
    for (let i = 0; i < 300; i++) {
      state = stepValenbisiPhysics(state, { ...IDLE_INPUT, pedal: true }, 1 / 60)
    }
    expect(state.speed).toBeCloseTo(VALENBISI_CRUISE_SPEED, 3)
    expect(state.wheelSpin).toBeGreaterThan(0)

    // Sprint pedal reaches VALENBISI_MAX_SPEED and never exceeds it
    for (let i = 0; i < 300; i++) {
      state = stepValenbisiPhysics(
        state,
        { ...IDLE_INPUT, pedal: true, sprint: true },
        1 / 60,
      )
    }
    expect(state.speed).toBeCloseTo(VALENBISI_MAX_SPEED, 3)
    expect(state.speed).toBeLessThanOrEqual(VALENBISI_MAX_SPEED)
  })

  it('coasts with rolling friction until coming to a stop', () => {
    let state = { ...createInitialValenbisiState(0), speed: 8 }

    state = stepValenbisiPhysics(state, IDLE_INPUT, 0.5)
    expect(state.speed).toBeLessThan(8)
    expect(state.speed).toBeGreaterThan(0)

    for (let i = 0; i < 600; i++) {
      state = stepValenbisiPhysics(state, IDLE_INPUT, 1 / 60)
    }
    expect(state.speed).toBe(0)
  })

  it('brakes aggressively on S/Space and takes precedence over pedal', () => {
    const startSpeed = 10
    let coasting = { ...createInitialValenbisiState(0), speed: startSpeed }
    let braking = { ...createInitialValenbisiState(0), speed: startSpeed }

    coasting = stepValenbisiPhysics(coasting, IDLE_INPUT, 0.25)
    braking = stepValenbisiPhysics(
      braking,
      { ...IDLE_INPUT, pedal: true, brake: true },
      0.25,
    )

    expect(braking.speed).toBeLessThan(coasting.speed)

    for (let i = 0; i < 120; i++) {
      braking = stepValenbisiPhysics(braking, { ...IDLE_INPUT, brake: true }, 1 / 60)
    }
    expect(braking.speed).toBe(0)
  })

  it('scales steering rate with speed and turns left (+Y) / right (-Y)', () => {
    expect(computeSteerRate(0)).toBe(0)
    expect(computeSteerRate(1)).toBeGreaterThan(0)
    expect(computeSteerRate(3.8)).toBeGreaterThan(computeSteerRate(1))

    // Stationary bike does not turn
    const stationaryTurn = stepValenbisiPhysics(
      createInitialValenbisiState(0),
      { ...IDLE_INPUT, steerLeft: true },
      0.2,
    )
    expect(stationaryTurn.heading).toBe(0)

    // Moving bike turns left (+heading) and leans left (+leanAngle)
    const movingLeft = stepValenbisiPhysics(
      { ...createInitialValenbisiState(0), speed: 6 },
      { ...IDLE_INPUT, pedal: true, steerLeft: true },
      0.2,
    )
    expect(movingLeft.heading).toBeGreaterThan(0)
    expect(movingLeft.leanAngle).toBeGreaterThan(0)

    // Moving bike turns right (-heading)
    const movingRight = stepValenbisiPhysics(
      { ...createInitialValenbisiState(0), speed: 6 },
      { ...IDLE_INPUT, pedal: true, steerRight: true },
      0.2,
    )
    expect(movingRight.heading).toBeLessThan(0)
    expect(movingRight.leanAngle).toBeLessThan(0)
  })

  it('computes XZ velocity aligned with Three.js -Z forward heading', () => {
    expect(computeValenbisiVelocity(0, 1.2)).toEqual({ x: 0, z: 0 })

    const north = computeValenbisiVelocity(10, 0)
    expect(north.x).toBeCloseTo(0, 6)
    expect(north.z).toBeCloseTo(-10, 6)

    const west = computeValenbisiVelocity(10, Math.PI / 2)
    expect(west.x).toBeCloseTo(-10, 6)
    expect(west.z).toBeCloseTo(0, 6)
  })

  it('maps MovementInput S (backward) and Space (jump) both to bike brake', () => {
    const empty = createEmptyMovementInput()
    expect(movementInputToValenbisiInput({ ...empty, backward: true }).brake).toBe(true)
    expect(movementInputToValenbisiInput({ ...empty, jump: true }).brake).toBe(true)
    expect(movementInputToValenbisiInput({ ...empty, forward: true }).pedal).toBe(true)
  })
})
