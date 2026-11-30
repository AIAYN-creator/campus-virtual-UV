import fs from 'node:fs'
import path from 'node:path'
import * as THREE from 'three'
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'

// Polyfill FileReader for GLTFExporter binary export in Node.js
if (typeof globalThis.FileReader === 'undefined') {
  globalThis.FileReader = class FileReader {
    readAsArrayBuffer(blob) {
      blob
        .arrayBuffer()
        .then((buf) => {
          this.result = buf
          if (typeof this.onloadend === 'function') this.onloadend()
        })
        .catch((err) => {
          if (typeof this.onerror === 'function') this.onerror(err)
        })
    }
  }
}

const OUT_DIR = path.resolve('public/models/buildings')

function makeMat(name, hex, options = {}) {
  return new THREE.MeshStandardMaterial({
    name,
    color: hex,
    roughness: options.roughness ?? 0.82,
    metalness: options.metalness ?? 0.08,
    transparent: options.transparent ?? false,
    opacity: options.opacity ?? 1.0,
    side: options.doubleSided ? THREE.DoubleSide : THREE.FrontSide,
  })
}

const PALETTE = {
  limestone: makeMat('limestone', 0xe6dfd3, { roughness: 0.86 }),
  warmConcrete: makeMat('warm-concrete', 0xd7d1c7, { roughness: 0.88 }),
  plinth: makeMat('plinth-stone', 0x9b958c, { roughness: 0.9 }),
  darkSlate: makeMat('dark-slate', 0x3b4048, { roughness: 0.72, metalness: 0.2 }),
  steel: makeMat('brushed-steel', 0x76808a, { roughness: 0.45, metalness: 0.55 }),
  glass: makeMat('architectural-glass', 0x5c8aa8, { roughness: 0.18, metalness: 0.35 }),
  greenhouseGlass: makeMat('greenhouse-glass', 0x9bd4c8, {
    roughness: 0.14,
    metalness: 0.1,
    transparent: true,
    opacity: 0.68,
    doubleSided: true,
  }),
  wood: makeMat('warm-wood', 0xb07d4f, { roughness: 0.78 }),
  terracotta: makeMat('terracotta', 0xc96b45, { roughness: 0.8 }),
  awningCream: makeMat('awning-cream', 0xf3ece0, { roughness: 0.85 }),
  soil: makeMat('planter-soil', 0x594233, { roughness: 0.95 }),
  foliage: makeMat('planter-foliage', 0x4f8a4b, { roughness: 0.88 }),
  solar: makeMat('solar-panel', 0x1e3554, { roughness: 0.25, metalness: 0.45 }),
  // Faculty & building accents
  accentLibrary: makeMat('accent-library', 0x2f5d7c, { roughness: 0.65 }),
  accentAulario: makeMat('accent-aulario', 0xd07a32, { roughness: 0.7 }),
  accentFarmacia: makeMat('accent-farmacia', 0x2e8555, { roughness: 0.7 }),
  accentBiologia: makeMat('accent-biologia', 0x3c9178, { roughness: 0.7 }),
  accentQuimica: makeMat('accent-quimica', 0xd49a2a, { roughness: 0.68 }),
  accentFisica: makeMat('accent-fisica', 0x2970b8, { roughness: 0.65 }),
  accentMates: makeMat('accent-mates', 0x9e3445, { roughness: 0.7 }),
}

/**
 * Helper to create a box whose bottom sits at yBase (pivot-friendly Y-up).
 */
function addBox(parent, name, w, h, d, x, yBase, z, material) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material)
  mesh.name = name
  mesh.position.set(x, yBase + h / 2, z)
  parent.add(mesh)
  return mesh
}

function addCylinder(parent, name, rTop, rBot, h, segs, x, yBase, z, material) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, segs), material)
  mesh.name = name
  mesh.position.set(x, yBase + h / 2, z)
  parent.add(mesh)
  return mesh
}

