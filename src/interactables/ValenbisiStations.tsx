import { useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import {
  findNearestValenbisiStation,
  VALENBISI_STATIONS,
  type ValenbisiStation,
} from '../data/valenbisiStations'
import { ValenbisiBikeModel } from '../player'
import { useCampusStore } from '../state/useCampusStore'

export const VALENBISI_INTERACT_RADIUS = 4.5

const DOCK_SPACING = 0.78
const DOCK_START_X = -1.65
const PARKED_BIKE_COUNT = 5

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable
  )
}

export function computeValenbisiPrompt(
  isRiding: boolean,
  nearestStation: ValenbisiStation | null,
): string | null {
  if (isRiding) {
    return nearestStation
      ? `Pulsa E para aparcar Valenbisi (${nearestStation.name})`
      : 'En Valenbisi · Pulsa E para bajar (W pedal, S/Espacio freno, A/D girar)'
  }

  if (nearestStation) {
    return `Pulsa E para coger Valenbisi (${nearestStation.name})`
  }

  return null
}

function ValenbisiStationDock({ station }: { readonly station: ValenbisiStation }) {
  const dockSlots = Array.from({ length: station.dockCount }, (_, idx) => idx)

  return (
    <group
      position={[station.position[0], station.position[1], station.position[2]]}
      rotation={[0, station.heading, 0]}
      name={`valenbisi-station-${station.id}`}
    >
      {/* Platform base */}
      <mesh position={[0, 0.04, 0]} receiveShadow castShadow>
        <boxGeometry args={[6.4, 0.08, 1.9]} />
        <meshStandardMaterial color="#334155" roughness={0.85} />
      </mesh>

      {/* Red accent strip along front edge */}
      <mesh position={[0, 0.045, 0.92]}>
        <boxGeometry args={[6.4, 0.075, 0.08]} />
        <meshStandardMaterial color="#dc2626" roughness={0.5} />
      </mesh>

      {/* Kiosk totem with simplified cuboid collider */}
      <RigidBody type="fixed" colliders={false} position={[-2.65, 0, -0.35]}>
        <CuboidCollider args={[0.24, 1.0, 0.22]} position={[0, 1.0, 0]} />
        <group name="valenbisi-kiosk-totem">
          <mesh position={[0, 0.95, 0]} castShadow>
            <boxGeometry args={[0.42, 1.9, 0.36]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.4} metalness={0.5} />
          </mesh>
          {/* Red Valenbisi crown */}
          <mesh position={[0, 1.78, 0]} castShadow>
            <boxGeometry args={[0.46, 0.28, 0.4]} />
            <meshStandardMaterial color="#dc2626" roughness={0.4} metalness={0.2} />
          </mesh>
          {/* Glowing terminal screen */}
          <mesh position={[0, 1.25, 0.185]}>
            <boxGeometry args={[0.28, 0.34, 0.02]} />
            <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.65} />
          </mesh>
        </group>
      </RigidBody>

      {/* Silver docking rail */}
      <mesh position={[0.3, 0.56, -0.68]} castShadow>
        <boxGeometry args={[4.4, 0.09, 0.1]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.3} metalness={0.8} />
      </mesh>

      {/* Individual docking stanchions and parked Valenbisi bikes */}
      {dockSlots.map((slotIndex) => {
        const slotX = DOCK_START_X + slotIndex * DOCK_SPACING
        const hasParkedBike = slotIndex < PARKED_BIKE_COUNT

        return (
          <group key={slotIndex} position={[slotX, 0.08, 0]}>
            {/* Dock pedestal */}
            <mesh position={[0, 0.3, -0.68]} castShadow>
              <boxGeometry args={[0.16, 0.6, 0.2]} />
              <meshStandardMaterial color="#1e293b" roughness={0.65} />
            </mesh>
            {/* Red dock lock indicator */}
            <mesh position={[0, 0.62, -0.63]}>
              <boxGeometry args={[0.12, 0.06, 0.08]} />
              <meshStandardMaterial
                color={hasParkedBike ? '#22c55e' : '#ef4444'}
                emissive={hasParkedBike ? '#16a34a' : '#dc2626'}
                emissiveIntensity={0.45}
              />
            </mesh>

            {hasParkedBike && (
              <group position={[0, 0, -0.04]}>
                <ValenbisiBikeModel />
              </group>
            )}
          </group>
        )
      })}
    </group>
  )
}

/**
 * Renders the 3 Burjassot Valenbisi docking stations, monitors player proximity
 * to update HUD prompts, and toggles riding mode on E key press.
 */
export function ValenbisiStations() {
  const lastPromptRef = useRef<string | null>(null)
  const lastInteractableRef = useRef<string | null>(null)

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || isEditableElement(event.target)) return
      if (event.code !== 'KeyE') return

      const state = useCampusStore.getState()
      if (state.isRidingValenbisi) {
        state.setRidingValenbisi(false)
        return
      }

      const nearest = findNearestValenbisiStation(
        state.playerPosition,
        VALENBISI_INTERACT_RADIUS,
      )
      if (nearest) {
        state.setRidingValenbisi(true)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      const store = useCampusStore.getState()
      if (lastPromptRef.current !== null) {
        store.setNearbyPrompt(null)
      }
      if (lastInteractableRef.current !== null) {
        store.setNearbyInteractableId(null)
      }
    }
  }, [])

  useFrame(() => {
    const state = useCampusStore.getState()
    const nearest = findNearestValenbisiStation(
      state.playerPosition,
      VALENBISI_INTERACT_RADIUS,
    )
    const nearestStation = nearest?.station ?? null

    const nextInteractableId = nearestStation?.id ?? null
    if (nextInteractableId !== lastInteractableRef.current) {
      lastInteractableRef.current = nextInteractableId
      state.setNearbyInteractableId(nextInteractableId)
    }

    const nextPrompt = computeValenbisiPrompt(state.isRidingValenbisi, nearestStation)
    if (nextPrompt !== lastPromptRef.current) {
      lastPromptRef.current = nextPrompt
      state.setNearbyPrompt(nextPrompt)
    }
  })

  return (
    <group name="valenbisi-stations">
      {VALENBISI_STATIONS.map((station) => (
        <ValenbisiStationDock key={station.id} station={station} />
      ))}
    </group>
  )
}
