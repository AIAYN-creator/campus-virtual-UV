import { beforeEach, describe, expect, it } from 'vitest'
import { useCampusStore } from './useCampusStore'

describe('useCampusStore', () => {
  beforeEach(() => {
    useCampusStore.setState({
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
    })
  })

  it('toggles camera perspective and map visibility cleanly', () => {
    const store = useCampusStore.getState()
    expect(store.cameraPerspective).toBe('third-person')
    expect(store.isMapOpen).toBe(false)

    store.toggleCameraPerspective()
    store.toggleMap()

    const updated = useCampusStore.getState()
    expect(updated.cameraPerspective).toBe('first-person')
    expect(updated.isMapOpen).toBe(true)
  })

  it('updates and clears hourOverride within [0, 24]', () => {
    const store = useCampusStore.getState()
    expect(store.hourOverride).toBeNull()

    store.setHourOverride(21.5)
    expect(useCampusStore.getState().hourOverride).toBe(21.5)

    store.setHourOverride(30)
    expect(useCampusStore.getState().hourOverride).toBe(24)

    store.setHourOverride(-3)
    expect(useCampusStore.getState().hourOverride).toBe(0)

    store.setHourOverride(null)
    expect(useCampusStore.getState().hourOverride).toBeNull()
  })

  it('tracks Valenbisi riding state, locomotionMode sync, and nearbyPrompt', () => {
    const store = useCampusStore.getState()
    expect(store.isRidingValenbisi).toBe(false)
    expect(store.nearbyPrompt).toBeNull()

    store.setRidingValenbisi(true)
    expect(useCampusStore.getState().isRidingValenbisi).toBe(true)
    expect(useCampusStore.getState().locomotionMode).toBe('bike')

    store.setNearbyPrompt('Pulsa E para aparcar Valenbisi (Zona Farmacia)')
    expect(useCampusStore.getState().nearbyPrompt).toBe(
      'Pulsa E para aparcar Valenbisi (Zona Farmacia)',
    )

    store.setRidingValenbisi(false)
    expect(useCampusStore.getState().isRidingValenbisi).toBe(false)
    expect(useCampusStore.getState().locomotionMode).toBe('walk')

    store.setNearbyPrompt(null)
    expect(useCampusStore.getState().nearbyPrompt).toBeNull()
  })

  it('tracks playerYaw and selectedDestinationId cleanly', () => {
    const store = useCampusStore.getState()
    expect(store.playerYaw).toBe(0)
    expect(store.selectedDestinationId).toBeNull()

    store.setPlayerYaw(Math.PI / 2)
    expect(useCampusStore.getState().playerYaw).toBeCloseTo(Math.PI / 2, 6)

    store.setPlayerYaw(Number.NaN)
    expect(useCampusStore.getState().playerYaw).toBe(0)

    store.setSelectedDestinationId('biblioteca-ciencies')
    expect(useCampusStore.getState().selectedDestinationId).toBe('biblioteca-ciencies')

    store.setSelectedDestinationId(null)
    expect(useCampusStore.getState().selectedDestinationId).toBeNull()
  })
})
