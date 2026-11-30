import { create } from 'zustand'

export type LocomotionMode = 'walk' | 'bike'
export type CameraPerspective = 'third-person' | 'first-person'

export interface CampusState {
  campusId: 'burjassot'
  locomotionMode: LocomotionMode
  cameraPerspective: CameraPerspective
  /** Active hour of day in [0, 24), or null to use real local time. */
  manualHour: number | null
  /** Optional hour override in [0, 24] (null = real-time Burjassot clock). */
  hourOverride: number | null
  isMapOpen: boolean
  nearbyInteractableId: string | null
  setLocomotionMode: (mode: LocomotionMode) => void
  toggleCameraPerspective: () => void
  setManualHour: (hour: number | null) => void
  setHourOverride: (hour: number | null) => void
  toggleMap: () => void
  setNearbyInteractableId: (id: string | null) => void
}

function clampHour(hour: number | null): number | null {
  if (hour === null || !Number.isFinite(hour)) return null
  return Math.max(0, Math.min(24, hour))
}

export const useCampusStore = create<CampusState>((set) => ({
  campusId: 'burjassot',
  locomotionMode: 'walk',
  cameraPerspective: 'third-person',
  manualHour: null,
  hourOverride: null,
  isMapOpen: false,
  nearbyInteractableId: null,
  setLocomotionMode: (locomotionMode) => set({ locomotionMode }),
  toggleCameraPerspective: () =>
    set((state) => ({
      cameraPerspective:
        state.cameraPerspective === 'third-person' ? 'first-person' : 'third-person',
    })),
  setManualHour: (manualHour) => set({ manualHour: clampHour(manualHour) }),
  setHourOverride: (hourOverride) => set({ hourOverride: clampHour(hourOverride) }),
  toggleMap: () => set((state) => ({ isMapOpen: !state.isMapOpen })),
  setNearbyInteractableId: (nearbyInteractableId) => set({ nearbyInteractableId }),
}))
