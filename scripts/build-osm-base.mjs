import fs from 'node:fs'
import path from 'node:path'
import * as THREE from 'three'

const CAMPUS_ORIGIN = { lat: 39.51225, lon: -0.41935 }
const METERS_PER_DEG_LAT = 111320
const COS_LAT0 = Math.cos((CAMPUS_ORIGIN.lat * Math.PI) / 180)

const SEED_PATH = path.resolve('scripts/osm-burjassot-seed.json')
const OUT_DIR = path.resolve('public/models/base')
const GROUND_OUT = path.join(OUT_DIR, 'burjassot-ground.glb')
const BLOCKS_OUT = path.join(OUT_DIR, 'burjassot-blocks.glb')

function latLonToLocal(lat, lon) {
  const x = (lon - CAMPUS_ORIGIN.lon) * COS_LAT0 * METERS_PER_DEG_LAT
  const z = -(lat - CAMPUS_ORIGIN.lat) * METERS_PER_DEG_LAT
  return [x, z]
}

/**
 * Minimal pure-Node glTF 2.0 (.glb) binary writer.
 * Accepts an array of { name, positions: Float32Array, normals: Float32Array, indices: Uint32Array, color: [r, g, b, a], roughness?: number, metalness?: number }.
 */
function writeGlb(meshes, outputPath) {
  const bufferChunks = []
  let byteOffset = 0

  const pad4 = (n) => (n + 3) & ~3

  const bufferViews = []
  const accessors = []
  const gltfMeshes = []
  const nodes = []
  const materials = []

  const appendBuffer = (typedArray, target) => {
    const raw = Buffer.from(typedArray.buffer, typedArray.byteOffset, typedArray.byteLength)
    const paddedLen = pad4(raw.length)
    const padBytes = paddedLen - raw.length
    bufferChunks.push(raw)
    if (padBytes > 0) bufferChunks.push(Buffer.alloc(padBytes))

    const bvIndex = bufferViews.length
    bufferViews.push({
      buffer: 0,
      byteOffset,
      byteLength: raw.length,
      ...(target ? { target } : {}),
    })
    byteOffset += paddedLen
    return bvIndex
  }

  for (let i = 0; i < meshes.length; i++) {
    const m = meshes[i]
    if (m.positions.length === 0 || m.indices.length === 0) continue

    // Compute min/max for POSITION accessor (required by glTF 2.0 spec)
    let minX = Infinity, minY = Infinity, minZ = Infinity
    let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity
    for (let j = 0; j < m.positions.length; j += 3) {
      const x = m.positions[j]
      const y = m.positions[j + 1]
      const z = m.positions[j + 2]
      if (x < minX) minX = x
      if (y < minY) minY = y
      if (z < minZ) minZ = z
      if (x > maxX) maxX = x
      if (y > maxY) maxY = y
      if (z > maxZ) maxZ = z
    }

    const posBv = appendBuffer(m.positions, 34962) // ARRAY_BUFFER
    const normBv = appendBuffer(m.normals, 34962)
    const idxBv = appendBuffer(m.indices, 34963) // ELEMENT_ARRAY_BUFFER

    const posAcc = accessors.length
    accessors.push({
      bufferView: posBv,
      componentType: 5126, // FLOAT
      count: m.positions.length / 3,
      type: 'VEC3',
      min: [minX, minY, minZ],
      max: [maxX, maxY, maxZ],
    })

    const normAcc = accessors.length
    accessors.push({
      bufferView: normBv,
      componentType: 5126, // FLOAT
      count: m.normals.length / 3,
      type: 'VEC3',
    })

    const idxAcc = accessors.length
    accessors.push({
      bufferView: idxBv,
      componentType: 5125, // UNSIGNED_INT
      count: m.indices.length,
      type: 'SCALAR',
    })

    const matIndex = materials.length
    materials.push({
      name: `${m.name}-mat`,
      pbrMetallicRoughness: {
        baseColorFactor: m.color,
        metallicFactor: m.metalness ?? 0.05,
        roughnessFactor: m.roughness ?? 0.85,
      },
      doubleSided: m.doubleSided ?? false,
    })

    const meshIndex = gltfMeshes.length
    gltfMeshes.push({
      name: m.name,
      primitives: [
        {
          attributes: { POSITION: posAcc, NORMAL: normAcc },
          indices: idxAcc,
          material: matIndex,
        },
      ],
    })

    nodes.push({
      name: m.name,
      mesh: meshIndex,
    })
  }

  const gltf = {
    asset: { version: '2.0', generator: 'campus-virtual-osm-builder' },
    scene: 0,
    scenes: [{ nodes: nodes.map((_, i) => i) }],
    nodes,
    meshes: gltfMeshes,
    materials,
    accessors,
    bufferViews,
    buffers: [{ byteLength: byteOffset }],
  }

  const jsonStr = JSON.stringify(gltf)
  const jsonBufRaw = Buffer.from(jsonStr, 'utf8')
  const jsonPaddedLen = pad4(jsonBufRaw.length)
  const jsonPad = Buffer.alloc(jsonPaddedLen - jsonBufRaw.length, 0x20) // space-pad JSON chunk
  const jsonChunk = Buffer.concat([jsonBufRaw, jsonPad])

  const binChunk = Buffer.concat(bufferChunks)
  const totalLen = 12 + 8 + jsonChunk.length + 8 + binChunk.length

  const header = Buffer.alloc(12)
  header.writeUInt32LE(0x46546c67, 0) // 'glTF'
  header.writeUInt32LE(2, 4) // version 2
  header.writeUInt32LE(totalLen, 8)

  const jsonHeader = Buffer.alloc(8)
  jsonHeader.writeUInt32LE(jsonChunk.length, 0)
  jsonHeader.writeUInt32LE(0x4e4f534a, 4) // 'JSON'

  const binHeader = Buffer.alloc(8)
  binHeader.writeUInt32LE(binChunk.length, 0)
  binHeader.writeUInt32LE(0x004e4942, 4) // 'BIN\0'

  fs.mkdirSync(path.dirname(outputPath), { recursive: true })
  fs.writeFileSync(outputPath, Buffer.concat([header, jsonHeader, jsonChunk, binHeader, binChunk]))
  console.log(`Wrote ${outputPath} (${(totalLen / 1024).toFixed(1)} KB, ${gltfMeshes.length} meshes)`)
}

