import { beforeEach, describe, expect, it } from 'vitest'
import { useCampusStore } from '../state/useCampusStore'
import {
  canPlayerJump,
  clampPitch,
  computeAutoFollowCameraYaw,
  computeCameraPose,
  computeHorizontalVelocity,
  computeMeshYawFromVelocity,
  createEmptyMovementInput,
  lerpAngle,
  mapKeyToAction,
  PLAYER_CAMERA_AUTO_FOLLOW_COOLDOWN_SEC,
  PLAYER_EYE_HEIGHT_OFFSET,
  PLAYER_MAX_PITCH,
  PLAYER_MIN_PITCH,
  PLAYER_SPRINT_SPEED,
  PLAYER_THIRD_PERSON_DISTANCE,
  PLAYER_THIRD_PERSON_LOOK_HEIGHT,
  PLAYER_WALK_SPEED,
  POSITION_SYNC_INTERVAL_SEC,
  shouldSyncPlayerPosition,
  shouldSyncPlayerYaw,
  triggerDiscretePlayerAction,
  YAW_SYNC_EPSILON,
} from './playerMovement'

describe('useCampusStore player & cameraMode integration', () => {
  beforeEach(() => {
    useCampusStore.setState({
      campusId: 'burjassot',
      locomotionMode: 'walk',
      cameraPerspective: 'third-person',
      cameraMode: 'third',
      playerPosition: [0, 0, 0],
      playerYaw: 0,
      manualHour: null,
      hourOverride: null,
      isMapOpen: false,
      nearbyInteractableId: null,
      isRidingValenbisi: false,
      nearbyPrompt: null,
      selectedDestinationId: null,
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
    expect(mapKeyToAction('KeyB')).toBe('toggleBike')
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

  it('throttles store playerYaw synchronization across angle wraparound', () => {
    expect(shouldSyncPlayerYaw(0, 0.5, POSITION_SYNC_INTERVAL_SEC * 0.5)).toBe(false)
    expect(
      shouldSyncPlayerYaw(0, YAW_SYNC_EPSILON * 0.5, POSITION_SYNC_INTERVAL_SEC),
    ).toBe(false)
    expect(shouldSyncPlayerYaw(0, 0.1, POSITION_SYNC_INTERVAL_SEC)).toBe(true)
    expect(
      shouldSyncPlayerYaw(Math.PI - 0.005, -Math.PI + 0.005, POSITION_SYNC_INTERVAL_SEC),
    ).toBe(false)
  })

  it('auto-follows movement yaw in third-person after drag cooldown expires', () => {
    // Does not rotate while actively dragging
    expect(
      computeAutoFollowCameraYaw({
        currentYaw: 0,
        movementYaw: Math.PI / 2,
        dt: 0.05,
        isDragging: true,
        dragCooldownRemaining: 0,
        cameraMode: 'third',
      }),
    ).toBe(0)

    // Does not rotate during post-drag cooldown
    expect(
      computeAutoFollowCameraYaw({
        currentYaw: 0,
        movementYaw: Math.PI / 2,
        dt: 0.05,
        isDragging: false,
        dragCooldownRemaining: PLAYER_CAMERA_AUTO_FOLLOW_COOLDOWN_SEC * 0.5,
        cameraMode: 'third',
      }),
    ).toBe(0)

    // Does not rotate in first-person mode or when stationary
    expect(
      computeAutoFollowCameraYaw({
        currentYaw: 0,
        movementYaw: Math.PI / 2,
        dt: 0.05,
        isDragging: false,
        dragCooldownRemaining: 0,
        cameraMode: 'first',
      }),
    ).toBe(0)
    expect(
      computeAutoFollowCameraYaw({
        currentYaw: 0.4,
        movementYaw: null,
        dt: 0.05,
        isDragging: false,
        dragCooldownRemaining: 0,
        cameraMode: 'third',
      }),
    ).toBe(0.4)

    // Smoothly interpolates toward movement yaw along shortest arc once cooldown clears
    const nextYaw = computeAutoFollowCameraYaw({
      currentYaw: Math.PI - 0.1,
      movementYaw: -Math.PI + 0.2,
      dt: 0.1,
      isDragging: false,
      dragCooldownRemaining: 0,
      cameraMode: 'third',
    })
    expect(nextYaw).toBeGreaterThan(Math.PI - 0.1)
    expect(nextYaw).toBeLessThan(Math.PI + 0.2)
  })

  it('toggles Valenbisi riding anywhere via B key discrete action without repeating', () => {
    const action = mapKeyToAction('KeyB')
    expect(action).toBe('toggleBike')
    if (!action) return

    // Key repeat should not toggle
    expect(triggerDiscretePlayerAction(action, true, useCampusStore.getState())).toBe(true)
    expect(useCampusStore.getState().isRidingValenbisi).toBe(false)

    // First press mounts bike anywhere on campus
    expect(triggerDiscretePlayerAction(action, false, useCampusStore.getState())).toBe(true)
    expect(useCampusStore.getState().isRidingValenbisi).toBe(true)
    expect(useCampusStore.getState().locomotionMode).toBe('bike')

    // Second press dismounts bike
    expect(triggerDiscretePlayerAction(action, false, useCampusStore.getState())).toBe(true)
    expect(useCampusStore.getState().isRidingValenbisi).toBe(false)
    expect(useCampusStore.getState().locomotionMode).toBe('walk')
  })
})
