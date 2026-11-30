import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { CapsuleCollider, RigidBody, useRapier, type RapierRigidBody } from '@react-three/rapier'
import * as THREE from 'three'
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
  type MovementInput,
} from './playerMovement'

export interface PlayerControllerProps {
  /** Initial spawn position [x, y, z] in meters. */
  initialPosition?: [number, number, number]
}

const DEFAULT_SPAWN_POSITION: [number, number, number] = [0, 2, 0]

const GROUND_PROBE_OFFSETS: ReadonlyArray<readonly [number, number]> = [
  [0, 0],
  [PLAYER_GROUND_PROBE_OFFSET, 0],
  [-PLAYER_GROUND_PROBE_OFFSET, 0],
  [0, PLAYER_GROUND_PROBE_OFFSET],
  [0, -PLAYER_GROUND_PROBE_OFFSET],
]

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

  const inputRef = useRef<MovementInput>(createEmptyMovementInput())
  const yawRef = useRef(0)
  const pitchRef = useRef(PLAYER_DEFAULT_PITCH)
  const meshYawRef = useRef(0)
  const jumpCooldownRef = useRef(0)
  const isDraggingRef = useRef(false)
  const lastPointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 })

  const hasSyncedInitialPosRef = useRef(false)
  const lastSyncedPosRef = useRef<[number, number, number]>([...initialPosition])
  const syncTimerRef = useRef(0)

  const cameraMode = useCampusStore((s) => s.cameraMode)
  const setPlayerPosition = useCampusStore((s) => s.setPlayerPosition)

  const { camera, gl } = useThree()
  const { rapier, world } = useRapier()

  // Reusable math objects to avoid per-frame allocations.
  const lookTargetVecRef = useRef(new THREE.Vector3())

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (isEditableElement(event.target)) return

      const action = mapKeyToAction(event.code)
      if (!action) return

      if (action === 'toggleCamera') {
        if (!event.repeat) {
          useCampusStore.getState().toggleCameraMode()
        }
        return
      }

      if (event.code === 'Space' || event.code.startsWith('Arrow')) {
        event.preventDefault()
      }

      inputRef.current[action] = true
    }

    const handleKeyUp = (event: KeyboardEvent) => {
      const action = mapKeyToAction(event.code)
      if (!action || action === 'toggleCamera') return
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
      lastPointerRef.current = { x: event.clientX, y: event.clientY }
    }

    const handlePointerMove = (event: PointerEvent) => {
      const isPointerLocked = document.pointerLockElement === domElement
      if (!isPointerLocked && !isDraggingRef.current) return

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
      isDraggingRef.current = false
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

    const pos = body.translation()
    const currentVel = body.linvel()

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
      // Curb / low-step assist: if an obstacle hits at ankle height while knee height is clear, lift gently.
      const speed = Math.hypot(targetHoriz.x, targetHoriz.z)
      const dirX = targetHoriz.x / speed
      const dirZ = targetHoriz.z / speed
      const footY = pos.y - PLAYER_CAPSULE_HALF_HEIGHT - PLAYER_CAPSULE_RADIUS

      const ankleRay = new rapier.Ray(
        { x: pos.x, y: footY + 0.1, z: pos.z },
        { x: dirX, y: 0, z: dirZ },
      )
      const ankleHit = world.castRay(
        ankleRay,
        PLAYER_CAPSULE_RADIUS + 0.22,
        true,
        undefined,
        undefined,
        undefined,
        body,
      )
      if (ankleHit !== null) {
        const kneeRay = new rapier.Ray(
          { x: pos.x, y: footY + 0.42, z: pos.z },
          { x: dirX, y: 0, z: dirZ },
        )
        const kneeHit = world.castRay(
          kneeRay,
          PLAYER_CAPSULE_RADIUS + 0.35,
          true,
          undefined,
          undefined,
          undefined,
          body,
        )
        if (kneeHit === null) {
          nextVy = Math.max(nextVy, 3.0)
        }
      }
    }

    body.setLinvel({ x: nextVx, y: nextVy, z: nextVz }, true)

    // Smoothly orient stylized character mesh toward movement direction (or camera yaw in place).
    const meshGroup = characterMeshRef.current
    if (meshGroup) {
      const targetMeshYaw = computeMeshYawFromVelocity(targetHoriz.x, targetHoriz.z)
      if (targetMeshYaw !== null) {
        meshYawRef.current = lerpAngle(
          meshYawRef.current,
          targetMeshYaw,
          1 - Math.exp(-14 * dt),
        )
      }
      meshGroup.rotation.y = meshYawRef.current
    }

    // Update camera rig for active perspective (3rd-person with wall pull-in or 1st-person).
    const activeMode = useCampusStore.getState().cameraMode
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

    // Sync playerPosition to store on mount and throttled on movement.
    if (!hasSyncedInitialPosRef.current) {
      hasSyncedInitialPosRef.current = true
      lastSyncedPosRef.current = tuplePos
      setPlayerPosition(tuplePos)
      syncTimerRef.current = 0
    } else {
      syncTimerRef.current += dt
      if (shouldSyncPlayerPosition(lastSyncedPosRef.current, tuplePos, syncTimerRef.current)) {
        lastSyncedPosRef.current = tuplePos
        syncTimerRef.current = 0
        setPlayerPosition(tuplePos)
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

      {/* Stylized campus explorer mesh (hidden in 1st-person view) */}
      <group ref={characterMeshRef} name="player-mesh" visible={cameraMode === 'third'}>
        {/* Torso */}
        <mesh position={[0, -0.05, 0]} castShadow>
          <capsuleGeometry args={[0.25, 0.45, 8, 16]} />
          <meshStandardMaterial color="#1d4ed8" roughness={0.65} />
        </mesh>

        {/* Legs / lower base */}
        <mesh position={[0, -0.52, 0]} castShadow>
          <cylinderGeometry args={[0.2, 0.18, 0.5, 12]} />
          <meshStandardMaterial color="#1e293b" roughness={0.8} />
        </mesh>

        {/* Head */}
        <mesh position={[0, 0.56, 0]} castShadow>
          <sphereGeometry args={[0.21, 16, 16]} />
          <meshStandardMaterial color="#f1c27d" roughness={0.6} />
        </mesh>

        {/* Forward visor (-Z indicates character facing direction) */}
        <mesh position={[0, 0.58, -0.17]} castShadow>
          <boxGeometry args={[0.24, 0.08, 0.08]} />
          <meshStandardMaterial color="#0f172a" roughness={0.3} />
        </mesh>

        {/* Backpack (+Z) */}
        <mesh position={[0, 0.02, 0.24]} castShadow>
          <boxGeometry args={[0.3, 0.38, 0.16]} />
          <meshStandardMaterial color="#d97706" roughness={0.7} />
        </mesh>
      </group>
    </RigidBody>
  )
}
