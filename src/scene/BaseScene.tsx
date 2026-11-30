import { Suspense } from 'react'
import { OrbitControls } from '@react-three/drei'
import { RigidBody } from '@react-three/rapier'
import { CampusBase } from './CampusBase'
import { SolarLighting } from './SolarLighting'

/**
 * Main R3F + Rapier campus scene combining astronomical lighting and Burjassot OSM base.
 */
export function BaseScene() {
  return (
    <>
      <SolarLighting />

      <Suspense fallback={null}>
        <CampusBase />
      </Suspense>

      {/* Dynamic test box */}
      <RigidBody position={[0, 3, 0]} colliders="cuboid">
        <mesh castShadow>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color="#d97724" />
        </mesh>
      </RigidBody>

      <OrbitControls makeDefault />
    </>
  )
}
