import { useLayoutEffect, useMemo, useRef } from 'react'
import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier'
import * as THREE from 'three'
import {
  benches,
  fountains,
  streetLamps,
  trees,
  type CampusProp,
} from '../data/campusProps'
import { useStreetLampsOn } from './SolarLighting'

const CANOPY_PALETTE = [
  new THREE.Color('#3f6b3a'),
  new THREE.Color('#4a7a42'),
  new THREE.Color('#376037'),
  new THREE.Color('#548347'),
]

function setInstanceTransform(
  mesh: THREE.InstancedMesh,
  index: number,
  x: number,
  y: number,
  z: number,
  sx: number,
  sy: number,
  sz: number,
  rotY = 0,
  dummy: THREE.Object3D,
) {
  dummy.position.set(x, y, z)
  dummy.rotation.set(0, rotY, 0)
  dummy.scale.set(sx, sy, sz)
  dummy.updateMatrix()
  mesh.setMatrixAt(index, dummy.matrix)
}

function finalizeInstancedMesh(mesh: THREE.InstancedMesh | null, hasColors = false) {
  if (!mesh) return
  mesh.instanceMatrix.needsUpdate = true
  if (hasColors && mesh.instanceColor) {
    mesh.instanceColor.needsUpdate = true
  }
  mesh.computeBoundingSphere()
}

function TreeInstances({ items }: { items: readonly CampusProp[] }) {
  const trunkRef = useRef<THREE.InstancedMesh>(null)
  const canopyLowerRef = useRef<THREE.InstancedMesh>(null)
  const canopyUpperRef = useRef<THREE.InstancedMesh>(null)

  useLayoutEffect(() => {
    const trunk = trunkRef.current
    const lower = canopyLowerRef.current
    const upper = canopyUpperRef.current
    if (!trunk || !lower || !upper) return

    const dummy = new THREE.Object3D()
    for (let i = 0; i < items.length; i++) {
      const [x, y, z] = items[i].position
      const s = items[i].scale ?? 1
      const rotY = ((i * 1.6180339) % 1) * Math.PI * 2
      const tint = CANOPY_PALETTE[i % CANOPY_PALETTE.length]

      setInstanceTransform(trunk, i, x, y + 1.2 * s, z, s, s, s, rotY, dummy)
      setInstanceTransform(
        lower,
        i,
        x,
        y + 3.15 * s,
        z,
        s * 1.08,
        s * 0.85,
        s * 1.08,
        rotY,
        dummy,
      )
      setInstanceTransform(
        upper,
        i,
        x,
        y + 4.25 * s,
        z,
        s * 0.88,
        s * 0.82,
        s * 0.88,
        rotY + 0.5,
        dummy,
      )

      lower.setColorAt(i, tint)
      upper.setColorAt(i, tint)
    }

    finalizeInstancedMesh(trunk)
    finalizeInstancedMesh(lower, true)
    finalizeInstancedMesh(upper, true)
  }, [items])

  return (
    <group name="campus-trees">
      <instancedMesh
        ref={trunkRef}
        args={[undefined, undefined, items.length]}
        castShadow
        receiveShadow
        frustumCulled={false}
      >
        <cylinderGeometry args={[0.16, 0.25, 2.4, 7]} />
        <meshStandardMaterial color="#6b4c35" roughness={0.92} />
      </instancedMesh>

      <instancedMesh
        ref={canopyLowerRef}
        args={[undefined, undefined, items.length]}
        castShadow
        receiveShadow
        frustumCulled={false}
      >
        <dodecahedronGeometry args={[1.6, 1]} />
        <meshStandardMaterial color="#ffffff" roughness={0.86} />
      </instancedMesh>

      <instancedMesh
        ref={canopyUpperRef}
        args={[undefined, undefined, items.length]}
        castShadow
        receiveShadow
        frustumCulled={false}
      >
        <dodecahedronGeometry args={[1.15, 1]} />
        <meshStandardMaterial color="#ffffff" roughness={0.84} />
      </instancedMesh>
    </group>
  )
}

