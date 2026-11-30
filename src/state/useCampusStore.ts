import { create } from 'zustand'

export type LocomotionMode = 'walk' | 'bike'
export type CameraPerspective = 'third-person' | 'first-person'
export type CameraMode = 'third' | 'first'

export interface CampusState {
  campusId: 'burjassot'
  locomotionMode: LocomotionMode
  cameraPerspective: CameraPerspective
  cameraMode: CameraMode
  playerPosition: [number, number, number]
  /** Player facing/heading yaw in radians around +Y (0 = -Z North). */
  playerYaw: number
  /** Active hour of day in [0, 24), or null to use real local time. */
  manualHour: number | null
  /** Optional hour override in [0, 24] (null = real-time Burjassot clock). */
  hourOverride: number | null
  isMapOpen: boolean
  nearbyInteractableId: string | null
  isRidingValenbisi: boolean
  nearbyPrompt: string | null
  /** Selected building/POI destination ID for campus wayfinding, or null. */
  selectedDestinationId: string | null
  setLocomotionMode: (mode: LocomotionMode) => void
  toggleCameraPerspective: () => void
  toggleCameraMode: () => void
  setPlayerPosition: (pos: [number, number, number]) => void
  setPlayerYaw: (yaw: number) => void
  setManualHour: (hour: number | null) => void
  setHourOverride: (hour: number | null) => void
  toggleMap: () => void
  setNearbyInteractableId: (id: string | null) => void
  setRidingValenbisi: (riding: boolean) => void
  setNearbyPrompt: (prompt: string | null) => void
  setSelectedDestinationId: (id: string | null) => void
}

function clampHour(hour: number | null): number | null {
  if (hour === null || !Number.isFinite(hour)) return null
  return Math.max(0, Math.min(24, hour))
}

export const useCampusStore = create<CampusState>((set) => ({
  campusId: 'burjassot',
  locomotionMode: 'walk',
  cameraPerspective: 'third-person',
  cameraMode: 'third',
  playerPosition: [0, 0, 0],
  playerYaw: 0,
  manualHour: null,
  hourOverride: null,
  isMapOpen: false,
  nearbyInteractableId: null,
  isRidingValenbisi: false,
  nearbyPrompt: null,
  selectedDestinationId: null,
  setLocomotionMode: (locomotionMode) => set({ locomotionMode }),
  toggleCameraPerspective: () =>
    set((state) => {
      const nextPerspective: CameraPerspective =
        state.cameraPerspective === 'third-person' ? 'first-person' : 'third-person'
      return {
        cameraPerspective: nextPerspective,
        cameraMode: nextPerspective === 'third-person' ? 'third' : 'first',
      }
    }),
  toggleCameraMode: () =>
    set((state) => {
      const nextMode: CameraMode = state.cameraMode === 'third' ? 'first' : 'third'
      return {
        cameraMode: nextMode,
        cameraPerspective: nextMode === 'third' ? 'third-person' : 'first-person',
      }
    }),
  setPlayerPosition: (pos) => set({ playerPosition: [pos[0], pos[1], pos[2]] }),
  setPlayerYaw: (yaw) => set({ playerYaw: Number.isFinite(yaw) ? yaw : 0 }),
  setManualHour: (manualHour) => set({ manualHour: clampHour(manualHour) }),
  setHourOverride: (hourOverride) => set({ hourOverride: clampHour(hourOverride) }),
  toggleMap: () => set((state) => ({ isMapOpen: !state.isMapOpen })),
  setNearbyInteractableId: (nearbyInteractableId) => set({ nearbyInteractableId }),
  setRidingValenbisi: (isRidingValenbisi) =>
    set({
      isRidingValenbisi,
      locomotionMode: isRidingValenbisi ? 'bike' : 'walk',
    }),
  setNearbyPrompt: (nearbyPrompt) => set({ nearbyPrompt }),
  setSelectedDestinationId: (selectedDestinationId) => set({ selectedDestinationId }),
}))
