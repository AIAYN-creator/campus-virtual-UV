import { Suspense } from 'react'
import { FacultySigns, ValenbisiStations, VendingMachines } from '../interactables'
import { PlayerController } from '../player'
import { CampusBase } from './CampusBase'
import { CampusProps } from './CampusProps'
import { HeroBuildings } from './HeroBuildings'
import { SolarLighting } from './SolarLighting'
import { WayfindingGuide } from './WayfindingGuide'

/**
 * Main R3F + Rapier campus scene combining astronomical lighting, Burjassot OSM base,
 * hero buildings, instanced props, interactables, and the player controller.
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

      <ValenbisiStations />
      <VendingMachines />
      <FacultySigns />
      <WayfindingGuide />

      <PlayerController />
    </>
  )
}