function addWindowBands(parent, prefix, width, depth, levels, floorHeight, startY, glassMat, mullionMat) {
  for (let lvl = 0; lvl < levels; lvl++) {
    const y = startY + lvl * floorHeight
    // Front & back bands
    addBox(parent, `${prefix}-win-fb-${lvl}`, width - 1.6, 1.45, depth + 0.14, 0, y, 0, glassMat)
    // Left & right bands
    addBox(parent, `${prefix}-win-lr-${lvl}`, width + 0.14, 1.45, depth - 1.6, 0, y, 0, glassMat)
    // Subtle horizontal sill/lintel
    addBox(parent, `${prefix}-sill-${lvl}`, width + 0.22, 0.18, depth + 0.22, 0, y - 0.18, 0, mullionMat)
  }
}

function addVerticalFins(parent, prefix, count, spanWidth, finHeight, yBase, zPos, material) {
  const step = spanWidth / (count - 1)
  const startX = -spanWidth / 2
  for (let i = 0; i < count; i++) {
    addBox(parent, `${prefix}-fin-${i}`, 0.26, finHeight, 0.5, startX + i * step, yBase, zPos, material)
  }
}

function buildBiblioteca() {
  const g = new THREE.Group()
  g.name = 'biblioteca-eduard-bosca'

  // Base plinth & entrance steps
  addBox(g, 'plinth', 35, 0.5, 22, 0, 0, 0, PALETTE.plinth)
  addBox(g, 'steps-1', 12, 0.25, 3.2, 0, 0, 12.2, PALETTE.plinth)
  addBox(g, 'steps-2', 11, 0.25, 2.2, 0, 0.25, 11.7, PALETTE.plinth)

  // Main body (3 levels)
  addBox(g, 'main-body', 33, 13.0, 20, 0, 0.5, 0, PALETTE.limestone)
  addWindowBands(g, 'bib', 33, 20, 3, 3.8, 1.8, PALETTE.glass, PALETTE.warmConcrete)

  // Signature front glazed atrium & vertical fins
  addBox(g, 'front-atrium', 11, 12.6, 1.8, 0, 0.5, 10.2, PALETTE.glass)
  addBox(g, 'atrium-frame', 11.6, 0.7, 2.2, 0, 12.8, 10.2, PALETTE.accentLibrary)
  addVerticalFins(g, 'bib-front', 7, 29, 11.8, 1.0, 10.15, PALETTE.warmConcrete)

  // Entrance canopy + columns
  addBox(g, 'canopy', 12.6, 0.55, 4.4, 0, 4.4, 12.2, PALETTE.accentLibrary)
  addCylinder(g, 'col-l', 0.22, 0.22, 4.0, 8, -5.2, 0.5, 13.7, PALETTE.steel)
  addCylinder(g, 'col-r', 0.22, 0.22, 4.0, 8, 5.2, 0.5, 13.7, PALETTE.steel)

  // Roof parapet, skylight & solar array
  addBox(g, 'roof-parapet', 33.4, 0.65, 20.4, 0, 13.5, 0, PALETTE.darkSlate)
  addBox(g, 'skylight-base', 14, 1.1, 7, 0, 14.15, -1, PALETTE.steel)
  addBox(g, 'skylight-glass', 13.2, 0.5, 6.2, 0, 15.25, -1, PALETTE.glass)
  addBox(g, 'hvac-unit', 4.5, 1.4, 3.2, -9.5, 14.15, -4.5, PALETTE.steel)

  return g
}

