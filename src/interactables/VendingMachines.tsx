import { useCallback, useMemo, useRef } from 'react'
import { Html } from '@react-three/drei'
import { RigidBody } from '@react-three/rapier'
import { getCampusBuildingById } from '../data/campusBuildings'
import {
  VENDING_MACHINES_META,
  getVendingItemsByMachine,
  rollVendingOutcome,
  type VendingMachineType,
} from '../data/vendingItems'
import { dispatchUvInteraction } from '../ui/InteractionToast'
import {
  BADGE_KEYCAP_STYLE,
  BADGE_WRAPPER_STYLE,
  useProximityInteraction,
  type ProximityTarget,
} from './proximityInteraction'

interface VendingMachineSpec extends ProximityTarget {
  readonly machineType: VendingMachineType
  readonly promptLabel: string
}

const FALLBACK_BIBLIOTECA_ANCHOR: readonly [number, number, number] = [-180.35, 0, 289.43]

function buildVendingSpecs(): readonly VendingMachineSpec[] {
  const biblioteca = getCampusBuildingById('biblioteca-eduard-bosca')
  const [ax, ay, az] = biblioteca ? biblioteca.anchor : FALLBACK_BIBLIOTECA_ANCHOR

  return [
    {
      id: 'vending-biblioteca-coffee',
      machineType: 'coffee',
      promptLabel: 'Máquina de café',
      position: [ax + 8.5, ay, az + 12.6],
    },
    {
      id: 'vending-biblioteca-snack',
      machineType: 'snack',
      promptLabel: 'Expendedora snacks',
      position: [ax + 10.2, ay, az + 12.6],
    },
  ]
}

function CoffeeMachineMesh() {
  return (
    <group name="coffee-vending-mesh">
      {/* Main dark espresso cabinet */}
      <mesh position={[0, 0.96, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.92, 1.92, 0.82]} />
        <meshStandardMaterial color="#2b211d" roughness={0.68} metalness={0.22} />
      </mesh>

      {/* Top illuminated amber header */}
      <mesh position={[0, 1.76, 0.42]} castShadow>
        <boxGeometry args={[0.84, 0.24, 0.04]} />
        <meshStandardMaterial
          color="#d97706"
          emissive="#b45309"
          emissiveIntensity={0.45}
          roughness={0.35}
        />
      </mesh>

      {/* Illuminated selection menu panel */}
      <mesh position={[-0.14, 1.24, 0.42]}>
        <boxGeometry args={[0.46, 0.48, 0.03]} />
        <meshStandardMaterial
          color="#fef3c7"
          emissive="#f59e0b"
          emissiveIntensity={0.35}
          roughness={0.25}
        />
      </mesh>

      {/* Keypad & coin slot strip */}
      <mesh position={[0.24, 1.24, 0.42]}>
        <boxGeometry args={[0.18, 0.48, 0.04]} />
        <meshStandardMaterial color="#64748b" metalness={0.55} roughness={0.35} />
      </mesh>

      {/* Cup dispenser recess */}
      <mesh position={[-0.08, 0.56, 0.39]}>
        <boxGeometry args={[0.38, 0.4, 0.08]} />
        <meshStandardMaterial color="#111827" roughness={0.85} />
      </mesh>

      {/* Paper cup silhouette inside dispenser */}
      <mesh position={[-0.08, 0.45, 0.4]}>
        <cylinderGeometry args={[0.045, 0.035, 0.11, 10]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.6} />
      </mesh>
    </group>
  )
}

