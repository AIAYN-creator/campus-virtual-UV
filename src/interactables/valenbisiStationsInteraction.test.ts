import { describe, expect, it } from 'vitest'
import { VALENBISI_STATIONS } from '../data/valenbisiStations'
import { computeValenbisiPrompt } from './ValenbisiStations'

describe('ValenbisiStations prompt helper', () => {
  it('returns null when walking away from stations', () => {
    expect(computeValenbisiPrompt(false, null)).toBeNull()
  })

  it('prompts to pick up a bike when walking near a station', () => {
    const station = VALENBISI_STATIONS[0]
    const prompt = computeValenbisiPrompt(false, station)
    expect(prompt).toContain('E')
    expect(prompt).toContain(station.name)
  })

  it('prompts to park when riding near a station, and dismount when riding away', () => {
    const station = VALENBISI_STATIONS[1]
    const nearPrompt = computeValenbisiPrompt(true, station)
    expect(nearPrompt).toContain('E')
    expect(nearPrompt).toContain(station.name)

    const ridingPrompt = computeValenbisiPrompt(true, null)
    expect(ridingPrompt).not.toBeNull()
    expect(ridingPrompt).toContain('E')
  })
})
