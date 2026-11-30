import { Suspense } from 'react'
import { PlayerController } from '../player'
import { CampusBase } from './CampusBase'
import { CampusProps } from './CampusProps'
import { HeroBuildings } from './HeroBuildings'
import { SolarLighting } from './SolarLighting'

/**
 * Main R3F + Rapier campus scene combining astronomical lighting, Burjassot OSM base,
 * hero buildings, instanced props, and the player controller.
 */
export function BaseScene() {
  return (
    <>
      <SolarLighting />

      <Suspense fallback={null}>
        <CampusBase />
        <HeroBuildings />
        <CampusProps />
      </Suspense>

      <PlayerController />
    </>
  )
}
