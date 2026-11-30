import fs from 'node:fs'
import path from 'node:path'

const CAMPUS_ORIGIN = { lat: 39.51225, lon: -0.41935 }
const METERS_PER_DEG_LAT = 111320
const COS_LAT0 = Math.cos((CAMPUS_ORIGIN.lat * Math.PI) / 180)

const SEED_PATH = path.resolve('scripts/osm-burjassot-seed.json')
const OUT_PATH = path.resolve('src/data/campusProps.ts')

const MAX_EXTENT = 580
const CAMPUS_BOUNDS = { minX: -270, maxX: 190, minZ: -120, maxZ: 550 }

function latLonToLocal(lat, lon, elevation = 0) {
  const x = (lon - CAMPUS_ORIGIN.lon) * COS_LAT0 * METERS_PER_DEG_LAT
  const z = -(lat - CAMPUS_ORIGIN.lat) * METERS_PER_DEG_LAT
  return [x, elevation, z]
}

function round2(n) {
  return Math.round(n * 100) / 100
}

function createRng(seed) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function inBounds(x, z, limit = MAX_EXTENT) {
  return Math.abs(x) <= limit && Math.abs(z) <= limit
}

function inCampusFocus(x, z) {
  return (
    x >= CAMPUS_BOUNDS.minX &&
    x <= CAMPUS_BOUNDS.maxX &&
    z >= CAMPUS_BOUNDS.minZ &&
    z <= CAMPUS_BOUNDS.maxZ
  )
}

function pointInPolygon(px, pz, ring) {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, zi] = ring[i]
    const [xj, zj] = ring[j]
    const intersects =
      zi > pz !== zj > pz && px < ((xj - xi) * (pz - zi)) / (zj - zi + 1e-12) + xi
    if (intersects) inside = !inside
  }
  return inside
}

function distToSegmentSq(px, pz, ax, az, bx, bz) {
  const dx = bx - ax
  const dz = bz - az
  const lenSq = dx * dx + dz * dz
  if (lenSq < 1e-8) {
    const ex = px - ax
    const ez = pz - az
    return ex * ex + ez * ez
  }
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / lenSq))
  const cx = ax + t * dx
  const cz = az + t * dz
  const ex = px - cx
  const ez = pz - cz
  return ex * ex + ez * ez
}

function distToRing(px, pz, ring) {
  let minSq = Infinity
  for (let i = 0; i < ring.length; i++) {
    const [ax, az] = ring[i]
    const [bx, bz] = ring[(i + 1) % ring.length]
    const dSq = distToSegmentSq(px, pz, ax, az, bx, bz)
    if (dSq < minSq) minSq = dSq
  }
  return Math.sqrt(minSq)
}

function polygonBBox(ring) {
  let minX = Infinity
  let maxX = -Infinity
  let minZ = Infinity
  let maxZ = -Infinity
  for (const [x, z] of ring) {
    if (x < minX) minX = x
    if (x > maxX) maxX = x
    if (z < minZ) minZ = z
    if (z > maxZ) maxZ = z
  }
  return { minX, maxX, minZ, maxZ }
}

function polygonCentroid(ring) {
  let sx = 0
  let sz = 0
  for (const [x, z] of ring) {
    sx += x
    sz += z
  }
  return [sx / ring.length, sz / ring.length]
}

function hasMinSpacing(px, pz, existing, minDist) {
  const minDistSq = minDist * minDist
  for (const item of existing) {
    const dx = px - item.position[0]
    const dz = pz - item.position[2]
    if (dx * dx + dz * dz < minDistSq) return false
  }
  return true
}