function SnackMachineMesh() {
  return (
    <group name="snack-vending-mesh">
      {/* Main UV navy steel cabinet */}
      <mesh position={[0, 0.97, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.12, 1.94, 0.84]} />
        <meshStandardMaterial color="#1e293b" roughness={0.58} metalness={0.32} />
      </mesh>

      {/* Top sky-blue header sign */}
      <mesh position={[0, 1.78, 0.43]} castShadow>
        <boxGeometry args={[1.02, 0.22, 0.04]} />
        <meshStandardMaterial
          color="#0284c7"
          emissive="#0369a1"
          emissiveIntensity={0.45}
          roughness={0.3}
        />
      </mesh>

      {/* Interior dark display cavity */}
      <mesh position={[-0.12, 1.14, 0.39]}>
        <boxGeometry args={[0.72, 0.92, 0.08]} />
        <meshStandardMaterial color="#0f172a" roughness={0.85} />
      </mesh>

      {/* Stylized snack shelves inside window (Chocobooms / Patatas / Agua) */}
      <mesh position={[-0.12, 1.4, 0.41]}>
        <boxGeometry args={[0.62, 0.12, 0.05]} />
        <meshStandardMaterial color="#78350f" roughness={0.6} />
      </mesh>
      <mesh position={[-0.12, 1.14, 0.41]}>
        <boxGeometry args={[0.62, 0.12, 0.05]} />
        <meshStandardMaterial color="#eab308" roughness={0.55} />
      </mesh>
      <mesh position={[-0.12, 0.88, 0.41]}>
        <boxGeometry args={[0.62, 0.12, 0.05]} />
        <meshStandardMaterial color="#38bdf8" roughness={0.35} />
      </mesh>

      {/* Protective glass front */}
      <mesh position={[-0.12, 1.14, 0.44]}>
        <boxGeometry args={[0.7, 0.9, 0.02]} />
        <meshStandardMaterial
          color="#bae6fd"
          transparent
          opacity={0.28}
          roughness={0.12}
          metalness={0.2}
        />
      </mesh>

      {/* Selection keypad bezel */}
      <mesh position={[0.37, 1.14, 0.43]}>
        <boxGeometry args={[0.16, 0.62, 0.04]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.6} roughness={0.32} />
      </mesh>

      {/* Bottom pickup flap */}
      <mesh position={[-0.12, 0.34, 0.43]}>
        <boxGeometry args={[0.74, 0.24, 0.04]} />
        <meshStandardMaterial color="#475569" metalness={0.5} roughness={0.4} />
      </mesh>
    </group>
  )
}

/**
 * Stylized coffee and snack vending machines outside Biblioteca Eduard Boscà.
 * Checks player proximity (<= 3.5 m) and dispatches `'uv-interaction'` on `E`.
 */
export function VendingMachines() {
  const machines = useMemo(() => buildVendingSpecs(), [])
  const lastOutcomeByTypeRef = useRef<Partial<Record<VendingMachineType, string>>>({})

  const handleInteract = useCallback((machine: VendingMachineSpec) => {
    const items = getVendingItemsByMachine(machine.machineType)
    let item = rollVendingOutcome(machine.machineType)
    const previousId = lastOutcomeByTypeRef.current[machine.machineType]
    if (items.length > 1 && previousId && item.id === previousId) {
      const currentIndex = items.findIndex((entry) => entry.id === previousId)
      item = rollVendingOutcome(machine.machineType, currentIndex + 1)
    }
    lastOutcomeByTypeRef.current[machine.machineType] = item.id

    const meta = VENDING_MACHINES_META[machine.machineType]
    dispatchUvInteraction({
      kind: 'vending',
      sourceId: machine.id,
      machineType: machine.machineType,
      title: `${meta.label} · Biblioteca`,
      subtitle: `${item.title} · ${item.priceLabel}`,
      message: item.message,
      item,
    })
  }, [])

  const nearestMachine = useProximityInteraction(machines, handleInteract)

  return (
    <group name="biblioteca-vending-machines">
      {machines.map((machine) => {
        const isInRange = nearestMachine?.id === machine.id

        return (
          <group key={machine.id} position={[...machine.position]}>
            <RigidBody type="fixed" colliders="cuboid" name={machine.id}>
              {machine.machineType === 'coffee' ? (
                <CoffeeMachineMesh />
              ) : (
                <SnackMachineMesh />
              )}
            </RigidBody>

            {isInRange && (
              <Html position={[0, 2.35, 0]} center distanceFactor={10}>
                <div style={BADGE_WRAPPER_STYLE}>
                  <span style={BADGE_KEYCAP_STYLE}>E</span>
                  <span>{machine.promptLabel}</span>
                </div>
              </Html>
            )}
          </group>
        )
      })}
    </group>
  )
}