function buildAulario() {
  const g = new THREE.Group()
  g.name = 'aulario-interfacultativo'

  // Central plinth
  addBox(g, 'plinth', 40, 0.5, 25, 0, 0, 0, PALETTE.plinth)
  addBox(g, 'entrance-steps', 14, 0.45, 3.5, 0, 0, 13.5, PALETTE.plinth)

  // West & East wings + central connector
  addBox(g, 'west-wing', 13, 12.2, 23, -12.5, 0.5, 0, PALETTE.warmConcrete)
  addBox(g, 'east-wing', 13, 12.2, 23, 12.5, 0.5, 0, PALETTE.warmConcrete)
  addBox(g, 'center-hall', 14, 11.4, 15, 0, 0.5, -1.5, PALETTE.limestone)

  // Window bands on wings
  for (let lvl = 0; lvl < 3; lvl++) {
    const y = 1.8 + lvl * 3.5
    addBox(g, `w-win-${lvl}`, 13.2, 1.35, 21.2, -12.5, y, 0, PALETTE.glass)
    addBox(g, `e-win-${lvl}`, 13.2, 1.35, 21.2, 12.5, y, 0, PALETTE.glass)
    addBox(g, `c-win-${lvl}`, 12.4, 1.45, 15.2, 0, y, -1.5, PALETTE.glass)
  }

  // Entrance canopy & orange-terracotta accent fascia
  addBox(g, 'canopy', 13.5, 0.6, 5.2, 0, 4.3, 8.2, PALETTE.accentAulario)
  addCylinder(g, 'canopy-col-l', 0.24, 0.24, 3.8, 8, -5.6, 0.5, 10.2, PALETTE.steel)
  addCylinder(g, 'canopy-col-r', 0.24, 0.24, 3.8, 8, 5.6, 0.5, 10.2, PALETTE.steel)
  addBox(g, 'roof-trim-w', 13.4, 0.55, 23.4, -12.5, 12.7, 0, PALETTE.accentAulario)
  addBox(g, 'roof-trim-e', 13.4, 0.55, 23.4, 12.5, 12.7, 0, PALETTE.accentAulario)
  addBox(g, 'penthouse', 8.5, 1.8, 6.5, 0, 11.9, -2.0, PALETTE.darkSlate)

  return g
}

function buildScienceFaculty(id, accentMat, variant) {
  const g = new THREE.Group()
  g.name = id

  const w = variant.width
  const h = variant.height
  const d = variant.depth

  // Plinth + main volume
  addBox(g, 'plinth', w + 1.6, 0.5, d + 1.6, 0, 0, 0, PALETTE.plinth)
  addBox(g, 'main-body', w, h, d, 0, 0.5, 0, variant.wallMat)

  // Window bands
  addWindowBands(g, id, w, d, variant.levels, variant.floorHeight, 1.8, PALETTE.glass, PALETTE.warmConcrete)

  // Signature faculty accent band & entrance portal
  addBox(g, 'accent-fascia', w + 0.35, 0.85, d + 0.35, 0, h - 0.35, 0, accentMat)
  addBox(g, 'portal-frame', 8.2, 5.0, 2.0, 0, 0.5, d / 2 + 0.7, accentMat)
  addBox(g, 'portal-glass', 6.4, 4.1, 2.15, 0, 0.5, d / 2 + 0.75, PALETTE.glass)
  addBox(g, 'entrance-canopy', 9.2, 0.42, 3.2, 0, 4.6, d / 2 + 1.8, PALETTE.darkSlate)

  // Brise-soleil fins on front
  addVerticalFins(g, `${id}-brise`, variant.finCount, w - 3, h - 1.8, 1.2, d / 2 + 0.25, PALETTE.warmConcrete)

  // Distinct rooftop details per faculty
  addBox(g, 'roof-parapet', w + 0.4, 0.5, d + 0.4, 0, h + 0.5, 0, PALETTE.darkSlate)

  if (variant.roofStyle === 'fume-stacks') {
    for (let i = -1; i <= 1; i++) {
      addCylinder(g, `stack-${i}`, 0.55, 0.65, 2.6, 10, i * 5.5, h + 1.0, -2.5, PALETTE.steel)
    }
    addBox(g, 'lab-penthouse', 10, 1.8, 6, 4, h + 1.0, 2.5, PALETTE.warmConcrete)
  } else if (variant.roofStyle === 'observatory') {
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(2.6, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      PALETTE.steel,
    )
    dome.name = 'optics-dome'
    dome.position.set(w * 0.22, h + 1.0, -1.5)
    g.add(dome)
    addBox(g, 'solar-1', 7, 0.25, 3.2, -w * 0.2, h + 1.2, 1.5, PALETTE.solar)
  } else if (variant.roofStyle === 'clerestory') {
    addBox(g, 'clerestory', w * 0.52, 1.6, 5.5, 0, h + 1.0, 0, PALETTE.glass)
    addBox(g, 'clerestory-cap', w * 0.55, 0.35, 6.0, 0, h + 2.6, 0, accentMat)
  } else {
    addBox(g, 'roof-machinery', 8.0, 1.6, 5.0, -w * 0.18, h + 1.0, -1.2, PALETTE.steel)
    addBox(g, 'roof-skylight', 9.0, 0.9, 4.5, w * 0.18, h + 1.0, 1.2, PALETTE.glass)
  }

  return g
}