function buildSpatialChecks(osm, nodeMap, wayMap) {
  const buildingPolys = []
  const roadSegments = []

  const addBuilding = (ring) => {
    if (ring.length < 3) return
    const bbox = polygonBBox(ring)
    if (bbox.maxX < -700 || bbox.minX > 700 || bbox.maxZ < -700 || bbox.minZ > 700) return
    buildingPolys.push({ ring, bbox })
  }

  const roadHalfWidths = {
    trunk: 5.5,
    primary: 5.2,
    secondary: 5.0,
    tertiary: 4.8,
    primary_link: 4.5,
    secondary_link: 4.5,
    tertiary_link: 4.5,
    residential: 3.4,
    service: 3.2,
    unclassified: 3.4,
  }

  for (const el of osm.elements) {
    if (el.type === 'way' && el.nodes && el.tags) {
      const pts = el.nodes.map((id) => nodeMap.get(id)).filter(Boolean)
      if (el.tags.building && pts.length >= 3) {
        addBuilding(pts)
      }
      const roadHalf = el.tags.highway ? roadHalfWidths[el.tags.highway] : undefined
      if (roadHalf && pts.length >= 2) {
        for (let i = 0; i < pts.length - 1; i++) {
          const [ax, az] = pts[i]
          const [bx, bz] = pts[i + 1]
          roadSegments.push({ ax, az, bx, bz, clearance: roadHalf + 0.8 })
        }
      }
    } else if (el.type === 'relation' && el.tags?.building && el.members) {
      for (const member of el.members) {
        if (member.type === 'way' && member.role === 'outer') {
          const way = wayMap.get(member.ref)
          if (way?.nodes) {
            const pts = way.nodes.map((id) => nodeMap.get(id)).filter(Boolean)
            addBuilding(pts)
          }
        }
      }
    }
  }

  function isInsideOrNearBuilding(px, pz, margin = 2.0) {
    for (const b of buildingPolys) {
      if (
        px < b.bbox.minX - margin ||
        px > b.bbox.maxX + margin ||
        pz < b.bbox.minZ - margin ||
        pz > b.bbox.maxZ + margin
      ) {
        continue
      }
      if (pointInPolygon(px, pz, b.ring)) return true
      if (margin > 0 && distToRing(px, pz, b.ring) < margin) return true
    }
    return false
  }

  function isOnRoad(px, pz, extra = 0) {
    for (const seg of roadSegments) {
      const c = seg.clearance + extra
      const minX = Math.min(seg.ax, seg.bx) - c
      const maxX = Math.max(seg.ax, seg.bx) + c
      const minZ = Math.min(seg.az, seg.bz) - c
      const maxZ = Math.max(seg.az, seg.bz) + c
      if (px < minX || px > maxX || pz < minZ || pz > maxZ) continue
      if (distToSegmentSq(px, pz, seg.ax, seg.az, seg.bx, seg.bz) < c * c) return true
    }
    return false
  }

  function isClearGround(px, pz, buildingMargin = 2.0, roadExtra = 0) {
    return (
      inBounds(px, pz) &&
      !isInsideOrNearBuilding(px, pz, buildingMargin) &&
      !isOnRoad(px, pz, roadExtra)
    )
  }

  return { isInsideOrNearBuilding, isOnRoad, isClearGround }
}

function samplePolyline(pts, spacingMeters) {
  const samples = []
  let acc = spacingMeters * 0.4
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i]
    const [bx, bz] = pts[i + 1]
    const dx = bx - ax
    const dz = bz - az
    const segLen = Math.hypot(dx, dz)
    if (segLen < 0.5) continue
    const nx = -dz / segLen
    const nz = dx / segLen
    let dist = acc
    while (dist <= segLen) {
      const t = dist / segLen
      samples.push({
        x: ax + dx * t,
        z: az + dz * t,
        nx,
        nz,
      })
      dist += spacingMeters
    }
    acc = dist - segLen
  }
  return samples
}

