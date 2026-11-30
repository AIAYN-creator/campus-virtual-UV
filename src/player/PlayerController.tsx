import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { CapsuleCollider, RigidBody, useRapier, type RapierRigidBody } from '@react-three/rapier'
import * as THREE from 'three'
import { useCampusStore } from '../state/useCampusStore'
import { StudentAvatar, type StudentAvatarMotionState } from './StudentAvatar'
import { ValenbisiBikeModel } from './ValenbisiBikeMesh'
import {
  canPlayerJump,
  clampPitch,
  computeAutoFollowCameraYaw,
  computeCameraPose,
  computeHorizontalVelocity,
  computeMeshYawFromVelocity,
  createEmptyMovementInput,
  isMovementAction,
  lerpAngle,
  mapKeyToAction,
  PLAYER_CAMERA_AUTO_FOLLOW_COOLDOWN_SEC,
  PLAYER_CAMERA_MIN_DISTANCE,
  PLAYER_CAPSULE_HALF_HEIGHT,
  PLAYER_CAPSULE_RADIUS,
  PLAYER_DEFAULT_PITCH,
  PLAYER_GROUND_PROBE_OFFSET,
  PLAYER_GROUND_RAY_LENGTH,
  PLAYER_JUMP_VELOCITY,
  PLAYER_LOOK_SENSITIVITY,
  PLAYER_THIRD_PERSON_DISTANCE,
  shouldSyncPlayerPosition,
  shouldSyncPlayerYaw,
  triggerDiscretePlayerAction,
  type MovementInput,
} from './playerMovement'
import {
  computeValenbisiVelocity,
  createInitialValenbisiState,
  movementInputToValenbisiInput,
  normalizeAngle,
  stepValenbisiPhysics,
  type ValenbisiState,
} from './valenbisiPhysics'

export interface PlayerControllerProps {
  /** Initial spawn position [x, y, z] in meters. */
  initialPosition?: [number, number, number]
}

const DEFAULT_SPAWN_POSITION: [number, number, number] = [0, 2, 0]
const CAPSULE_BOTTOM_OFFSET = PLAYER_CAPSULE_HALF_HEIGHT + PLAYER_CAPSULE_RADIUS

const GROUND_PROBE_OFFSETS: ReadonlyArray<readonly [number, number]> = [
  [0, 0],
  [PLAYER_GROUND_PROBE_OFFSET, 0],
  [-PLAYER_GROUND_PROBE_OFFSET, 0],
  [0, PLAYER_GROUND_PROBE_OFFSET],
  [0, -PLAYER_GROUND_PROBE_OFFSET],
]

/**
 * Checks if a low obstacle (curb or ramp lip) blocks ankle height while knee
 * height remains clear, returning true when step-assist lift should apply.
 */
function hasStepClearance(
  rapier: ReturnType<typeof useRapier>['rapier'],
  world: ReturnType<typeof useRapier>['world'],
  body: RapierRigidBody,
  pos: { x: number; y: number; z: number },
  dirX: number,
  dirZ: number,
  extraReach: number,
): boolean {
  const footY = pos.y - CAPSULE_BOTTOM_OFFSET
  const ankleRay = new rapier.Ray(
    { x: pos.x, y: footY + 0.09, z: pos.z },
    { x: dirX, y: 0, z: dirZ },
  )
  const ankleHit = world.castRay(
    ankleRay,
    PLAYER_CAPSULE_RADIUS + 0.22 + extraReach,
    true,
    undefined,
    undefined,
    undefined,
    body,
  )
  if (ankleHit === null) return false

  const kneeRay = new rapier.Ray(
    { x: pos.x, y: footY + 0.43, z: pos.z },
    { x: dirX, y: 0, z: dirZ },
  )
  const kneeHit = world.castRay(
    kneeRay,
    PLAYER_CAPSULE_RADIUS + 0.35 + extraReach,
    true,
    undefined,
    undefined,
    undefined,
    body,
  )
  return kneeHit === null
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable
  )
}

/**
 * Rapier-backed character controller with WASD/Arrow locomotion, Shift sprint,
 * Space jump with multi-probe ground & curb-step detection, pointer-drag /
 * pointer-lock camera look, and 3rd/1st person toggle via V.
 */
