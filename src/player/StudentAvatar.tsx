import { useRef, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { PLAYER_SPRINT_SPEED, PLAYER_WALK_SPEED } from './playerMovement'
import { VALENBISI_WHEEL_RADIUS } from './valenbisiPhysics'

export interface StudentAvatarMotionState {
  speed: number
  isGrounded: boolean
  isSprinting: boolean
  isRidingValenbisi: boolean
}

export interface StudentAvatarProps {
  /** Horizontal speed in m/s. */
  speed?: number
  /** Whether the character is touching the ground. */
  isGrounded?: boolean
  /** Whether sprint is active. */
  isSprinting?: boolean
  /** Whether the student is currently seated on a Valenbisi bike. */
  isRidingValenbisi?: boolean
  /** Optional mutable ref read per-frame to avoid 60fps React re-renders. */
  motionRef?: RefObject<StudentAvatarMotionState | null>
  /** Visibility toggle (hidden in first-person view). */
  visible?: boolean
}

interface SmoothedAvatarState {
  phase: number
  pedalPhase: number
  pelvisY: number
  pelvisZ: number
  torsoPitch: number
  torsoRoll: number
  headPitch: number
  leftHipX: number
  rightHipX: number
  leftKneeX: number
  rightKneeX: number
  leftShoulderX: number
  rightShoulderX: number
  leftShoulderZ: number
  rightShoulderZ: number
  leftElbowX: number
  rightElbowX: number
}

const STANDING_PELVIS_Y = 0.78
const CYCLING_PELVIS_Y = 0.94
const CYCLING_PELVIS_Z = 0.24

function damp(current: number, target: number, lambda: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-lambda * dt))
}

/**
 * Articulated stylized Burjassot campus student avatar (origin at ground y = 0, facing -Z).
 * Procedurally animates idle breathing, walk/run limb swing, airborne jump pose,
 * and seated Valenbisi cycling pose from locomotion state.
 */
