import { useMemo, useRef } from 'react'
import { Html } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import {
  CAMPUS_BUILDINGS,
  type CampusBuilding,
  type CampusBuildingCategory,
} from '../data/campusBuildings'

export interface BuildingColliderLike {
  readonly colliderSize: readonly [number, number, number]
}

export const LABEL_HEIGHT_OFFSET = 2.6
export const DEFAULT_BUILDING_HEIGHT = 12
export const FADE_START_DISTANCE = 95
export const MAX_LABEL_DISTANCE = 135
export const MIN_LABEL_SCALE = 0.78
export const MAX_LABEL_SCALE = 1.12

const CATEGORY_BADGE_COLORS: Readonly<Record<CampusBuildingCategory, string>> = {
  Servicio: '#38bdf8',
  Aulario: '#fb923c',
  Facultad: '#34d399',
  Instalación: '#a3e635',
}

export interface LabelVisualState {
  readonly visible: boolean
  readonly opacity: number
  readonly scale: number
}

/**
 * Computes distance-clamped scale and fade opacity for a campus building label
 * so signage stays legible from walkways without cluttering distant views.
 */
export function computeLabelVisualState(distance: number): LabelVisualState {
  if (!Number.isFinite(distance) || distance > MAX_LABEL_DISTANCE) {
    return { visible: false, opacity: 0, scale: MIN_LABEL_SCALE }
  }

  const clampedDist = Math.max(0, distance)
  const opacity =
    clampedDist <= FADE_START_DISTANCE
      ? 1
      : THREE.MathUtils.clamp(
          1 - (clampedDist - FADE_START_DISTANCE) / (MAX_LABEL_DISTANCE - FADE_START_DISTANCE),
          0,
          1,
        )

  const t = THREE.MathUtils.clamp(clampedDist / MAX_LABEL_DISTANCE, 0, 1)
  const scale = THREE.MathUtils.clamp(
    MAX_LABEL_SCALE - t * (MAX_LABEL_SCALE - MIN_LABEL_SCALE),
    MIN_LABEL_SCALE,
    MAX_LABEL_SCALE,
  )

  return {
    visible: opacity > 0.02,
    opacity: Number(opacity.toFixed(3)),
    scale: Number(scale.toFixed(3)),
  }
}

/**
 * Computes the 3D world anchor above a building's roof/collider top.
 */
export function getBuildingLabelAnchor(
  building: CampusBuilding,
  spec?: BuildingColliderLike,
): readonly [number, number, number] {
  const height = spec ? spec.colliderSize[1] : DEFAULT_BUILDING_HEIGHT
  return [
    building.anchor[0],
    Number((building.anchor[1] + height + LABEL_HEIGHT_OFFSET).toFixed(2)),
    building.anchor[2],
  ]
}

interface BuildingLabelItemProps {
  readonly building: CampusBuilding
  readonly spec?: BuildingColliderLike
}

function BuildingLabelItem({ building, spec }: BuildingLabelItemProps) {
  const badgeRef = useRef<HTMLDivElement | null>(null)
  const anchor = useMemo(() => getBuildingLabelAnchor(building, spec), [building, spec])
  const anchorVec = useMemo(() => new THREE.Vector3(anchor[0], anchor[1], anchor[2]), [anchor])
  const accentColor = CATEGORY_BADGE_COLORS[building.category]

  useFrame((state) => {
    const el = badgeRef.current
    if (!el) return
    const dist = state.camera.position.distanceTo(anchorVec)
    const { visible, opacity, scale } = computeLabelVisualState(dist)
    el.style.display = visible ? 'flex' : 'none'
    if (visible) {
      el.style.opacity = String(opacity)
      el.style.transform = `scale(${scale})`
    }
  })

  return (
    <Html
      position={[anchor[0], anchor[1], anchor[2]]}
      center
      zIndexRange={[10, 0]}
      style={{ pointerEvents: 'none' }}
    >
      <div
        ref={badgeRef}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '5px 10px',
          borderRadius: '999px',
          background: 'rgba(15, 23, 42, 0.84)',
          border: '1px solid rgba(255, 255, 255, 0.18)',
          boxShadow: '0 4px 14px rgba(0, 0, 0, 0.35)',
          backdropFilter: 'blur(6px)',
          color: '#f8fafc',
          fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif',
          whiteSpace: 'nowrap',
          userSelect: 'none',
          pointerEvents: 'none',
          transformOrigin: 'center center',
        }}
      >
        <span
          style={{
            width: '7px',
            height: '7px',
            borderRadius: '50%',
            backgroundColor: accentColor,
            flexShrink: 0,
          }}
        />
        <span style={{ fontSize: '12px', fontWeight: 600, letterSpacing: '0.01em' }}>
          {building.shortName}
        </span>
        <span
          style={{
            fontSize: '10px',
            fontWeight: 600,
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
            color: accentColor,
            background: 'rgba(255, 255, 255, 0.08)',
            padding: '1px 6px',
            borderRadius: '999px',
          }}
        >
          {building.category}
        </span>
      </div>
    </Html>
  )
}

export interface BuildingLabelsProps {
  readonly specs?: Readonly<Record<string, BuildingColliderLike>>
}

/**
 * Renders distance-clamped 3D campus signage above each of the 9 CAMPUS_BUILDINGS.
 */
export function BuildingLabels({ specs }: BuildingLabelsProps) {
  return (
    <group name="building-labels">
      {CAMPUS_BUILDINGS.map((building) => (
        <BuildingLabelItem key={building.id} building={building} spec={specs?.[building.id]} />
      ))}
    </group>
  )
}
