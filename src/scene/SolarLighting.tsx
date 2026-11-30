import { useEffect, useMemo, useState } from 'react'
import { Sky } from '@react-three/drei'
import { useCampusStore } from '../state/useCampusStore'
import { computeSolarState, dateForBurjassotHour, type SolarState } from './solarPosition'

const SUN_ORBIT_DISTANCE = 120
const REALTIME_REFRESH_MS = 30_000

export const DEFAULT_STREETLAMP_ANCHORS: ReadonlyArray<readonly [number, number, number]> = [
  [-12, 4.2, -12],
  [12, 4.2, -12],
  [-12, 4.2, 12],
  [12, 4.2, 12],
]

/**
 * Returns the active Date corresponding to either real-time Burjassot clock
 * or the user-selected hourOverride.
 */
export function useActiveSolarState(): SolarState {
  const hourOverride = useCampusStore((s) => s.hourOverride)
  const [now, setNow] = useState<Date>(() => new Date())

  useEffect(() => {
    if (hourOverride !== null) return
    setNow(new Date())
    const id = window.setInterval(() => setNow(new Date()), REALTIME_REFRESH_MS)
    return () => window.clearInterval(id)
  }, [hourOverride])

  const activeTimestamp = useMemo(() => {
    const targetDate =
      hourOverride === null ? now : dateForBurjassotHour(hourOverride, now)
    return targetDate.getTime()
  }, [hourOverride, now])

  return useMemo(() => computeSolarState(new Date(activeTimestamp)), [activeTimestamp])
}

/**
 * Convenience hook for campus props (e.g. streetlamps, building windows)
 * to query whether night/dusk illumination is currently active.
 */
export function useStreetLampsOn(): boolean {
  return useActiveSolarState().streetLampsOn
}

interface StreetLampGlowGroupProps {
  active: boolean
  anchors?: ReadonlyArray<readonly [number, number, number]>
}

export function StreetLampGlowGroup({
  active,
  anchors = DEFAULT_STREETLAMP_ANCHORS,
}: StreetLampGlowGroupProps) {
  return (
    <group name="streetlamp-glow" visible={active}>
      {active &&
        anchors.map(([x, y, z], index) => (
          <group key={index} position={[x, y, z]}>
            <pointLight color="#ffd27d" intensity={14} distance={24} decay={2} />
            <mesh>
              <sphereGeometry args={[0.24, 10, 10]} />
              <meshStandardMaterial
                color="#fff3c4"
                emissive="#ffb84d"
                emissiveIntensity={2.2}
                toneMapped={false}
              />
            </mesh>
          </group>
        ))}
    </group>
  )
}

/**
 * Dynamic astronomical lighting for the Burjassot campus using suncalc.
 */
export function SolarLighting() {
  const solar = useActiveSolarState()

  const sunPosition: [number, number, number] = [
    solar.direction[0] * SUN_ORBIT_DISTANCE,
    solar.direction[1] * SUN_ORBIT_DISTANCE,
    solar.direction[2] * SUN_ORBIT_DISTANCE,
  ]

  const castSunShadow = !solar.isNight && solar.sunIntensity > 0

  return (
    <>
      <color attach="background" args={[solar.skyBackgroundColor]} />

      {solar.altitudeDeg > -5 && (
        <Sky
          distance={450000}
          sunPosition={solar.direction}
          turbidity={solar.isDusk ? 8.5 : 4}
          rayleigh={solar.isDusk ? 2.4 : 0.85}
          mieCoefficient={0.005}
          mieDirectionalG={0.82}
        />
      )}

      <ambientLight color={solar.ambientColor} intensity={solar.ambientIntensity} />

      <hemisphereLight
        args={[
          solar.hemisphereSkyColor,
          solar.hemisphereGroundColor,
          solar.hemisphereIntensity,
        ]}
      />

      <directionalLight
        position={sunPosition}
        color={solar.sunColor}
        intensity={solar.sunIntensity}
        castShadow={castSunShadow}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-near={10}
        shadow-camera-far={350}
        shadow-camera-left={-120}
        shadow-camera-right={120}
        shadow-camera-top={120}
        shadow-camera-bottom={-120}
        shadow-bias={-0.0005}
      />

      <StreetLampGlowGroup active={solar.streetLampsOn} />
    </>
  )
}
