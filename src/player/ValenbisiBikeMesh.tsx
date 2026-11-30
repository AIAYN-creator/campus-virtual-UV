import type { RefObject } from 'react'
import * as THREE from 'three'
import { VALENBISI_WHEEL_RADIUS } from './valenbisiPhysics'

export interface ValenbisiBikeModelProps {
  /** Whether to render the stylized campus rider on the saddle. */
  showRider?: boolean
  /** Optional ref for the front wheel spin group (rotation.x). */
  frontWheelRef?: RefObject<THREE.Group | null>
  /** Optional ref for the rear wheel spin group (rotation.x). */
  rearWheelRef?: RefObject<THREE.Group | null>
  /** Optional ref for the steering fork/handlebar/front-wheel group (rotation.y). */
  steerAssemblyRef?: RefObject<THREE.Group | null>
}

function BikeWheel() {
  const rimRadius = VALENBISI_WHEEL_RADIUS - 0.035

  return (
    <group>
      {/* Rubber tire */}
      <mesh rotation={[0, Math.PI / 2, 0]} castShadow>
        <torusGeometry args={[VALENBISI_WHEEL_RADIUS - 0.03, 0.038, 10, 24]} />
        <meshStandardMaterial color="#1e293b" roughness={0.85} />
      </mesh>
      {/* Silver rim */}
      <mesh rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[rimRadius - 0.025, 0.014, 8, 24]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.3} metalness={0.8} />
      </mesh>
      {/* Hub */}
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.04, 0.04, 0.09, 10]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.35} metalness={0.8} />
      </mesh>
      {/* Cross spokes (make wheel rotation visibly readable) */}
      <mesh>
        <boxGeometry args={[0.015, rimRadius * 1.85, 0.018]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.4} metalness={0.7} />
      </mesh>
      <mesh>
        <boxGeometry args={[0.015, 0.018, rimRadius * 1.85]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.4} metalness={0.7} />
      </mesh>
    </group>
  )
}

/**
 * Stylized red/silver Valenbisi rental bicycle with optional campus rider.
 * Local origin sits at ground contact (y = 0) and faces -Z.
 */
