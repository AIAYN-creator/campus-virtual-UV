import { OrbitControls } from '@react-three/drei'
import { RigidBody } from '@react-three/rapier'

/**
 * Minimal R3F + Rapier base scene used to verify rendering and physics wiring.
 */
export function BaseScene() {
  return (
    <>
      <color attach="background" args={['#b8d8f8']} />
      <ambientLight intensity={0.6} />
      <directionalLight position={[12, 18, 10]} intensity={1.4} castShadow />

      {/* Ground plane */}
      <RigidBody type="fixed" colliders="cuboid">
        <mesh position={[0, -0.5, 0]} receiveShadow>
          <boxGeometry args={[40, 1, 40]} />
          <meshStandardMaterial color="#6b8e6b" />
        </mesh>
      </RigidBody>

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