function main() {
  if (!fs.existsSync(SEED_PATH)) {
    throw new Error(`Missing OSM seed file at ${SEED_PATH}`)
  }

  const osm = JSON.parse(fs.readFileSync(SEED_PATH, 'utf8'))
  const rng = createRng(20260401)
  const nodeMap = new Map()
  const rawNodeMap = new Map()
  const wayMap = new Map()

  for (const el of osm.elements) {
    if (el.type === 'node') {
      const [x, , z] = latLonToLocal(el.lat, el.lon, 0)
      nodeMap.set(el.id, [x, z])
      rawNodeMap.set(el.id, el)
    } else if (el.type === 'way') {
      wayMap.set(el.id, el)
    }
  }

  const { isClearGround } = buildSpatialChecks(osm, nodeMap, wayMap)

  // 1. Fountains: OSM amenity=drinking_water / fountain + curated Burjassot campus fountains
  const fountains = []
  let osmFountainCount = 0

  for (const el of osm.elements) {
    const isFountain =
      el.tags?.amenity === 'drinking_water' || el.tags?.amenity === 'fountain'
    if (!isFountain) continue
    let coords = null
    if (el.type === 'node') {
      const [x, , z] = latLonToLocal(el.lat, el.lon, 0)
      coords = [x, z]
    } else if (el.type === 'way' && el.nodes) {
      const pts = el.nodes.map((id) => nodeMap.get(id)).filter(Boolean)
      if (pts.length >= 3) coords = polygonCentroid(pts)
    }
    if (coords && isClearGround(coords[0], coords[1], 1.5, 0.3)) {
      fountains.push({
        id: `fountain-osm-${el.id}`,
        position: [round2(coords[0]), 0, round2(coords[1])],
        scale: el.tags.amenity === 'fountain' ? 1.2 : 0.85,
      })
      osmFountainCount++
    }
  }

  const curatedFountains = [
    { id: 'fountain-origin-plaza', x: -16, z: -24, scale: 1.0 },
    { id: 'fountain-biblioteca-plaza', x: -194, z: 306, scale: 1.05 },
    { id: 'fountain-aulario-esplanade', x: -72, z: 150, scale: 1.1 },
    { id: 'fountain-cafeteria-central', x: -112, z: 344, scale: 1.25 },
    { id: 'fountain-farmacia-garden', x: -78, z: 356, scale: 0.95 },
    { id: 'fountain-ciencias-courtyard', x: -96, z: 420, scale: 1.15 },
    { id: 'fountain-quimica-plaza', x: 16, z: 454, scale: 1.0 },
  ]

  for (const f of curatedFountains) {
    if (
      isClearGround(f.x, f.z, 1.8, 0.4) &&
      hasMinSpacing(f.x, f.z, fountains, 10)
    ) {
      fountains.push({
        id: f.id,
        position: [round2(f.x), 0, round2(f.z)],
        scale: f.scale,
      })
    }
  }

  // 2. Benches: OSM amenity=bench + curated campus plaza benches
  const benches = []
  let osmBenchCount = 0

  for (const el of osm.elements) {
    if (el.type === 'node' && el.tags?.amenity === 'bench') {
      const [x, y, z] = latLonToLocal(el.lat, el.lon, 0)
      if (isClearGround(x, z, 1.2, 0.2) && hasMinSpacing(x, z, benches, 2.5)) {
        benches.push({
          id: `bench-osm-${el.id}`,
          position: [round2(x), y, round2(z)],
          scale: 1,
        })
        osmBenchCount++
      }
    }
  }

  const curatedBenches = [
    // Origin plaza
    { id: 'bench-origin-1', x: -12, z: -20 },
    { id: 'bench-origin-2', x: -20, z: -20 },
    { id: 'bench-origin-3', x: 8, z: -28 },
    // Aulario Interfacultativo esplanade
    { id: 'bench-aulario-1', x: -148, z: 162 },
    { id: 'bench-aulario-2', x: -76, z: 154 },
    { id: 'bench-aulario-3', x: -66, z: 148 },
    // Biblioteca Eduard Boscà & Hivernacles
    { id: 'bench-biblio-1', x: -188, z: 302 },
    { id: 'bench-biblio-2', x: -188, z: 294 },
    { id: 'bench-hivernacles-1', x: -202, z: 252 },
    { id: 'bench-hivernacles-2', x: -194, z: 244 },
    // Farmàcia plaza
    { id: 'bench-farmacia-1', x: -96, z: 356 },
    { id: 'bench-farmacia-2', x: -86, z: 356 },
    // Cafetería terrace & central campus spine
    { id: 'bench-cafeteria-1', x: -132, z: 332 },
    { id: 'bench-cafeteria-2', x: -124, z: 338 },
    { id: 'bench-spine-1', x: -106, z: 350 },
    { id: 'bench-spine-2', x: -92, z: 368 },
    { id: 'bench-spine-3', x: -65, z: 368 },
    { id: 'bench-spine-4', x: -45, z: 368 },
    // Física, Matemàtiques, Biología, Química courtyards
    { id: 'bench-matematiques-1', x: -116, z: 424 },
    { id: 'bench-matematiques-2', x: -102, z: 424 },
    { id: 'bench-biologia-1', x: -138, z: 520 },
    { id: 'bench-biologia-2', x: -124, z: 520 },
    { id: 'bench-fisica-1', x: -52, z: 416 },
    { id: 'bench-fisica-2', x: -38, z: 416 },
    { id: 'bench-quimica-1', x: 10, z: 458 },
    { id: 'bench-quimica-2', x: 22, z: 458 },
  ]

  for (const b of curatedBenches) {
    if (
      isClearGround(b.x, b.z, 1.4, 0.3) &&
      hasMinSpacing(b.x, b.z, benches, 3.0) &&
      hasMinSpacing(b.x, b.z, fountains, 2.5)
    ) {
      benches.push({
        id: b.id,
        position: [round2(b.x), 0, round2(b.z)],
        scale: 1,
      })
    }
  }

  const greenWays = osm.elements.filter(
    (el) =>
      el.type === 'way' &&
      el.nodes &&
      el.tags &&
      (el.tags.natural === 'wood' || el.tags.leisure === 'garden' || el.tags.leisure === 'park'),
  )

  // Add garden-edge benches in campus gardens
  for (const way of greenWays) {
    if (way.tags.leisure !== 'garden' || benches.length >= 34) continue
    const ring = way.nodes.map((id) => nodeMap.get(id)).filter(Boolean)
    if (ring.length < 3) continue
    const [cx, cz] = polygonCentroid(ring)
    if (!inCampusFocus(cx, cz)) continue
    if (
      isClearGround(cx, cz, 1.5, 0.4) &&
      hasMinSpacing(cx, cz, benches, 16) &&
      hasMinSpacing(cx, cz, fountains, 3.0)
    ) {
      benches.push({
        id: `bench-garden-${way.id}`,
        position: [round2(cx), 0, round2(cz)],
        scale: 1,
      })
    }
  }

  // 3. Trees: OSM natural=tree nodes + deterministic sampling in OSM wood/garden/park polygons
  const trees = []
  let osmTreeCount = 0

  for (const el of osm.elements) {
    if (el.type === 'node' && el.tags?.natural === 'tree') {
      const [x, y, z] = latLonToLocal(el.lat, el.lon, 0)
      if (isClearGround(x, z, 1.5, 0) && hasMinSpacing(x, z, trees, 3.0)) {
        trees.push({
          id: `tree-osm-${el.id}`,
          position: [round2(x), y, round2(z)],
          scale: round2(0.9 + rng() * 0.35),
        })
        osmTreeCount++
      }
    }
  }

  for (const way of greenWays) {
    const ring = way.nodes.map((id) => nodeMap.get(id)).filter(Boolean)
    if (ring.length < 3) continue
    const bbox = polygonBBox(ring)
    if (bbox.maxX < -MAX_EXTENT || bbox.minX > MAX_EXTENT || bbox.maxZ < -MAX_EXTENT || bbox.minZ > MAX_EXTENT) {
      continue
    }

    const isCampus = inCampusFocus((bbox.minX + bbox.maxX) / 2, (bbox.minZ + bbox.maxZ) / 2)
    const step = way.tags.natural === 'wood' ? 14 : isCampus ? 12 : 18
    const minSpacing = way.tags.natural === 'wood' ? 9 : isCampus ? 7.5 : 11

    let addedForWay = 0
    for (let gx = bbox.minX + 3; gx <= bbox.maxX - 3; gx += step) {
      for (let gz = bbox.minZ + 3; gz <= bbox.maxZ - 3; gz += step) {
        if (addedForWay >= 26) break
        const jx = gx + (rng() - 0.5) * step * 0.55
        const jz = gz + (rng() - 0.5) * step * 0.55
        if (!pointInPolygon(jx, jz, ring)) continue
        if (!isClearGround(jx, jz, 2.2, 0.5)) continue
        if (!hasMinSpacing(jx, jz, trees, minSpacing)) continue
        if (!hasMinSpacing(jx, jz, fountains, 3.0)) continue
        if (!hasMinSpacing(jx, jz, benches, 2.2)) continue
        trees.push({
          id: `tree-green-${way.id}-${addedForWay + 1}`,
          position: [round2(jx), 0, round2(jz)],
          scale: round2(0.85 + rng() * 0.48),
        })
        addedForWay++
      }
    }
  }

  // Curated campus boulevard / plaza shade trees (ensures lush greenery near campus plazas and origin)
  const campusAvenueTreeSpots = [
    [-165, 210], [-145, 210], [-125, 210], [-105, 210], [-85, 210],
    [-175, 270], [-195, 295], [-160, 325], [-115, 325], [-92, 325],
    [-130, 372], [-102, 372], [-74, 372], [-46, 372], [-18, 372],
    [-162, 392], [-122, 392], [-84, 392], [-44, 392], [-16, 425],
    [-88, 465], [-108, 495], [-68, 495], [-42, 495], [38, 470],
    [-26, -28], [-8, -34], [18, -32], [32, -18], [-28, 12],
  ]
  for (let i = 0; i < campusAvenueTreeSpots.length; i++) {
    const [tx, tz] = campusAvenueTreeSpots[i]
    if (!isClearGround(tx, tz, 2.2, 0.5)) continue
    if (!hasMinSpacing(tx, tz, trees, 6.5)) continue
    if (!hasMinSpacing(tx, tz, fountains, 3.0)) continue
    if (!hasMinSpacing(tx, tz, benches, 2.2)) continue
    trees.push({
      id: `tree-campus-${i + 1}`,
      position: [round2(tx), 0, round2(tz)],
      scale: round2(0.92 + rng() * 0.35),
    })
  }

  // 4. Street Lamps: OSM highway=street_lamp + procedural spacing along campus paths
  const streetLamps = []
  let osmLampCount = 0

  for (const el of osm.elements) {
    if (el.type === 'node' && el.tags?.highway === 'street_lamp') {
      const [x, y, z] = latLonToLocal(el.lat, el.lon, 0)
      if (isClearGround(x, z, 1.2, -0.5) && hasMinSpacing(x, z, streetLamps, 10)) {
        streetLamps.push({
          id: `lamp-osm-${el.id}`,
          position: [round2(x), y, round2(z)],
          scale: 1,
        })
        osmLampCount++
      }
    }
  }

  // Add perimeter lamps near SolarLighting's origin plaza if clear of buildings/roads
  const originLampSeeds = [
    [-12, -12],
    [12, -12],
    [-12, 12],
    [-24, -4],
  ]
  for (let i = 0; i < originLampSeeds.length; i++) {
    const [lx, lz] = originLampSeeds[i]
    if (isClearGround(lx, lz, 1.4, 0) && hasMinSpacing(lx, lz, streetLamps, 12)) {
      streetLamps.push({
        id: `lamp-origin-${i + 1}`,
        position: [round2(lx), 0, round2(lz)],
        scale: 1,
      })
    }
  }

  const campusPathWays = osm.elements.filter(
    (el) =>
      el.type === 'way' &&
      el.nodes &&
      el.tags &&
      (el.tags.highway === 'footway' ||
        el.tags.highway === 'pedestrian' ||
        el.tags.highway === 'path' ||
        el.tags.highway === 'cycleway'),
  )

  for (const way of campusPathWays) {
    if (streetLamps.length >= 88) break
    const pts = way.nodes.map((id) => nodeMap.get(id)).filter(Boolean)
    if (pts.length < 2) continue
    if (!pts.some(([x, z]) => inCampusFocus(x, z))) continue

    const samples = samplePolyline(pts, 24)
    for (let i = 0; i < samples.length; i++) {
      if (streetLamps.length >= 88) break
      const s = samples[i]
      if (!inCampusFocus(s.x, s.z)) continue
      const side = i % 2 === 0 ? 1 : -1
      const lx = s.x + s.nx * 1.6 * side
      const lz = s.z + s.nz * 1.6 * side
      if (!isClearGround(lx, lz, 1.5, 0)) continue
      if (!hasMinSpacing(lx, lz, streetLamps, 20)) continue
      if (!hasMinSpacing(lx, lz, trees, 2.2)) continue
      if (!hasMinSpacing(lx, lz, fountains, 2.5)) continue
      streetLamps.push({
        id: `lamp-path-${way.id}-${i + 1}`,
        position: [round2(lx), 0, round2(lz)],
        scale: 1,
      })
    }
  }

  const serializeArray = (name, items) => {
    const lines = items.map((item) => {
      const pos = `[${item.position[0]}, ${item.position[1]}, ${item.position[2]}]`
      return item.scale !== undefined
        ? `  { id: '${item.id}', position: ${pos}, scale: ${item.scale} },`
        : `  { id: '${item.id}', position: ${pos} },`
    })
    return `export const ${name}: readonly CampusProp[] = [\n${lines.join('\n')}\n]\n`
  }

  const output = `// Auto-generated by scripts/extract-osm-props.mjs from scripts/osm-burjassot-seed.json
// Do not edit manually; re-run: node scripts/extract-osm-props.mjs

export interface CampusProp {
  readonly id: string
  readonly position: readonly [number, number, number]
  readonly scale?: number
}

${serializeArray('TREES', trees)}
${serializeArray('STREET_LAMPS', streetLamps)}
${serializeArray('BENCHES', benches)}
${serializeArray('FOUNTAINS', fountains)}
export const trees = TREES
export const streetLamps = STREET_LAMPS
export const benches = BENCHES
export const fountains = FOUNTAINS
`

  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true })
  fs.writeFileSync(OUT_PATH, output, 'utf8')

  console.log(
    `Generated ${OUT_PATH}: trees=${trees.length} (osm=${osmTreeCount}), streetLamps=${streetLamps.length} (osm=${osmLampCount}), benches=${benches.length} (osm=${osmBenchCount}), fountains=${fountains.length} (osm=${osmFountainCount})`,
  )
}

main()
