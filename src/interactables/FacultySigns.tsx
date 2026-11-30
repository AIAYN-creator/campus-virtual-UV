import { useCallback, useMemo } from 'react'
import { Html } from '@react-three/drei'
import { RigidBody } from '@react-three/rapier'
import { CAMPUS_BUILDINGS, type CampusBuilding } from '../data/campusBuildings'
import { dispatchUvInteraction } from '../ui/InteractionToast'
import { BUILDING_CATEGORY_META } from '../ui/mapProjection'
import {
  BADGE_KEYCAP_STYLE,
  BADGE_WRAPPER_STYLE,
  useProximityInteraction,
  type ProximityTarget,
} from './proximityInteraction'

/**
 * Entrance-side [dx, dz] offsets from each building's anchor so every totem
 * stands cleanly in front of the entrance and outside building/prop colliders.
 */
const SIGN_ANCHOR_OFFSETS: Readonly<Record<string, readonly [number, number]>> = {
  'biblioteca-eduard-bosca': [-6.8, 15.2],
  'hivernacles-biblioteca': [-5.5, 8.5],
  'aulario-interfacultativo': [-8.5, 15.2],
  'fac-farmacia': [-6.5, 13.2],
  'fac-biologia': [-6.5, 13.0],
  'fac-quimica': [-6.5, 13.5],
  'fac-fisica': [-6.5, 12.8],
  'fac-matematiques': [-6.5, 12.5],
  'cafeteria-campus': [-7.5, 10.2],
}

const DEFAULT_SIGN_OFFSET: readonly [number, number] = [-6.5, 13.0]

interface FacultySignSpec extends ProximityTarget {
  readonly building: CampusBuilding
  readonly accentColor: string
}

function buildFacultySignSpecs(): readonly FacultySignSpec[] {
  return CAMPUS_BUILDINGS.map((building) => {
    const [dx, dz] = SIGN_ANCHOR_OFFSETS[building.id] ?? DEFAULT_SIGN_OFFSET
    const [ax, ay, az] = building.anchor
    const meta = BUILDING_CATEGORY_META[building.category]

    return {
      id: `faculty-sign-${building.id}`,
      building,
      accentColor: meta.color,
      position: [
        Number((ax + dx).toFixed(2)),
        ay,
        Number((az + dz).toFixed(2)),
      ],
    }
  })
}

function FacultyTotemMesh({ accentColor }: { accentColor: string }) {
  return (
    <group name="faculty-totem-mesh">
      {/* Concrete plinth base */}
      <mesh position={[0, 0.09, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.88, 0.18, 0.42]} />
        <meshStandardMaterial color="#64748b" roughness={0.88} />
      </mesh>

      {/* Main dark slate totem body */}
      <mesh position={[0, 1.1, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.72, 1.84, 0.22]} />
        <meshStandardMaterial color="#1e293b" roughness={0.55} metalness={0.35} />
      </mesh>

      {/* Category-colored header crown */}
      <mesh position={[0, 2.08, 0]} castShadow>
        <boxGeometry args={[0.78, 0.18, 0.26]} />
        <meshStandardMaterial
          color={accentColor}
          emissive={accentColor}
          emissiveIntensity={0.32}
          roughness={0.4}
        />
      </mesh>

      {/* Front & back info plaque */}
      <mesh position={[0, 1.24, 0]}>
        <boxGeometry args={[0.56, 0.92, 0.24]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.42} />
      </mesh>

      {/* Stylized campus map header band on plaque */}
      <mesh position={[0, 1.56, 0]}>
        <boxGeometry args={[0.48, 0.14, 0.25]} />
        <meshStandardMaterial color={accentColor} roughness={0.5} />
      </mesh>

      {/* Stylized info lines on plaque */}
      <mesh position={[0, 1.28, 0]}>
        <boxGeometry args={[0.46, 0.06, 0.25]} />
        <meshStandardMaterial color="#334155" roughness={0.65} />
      </mesh>
      <mesh position={[-0.06, 1.14, 0]}>
        <boxGeometry args={[0.34, 0.06, 0.25]} />
        <meshStandardMaterial color="#475569" roughness={0.65} />
      </mesh>
      <mesh position={[0, 1.0, 0]}>
        <boxGeometry args={[0.42, 0.06, 0.25]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.65} />
      </mesh>
    </group>
  )
}

/**
 * Renders stylized info & lore totems at all 9 `CAMPUS_BUILDINGS` entrances.
 * Checks player proximity (<= 3.5 m) and dispatches `'uv-interaction'` on `E`
 * with each building's `name`, `shortName`, `description`, and `lore`.
 */
export function FacultySigns() {
  const signs = useMemo(() => buildFacultySignSpecs(), [])

  const handleInteract = useCallback((sign: FacultySignSpec) => {
    const { building } = sign
    dispatchUvInteraction({
      kind: 'faculty-sign',
      sourceId: sign.id,
      buildingId: building.id,
      name: building.name,
      shortName: building.shortName,
      category: building.category,
      description: building.description,
      lore: building.lore,
    })
  }, [])

  const nearestSign = useProximityInteraction(signs, handleInteract)

  return (
    <group name="campus-faculty-signs">
      {signs.map((sign) => {
        const isInRange = nearestSign?.id === sign.id

        return (
          <group key={sign.id} position={[...sign.position]}>
            <RigidBody type="fixed" colliders="cuboid" name={sign.id}>
              <FacultyTotemMesh accentColor={sign.accentColor} />
            </RigidBody>

            {isInRange && (
              <Html position={[0, 2.55, 0]} center distanceFactor={10}>
                <div style={BADGE_WRAPPER_STYLE}>
                  <span style={BADGE_KEYCAP_STYLE}>E</span>
                  <span>{sign.building.shortName}</span>
                </div>
              </Html>
            )}
          </group>
        )
      })}
    </group>
  )
}
