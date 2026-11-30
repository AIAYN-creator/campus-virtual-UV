import { beforeEach, describe, expect, it } from 'vitest'
import { useCampusStore } from './useCampusStore'

describe('useCampusStore', () => {
  beforeEach(() => {
    useCampusStore.setState({
      campusId: 'burjassot',
      locomotionMode: 'walk',
      cameraPerspective: 'third-person',
      manualHour: null,
      hourOverride: null,
      isMapOpen: false,
      nearbyInteractableId: null,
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
})
