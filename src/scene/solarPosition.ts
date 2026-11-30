import { getPosition } from 'suncalc'
import { CAMPUS_ORIGIN } from '../data/campusConfig'

export const CAMPUS_TIMEZONE = 'Europe/Madrid'
export const STREETLAMP_ALTITUDE_THRESHOLD_DEG = 4

export interface SolarCoordinates {
  readonly lat: number
  readonly lon: number
}

export type SolarPhaseLabel = 'Día' | 'Atardecer / Alba' | 'Noche'

export interface SolarState {
  /** Normalized direction vector [x, y, z] pointing from campus origin to the sun (+X East, +Y Up, +Z South). */
  direction: [number, number, number]
  /** Solar altitude above horizon in degrees. */
  altitudeDeg: number
  /** Solar azimuth in degrees clockwise from North (0 = N, 90 = E, 180 = S, 270 = W). */
  azimuthDeg: number
  altitudeRad: number
  azimuthRad: number
  /** True when the sun is at or below the horizon (altitudeDeg <= 0). */
  isNight: boolean
  /** True during civil twilight / golden hour around sunrise or sunset (-6° < altitude <= 6°). */
  isDusk: boolean
  /** True when streetlamps should be active (dusk or night: altitudeDeg <= 4°). */
  streetLampsOn: boolean
  sunColor: string
  sunIntensity: number
  ambientColor: string
  ambientIntensity: number
  hemisphereSkyColor: string
  hemisphereGroundColor: string
  hemisphereIntensity: number
  skyBackgroundColor: string
  statusLabel: SolarPhaseLabel
}

const DEG_TO_RAD = Math.PI / 180

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value))
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0))
  return t * t * (3 - 2 * t)
}

function parseHex(hex: string): [number, number, number] {
  const clean = hex.replace('#', '')
  const num = Number.parseInt(clean, 16)
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255]
}

function toHex(r: number, g: number, b: number): string {
  const clampByte = (v: number) => Math.max(0, Math.min(255, Math.round(v)))
  return (
    '#' +
    [clampByte(r), clampByte(g), clampByte(b)]
      .map((c) => c.toString(16).padStart(2, '0'))
      .join('')
  )
}

function lerpColor(hexA: string, hexB: string, t: number): string {
  const clamped = clamp01(t)
  const [r1, g1, b1] = parseHex(hexA)
  const [r2, g2, b2] = parseHex(hexB)
  return toHex(
    r1 + (r2 - r1) * clamped,
    g1 + (g2 - g1) * clamped,
    b1 + (b2 - b1) * clamped,
  )
}

interface MadridDateParts {
  year: number
  month: number
  day: number
  hour: number
  minute: number
  second: number
}

const madridFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: CAMPUS_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
})

function getMadridParts(date: Date): MadridDateParts {
  const parts = madridFormatter.formatToParts(date)
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((p) => p.type === type)?.value ?? 0)
  return {
    year: get('year'),
    month: get('month'),
    day: get('day'),
    hour: get('hour') % 24,
    minute: get('minute'),
    second: get('second'),
  }
}

/**
 * Returns the current fractional hour [0, 24) in Burjassot (Europe/Madrid).
 */
export function getBurjassotClockHour(date: Date = new Date()): number {
  const { hour, minute, second } = getMadridParts(date)
  return hour + minute / 60 + second / 3600
}

/**
 * Converts a fractional hour [0, 24] into a UTC Date corresponding to that wall-clock
 * time in Burjassot (Europe/Madrid) on the reference date's calendar day.
 */
export function dateForBurjassotHour(hour: number, referenceDate: Date = new Date()): Date {
  const { year, month, day } = getMadridParts(referenceDate)
  const normalized = Math.max(0, Math.min(24, hour))
  const totalSeconds = Math.round(normalized * 3600)
  const h = Math.floor(totalSeconds / 3600)
  const m = Math.floor((totalSeconds % 3600) / 60)
  const s = totalSeconds % 60

  let utcMs = Date.UTC(year, month - 1, day, h, m, s)
  for (let i = 0; i < 2; i += 1) {
    const guessParts = getMadridParts(new Date(utcMs))
    const guessLocalMs = Date.UTC(
      guessParts.year,
      guessParts.month - 1,
      guessParts.day,
      guessParts.hour,
      guessParts.minute,
      guessParts.second,
    )
    const targetLocalMs = Date.UTC(year, month - 1, day, h, m, s)
    utcMs += targetLocalMs - guessLocalMs
  }
  return new Date(utcMs)
}