function StreetLampInstances({
  items,
  lampsOn,
}: {
  items: readonly CampusProp[]
  lampsOn: boolean
}) {
  const poleRef = useRef<THREE.InstancedMesh>(null)
  const capRef = useRef<THREE.InstancedMesh>(null)
  const bulbRef = useRef<THREE.InstancedMesh>(null)

  useLayoutEffect(() => {
    const pole = poleRef.current
    const cap = capRef.current
    const bulb = bulbRef.current
    if (!pole || !cap || !bulb) return

    const dummy = new THREE.Object3D()
    for (let i = 0; i < items.length; i++) {
      const [x, y, z] = items[i].position
      const s = items[i].scale ?? 1
      setInstanceTransform(pole, i, x, y + 2.1 * s, z, s, s, s, 0, dummy)
      setInstanceTransform(cap, i, x, y + 4.32 * s, z, s, s, s, 0, dummy)
      setInstanceTransform(bulb, i, x, y + 4.14 * s, z, s, s, s, 0, dummy)
    }

    finalizeInstancedMesh(pole)
    finalizeInstancedMesh(cap)
    finalizeInstancedMesh(bulb)
  }, [items])

  return (
    <group name="campus-streetlamps">
      <instancedMesh
        ref={poleRef}
        args={[undefined, undefined, items.length]}
        castShadow
        receiveShadow
        frustumCulled={false}
      >
        <cylinderGeometry args={[0.07, 0.11, 4.2, 8]} />
        <meshStandardMaterial color="#2a313c" metalness={0.65} roughness={0.4} />
      </instancedMesh>

      <instancedMesh
        ref={capRef}
        args={[undefined, undefined, items.length]}
        castShadow
        frustumCulled={false}
      >
        <cylinderGeometry args={[0.28, 0.15, 0.16, 8]} />
        <meshStandardMaterial color="#2a313c" metalness={0.65} roughness={0.4} />
      </instancedMesh>

      <instancedMesh
        ref={bulbRef}
        args={[undefined, undefined, items.length]}
        frustumCulled={false}
      >
        <sphereGeometry args={[0.19, 10, 8]} />
        <meshStandardMaterial
          color={lampsOn ? '#fff3c4' : '#cbd5e1'}
          emissive={lampsOn ? '#ffb84d' : '#000000'}
          emissiveIntensity={lampsOn ? 2.4 : 0}
          roughness={0.25}
          toneMapped={!lampsOn}
        />
      </instancedMesh>
    </group>
  )
}

function BenchInstances({ items }: { items: readonly CampusProp[] }) {
  const seatRef = useRef<THREE.InstancedMesh>(null)
  const backRef = useRef<THREE.InstancedMesh>(null)
  const legsRef = useRef<THREE.InstancedMesh>(null)

  useLayoutEffect(() => {
    const seat = seatRef.current
    const back = backRef.current
    const legs = legsRef.current
    if (!seat || !back || !legs) return

    const dummy = new THREE.Object3D()
    for (let i = 0; i < items.length; i++) {
      const [x, y, z] = items[i].position
      const s = items[i].scale ?? 1
      const rotY = (i % 2) * (Math.PI / 2)
      const cosR = Math.cos(rotY)
      const sinR = Math.sin(rotY)

      setInstanceTransform(seat, i, x, y + 0.45 * s, z, s, s, s, rotY, dummy)

      const backOffsetZ = -0.22 * s
      setInstanceTransform(
        back,
        i,
        x + sinR * backOffsetZ,
        y + 0.72 * s,
        z + cosR * backOffsetZ,
        s,
        s,
        s,
        rotY,
        dummy,
      )

      const legOffsetX = 0.72 * s
      setInstanceTransform(
        legs,
        i * 2,
        x + cosR * legOffsetX,
        y + 0.22 * s,
        z - sinR * legOffsetX,
        s,
        s,
        s,
        rotY,
        dummy,
      )
      setInstanceTransform(
        legs,
        i * 2 + 1,
        x - cosR * legOffsetX,
        y + 0.22 * s,
        z + sinR * legOffsetX,
        s,
        s,
        s,
        rotY,
        dummy,
      )
    }

    finalizeInstancedMesh(seat)
    finalizeInstancedMesh(back)
    finalizeInstancedMesh(legs)
  }, [items])

  return (
    <group name="campus-benches">
      <instancedMesh
        ref={seatRef}
        args={[undefined, undefined, items.length]}
        castShadow
        receiveShadow
        frustumCulled={false}
      >
        <boxGeometry args={[1.8, 0.09, 0.5]} />
        <meshStandardMaterial color="#9c6b43" roughness={0.82} />
      </instancedMesh>

      <instancedMesh
        ref={backRef}
        args={[undefined, undefined, items.length]}
        castShadow
        receiveShadow
        frustumCulled={false}
      >
        <boxGeometry args={[1.8, 0.38, 0.08]} />
        <meshStandardMaterial color="#9c6b43" roughness={0.82} />
      </instancedMesh>

      <instancedMesh
        ref={legsRef}
        args={[undefined, undefined, items.length * 2]}
        castShadow
        receiveShadow
        frustumCulled={false}
      >
        <boxGeometry args={[0.08, 0.44, 0.44]} />
        <meshStandardMaterial color="#2d343e" metalness={0.6} roughness={0.45} />
      </instancedMesh>
    </group>
  )
}