export function PlayerController({
  initialPosition = DEFAULT_SPAWN_POSITION,
}: PlayerControllerProps) {
  const rigidBodyRef = useRef<RapierRigidBody | null>(null)
  const characterMeshRef = useRef<THREE.Group | null>(null)
  const bikeMeshRef = useRef<THREE.Group | null>(null)
  const frontWheelRef = useRef<THREE.Group | null>(null)
  const rearWheelRef = useRef<THREE.Group | null>(null)
  const steerAssemblyRef = useRef<THREE.Group | null>(null)

  const inputRef = useRef<MovementInput>(createEmptyMovementInput())
  const yawRef = useRef(0)
  const pitchRef = useRef(PLAYER_DEFAULT_PITCH)
  const meshYawRef = useRef(0)
  const jumpCooldownRef = useRef(0)
  const isDraggingRef = useRef(false)
  const dragCooldownRef = useRef(0)
  const lastPointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 })

  const valenbisiStateRef = useRef<ValenbisiState>(createInitialValenbisiState(0))
  const wasRidingRef = useRef(false)
  const prevCommandedBikeSpeedRef = useRef(0)

  const avatarMotionRef = useRef<StudentAvatarMotionState>({
    speed: 0,
    isGrounded: true,
    isSprinting: false,
    isRidingValenbisi: false,
  })

  const hasSyncedInitialPosRef = useRef(false)
  const lastSyncedPosRef = useRef<[number, number, number]>([...initialPosition])
  const lastSyncedYawRef = useRef(0)
  const syncTimerRef = useRef(0)

  const cameraMode = useCampusStore((s) => s.cameraMode)
  const isRidingValenbisi = useCampusStore((s) => s.isRidingValenbisi)
  const setPlayerPosition = useCampusStore((s) => s.setPlayerPosition)
  const setPlayerYaw = useCampusStore((s) => s.setPlayerYaw)

  const { camera, gl } = useThree()
  const { rapier, world } = useRapier()

  // Reusable math objects to avoid per-frame allocations.
  const lookTargetVecRef = useRef(new THREE.Vector3())

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (isEditableElement(event.target)) return

      const action = mapKeyToAction(event.code)
      if (!action) return

      if (triggerDiscretePlayerAction(action, event.repeat, useCampusStore.getState())) {
        return
      }
      if (!isMovementAction(action)) return

      if (event.code === 'Space' || event.code.startsWith('Arrow')) {
        event.preventDefault()
      }

      inputRef.current[action] = true
    }

    const handleKeyUp = (event: KeyboardEvent) => {
      const action = mapKeyToAction(event.code)
      if (!action || !isMovementAction(action)) return
      inputRef.current[action] = false
    }

    const resetInputs = () => {
      inputRef.current = createEmptyMovementInput()
      isDraggingRef.current = false
    }

    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
    window.addEventListener('blur', resetInputs)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
      window.removeEventListener('blur', resetInputs)
    }
  }, [])

  useEffect(() => {
    const domElement = gl.domElement

    const handlePointerDown = (event: PointerEvent) => {
      if (event.button !== 0 && event.button !== 2) return
      isDraggingRef.current = true
      dragCooldownRef.current = PLAYER_CAMERA_AUTO_FOLLOW_COOLDOWN_SEC
      lastPointerRef.current = { x: event.clientX, y: event.clientY }
    }

    const handlePointerMove = (event: PointerEvent) => {
      const isPointerLocked = document.pointerLockElement === domElement
      if (!isPointerLocked && !isDraggingRef.current) return

      dragCooldownRef.current = PLAYER_CAMERA_AUTO_FOLLOW_COOLDOWN_SEC

      let deltaX = 0
      let deltaY = 0
      if (isPointerLocked) {
        deltaX = event.movementX
        deltaY = event.movementY
      } else {
        deltaX = event.clientX - lastPointerRef.current.x
        deltaY = event.clientY - lastPointerRef.current.y
        lastPointerRef.current = { x: event.clientX, y: event.clientY }
      }

      yawRef.current -= deltaX * PLAYER_LOOK_SENSITIVITY
      pitchRef.current = clampPitch(pitchRef.current - deltaY * PLAYER_LOOK_SENSITIVITY)
    }

    const stopDragging = () => {
      if (isDraggingRef.current) {
        isDraggingRef.current = false
        dragCooldownRef.current = PLAYER_CAMERA_AUTO_FOLLOW_COOLDOWN_SEC
      }
    }

    domElement.addEventListener('pointerdown', handlePointerDown)
    window.addEventListener('pointermove', handlePointerMove)
    window.addEventListener('pointerup', stopDragging)
    window.addEventListener('pointercancel', stopDragging)

    return () => {
      domElement.removeEventListener('pointerdown', handlePointerDown)
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('pointerup', stopDragging)
      window.removeEventListener('pointercancel', stopDragging)
    }
  }, [gl])

  useFrame((_, rawDelta) => {
    const body = rigidBodyRef.current
    if (!body) return

    const dt = Math.min(rawDelta, 0.05)
    jumpCooldownRef.current = Math.max(0, jumpCooldownRef.current - dt)
    if (!isDraggingRef.current) {
      dragCooldownRef.current = Math.max(0, dragCooldownRef.current - dt)
    }

    const pos = body.translation()
    const currentVel = body.linvel()
    const activeMode = useCampusStore.getState().cameraMode

    // Multi-probe downward raycast so capsule edges on curbs/stairs detect ground reliably.
    let grounded = false
    for (const [ox, oz] of GROUND_PROBE_OFFSETS) {
      const ray = new rapier.Ray(
        { x: pos.x + ox, y: pos.y, z: pos.z + oz },
        { x: 0, y: -1, z: 0 },
      )
      const hit = world.castRay(
        ray,
        PLAYER_GROUND_RAY_LENGTH,
        true,
        undefined,
        undefined,
        undefined,
        body,
      )
      if (hit !== null) {
        grounded = true
        break
      }
    }

    const activeRiding = useCampusStore.getState().isRidingValenbisi
    if (activeRiding && !wasRidingRef.current) {
      valenbisiStateRef.current = createInitialValenbisiState(yawRef.current)
      prevCommandedBikeSpeedRef.current = 0
      wasRidingRef.current = true
    } else if (!activeRiding && wasRidingRef.current) {
      meshYawRef.current = valenbisiStateRef.current.heading
      valenbisiStateRef.current = createInitialValenbisiState(meshYawRef.current)
      prevCommandedBikeSpeedRef.current = 0
      wasRidingRef.current = false
    }

    if (activeRiding) {
      // Damp bike speed if Rapier blocked forward motion against a wall/building.
      if (prevCommandedBikeSpeedRef.current > 1.5) {
        const prevHeading = valenbisiStateRef.current.heading
        const fwdX = -Math.sin(prevHeading)
        const fwdZ = -Math.cos(prevHeading)
        const measuredFwdSpeed = currentVel.x * fwdX + currentVel.z * fwdZ
        if (measuredFwdSpeed < prevCommandedBikeSpeedRef.current * 0.35) {
          valenbisiStateRef.current = {
            ...valenbisiStateRef.current,
            speed: Math.max(0, measuredFwdSpeed),
          }
        }
      }

      const prevHeading = valenbisiStateRef.current.heading
      const bikeInput = movementInputToValenbisiInput(inputRef.current)
      const nextBikeState = stepValenbisiPhysics(valenbisiStateRef.current, bikeInput, dt)
      valenbisiStateRef.current = nextBikeState
      prevCommandedBikeSpeedRef.current = nextBikeState.speed

      // Turn camera yaw with handlebar steering while preserving free mouse look.
      const deltaHeading = normalizeAngle(nextBikeState.heading - prevHeading)
      yawRef.current = normalizeAngle(yawRef.current + deltaHeading)

      const bikeVel = computeValenbisiVelocity(nextBikeState.speed, nextBikeState.heading)
      let nextVy = currentVel.y

      if (grounded && nextBikeState.speed > 0.25) {
        const dirX = -Math.sin(nextBikeState.heading)
        const dirZ = -Math.cos(nextBikeState.heading)
        if (hasStepClearance(rapier, world, body, pos, dirX, dirZ, 0.14)) {
          nextVy = Math.max(nextVy, Math.min(4.2, 2.2 + nextBikeState.speed * 0.2))
        }
      }

      body.setLinvel({ x: bikeVel.x, y: nextVy, z: bikeVel.z }, true)

      const bikeGroup = bikeMeshRef.current
      if (bikeGroup) {
        bikeGroup.rotation.y = nextBikeState.heading
        bikeGroup.rotation.z = nextBikeState.leanAngle
      }
      if (frontWheelRef.current) {
        frontWheelRef.current.rotation.x = -nextBikeState.wheelSpin
      }
      if (rearWheelRef.current) {
        rearWheelRef.current.rotation.x = -nextBikeState.wheelSpin
      }
      if (steerAssemblyRef.current) {
        const steerVisual = ((bikeInput.steerLeft ? 1 : 0) - (bikeInput.steerRight ? 1 : 0)) * 0.22
        steerAssemblyRef.current.rotation.y = steerVisual
      }

      const meshGroup = characterMeshRef.current
      if (meshGroup) {
        meshGroup.rotation.y = nextBikeState.heading
        meshGroup.rotation.z = nextBikeState.leanAngle
      }

      avatarMotionRef.current = {
        speed: nextBikeState.speed,
        isGrounded: grounded,
        isSprinting: bikeInput.sprint,
        isRidingValenbisi: true,
      }

      yawRef.current = computeAutoFollowCameraYaw({
        currentYaw: yawRef.current,
        movementYaw: nextBikeState.speed > 0.25 ? nextBikeState.heading : null,
        dt,
        isDragging: isDraggingRef.current,
        dragCooldownRemaining: dragCooldownRef.current,
        cameraMode: activeMode,
      })
    } else {
      const targetHoriz = computeHorizontalVelocity(inputRef.current, yawRef.current)
      const accel = grounded ? 18 : 8
      const blend = 1 - Math.exp(-accel * dt)
      const nextVx = currentVel.x + (targetHoriz.x - currentVel.x) * blend
      const nextVz = currentVel.z + (targetHoriz.z - currentVel.z) * blend

      let nextVy = currentVel.y

      if (
        inputRef.current.jump &&
        canPlayerJump(grounded, currentVel.y, jumpCooldownRef.current)
      ) {
        nextVy = PLAYER_JUMP_VELOCITY
        jumpCooldownRef.current = 0.16
      } else if (grounded && (targetHoriz.x !== 0 || targetHoriz.z !== 0)) {
        const speed = Math.hypot(targetHoriz.x, targetHoriz.z)
        const dirX = targetHoriz.x / speed
        const dirZ = targetHoriz.z / speed
        if (hasStepClearance(rapier, world, body, pos, dirX, dirZ, 0)) {
          nextVy = Math.max(nextVy, 3.0)
        }
      }

      body.setLinvel({ x: nextVx, y: nextVy, z: nextVz }, true)

      const targetMeshYaw = computeMeshYawFromVelocity(targetHoriz.x, targetHoriz.z)
      const meshGroup = characterMeshRef.current
      if (meshGroup) {
        if (targetMeshYaw !== null) {
          meshYawRef.current = lerpAngle(
            meshYawRef.current,
            targetMeshYaw,
            1 - Math.exp(-14 * dt),
          )
        }
        meshGroup.rotation.y = meshYawRef.current
        meshGroup.rotation.z = 0
      }

      const horizSpeed = Math.hypot(nextVx, nextVz)
      avatarMotionRef.current = {
        speed: horizSpeed,
        isGrounded: grounded,
        isSprinting: inputRef.current.sprint && horizSpeed > 0.2,
        isRidingValenbisi: false,
      }

      const isMovingBackwardOnly = inputRef.current.backward && !inputRef.current.forward
      yawRef.current = computeAutoFollowCameraYaw({
        currentYaw: yawRef.current,
        movementYaw: targetMeshYaw,
        dt,
        isDragging: isDraggingRef.current,
        dragCooldownRemaining: dragCooldownRef.current,
        cameraMode: activeMode,
        allowFollow: !isMovingBackwardOnly,
      })
    }

    // Update camera rig for active perspective (3rd-person with wall pull-in or 1st-person).
    const tuplePos: [number, number, number] = [pos.x, pos.y, pos.z]
    let pose = computeCameraPose(
      tuplePos,
      yawRef.current,
      pitchRef.current,
      activeMode,
      PLAYER_THIRD_PERSON_DISTANCE,
    )

    if (activeMode === 'third') {
      const dx = pose.position[0] - pose.target[0]
      const dy = pose.position[1] - pose.target[1]
      const dz = pose.position[2] - pose.target[2]
      const fullDist = Math.hypot(dx, dy, dz)

      if (fullDist > 1e-4) {
        const camRay = new rapier.Ray(
          { x: pose.target[0], y: pose.target[1], z: pose.target[2] },
          { x: dx / fullDist, y: dy / fullDist, z: dz / fullDist },
        )
        const camHit = world.castRay(
          camRay,
          fullDist,
          true,
          undefined,
          undefined,
          undefined,
          body,
        )
        if (camHit !== null && camHit.timeOfImpact > 0) {
          const safeDist = Math.max(
            PLAYER_CAMERA_MIN_DISTANCE,
            camHit.timeOfImpact * 0.9,
          )
          pose = computeCameraPose(
            tuplePos,
            yawRef.current,
            pitchRef.current,
            'third',
            safeDist,
          )
        }
      }
    }

    camera.position.set(pose.position[0], pose.position[1], pose.position[2])
    lookTargetVecRef.current.set(pose.target[0], pose.target[1], pose.target[2])
    camera.lookAt(lookTargetVecRef.current)

    // Sync playerPosition and playerYaw to store on mount and throttled on movement.
    const activePlayerYaw = normalizeAngle(
      activeRiding
        ? valenbisiStateRef.current.heading
        : activeMode === 'first'
          ? yawRef.current
          : meshYawRef.current,
    )
    if (!hasSyncedInitialPosRef.current) {
      hasSyncedInitialPosRef.current = true
      lastSyncedPosRef.current = tuplePos
      lastSyncedYawRef.current = activePlayerYaw
      setPlayerPosition(tuplePos)
      setPlayerYaw(activePlayerYaw)
      syncTimerRef.current = 0
    } else {
      syncTimerRef.current += dt
      const posChanged = shouldSyncPlayerPosition(
        lastSyncedPosRef.current,
        tuplePos,
        syncTimerRef.current,
      )
      const yawChanged = shouldSyncPlayerYaw(
        lastSyncedYawRef.current,
        activePlayerYaw,
        syncTimerRef.current,
      )
      if (posChanged || yawChanged) {
        syncTimerRef.current = 0
        if (posChanged) {
          lastSyncedPosRef.current = tuplePos
          setPlayerPosition(tuplePos)
        }
        if (yawChanged) {
          lastSyncedYawRef.current = activePlayerYaw
          setPlayerYaw(activePlayerYaw)
        }
      }
    }
  })

  return (
    <RigidBody
      ref={rigidBodyRef}
      name="player-rigid-body"
      type="dynamic"
      colliders={false}
      position={initialPosition}
      lockRotations
      canSleep={false}
      linearDamping={0}
    >
      <CapsuleCollider
        args={[PLAYER_CAPSULE_HALF_HEIGHT, PLAYER_CAPSULE_RADIUS]}
        friction={0}
        restitution={0}
      />

      {/* Articulated stylized campus student avatar (hidden in 1st-person view) */}
      <group
        ref={characterMeshRef}
        name="player-mesh"
        position={[0, -CAPSULE_BOTTOM_OFFSET, 0]}
        visible={cameraMode === 'third'}
      >
        <StudentAvatar
          motionRef={avatarMotionRef}
          isRidingValenbisi={isRidingValenbisi}
        />
      </group>

      {/* Stylized red/silver Valenbisi bike (hidden in 1st-person or on foot) */}
      <group
        ref={bikeMeshRef}
        name="player-valenbisi-mesh"
        position={[0, -CAPSULE_BOTTOM_OFFSET, 0]}
        visible={cameraMode === 'third' && isRidingValenbisi}
      >
        <ValenbisiBikeModel
          frontWheelRef={frontWheelRef}
          rearWheelRef={rearWheelRef}
          steerAssemblyRef={steerAssemblyRef}
        />
      </group>
    </RigidBody>
  )
}