export function StudentAvatar({
  speed = 0,
  isGrounded = true,
  isSprinting = false,
  isRidingValenbisi = false,
  motionRef,
  visible = true,
}: StudentAvatarProps) {
  const pelvisRef = useRef<THREE.Group | null>(null)
  const torsoRef = useRef<THREE.Group | null>(null)
  const headRef = useRef<THREE.Group | null>(null)

  const leftLegHipRef = useRef<THREE.Group | null>(null)
  const leftLegKneeRef = useRef<THREE.Group | null>(null)
  const rightLegHipRef = useRef<THREE.Group | null>(null)
  const rightLegKneeRef = useRef<THREE.Group | null>(null)

  const leftArmShoulderRef = useRef<THREE.Group | null>(null)
  const leftArmElbowRef = useRef<THREE.Group | null>(null)
  const rightArmShoulderRef = useRef<THREE.Group | null>(null)
  const rightArmElbowRef = useRef<THREE.Group | null>(null)

  const animRef = useRef<SmoothedAvatarState>({
    phase: 0,
    pedalPhase: 0,
    pelvisY: STANDING_PELVIS_Y,
    pelvisZ: 0,
    torsoPitch: 0,
    torsoRoll: 0,
    headPitch: 0,
    leftHipX: 0,
    rightHipX: 0,
    leftKneeX: 0,
    rightKneeX: 0,
    leftShoulderX: 0,
    rightShoulderX: 0,
    leftShoulderZ: 0.08,
    rightShoulderZ: -0.08,
    leftElbowX: 0.14,
    rightElbowX: 0.14,
  })

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05)
    const motion = motionRef?.current
    const activeSpeed = Math.max(0, motion ? motion.speed : speed)
    const activeGrounded = motion ? motion.isGrounded : isGrounded
    const activeSprinting = motion ? motion.isSprinting : isSprinting
    const activeRiding = motion ? motion.isRidingValenbisi : isRidingValenbisi

    const a = animRef.current
    const t = state.clock.elapsedTime

    let targetPelvisY = STANDING_PELVIS_Y
    let targetPelvisZ = 0
    let targetTorsoPitch = 0
    let targetTorsoRoll = 0
    let targetHeadPitch = 0
    let targetLeftHipX = 0
    let targetRightHipX = 0
    let targetLeftKneeX = 0
    let targetRightKneeX = 0
    let targetLeftShoulderX = 0
    let targetRightShoulderX = 0
    let targetLeftShoulderZ = 0.08
    let targetRightShoulderZ = -0.08
    let targetLeftElbowX = 0.14
    let targetRightElbowX = 0.14

    if (activeRiding) {
      // Seated cycling pose aligned to ValenbisiBikeModel saddle & handlebars
      const cadence = (activeSpeed / Math.max(0.2, VALENBISI_WHEEL_RADIUS)) * 0.45
      a.pedalPhase += cadence * dt

      const pedalSinL = Math.sin(a.pedalPhase)
      const pedalSinR = Math.sin(a.pedalPhase + Math.PI)

      targetPelvisY = CYCLING_PELVIS_Y + Math.abs(pedalSinL) * 0.015
      targetPelvisZ = CYCLING_PELVIS_Z
      targetTorsoPitch = -0.34 - Math.min(0.1, activeSpeed * 0.008)
      targetTorsoRoll = pedalSinL * 0.03
      targetHeadPitch = 0.28 // Counter-pitch head so eyes look forward

      targetLeftHipX = 0.72 + pedalSinL * 0.34
      targetRightHipX = 0.72 + pedalSinR * 0.34
      targetLeftKneeX = -0.95 - pedalSinL * 0.38
      targetRightKneeX = -0.95 - pedalSinR * 0.38

      // Hands reaching forward to handlebar grips
      targetLeftShoulderX = 1.15
      targetRightShoulderX = 1.15
      targetLeftShoulderZ = 0.09
      targetRightShoulderZ = -0.09
      targetLeftElbowX = 0.24
      targetRightElbowX = 0.24
    } else if (!activeGrounded) {
      // Airborne jump / fall pose
      targetPelvisY = STANDING_PELVIS_Y + 0.04
      targetTorsoPitch = -0.08
      targetHeadPitch = 0.04

      targetLeftHipX = 0.48
      targetRightHipX = -0.18
      targetLeftKneeX = -0.78
      targetRightKneeX = -0.35

      targetLeftShoulderX = -0.32
      targetRightShoulderX = 0.42
      targetLeftShoulderZ = 0.34
      targetRightShoulderZ = -0.34
      targetLeftElbowX = 0.55
      targetRightElbowX = 0.45
    } else if (activeSpeed > 0.18) {
      // Walk / run procedural gait
      const normSpeed = Math.min(
        1.4,
        activeSpeed / (activeSprinting ? PLAYER_SPRINT_SPEED : PLAYER_WALK_SPEED),
      )
      const strideFreq = activeSprinting ? 12.5 : 8.5
      a.phase += strideFreq * Math.max(0.45, normSpeed) * dt

      const s = Math.sin(a.phase)
      const c = Math.cos(a.phase)
      const legAmp = (activeSprinting ? 0.78 : 0.52) * Math.min(1.15, normSpeed)
      const armAmp = (activeSprinting ? 0.85 : 0.5) * Math.min(1.15, normSpeed)
      const bobAmp = activeSprinting ? 0.055 : 0.03

      targetPelvisY = STANDING_PELVIS_Y + Math.abs(c) * bobAmp
      targetTorsoPitch = activeSprinting ? -0.18 : -0.06 * normSpeed
      targetTorsoRoll = s * (activeSprinting ? 0.045 : 0.025)
      targetHeadPitch = -targetTorsoPitch * 0.6

      targetLeftHipX = s * legAmp
      targetRightHipX = -s * legAmp
      // Knee bends smoothly during swing/recovery phase
      targetLeftKneeX = -Math.max(0.06, -c * 0.62 + 0.22) * (activeSprinting ? 1.25 : 0.9)
      targetRightKneeX = -Math.max(0.06, c * 0.62 + 0.22) * (activeSprinting ? 1.25 : 0.9)

      targetLeftShoulderX = -s * armAmp
      targetRightShoulderX = s * armAmp
      targetLeftShoulderZ = 0.1
      targetRightShoulderZ = -0.1
      targetLeftElbowX = (activeSprinting ? 0.85 : 0.35) + Math.max(0, -s) * 0.25
      targetRightElbowX = (activeSprinting ? 0.85 : 0.35) + Math.max(0, s) * 0.25
    } else {
      // Subtle idle breathing
      const breathe = Math.sin(t * 2.1)
      targetPelvisY = STANDING_PELVIS_Y + breathe * 0.008
      targetTorsoPitch = -0.02 + breathe * 0.015
      targetLeftKneeX = -0.04
      targetRightKneeX = -0.04
      targetLeftShoulderX = breathe * 0.02
      targetRightShoulderX = -breathe * 0.02
      targetLeftShoulderZ = 0.08 + breathe * 0.01
      targetRightShoulderZ = -0.08 - breathe * 0.01
      targetLeftElbowX = 0.16
      targetRightElbowX = 0.16
    }

    const blendRate = activeRiding ? 16 : 14
    a.pelvisY = damp(a.pelvisY, targetPelvisY, blendRate, dt)
    a.pelvisZ = damp(a.pelvisZ, targetPelvisZ, blendRate, dt)
    a.torsoPitch = damp(a.torsoPitch, targetTorsoPitch, blendRate, dt)
    a.torsoRoll = damp(a.torsoRoll, targetTorsoRoll, blendRate, dt)
    a.headPitch = damp(a.headPitch, targetHeadPitch, blendRate, dt)
    a.leftHipX = damp(a.leftHipX, targetLeftHipX, blendRate, dt)
    a.rightHipX = damp(a.rightHipX, targetRightHipX, blendRate, dt)
    a.leftKneeX = damp(a.leftKneeX, targetLeftKneeX, blendRate, dt)
    a.rightKneeX = damp(a.rightKneeX, targetRightKneeX, blendRate, dt)
    a.leftShoulderX = damp(a.leftShoulderX, targetLeftShoulderX, blendRate, dt)
    a.rightShoulderX = damp(a.rightShoulderX, targetRightShoulderX, blendRate, dt)
    a.leftShoulderZ = damp(a.leftShoulderZ, targetLeftShoulderZ, blendRate, dt)
    a.rightShoulderZ = damp(a.rightShoulderZ, targetRightShoulderZ, blendRate, dt)
    a.leftElbowX = damp(a.leftElbowX, targetLeftElbowX, blendRate, dt)
    a.rightElbowX = damp(a.rightElbowX, targetRightElbowX, blendRate, dt)

    if (pelvisRef.current) {
      pelvisRef.current.position.set(0, a.pelvisY, a.pelvisZ)
    }
    if (torsoRef.current) {
      torsoRef.current.rotation.set(a.torsoPitch, 0, a.torsoRoll)
    }
    if (headRef.current) {
      headRef.current.rotation.set(a.headPitch, 0, 0)
    }
    if (leftLegHipRef.current) {
      leftLegHipRef.current.rotation.x = a.leftHipX
    }
    if (rightLegHipRef.current) {
      rightLegHipRef.current.rotation.x = a.rightHipX
    }
    if (leftLegKneeRef.current) {
      leftLegKneeRef.current.rotation.x = a.leftKneeX
    }
    if (rightLegKneeRef.current) {
      rightLegKneeRef.current.rotation.x = a.rightKneeX
    }
    if (leftArmShoulderRef.current) {
      leftArmShoulderRef.current.rotation.set(a.leftShoulderX, 0, a.leftShoulderZ)
    }
    if (rightArmShoulderRef.current) {
      rightArmShoulderRef.current.rotation.set(a.rightShoulderX, 0, a.rightShoulderZ)
    }
    if (leftArmElbowRef.current) {
      leftArmElbowRef.current.rotation.x = a.leftElbowX
    }
    if (rightArmElbowRef.current) {
      rightArmElbowRef.current.rotation.x = a.rightElbowX
    }
  })

  return (
    <group name="student-avatar" visible={visible}>
      <group ref={pelvisRef} position={[0, STANDING_PELVIS_Y, 0]}>
        {/* Pelvis / hips */}
        <mesh position={[0, 0.02, 0]} castShadow>
          <boxGeometry args={[0.32, 0.13, 0.2]} />
          <meshStandardMaterial color="#1e293b" roughness={0.82} />
        </mesh>

        {/* Left leg + shoe */}
        <group ref={leftLegHipRef} position={[-0.1, -0.02, 0]}>
          <mesh position={[0, -0.19, 0]} castShadow>
            <capsuleGeometry args={[0.072, 0.24, 6, 12]} />
            <meshStandardMaterial color="#1e293b" roughness={0.82} />
          </mesh>
          <group ref={leftLegKneeRef} position={[0, -0.37, 0]}>
            <mesh position={[0, -0.17, 0]} castShadow>
              <capsuleGeometry args={[0.058, 0.22, 6, 12]} />
              <meshStandardMaterial color="#334155" roughness={0.82} />
            </mesh>
            {/* Shoe */}
            <group position={[0, -0.34, -0.03]}>
              <mesh castShadow>
                <boxGeometry args={[0.115, 0.08, 0.22]} />
                <meshStandardMaterial color="#f8fafc" roughness={0.55} />
              </mesh>
              <mesh position={[0, -0.035, 0]}>
                <boxGeometry args={[0.122, 0.025, 0.23]} />
                <meshStandardMaterial color="#0f172a" roughness={0.9} />
              </mesh>
            </group>
          </group>
        </group>

        {/* Right leg + shoe */}
        <group ref={rightLegHipRef} position={[0.1, -0.02, 0]}>
          <mesh position={[0, -0.19, 0]} castShadow>
            <capsuleGeometry args={[0.072, 0.24, 6, 12]} />
            <meshStandardMaterial color="#1e293b" roughness={0.82} />
          </mesh>
          <group ref={rightLegKneeRef} position={[0, -0.37, 0]}>
            <mesh position={[0, -0.17, 0]} castShadow>
              <capsuleGeometry args={[0.058, 0.22, 6, 12]} />
              <meshStandardMaterial color="#334155" roughness={0.82} />
            </mesh>
            {/* Shoe */}
            <group position={[0, -0.34, -0.03]}>
              <mesh castShadow>
                <boxGeometry args={[0.115, 0.08, 0.22]} />
                <meshStandardMaterial color="#f8fafc" roughness={0.55} />
              </mesh>
              <mesh position={[0, -0.035, 0]}>
                <boxGeometry args={[0.122, 0.025, 0.23]} />
                <meshStandardMaterial color="#0f172a" roughness={0.9} />
              </mesh>
            </group>
          </group>
        </group>

        {/* Upper body: torso hoodie + backpack + arms + head */}
        <group ref={torsoRef} position={[0, 0.08, 0]}>
          {/* Torso hoodie */}
          <mesh position={[0, 0.24, 0]} castShadow>
            <capsuleGeometry args={[0.2, 0.3, 8, 16]} />
            <meshStandardMaterial color="#1d4ed8" roughness={0.68} />
          </mesh>
          {/* Hoodie hem */}
          <mesh position={[0, 0.05, 0]} castShadow>
            <cylinderGeometry args={[0.205, 0.195, 0.08, 16]} />
            <meshStandardMaterial color="#1e40af" roughness={0.7} />
          </mesh>
          {/* Hoodie kangaroo pocket */}
          <mesh position={[0, 0.15, -0.17]} castShadow>
            <boxGeometry args={[0.22, 0.12, 0.06]} />
            <meshStandardMaterial color="#2563eb" roughness={0.65} />
          </mesh>
          {/* Hoodie collar / folded hood at back */}
          <mesh position={[0, 0.45, 0.07]} rotation={[0.35, 0, 0]} castShadow>
            <torusGeometry args={[0.12, 0.05, 8, 16]} />
            <meshStandardMaterial color="#1e40af" roughness={0.72} />
          </mesh>

          {/* Backpack (+Z) */}
          <group position={[0, 0.25, 0.22]}>
            <mesh castShadow>
              <boxGeometry args={[0.28, 0.34, 0.14]} />
              <meshStandardMaterial color="#d97706" roughness={0.7} />
            </mesh>
            <mesh position={[0, -0.05, 0.075]} castShadow>
              <boxGeometry args={[0.22, 0.18, 0.04]} />
              <meshStandardMaterial color="#b45309" roughness={0.72} />
            </mesh>
            <mesh position={[0, 0.18, 0]}>
              <boxGeometry args={[0.1, 0.04, 0.04]} />
              <meshStandardMaterial color="#0f172a" roughness={0.8} />
            </mesh>
          </group>

          {/* Left upper + lower arm */}
          <group ref={leftArmShoulderRef} position={[-0.25, 0.41, 0]}>
            <mesh position={[0, -0.13, 0]} castShadow>
              <capsuleGeometry args={[0.056, 0.16, 6, 10]} />
              <meshStandardMaterial color="#1d4ed8" roughness={0.68} />
            </mesh>
            <group ref={leftArmElbowRef} position={[0, -0.25, 0]}>
              <mesh position={[0, -0.12, 0]} castShadow>
                <capsuleGeometry args={[0.048, 0.15, 6, 10]} />
                <meshStandardMaterial color="#2563eb" roughness={0.68} />
              </mesh>
              <mesh position={[0, -0.24, 0]} castShadow>
                <sphereGeometry args={[0.05, 10, 10]} />
                <meshStandardMaterial color="#f1c27d" roughness={0.6} />
              </mesh>
            </group>
          </group>

          {/* Right upper + lower arm */}
          <group ref={rightArmShoulderRef} position={[0.25, 0.41, 0]}>
            <mesh position={[0, -0.13, 0]} castShadow>
              <capsuleGeometry args={[0.056, 0.16, 6, 10]} />
              <meshStandardMaterial color="#1d4ed8" roughness={0.68} />
            </mesh>
            <group ref={rightArmElbowRef} position={[0, -0.25, 0]}>
              <mesh position={[0, -0.12, 0]} castShadow>
                <capsuleGeometry args={[0.048, 0.15, 6, 10]} />
                <meshStandardMaterial color="#2563eb" roughness={0.68} />
              </mesh>
              <mesh position={[0, -0.24, 0]} castShadow>
                <sphereGeometry args={[0.05, 10, 10]} />
                <meshStandardMaterial color="#f1c27d" roughness={0.6} />
              </mesh>
            </group>
          </group>

          {/* Neck, head, hair & cap */}
          <group ref={headRef} position={[0, 0.52, 0]}>
            {/* Neck */}
            <mesh position={[0, -0.02, 0]} castShadow>
              <cylinderGeometry args={[0.065, 0.075, 0.08, 10]} />
              <meshStandardMaterial color="#e5b16a" roughness={0.65} />
            </mesh>
            {/* Head */}
            <mesh position={[0, 0.14, 0]} castShadow>
              <sphereGeometry args={[0.175, 16, 16]} />
              <meshStandardMaterial color="#f1c27d" roughness={0.6} />
            </mesh>
            {/* Stylized eyes (-Z front) */}
            <mesh position={[-0.058, 0.145, -0.156]}>
              <sphereGeometry args={[0.018, 8, 8]} />
              <meshStandardMaterial color="#0f172a" roughness={0.35} />
            </mesh>
            <mesh position={[0.058, 0.145, -0.156]}>
              <sphereGeometry args={[0.018, 8, 8]} />
              <meshStandardMaterial color="#0f172a" roughness={0.35} />
            </mesh>
            {/* Back hair */}
            <mesh position={[0, 0.15, 0.05]} castShadow>
              <sphereGeometry args={[0.17, 14, 14]} />
              <meshStandardMaterial color="#292524" roughness={0.85} />
            </mesh>
            {/* Campus cap crown */}
            <mesh position={[0, 0.22, 0.01]} castShadow>
              <sphereGeometry args={[0.182, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
              <meshStandardMaterial color="#0f172a" roughness={0.6} />
            </mesh>
            {/* Cap brim (-Z forward) */}
            <mesh position={[0, 0.21, -0.16]} rotation={[0.12, 0, 0]} castShadow>
              <boxGeometry args={[0.24, 0.025, 0.15]} />
              <meshStandardMaterial color="#1d4ed8" roughness={0.55} />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  )
}
