import { useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import * as THREE from 'three'
import { CAMPUS_BUILDINGS, type CampusBuilding } from '../data/campusBuildings'
import { BuildingLabels } from './BuildingLabels'

export interface HeroBuildingModelSpec {
  readonly modelPath: string
  /** Simplified collider full dimensions [width, height, depth] in meters */
  readonly colliderSize: readonly [number, number, number]
}

export const HERO_BUILDING_SPECS: Readonly<Record<string, HeroBuildingModelSpec>> = {
  'biblioteca-eduard-bosca': {
    modelPath: '/models/buildings/biblioteca-eduard-bosca.glb',
    colliderSize: [35, 14.5, 22],
  },
  'hivernacles-biblioteca': {
    modelPath: '/models/buildings/hivernacles-biblioteca.glb',
    colliderSize: [18.4, 5.2, 12.6],
  },
  'aulario-interfacultativo': {
    modelPath: '/models/buildings/aulario-interfacultativo.glb',
    colliderSize: [40, 13.5, 25],
  },
  'fac-farmacia': {
    modelPath: '/models/buildings/fac-farmacia.glb',
    colliderSize: [33.6, 14.2, 19.6],
  },
  'fac-biologia': {
    modelPath: '/models/buildings/fac-biologia.glb',
    colliderSize: [31.6, 14.0, 19.1],
  },
  'fac-quimica': {
    modelPath: '/models/buildings/fac-quimica.glb',
    colliderSize: [33.6, 15.0, 20.1],
  },
  'fac-fisica': {
    modelPath: '/models/buildings/fac-fisica.glb',
    colliderSize: [29.6, 13.8, 18.6],
  },
  'fac-matematiques': {
    modelPath: '/models/buildings/fac-matematiques.glb',
    colliderSize: [27.6, 13.4, 18.1],
  },
  'cafeteria-campus': {
    modelPath: '/models/buildings/cafeteria-campus.glb',
    colliderSize: [22, 6.0, 16],
  },
} as const

export function getHeroBuildingSpec(id: string): HeroBuildingModelSpec | undefined {
  return HERO_BUILDING_SPECS[id]
}

function cloneWithShadows(source: THREE.Object3D): THREE.Object3D {
  const cloned = source.clone(true)
  cloned.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = true
      child.receiveShadow = true
    }
  })
  return cloned
}

interface HeroBuildingInstanceProps {
  readonly building: CampusBuilding
  readonly spec: HeroBuildingModelSpec
}

export function resolveModelUrl(modelPath: string): string {
  return `${import.meta.env.BASE_URL}${modelPath.replace(/^\//, '')}`
}

function HeroBuildingInstance({ building, spec }: HeroBuildingInstanceProps) {
  const gltf = useGLTF(resolveModelUrl(spec.modelPath))
  const scene = useMemo(() => cloneWithShadows(gltf.scene), [gltf.scene])

  const [width, height, depth] = spec.colliderSize
  const hx = width / 2
  const hy = height / 2
  const hz = depth / 2

  return (
    <RigidBody
      type="fixed"
      colliders={false}
      position={[building.anchor[0], building.anchor[1], building.anchor[2]]}
      name={`hero-building-${building.id}`}
    >
      <CuboidCollider args={[hx, hy, hz]} position={[0, hy, 0]} />
      <primitive object={scene} />
    </RigidBody>
  )
}

/**
 * Renders all 9 stylized Burjassot-Paterna hero building GLBs at their
 * catalog anchors with simplified fixed Rapier cuboid colliders.
 */
export function HeroBuildings() {
  return (
    <group name="hero-buildings">
      {CAMPUS_BUILDINGS.map((building) => {
        const spec = getHeroBuildingSpec(building.id)
        if (!spec) return null
        return <HeroBuildingInstance key={building.id} building={building} spec={spec} />
      })}
      <BuildingLabels specs={HERO_BUILDING_SPECS} />
    </group>
  )
}

for (const spec of Object.values(HERO_BUILDING_SPECS)) {
  useGLTF.preload(resolveModelUrl(spec.modelPath))
}
