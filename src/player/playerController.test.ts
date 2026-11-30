import { beforeEach, describe, expect, it } from 'vitest'
import { useCampusStore } from '../state/useCampusStore'
import {
  canPlayerJump,
  clampPitch,
  computeCameraPose,
  computeHorizontalVelocity,
  computeMeshYawFromVelocity,
  createEmptyMovementInput,
  lerpAngle,
  mapKeyToAction,
  PLAYER_EYE_HEIGHT_OFFSET,
  PLAYER_MAX_PITCH,
  PLAYER_MIN_PITCH,
  PLAYER_SPRINT_SPEED,
  PLAYER_THIRD_PERSON_DISTANCE,
  PLAYER_THIRD_PERSON_LOOK_HEIGHT,
  PLAYER_WALK_SPEED,
  POSITION_SYNC_INTERVAL_SEC,
  shouldSyncPlayerPosition,
} from './playerMovement'

describe('useCampusStore player & cameraMode integration', () => {
  beforeEach(() => {
    useCampusStore.setState({
      campusId: 'burjassot',
      locomotionMode: 'walk',
      cameraPerspective: 'third-person',
      cameraMode: 'third',
      playerPosition: [0, 0, 0],
      manualHour: null,
      hourOverride: null,
      isMapOpen: false,
      nearbyInteractableId: null,
    })
  })

  it('defaults to third-person cameraMode and toggles cleanly', () => {
    expect(useCampusStore.getState().cameraMode).toBe('third')
    expect(useCampusStore.getState().cameraPerspective).toBe('third-person')

    useCampusStore.getState().toggleCameraMode()
    expect(useCampusStore.getState().cameraMode).toBe('first')
    expect(useCampusStore.getState().cameraPerspective).toBe('first-person')

    useCampusStore.getState().toggleCameraMode()
    expect(useCampusStore.getState().cameraMode).toBe('third')
    expect(useCampusStore.getState().cameraPerspective).toBe('third-person')
  })

  it('updates playerPosition as a defensive copy', () => {
    const pos: [number, number, number] = [12.5, 1.85, -34.2]
    useCampusStore.getState().setPlayerPosition(pos)
    pos[0] = 999

    expect(useCampusStore.getState().playerPosition).toEqual([12.5, 1.85, -34.2])
  })
})