/**
 * Formats a fractional hour [0, 24] as "HH:MM".
 */
export function formatHourHHMM(hour: number): string {
  const normalized = ((hour % 24) + 24) % 24
  const totalMinutes = Math.round(normalized * 60) % (24 * 60)
  const hh = Math.floor(totalMinutes / 60)
  const mm = totalMinutes % 60
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`
}

/**
 * Computes astronomical sun position and derived scene lighting state for a given Date
 * at the Burjassot campus coordinates.
 */
export function computeSolarState(
  date: Date,
  coords: SolarCoordinates = CAMPUS_ORIGIN,
): SolarState {
  const { altitude: altitudeDeg, azimuth: azimuthDeg } = getPosition(
    date,
    coords.lat,
    coords.lon,
  )

  const altitudeRad = altitudeDeg * DEG_TO_RAD
  const azimuthRad = azimuthDeg * DEG_TO_RAD

  const cosAlt = Math.cos(altitudeRad)
  const x = cosAlt * Math.sin(azimuthRad)
  const y = Math.sin(altitudeRad)
  const z = -cosAlt * Math.cos(azimuthRad)

  const isNight = altitudeDeg <= 0
  const isDusk = altitudeDeg > -6 && altitudeDeg <= 6
  const streetLampsOn = altitudeDeg <= STREETLAMP_ALTITUDE_THRESHOLD_DEG

  const dayWeight = smoothstep(0, 45, altitudeDeg)
  const goldenWeight = smoothstep(-2, 12, altitudeDeg)
  const twilightWeight = smoothstep(-12, 0, altitudeDeg)

  const sunIntensity = isNight ? 0 : 0.25 + dayWeight * 2.15
  const sunColor = isNight
    ? '#7c93c9'
    : altitudeDeg < 15
      ? lerpColor('#ff7e39', '#ffdca8', smoothstep(0, 15, altitudeDeg))
      : lerpColor('#ffdca8', '#fff8ed', smoothstep(15, 45, altitudeDeg))

  const ambientColor =
    altitudeDeg < 0
      ? lerpColor('#162038', '#6b5b7b', twilightWeight)
      : lerpColor('#6b5b7b', '#dceafe', goldenWeight)

  const ambientIntensity =
    altitudeDeg < 0
      ? 0.28 + twilightWeight * 0.14
      : 0.42 + smoothstep(0, 25, altitudeDeg) * 0.22

  const hemisphereSkyColor =
    altitudeDeg < 0
      ? lerpColor('#1d2c4f', '#d98a5f', twilightWeight)
      : lerpColor('#d98a5f', '#bae6fd', goldenWeight)

  const hemisphereGroundColor =
    altitudeDeg < 0
      ? lerpColor('#0f172a', '#3b332d', twilightWeight)
      : lerpColor('#3b332d', '#5c7258', goldenWeight)

  const hemisphereIntensity =
    altitudeDeg < 0
      ? 0.34 + twilightWeight * 0.18
      : 0.52 + smoothstep(0, 30, altitudeDeg) * 0.16

  const skyBackgroundColor =
    altitudeDeg < -6
      ? lerpColor('#070d1c', '#1e2c4f', smoothstep(-14, -6, altitudeDeg))
      : altitudeDeg < 0
        ? lerpColor('#1e2c4f', '#d97757', smoothstep(-6, 0, altitudeDeg))
        : altitudeDeg < 14
          ? lerpColor('#d97757', '#9cccf8', smoothstep(0, 14, altitudeDeg))
          : lerpColor('#9cccf8', '#b8d8f8', smoothstep(14, 45, altitudeDeg))

  const statusLabel: SolarPhaseLabel = isNight
    ? isDusk
      ? 'Atardecer / Alba'
      : 'Noche'
    : isDusk
      ? 'Atardecer / Alba'
      : 'Día'

  return {
    direction: [x, y, z],
    altitudeDeg,
    azimuthDeg,
    altitudeRad,
    azimuthRad,
    isNight,
    isDusk,
    streetLampsOn,
    sunColor,
    sunIntensity,
    ambientColor,
    ambientIntensity,
    hemisphereSkyColor,
    hemisphereGroundColor,
    hemisphereIntensity,
    skyBackgroundColor,
    statusLabel,
  }
}