class MeshBuilder {
  constructor(name, color, options = {}) {
    this.name = name
    this.color = color
    this.doubleSided = options.doubleSided ?? false
    this.roughness = options.roughness ?? 0.85
    this.metalness = options.metalness ?? 0.05
    this.positions = []
    this.normals = []
    this.indices = []
  }

  addTriangle(a, b, c, normal) {
    const base = this.positions.length / 3
    this.positions.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2])
    this.normals.push(
      normal[0], normal[1], normal[2],
      normal[0], normal[1], normal[2],
      normal[0], normal[1], normal[2],
    )
    this.indices.push(base, base + 1, base + 2)
  }

  addQuad(a, b, c, d, normal) {
    this.addTriangle(a, b, c, normal)
    this.addTriangle(a, c, d, normal)
  }

  addBox(cx, cy, cz, sx, sy, sz) {
    const hx = sx / 2, hy = sy / 2, hz = sz / 2
    const x0 = cx - hx, x1 = cx + hx
    const y0 = cy - hy, y1 = cy + hy
    const z0 = cz - hz, z1 = cz + hz
    // +Y top
    this.addQuad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0])
    // -Y bottom
    this.addQuad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0])
    // +Z front
    this.addQuad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1])
    // -Z back
    this.addQuad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1])
    // +X right
    this.addQuad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0])
    // -X left
    this.addQuad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0])
  }

  addFlatPolygon(ringXZ, y) {
    if (ringXZ.length < 3) return
    const contour = ringXZ.map(([x, z]) => new THREE.Vector2(x, -z))
    if (THREE.ShapeUtils.isClockWise(contour)) {
      contour.reverse()
    }
    const tris = THREE.ShapeUtils.triangulateShape(contour, [])
    for (const [i0, i1, i2] of tris) {
      const p0 = contour[i0]
      const p1 = contour[i1]
      const p2 = contour[i2]
      this.addTriangle([p0.x, y, -p0.y], [p1.x, y, -p1.y], [p2.x, y, -p2.y], [0, 1, 0])
    }
  }

  addExtrudedPolygon(ringXZ, height, yBase = 0) {
    if (ringXZ.length < 3) return
    // Ensure CCW in (x, -z) space (which corresponds to standard 2D CCW for upward +Y normal)
    const contour = ringXZ.map(([x, z]) => new THREE.Vector2(x, -z))
    if (THREE.ShapeUtils.isClockWise(contour)) {
      contour.reverse()
    }

    const tris = THREE.ShapeUtils.triangulateShape(contour, [])
    const yTop = yBase + height

    // Roof (+Y)
    for (const [i0, i1, i2] of tris) {
      const p0 = contour[i0]
      const p1 = contour[i1]
      const p2 = contour[i2]
      this.addTriangle([p0.x, yTop, -p0.y], [p1.x, yTop, -p1.y], [p2.x, yTop, -p2.y], [0, 1, 0])
    }

    // Side walls
    for (let i = 0; i < contour.length; i++) {
      const curr = contour[i]
      const next = contour[(i + 1) % contour.length]
      const ax = curr.x, az = -curr.y
      const bx = next.x, bz = -next.y
      const dx = bx - ax
      const dz = bz - az
      const len = Math.hypot(dx, dz)
      if (len < 1e-4) continue
      // Outward normal for CCW in (x, -z)
      const nx = -dz / len
      const nz = dx / len
      this.addQuad(
        [ax, yBase, az],
        [bx, yBase, bz],
        [bx, yTop, bz],
        [ax, yTop, az],
        [nx, 0, nz],
      )
    }
  }

  addPolylineRibbon(pointsXZ, width, y) {
    if (pointsXZ.length < 2) return
    const halfW = width / 2
    for (let i = 0; i < pointsXZ.length - 1; i++) {
      const [ax, az] = pointsXZ[i]
      const [bx, bz] = pointsXZ[i + 1]
      const dx = bx - ax
      const dz = bz - az
      const len = Math.hypot(dx, dz)
      if (len < 0.05) continue
      const px = (-dz / len) * halfW
      const pz = (dx / len) * halfW
      this.addQuad(
        [ax - px, y, az - pz],
        [ax + px, y, az + pz],
        [bx + px, y, bz + pz],
        [bx - px, y, bz - pz],
        [0, 1, 0],
      )
    }
  }

  build() {
    return {
      name: this.name,
      color: this.color,
      doubleSided: this.doubleSided,
      roughness: this.roughness,
      metalness: this.metalness,
      positions: new Float32Array(this.positions),
      normals: new Float32Array(this.normals),
      indices: new Uint32Array(this.indices),
    }
  }
}