function FountainInstances({ items }: { items: readonly CampusProp[] }) {
  const basinRef = useRef<THREE.InstancedMesh>(null)
  const waterRef = useRef<THREE.InstancedMesh>(null)
  const spoutRef = useRef<THREE.InstancedMesh>(null)

  useLayoutEffect(() => {
    const basin = basinRef.current
    const water = waterRef.current
    const spout = spoutRef.current
    if (!basin || !water || !spout) return

    const dummy = new THREE.Object3D()
    for (let i = 0; i < items.length; i++) {
      const [x, y, z] = items[i].position
      const s = items[i].scale ?? 1
      setInstanceTransform(basin, i, x, y + 0.275 * s, z, s, s, s, 0, dummy)
      setInstanceTransform(water, i, x, y + 0.49 * s, z, s, s, s, 0, dummy)
      setInstanceTransform(spout, i, x, y + 0.68 * s, z, s, s, s, 0, dummy)
    }

    finalizeInstancedMesh(basin)
    finalizeInstancedMesh(water)
    finalizeInstancedMesh(spout)
  }, [items])

  return (
    <group name="campus-fountains">
      <instancedMesh
        ref={basinRef}
        args={[undefined, undefined, items.length]}
        castShadow
        receiveShadow
        frustumCulled={false}
      >
        <cylinderGeometry args={[1.65, 1.8, 0.55, 16]} />
        <meshStandardMaterial color="#cfc8bc" roughness={0.85} />
      </instancedMesh>

      <instancedMesh
        ref={waterRef}
        args={[undefined, undefined, items.length]}
        receiveShadow
        frustumCulled={false}
      >
        <cylinderGeometry args={[1.42, 1.42, 0.06, 16]} />
        <meshStandardMaterial
          color="#38bdf8"
          roughness={0.12}
          metalness={0.15}
          transparent
          opacity={0.82}
        />
      </instancedMesh>

      <instancedMesh
        ref={spoutRef}
        args={[undefined, undefined, items.length]}
        castShadow
        receiveShadow
        frustumCulled={false}
      >
        <cylinderGeometry args={[0.24, 0.38, 1.35, 12]} />
        <meshStandardMaterial color="#cfc8bc" roughness={0.82} />
      </instancedMesh>
    </group>
  )
}

/**
 * Instanced Burjassot campus props (trees, streetlamps, benches, fountains)
 * synced with SolarLighting's dusk/night lamp state and lightweight Rapier colliders.
 */
export function CampusProps() {
  const lampsOn = useStreetLampsOn()

  const benchColliders = useMemo(
    () =>
      benches.map((b, i) => {
        const s = b.scale ?? 1
        const isRotated = i % 2 === 1
        const hx = (isRotated ? 0.3 : 0.9) * s
        const hz = (isRotated ? 0.9 : 0.3) * s
        return {
          id: b.id,
          args: [hx, 0.45 * s, hz] as const,
          position: [b.position[0], b.position[1] + 0.45 * s, b.position[2]] as const,
        }
      }),
    [],
  )

  return (
    <group name="campus-props">
      <TreeInstances items={trees} />
      <StreetLampInstances items={streetLamps} lampsOn={lampsOn} />
      <BenchInstances items={benches} />
      <FountainInstances items={fountains} />

      <RigidBody type="fixed" colliders={false} name="campus-props-colliders">
        {trees.map((t) => {
          const s = t.scale ?? 1
          return (
            <CylinderCollider
              key={t.id}
              args={[1.2 * s, 0.24 * s]}
              position={[t.position[0], t.position[1] + 1.2 * s, t.position[2]]}
            />
          )
        })}

        {fountains.map((f) => {
          const s = f.scale ?? 1
          return (
            <CylinderCollider
              key={f.id}
              args={[0.55 * s, 1.75 * s]}
              position={[f.position[0], f.position[1] + 0.55 * s, f.position[2]]}
            />
          )
        })}

        {benchColliders.map((b) => (
          <CuboidCollider key={b.id} args={[...b.args]} position={[...b.position]} />
        ))}
      </RigidBody>
    </group>
  )
}
