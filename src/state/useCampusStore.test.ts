import { beforeEach, describe, expect, it } from 'vitest'
import { useCampusStore } from './useCampusStore'

describe('useCampusStore', () => {
  beforeEach(() => {
    useCampusStore.setState({
      campusId: 'burjassot',
      locomotionMode: 'walk',
      cameraPerspective: 'third-person',
      manualHour: null,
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
})