describe('playerMovement helpers', () => {
  it('maps WASD, arrows, Shift, Space, and V keys', () => {
    expect(mapKeyToAction('KeyW')).toBe('forward')
    expect(mapKeyToAction('ArrowUp')).toBe('forward')
    expect(mapKeyToAction('KeyS')).toBe('backward')
    expect(mapKeyToAction('ArrowDown')).toBe('backward')
    expect(mapKeyToAction('KeyA')).toBe('left')
    expect(mapKeyToAction('ArrowLeft')).toBe('left')
    expect(mapKeyToAction('KeyD')).toBe('right')
    expect(mapKeyToAction('ArrowRight')).toBe('right')
    expect(mapKeyToAction('ShiftLeft')).toBe('sprint')
    expect(mapKeyToAction('ShiftRight')).toBe('sprint')
    expect(mapKeyToAction('Space')).toBe('jump')
    expect(mapKeyToAction('KeyV')).toBe('toggleCamera')
    expect(mapKeyToAction('KeyQ')).toBeNull()
  })

  it('computes normalized horizontal velocity relative to camera yaw and sprint', () => {
    const idle = createEmptyMovementInput()
    expect(computeHorizontalVelocity(idle, 0)).toEqual({ x: 0, z: 0 })

    // Opposing keys cancel out
    expect(
      computeHorizontalVelocity({ ...idle, forward: true, backward: true }, 0),
    ).toEqual({ x: 0, z: 0 })

    // Forward at yaw = 0 points along -Z
    const forwardWalk = computeHorizontalVelocity({ ...idle, forward: true }, 0)
    expect(forwardWalk.x).toBeCloseTo(0, 6)
    expect(forwardWalk.z).toBeCloseTo(-PLAYER_WALK_SPEED, 6)

    // Diagonal W+D is normalized (not sqrt(2) faster)
    const diagSprint = computeHorizontalVelocity(
      { ...idle, forward: true, right: true, sprint: true },
      0,
    )
    expect(Math.hypot(diagSprint.x, diagSprint.z)).toBeCloseTo(PLAYER_SPRINT_SPEED, 6)
    expect(diagSprint.x).toBeGreaterThan(0)
    expect(diagSprint.z).toBeLessThan(0)

    // Rotating yaw by -90 deg faces +X (East)
    const rotated = computeHorizontalVelocity(
      { ...idle, forward: true },
      -Math.PI / 2,
    )
    expect(rotated.x).toBeCloseTo(PLAYER_WALK_SPEED, 6)
    expect(rotated.z).toBeCloseTo(0, 6)
  })

  it('enforces grounded, cooldown, and upward-velocity jump rules', () => {
    expect(canPlayerJump(true, 0, 0)).toBe(true)
    expect(canPlayerJump(true, 0.5, 0)).toBe(true)
    expect(canPlayerJump(false, 0, 0)).toBe(false)
    expect(canPlayerJump(true, 0, 0.1)).toBe(false)
    expect(canPlayerJump(true, 3.0, 0)).toBe(false)
  })

  it('computes first-person and third-person camera poses and clamps pitch', () => {
    expect(clampPitch(10)).toBe(PLAYER_MAX_PITCH)
    expect(clampPitch(-10)).toBe(PLAYER_MIN_PITCH)

    const playerPos: [number, number, number] = [4, 1, -2]

    const firstPose = computeCameraPose(playerPos, 0, 0, 'first')
    expect(firstPose.position).toEqual([4, 1 + PLAYER_EYE_HEIGHT_OFFSET, -2])
    expect(firstPose.target[0]).toBeCloseTo(4, 6)
    expect(firstPose.target[1]).toBeCloseTo(1 + PLAYER_EYE_HEIGHT_OFFSET, 6)
    expect(firstPose.target[2]).toBeCloseTo(-3, 6)

    const thirdPose = computeCameraPose(playerPos, 0, 0, 'third')
    expect(thirdPose.target).toEqual([4, 1 + PLAYER_THIRD_PERSON_LOOK_HEIGHT, -2])
    expect(thirdPose.position[0]).toBeCloseTo(4, 6)
    expect(thirdPose.position[1]).toBeCloseTo(1 + PLAYER_THIRD_PERSON_LOOK_HEIGHT, 6)
    expect(thirdPose.position[2]).toBeCloseTo(-2 + PLAYER_THIRD_PERSON_DISTANCE, 6)
  })

  it('computes mesh yaw and shortest-arc angle interpolation', () => {
    expect(computeMeshYawFromVelocity(0, 0)).toBeNull()
    expect(computeMeshYawFromVelocity(0, -5)!).toBeCloseTo(0, 6)
    expect(computeMeshYawFromVelocity(5, 0)!).toBeCloseTo(-Math.PI / 2, 6)

    // Shortest path across +/-PI boundary
    const lerped = lerpAngle(Math.PI - 0.1, -Math.PI + 0.1, 0.5)
    expect(Math.abs(Math.abs(lerped) - Math.PI)).toBeLessThan(0.01)
  })

  it('throttles store playerPosition synchronization by time and distance', () => {
    const start: [number, number, number] = [0, 2, 0]
    expect(shouldSyncPlayerPosition(start, [1, 2, 0], POSITION_SYNC_INTERVAL_SEC * 0.5)).toBe(false)
    expect(shouldSyncPlayerPosition(start, [0.005, 2, 0], POSITION_SYNC_INTERVAL_SEC)).toBe(false)
    expect(shouldSyncPlayerPosition(start, [0.1, 2, 0], POSITION_SYNC_INTERVAL_SEC)).toBe(true)
  })
})