export function ValenbisiBikeModel({
  showRider = false,
  frontWheelRef,
  rearWheelRef,
  steerAssemblyRef,
}: ValenbisiBikeModelProps) {
  const wheelY = VALENBISI_WHEEL_RADIUS

  return (
    <group name={showRider ? 'valenbisi-bike-with-rider' : 'valenbisi-bike-parked'}>
      {/* Rear wheel */}
      <group ref={rearWheelRef} position={[0, wheelY, 0.56]}>
        <BikeWheel />
      </group>

      {/* Rear fender (red) */}
      <mesh position={[0, 0.56, 0.64]} rotation={[-0.65, 0, 0]} castShadow>
        <boxGeometry args={[0.1, 0.03, 0.42]} />
        <meshStandardMaterial color="#dc2626" roughness={0.45} metalness={0.2} />
      </mesh>

      {/* Rear stays & chain guard (red) */}
      <mesh position={[0.05, 0.44, 0.36]} rotation={[0.45, 0, 0]} castShadow>
        <cylinderGeometry args={[0.022, 0.022, 0.48, 8]} />
        <meshStandardMaterial color="#dc2626" roughness={0.45} metalness={0.2} />
      </mesh>
      <mesh position={[-0.05, 0.44, 0.36]} rotation={[0.45, 0, 0]} castShadow>
        <cylinderGeometry args={[0.022, 0.022, 0.48, 8]} />
        <meshStandardMaterial color="#dc2626" roughness={0.45} metalness={0.2} />
      </mesh>
      <mesh position={[0, 0.33, 0.32]} castShadow>
        <boxGeometry args={[0.11, 0.08, 0.48]} />
        <meshStandardMaterial color="#b91c1c" roughness={0.5} metalness={0.25} />
      </mesh>

      {/* Main step-through down tube (iconic red Valenbisi frame) */}
      <mesh position={[0, 0.54, -0.06]} rotation={[0.92, 0, 0]} castShadow>
        <cylinderGeometry args={[0.042, 0.042, 0.74, 10]} />
        <meshStandardMaterial color="#dc2626" roughness={0.42} metalness={0.25} />
      </mesh>

      {/* Seat tube (red) */}
      <mesh position={[0, 0.58, 0.19]} rotation={[-0.22, 0, 0]} castShadow>
        <cylinderGeometry args={[0.036, 0.036, 0.56, 10]} />
        <meshStandardMaterial color="#dc2626" roughness={0.42} metalness={0.25} />
      </mesh>

      {/* Silver seatpost */}
      <mesh position={[0, 0.87, 0.25]} rotation={[-0.22, 0, 0]} castShadow>
        <cylinderGeometry args={[0.022, 0.022, 0.2, 8]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.3} metalness={0.75} />
      </mesh>

      {/* Saddle */}
      <mesh position={[0, 0.96, 0.27]} castShadow>
        <boxGeometry args={[0.17, 0.06, 0.26]} />
        <meshStandardMaterial color="#0f172a" roughness={0.75} />
      </mesh>

      {/* Head tube (red) */}
      <mesh position={[0, 0.74, -0.37]} rotation={[0.25, 0, 0]} castShadow>
        <cylinderGeometry args={[0.04, 0.04, 0.26, 10]} />
        <meshStandardMaterial color="#dc2626" roughness={0.42} metalness={0.25} />
      </mesh>

      {/* Rear taillight */}
      <mesh position={[0, 0.58, 0.82]}>
        <boxGeometry args={[0.07, 0.05, 0.04]} />
        <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={0.6} />
      </mesh>

      {/* Steerable front fork + wheel + handlebar + basket */}
      <group ref={steerAssemblyRef} position={[0, 0, -0.44]}>
        {/* Front wheel (relative to steer pivot at z = -0.44 -> -0.12 local) */}
        <group ref={frontWheelRef} position={[0, wheelY, -0.12]}>
          <BikeWheel />
        </group>

        {/* Front fork (silver) */}
        <mesh position={[0.055, 0.52, -0.04]} rotation={[0.26, 0, 0]} castShadow>
          <cylinderGeometry args={[0.02, 0.02, 0.44, 8]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.3} metalness={0.78} />
        </mesh>
        <mesh position={[-0.055, 0.52, -0.04]} rotation={[0.26, 0, 0]} castShadow>
          <cylinderGeometry args={[0.02, 0.02, 0.44, 8]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.3} metalness={0.78} />
        </mesh>

        {/* Front fender (red) */}
        <mesh position={[0, 0.58, -0.16]} rotation={[0.5, 0, 0]} castShadow>
          <boxGeometry args={[0.1, 0.03, 0.34]} />
          <meshStandardMaterial color="#dc2626" roughness={0.45} metalness={0.2} />
        </mesh>

        {/* Handlebar stem & swept bar (silver) */}
        <mesh position={[0, 0.93, 0.05]} rotation={[0.25, 0, 0]} castShadow>
          <cylinderGeometry args={[0.022, 0.022, 0.24, 8]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.3} metalness={0.78} />
        </mesh>
        <mesh position={[0, 1.03, 0.03]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.018, 0.018, 0.56, 8]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.3} metalness={0.78} />
        </mesh>
        {/* Grips */}
        <mesh position={[0.25, 1.03, 0.03]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.024, 0.024, 0.12, 8]} />
          <meshStandardMaterial color="#1e293b" roughness={0.8} />
        </mesh>
        <mesh position={[-0.25, 1.03, 0.03]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.024, 0.024, 0.12, 8]} />
          <meshStandardMaterial color="#1e293b" roughness={0.8} />
        </mesh>

        {/* Iconic front basket */}
        <mesh position={[0, 0.87, -0.16]} castShadow>
          <boxGeometry args={[0.32, 0.2, 0.24]} />
          <meshStandardMaterial color="#334155" roughness={0.55} metalness={0.4} />
        </mesh>
        {/* Front headlight */}
        <mesh position={[0, 0.78, -0.29]}>
          <cylinderGeometry args={[0.035, 0.035, 0.05, 10]} />
          <meshStandardMaterial color="#fef3c7" emissive="#fde68a" emissiveIntensity={0.8} />
        </mesh>
      </group>

      {/* Stylized campus explorer rider */}
      {showRider && (
        <group name="valenbisi-rider" position={[0, 0.96, 0.24]}>
          {/* Legs straddling saddle toward pedals */}
          <mesh position={[0.14, -0.24, -0.1]} rotation={[-0.35, 0, 0]} castShadow>
            <capsuleGeometry args={[0.08, 0.34, 6, 10]} />
            <meshStandardMaterial color="#1e293b" roughness={0.8} />
          </mesh>
          <mesh position={[-0.14, -0.24, -0.1]} rotation={[-0.35, 0, 0]} castShadow>
            <capsuleGeometry args={[0.08, 0.34, 6, 10]} />
            <meshStandardMaterial color="#1e293b" roughness={0.8} />
          </mesh>

          {/* Torso leaning forward toward handlebars */}
          <group rotation={[0.28, 0, 0]}>
            <mesh position={[0, 0.27, 0]} castShadow>
              <capsuleGeometry args={[0.2, 0.36, 8, 14]} />
              <meshStandardMaterial color="#1d4ed8" roughness={0.65} />
            </mesh>

            {/* Backpack */}
            <mesh position={[0, 0.3, 0.21]} castShadow>
              <boxGeometry args={[0.26, 0.34, 0.14]} />
              <meshStandardMaterial color="#d97706" roughness={0.7} />
            </mesh>

            {/* Arms reaching to grips */}
            <mesh position={[0.21, 0.24, -0.26]} rotation={[1.05, 0, -0.12]} castShadow>
              <capsuleGeometry args={[0.06, 0.38, 6, 10]} />
              <meshStandardMaterial color="#1d4ed8" roughness={0.65} />
            </mesh>
            <mesh position={[-0.21, 0.24, -0.26]} rotation={[1.05, 0, 0.12]} castShadow>
              <capsuleGeometry args={[0.06, 0.38, 6, 10]} />
              <meshStandardMaterial color="#1d4ed8" roughness={0.65} />
            </mesh>

            {/* Head & forward visor */}
            <mesh position={[0, 0.68, -0.02]} castShadow>
              <sphereGeometry args={[0.18, 14, 14]} />
              <meshStandardMaterial color="#f1c27d" roughness={0.6} />
            </mesh>
            <mesh position={[0, 0.7, -0.17]} castShadow>
              <boxGeometry args={[0.21, 0.07, 0.07]} />
              <meshStandardMaterial color="#0f172a" roughness={0.3} />
            </mesh>
          </group>
        </group>
      )}
    </group>
  )
}
