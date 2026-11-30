import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { getCampusBuildingById } from '../data/campusBuildings'
import { useCampusStore } from '../state/useCampusStore'
import { dispatchUvInteraction } from '../ui/InteractionToast'
import { getHeroBuildingSpec } from './HeroBuildings'
import {
  computeBeaconRingRadius,
  computeWayfindingPath,
  hasArrivedAtDestination,
  WAYFINDING_CHEVRON_COUNT,
} from './wayfindingMath'

const CHEVRON_INDICES = Array.from({ length: WAYFINDING_CHEVRON_COUNT }, (_, idx) => idx)

/**
 * Renders an active 3D wayfinding guide when `selectedDestinationId` is set:
 * - A glowing ground ribbon + animated directional chevrons from the player toward the destination
 * - A gently pulsing vertical beacon pillar and ground ring at the destination
 * - Automatically clears `selectedDestinationId` and shows an arrival toast within ~12 m
 */
export function WayfindingGuide() {
  const selectedDestinationId = useCampusStore((s) => s.selectedDestinationId)

  const destination = useMemo(
    () => (selectedDestinationId ? getCampusBuildingById(selectedDestinationId) : undefined),
    [selectedDestinationId],
  )
  const spec = useMemo(
    () => (destination ? getHeroBuildingSpec(destination.id) : undefined),
    [destination],
  )

  const guideLineRef = useRef<THREE.Mesh | null>(null)
  const chevronRefs = useRef<Array<THREE.Group | null>>([])
  const chevronMatsRef = useRef<Array<THREE.MeshBasicMaterial | null>>([])
  const beaconPillarMatRef = useRef<THREE.MeshBasicMaterial | null>(null)
  const beaconCoreMatRef = useRef<THREE.MeshBasicMaterial | null>(null)
  const beaconRingRef = useRef<THREE.Mesh | null>(null)
  const beaconRingMatRef = useRef<THREE.MeshBasicMaterial | null>(null)

  const chevronGeometry = useMemo(() => {
    const shape = new THREE.Shape()
    // 2D shape in XY (extruded/rotated flat onto XZ so tip points along +Z)
    shape.moveTo(0, 0.72)
    shape.lineTo(0.75, -0.35)
    shape.lineTo(0.45, -0.52)
    shape.lineTo(0, 0.14)
    shape.lineTo(-0.45, -0.52)
    shape.lineTo(-0.75, -0.35)
    shape.closePath()
    const geom = new THREE.ShapeGeometry(shape)
    // Rotate +90 deg around X so 2D +Y tip maps to +Z (matching computeWayfindingPath yaw)
    geom.rotateX(Math.PI / 2)
    return geom
  }, [])

  useEffect(() => {
    return () => {
      chevronGeometry.dispose()
    }
  }, [chevronGeometry])

  useFrame((state) => {
    if (!destination) return

    const store = useCampusStore.getState()
    if (
      !store.isMapOpen &&
      hasArrivedAtDestination(store.playerPosition, destination.anchor, spec?.colliderSize)
    ) {
      store.setSelectedDestinationId(null)
      dispatchUvInteraction({
        kind: 'wayfinding-arrival',
        sourceId: destination.id,
        shortName: `Has llegado · ${destination.shortName}`,
        name: destination.name,
        description: 'Has alcanzado tu destino en el campus.',
        lore: destination.lore,
      })
      return
    }

    const t = state.clock.elapsedTime
    const path = computeWayfindingPath(
      store.playerPosition,
      destination.anchor,
      t,
      spec?.colliderSize,
      CHEVRON_INDICES.length,
    )

    const lineMesh = guideLineRef.current
    if (lineMesh) {
      if (path.lineLength > 0.25) {
        lineMesh.visible = true
        lineMesh.position.set(path.lineMidpoint[0], path.lineMidpoint[1], path.lineMidpoint[2])
        lineMesh.rotation.set(0, path.yaw, 0)
        lineMesh.scale.set(1, 1, path.lineLength)
      } else {
        lineMesh.visible = false
      }
    }

    for (let i = 0; i < CHEVRON_INDICES.length; i += 1) {
      const group = chevronRefs.current[i]
      const mat = chevronMatsRef.current[i]
      const pose = path.chevrons[i]
      if (!group || !pose) continue

      group.visible = pose.visible
      if (pose.visible) {
        group.position.set(pose.x, pose.y, pose.z)
        group.rotation.set(0, pose.yaw, 0)
        if (mat) {
          mat.opacity = 0.85 * pose.opacity
        }
      }
    }

    const pulse = 0.5 + 0.5 * Math.sin(t * 2.6)
    if (beaconPillarMatRef.current) {
      beaconPillarMatRef.current.opacity = 0.14 + pulse * 0.14
    }
    if (beaconCoreMatRef.current) {
      beaconCoreMatRef.current.opacity = 0.32 + pulse * 0.22
    }
    if (beaconRingRef.current) {
      const ringScale = 0.96 + pulse * 0.1
      beaconRingRef.current.scale.set(ringScale, ringScale, 1)
    }
    if (beaconRingMatRef.current) {
      beaconRingMatRef.current.opacity = 0.55 + pulse * 0.3
    }
  })

  if (!destination) return null

  const ringRadius = computeBeaconRingRadius(spec?.colliderSize)
  const buildingHeight = spec ? spec.colliderSize[1] : 12
  const pillarHeight = buildingHeight + 18

  return (
    <group name="wayfinding-guide">
      {/* Continuous glowing ground guide line */}
      <mesh ref={guideLineRef} visible={false} renderOrder={4}>
        <boxGeometry args={[0.26, 0.03, 1]} />
        <meshBasicMaterial
          color="#fbbf24"
          transparent
          opacity={0.38}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      {/* Animated directional ground chevrons */}
      {CHEVRON_INDICES.map((index) => (
        <group
          key={index}
          ref={(el) => {
            chevronRefs.current[index] = el
          }}
          visible={false}
        >
          <mesh geometry={chevronGeometry} renderOrder={5}>
            <meshBasicMaterial
              ref={(el) => {
                chevronMatsRef.current[index] = el
              }}
              color="#fef08a"
              transparent
              opacity={0.85}
              side={THREE.DoubleSide}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}

      {/* Destination pulsing 3D beacon pillar & ground ring */}
      <group
        position={[destination.anchor[0], destination.anchor[1], destination.anchor[2]]}
        name={`wayfinding-beacon-${destination.id}`}
      >
        {/* Outer translucent light column */}
        <mesh position={[0, pillarHeight / 2, 0]} renderOrder={3}>
          <cylinderGeometry args={[1.05, 1.35, pillarHeight, 20, 1, true]} />
          <meshBasicMaterial
            ref={beaconPillarMatRef}
            color="#fbbf24"
            transparent
            opacity={0.22}
            side={THREE.DoubleSide}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>

        {/* Inner bright beacon core */}
        <mesh position={[0, pillarHeight / 2, 0]} renderOrder={3}>
          <cylinderGeometry args={[0.26, 0.34, pillarHeight, 12, 1, true]} />
          <meshBasicMaterial
            ref={beaconCoreMatRef}
            color="#fef08a"
            transparent
            opacity={0.42}
            side={THREE.DoubleSide}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>

        {/* Pulsing ground ring around destination perimeter */}
        <mesh
          ref={beaconRingRef}
          position={[0, 0.16, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          renderOrder={4}
        >
          <ringGeometry args={[Math.max(1, ringRadius - 0.85), ringRadius, 48]} />
          <meshBasicMaterial
            ref={beaconRingMatRef}
            color="#fbbf24"
            transparent
            opacity={0.7}
            side={THREE.DoubleSide}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      </group>
    </group>
  )
}