function cleanRing(pts) {
  if (pts.length < 3) return []
  const out = []
  for (const p of pts) {
    const prev = out[out.length - 1]
    if (!prev || Math.hypot(p[0] - prev[0], p[1] - prev[1]) > 0.05) {
      out.push(p)
    }
  }
  if (out.length > 2 && Math.hypot(out[0][0] - out[out.length - 1][0], out[0][1] - out[out.length - 1][1]) < 0.05) {
    out.pop()
  }
  return out
}

function parseHeight(tags = {}) {
  if (tags.height) {
    const parsed = parseFloat(String(tags.height).replace(/[^\d.]/g, ''))
    if (!Number.isNaN(parsed) && parsed > 1) return Math.min(parsed, 80)
  }
  if (tags['building:levels']) {
    const first = parseFloat(String(tags['building:levels']).split(/[;,]/)[0])
    if (!Number.isNaN(first) && first > 0) return Math.min(first * 3.4, 80)
  }
  switch (tags.building) {
    case 'university':
      return 13.5
    case 'school':
      return 9.5
    case 'greenhouse':
      return 4.5
    case 'apartments':
    case 'residential':
      return 12.0
    case 'commercial':
    case 'civic':
      return 8.5
    default:
      return 7.5
  }
}

function main() {
  if (!fs.existsSync(SEED_PATH)) {
    throw new Error(`Missing OSM seed file at ${SEED_PATH}. Run scripts/fetch-osm-burjassot.mjs first.`)
  }

  const osm = JSON.parse(fs.readFileSync(SEED_PATH, 'utf8'))
  const nodeMap = new Map()
  const wayMap = new Map()

  for (const el of osm.elements) {
    if (el.type === 'node') {
      nodeMap.set(el.id, latLonToLocal(el.lat, el.lon))
    } else if (el.type === 'way') {
      wayMap.set(el.id, el)
    }
  }

  // --- 1. Ground GLB ---
  const baseTerrain = new MeshBuilder('campus-terrain-base', [0.46, 0.56, 0.42, 1], { roughness: 0.95 })
  // Solid 1400m x 1400m walkable slab with top surface at y = 0
  baseTerrain.addBox(0, -0.5, 0, 1400, 1.0, 1400)

  const greenZones = new MeshBuilder('campus-green-zones', [0.38, 0.53, 0.34, 1], { roughness: 0.95 })
  const plazaZones = new MeshBuilder('campus-plazas', [0.76, 0.72, 0.66, 1], { roughness: 0.9 })
  const footPaths = new MeshBuilder('campus-footpaths', [0.82, 0.78, 0.72, 1], { roughness: 0.88 })
  const serviceRoads = new MeshBuilder('campus-service-roads', [0.43, 0.45, 0.49, 1], { roughness: 0.85 })
  const mainRoads = new MeshBuilder('campus-main-roads', [0.31, 0.33, 0.37, 1], { roughness: 0.82 })

  for (const el of osm.elements) {
    if (el.type !== 'way' || !el.nodes || !el.tags) continue
    const pts = el.nodes.map((id) => nodeMap.get(id)).filter(Boolean)
    if (pts.length < 2) continue

    const tags = el.tags
    if (tags.leisure === 'park' || tags.landuse === 'grass' || tags.landuse === 'meadow' || tags.landuse === 'recreation_ground') {
      const ring = cleanRing(pts)
      if (ring.length >= 3) greenZones.addFlatPolygon(ring, 0.01)
      continue
    }

    if (tags.amenity === 'parking' || (tags.highway === 'pedestrian' && tags.area === 'yes')) {
      const ring = cleanRing(pts)
      if (ring.length >= 3) plazaZones.addFlatPolygon(ring, 0.015)
      continue
    }

    if (tags.highway) {
      const hw = tags.highway
      if (hw === 'footway' || hw === 'path' || hw === 'cycleway' || hw === 'steps') {
        footPaths.addPolylineRibbon(pts, 2.4, 0.025)
      } else if (hw === 'pedestrian' || hw === 'living_street') {
        plazaZones.addPolylineRibbon(pts, 4.5, 0.02)
      } else if (hw === 'residential' || hw === 'service' || hw === 'unclassified') {
        serviceRoads.addPolylineRibbon(pts, 5.5, 0.022)
      } else if (hw === 'primary' || hw === 'secondary' || hw === 'tertiary' || hw === 'trunk') {
        mainRoads.addPolylineRibbon(pts, 9.0, 0.024)
      }
    }
  }

  writeGlb(
    [
      baseTerrain.build(),
      greenZones.build(),
      plazaZones.build(),
      footPaths.build(),
      serviceRoads.build(),
      mainRoads.build(),
    ],
    GROUND_OUT,
  )

  // --- 2. Building Blocks GLB ---
  const campusBlocks = new MeshBuilder('campus-university-blocks', [0.87, 0.82, 0.74, 1], { roughness: 0.78 })
  const greenhouseBlocks = new MeshBuilder('campus-greenhouse-blocks', [0.66, 0.84, 0.76, 1], { roughness: 0.5 })
  const contextBlocks = new MeshBuilder('campus-context-blocks', [0.76, 0.75, 0.72, 1], { roughness: 0.85 })

  let buildingCount = 0

  const addBuildingRing = (ring, tags) => {
    const cleaned = cleanRing(ring)
    if (cleaned.length < 3) return
    const height = parseHeight(tags)
    if (tags.building === 'greenhouse') {
      greenhouseBlocks.addExtrudedPolygon(cleaned, height, 0)
    } else if (tags.building === 'university' || tags.building === 'school' || tags.name) {
      campusBlocks.addExtrudedPolygon(cleaned, height, 0)
    } else {
      contextBlocks.addExtrudedPolygon(cleaned, height, 0)
    }
    buildingCount++
  }

  for (const el of osm.elements) {
    if (el.type === 'way' && el.tags?.building && el.nodes) {
      const pts = el.nodes.map((id) => nodeMap.get(id)).filter(Boolean)
      addBuildingRing(pts, el.tags)
    } else if (el.type === 'relation' && el.tags?.building && el.members) {
      for (const member of el.members) {
        if (member.type === 'way' && member.role === 'outer') {
          const way = wayMap.get(member.ref)
          if (way && way.nodes) {
            const pts = way.nodes.map((id) => nodeMap.get(id)).filter(Boolean)
            addBuildingRing(pts, el.tags)
          }
        }
      }
    }
  }

  console.log(`Extruded ${buildingCount} OSM building volumes.`)
  writeGlb(
    [campusBlocks.build(), greenhouseBlocks.build(), contextBlocks.build()],
    BLOCKS_OUT,
  )
}

main()
