import { useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import { RigidBody } from '@react-three/rapier'
import * as THREE from 'three'

const GROUND_MODEL_URL = `${import.meta.env.BASE_URL}models/base/burjassot-ground.glb`
const BLOCKS_MODEL_URL = `${import.meta.env.BASE_URL}models/base/burjassot-blocks.glb`

function cloneWithShadows(source: THREE.Object3D, castShadow: boolean, receiveShadow: boolean) {
  const cloned = source.clone(true)
  cloned.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = castShadow
      child.receiveShadow = receiveShadow
    }
  })
  return cloned
}

/**
 * Renders the OpenStreetMap-derived Burjassot-Paterna campus ground, roads,
 * plazas, and extruded building volumes with active Rapier trimesh colliders.
 */
export function CampusBase() {
  const groundGltf = useGLTF(GROUND_MODEL_URL)
  const blocksGltf = useGLTF(BLOCKS_MODEL_URL)

  const groundScene = useMemo(
    () => cloneWithShadows(groundGltf.scene, false, true),
    [groundGltf.scene],
  )
  const blocksScene = useMemo(
    () => cloneWithShadows(blocksGltf.scene, true, true),
    [blocksGltf.scene],
  )

  return (
    <group name="campus-base">
      <RigidBody type="fixed" colliders="trimesh" name="campus-ground-collider">
        <primitive object={groundScene} />
      </RigidBody>

      <RigidBody type="fixed" colliders="trimesh" name="campus-blocks-collider">
        <primitive object={blocksScene} />
      </RigidBody>
    </group>
  )
}

useGLTF.preload(GROUND_MODEL_URL)
useGLTF.preload(BLOCKS_MODEL_URL)