function buildCafeteria() {
  const g = new THREE.Group()
  g.name = 'cafeteria-campus'

  // Raised terrace deck
  addBox(g, 'terrace-slab', 22, 0.35, 16, 0, 0, 0, PALETTE.plinth)
  // Main pavilion volume
  addBox(g, 'pavilion-body', 18, 5.2, 9, 0, 0.35, -2.5, PALETTE.limestone)
  addBox(g, 'pavilion-glass', 15.5, 3.6, 9.2, 0, 0.9, -2.5, PALETTE.glass)
  addBox(g, 'roof-overhang', 20.5, 0.5, 11.5, 0, 5.55, -1.5, PALETTE.terracotta)

  // Pergola awning over outdoor seating terrace
  addBox(g, 'awning-beam-main', 18.5, 0.32, 5.4, 0, 3.6, 4.8, PALETTE.awningCream)
  for (const x of [-8.4, -2.8, 2.8, 8.4]) {
    addCylinder(g, `pergola-post-${x}`, 0.14, 0.14, 3.3, 8, x, 0.35, 7.1, PALETTE.darkSlate)
  }

  // Low-poly outdoor tables & benches
  const tablePositions = [
    [-5.5, 4.5],
    [0, 4.5],
    [5.5, 4.5],
    [-2.8, 6.2],
    [2.8, 6.2],
  ]
  tablePositions.forEach(([tx, tz], idx) => {
    addCylinder(g, `table-leg-${idx}`, 0.1, 0.25, 0.72, 6, tx, 0.35, tz, PALETTE.darkSlate)
    addCylinder(g, `table-top-${idx}`, 0.65, 0.65, 0.08, 10, tx, 1.07, tz, PALETTE.wood)
    addBox(g, `bench-l-${idx}`, 0.35, 0.42, 0.9, tx - 0.85, 0.35, tz, PALETTE.wood)
    addBox(g, `bench-r-${idx}`, 0.35, 0.42, 0.9, tx + 0.85, 0.35, tz, PALETTE.wood)
  })

  return g
}

function buildHivernacles() {
  const g = new THREE.Group()
  g.name = 'hivernacles-biblioteca'

  // Concrete pad
  addBox(g, 'pad', 18.4, 0.25, 12.6, 0, 0, 0, PALETTE.plinth)

  // 3 parallel pitched-roof greenhouse bays along X
  const bayWidth = 5.4
  const bayLength = 11.2
  const wallH = 2.6
  const ridgeH = 1.65

  for (let b = -1; b <= 1; b++) {
    const cx = b * (bayWidth + 0.35)
    // Low masonry knee wall
    addBox(g, `bay-${b}-knee`, bayWidth, 0.75, bayLength, cx, 0.25, 0, PALETTE.warmConcrete)
    // Glazed wall box
    addBox(g, `bay-${b}-glass-walls`, bayWidth - 0.16, wallH, bayLength - 0.16, cx, 1.0, 0, PALETTE.greenhouseGlass)

    // Pitched roof prism using ExtrudeGeometry
    const shape = new THREE.Shape()
    const hw = bayWidth / 2
    shape.moveTo(-hw, 0)
    shape.lineTo(hw, 0)
    shape.lineTo(0, ridgeH)
    shape.closePath()

    const roofGeo = new THREE.ExtrudeGeometry(shape, { depth: bayLength, bevelEnabled: false })
    roofGeo.translate(0, 0, -bayLength / 2)
    const roofMesh = new THREE.Mesh(roofGeo, PALETTE.greenhouseGlass)
    roofMesh.name = `bay-${b}-roof`
    roofMesh.position.set(cx, 1.0 + wallH, 0)
    g.add(roofMesh)

    // Steel ridge beam & end ribs
    addBox(g, `bay-${b}-ridge`, 0.16, 0.18, bayLength + 0.2, cx, 1.0 + wallH + ridgeH - 0.05, 0, PALETTE.steel)
    for (const zRib of [-bayLength / 2, 0, bayLength / 2]) {
      addBox(g, `bay-${b}-rib-l-${zRib}`, 0.14, wallH, 0.14, cx - hw + 0.08, 1.0, zRib, PALETTE.steel)
      addBox(g, `bay-${b}-rib-r-${zRib}`, 0.14, wallH, 0.14, cx + hw - 0.08, 1.0, zRib, PALETTE.steel)
    }

    // Interior botanical planter beds
    addBox(g, `bay-${b}-soil`, bayWidth - 1.6, 0.55, bayLength - 1.8, cx, 0.25, 0, PALETTE.soil)
    addBox(g, `bay-${b}-plants`, bayWidth - 1.8, 0.65, bayLength - 2.0, cx, 0.8, 0, PALETTE.foliage)
  }

  return g
}

