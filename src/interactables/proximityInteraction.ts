import { useEffect, useMemo } from 'react'
import { useCampusStore } from '../state/useCampusStore'

export const INTERACTION_RANGE_METERS = 3.5
export const INTERACTION_VERTICAL_TOLERANCE = 3.5

export interface ProximityTarget {
  readonly id: string
  readonly position: readonly [number, number, number]
}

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

/**
 * Returns the closest target within `maxDistance` meters in horizontal XZ space
 * (bounded vertically by `maxVerticalDelta`), or `null` if none is in range.
 */
export function findNearestTargetInRange<T extends ProximityTarget>(
  playerPosition: readonly [number, number, number],
  targets: readonly T[],
  maxDistance = INTERACTION_RANGE_METERS,
  maxVerticalDelta = INTERACTION_VERTICAL_TOLERANCE,
): T | null {
  let nearest: T | null = null
  let nearestDist = Number.POSITIVE_INFINITY

  for (const target of targets) {
    const dy = Math.abs(playerPosition[1] - target.position[1])
    if (dy > maxVerticalDelta) continue

    const dx = playerPosition[0] - target.position[0]
    const dz = playerPosition[2] - target.position[2]
    const dist = Math.hypot(dx, dz)

    if (dist <= maxDistance && dist < nearestDist) {
      nearest = target
      nearestDist = dist
    }
  }

  return nearest
}

/**
 * Tracks the nearest target within interaction range of `playerPosition`
 * and invokes `onInteract` when the user presses `E` (when not typing or viewing the map).
 */
export function useProximityInteraction<T extends ProximityTarget>(
  targets: readonly T[],
  onInteract: (target: T) => void,
): T | null {
  const playerPosition = useCampusStore((s) => s.playerPosition)

  const nearestTarget = useMemo(
    () => findNearestTargetInRange(playerPosition, targets),
    [playerPosition, targets],
  )

  useEffect(() => {
    if (!nearestTarget) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (isEditableElement(event.target)) return
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return
      if (useCampusStore.getState().isMapOpen) return

      if (event.code === 'KeyE' || event.key.toLowerCase() === 'e') {
        event.preventDefault()
        onInteract(nearestTarget)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [nearestTarget, onInteract])

  return nearestTarget
}

export const BADGE_WRAPPER_STYLE = {
  pointerEvents: 'none',
  userSelect: 'none',
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  padding: '5px 10px',
  borderRadius: 999,
  backgroundColor: 'rgba(11, 18, 32, 0.9)',
  border: '1px solid rgba(248, 250, 252, 0.28)',
  boxShadow: '0 8px 20px rgba(0, 0, 0, 0.45)',
  color: '#f8fafc',
  fontSize: 12,
  fontWeight: 600,
  whiteSpace: 'nowrap',
  fontFamily:
    "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
} as const

export const BADGE_KEYCAP_STYLE = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  minWidth: 20,
  height: 20,
  padding: '0 5px',
  borderRadius: 5,
  backgroundColor: '#f59e0b',
  color: '#0b1220',
  fontSize: 11,
  fontWeight: 800,
  lineHeight: 1,
} as const