function buildModels() {
  return [
    { id: 'biblioteca-eduard-bosca', group: buildBiblioteca() },
    { id: 'aulario-interfacultativo', group: buildAulario() },
    {
      id: 'fac-farmacia',
      group: buildScienceFaculty('fac-farmacia', PALETTE.accentFarmacia, {
        width: 32,
        height: 13.2,
        depth: 18,
        levels: 3,
        floorHeight: 3.7,
        finCount: 8,
        wallMat: PALETTE.limestone,
        roofStyle: 'fume-stacks',
      }),
    },
    {
      id: 'fac-biologia',
      group: buildScienceFaculty('fac-biologia', PALETTE.accentBiologia, {
        width: 30,
        height: 13.0,
        depth: 17.5,
        levels: 3,
        floorHeight: 3.7,
        finCount: 7,
        wallMat: PALETTE.warmConcrete,
        roofStyle: 'standard',
      }),
    },
    {
      id: 'fac-quimica',
      group: buildScienceFaculty('fac-quimica', PALETTE.accentQuimica, {
        width: 32,
        height: 14.0,
        depth: 18.5,
        levels: 3,
        floorHeight: 3.9,
        finCount: 8,
        wallMat: PALETTE.limestone,
        roofStyle: 'fume-stacks',
      }),
    },
    {
      id: 'fac-fisica',
      group: buildScienceFaculty('fac-fisica', PALETTE.accentFisica, {
        width: 28,
        height: 12.8,
        depth: 17.0,
        levels: 3,
        floorHeight: 3.6,
        finCount: 7,
        wallMat: PALETTE.warmConcrete,
        roofStyle: 'observatory',
      }),
    },
    {
      id: 'fac-matematiques',
      group: buildScienceFaculty('fac-matematiques', PALETTE.accentMates, {
        width: 26,
        height: 12.4,
        depth: 16.5,
        levels: 3,
        floorHeight: 3.5,
        finCount: 6,
        wallMat: PALETTE.limestone,
        roofStyle: 'clerestory',
      }),
    },
    { id: 'cafeteria-campus', group: buildCafeteria() },
    { id: 'hivernacles-biblioteca', group: buildHivernacles() },
  ]
}

async function exportGlb(group, outPath) {
  const scene = new THREE.Scene()
  scene.add(group)
  const exporter = new GLTFExporter()

  const arrayBuffer = await new Promise((resolve, reject) => {
    exporter.parse(
      scene,
      (result) => resolve(result),
      (err) => reject(err),
      { binary: true },
    )
  })

  fs.mkdirSync(path.dirname(outPath), { recursive: true })
  fs.writeFileSync(outPath, Buffer.from(arrayBuffer))
  const kb = (arrayBuffer.byteLength / 1024).toFixed(1)
  console.log(`Wrote ${outPath} (${kb} KB)`)
}

async function main() {
  const models = buildModels()
  for (const { id, group } of models) {
    const outPath = path.join(OUT_DIR, `${id}.glb`)
    await exportGlb(group, outPath)
  }
  console.log(`Generated ${models.length} hero building GLB models.`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
