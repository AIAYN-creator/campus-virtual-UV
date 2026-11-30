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
  terraceTile: makeMat('terrace-tile', 0xc9bfb0, { roughness: 0.86 }),
  darkSlate: makeMat('dark-slate', 0x3b4048, { roughness: 0.72, metalness: 0.2 }),
  mullion: makeMat('anodized-mullion', 0x2b313a, { roughness: 0.48, metalness: 0.45 }),
  steel: makeMat('brushed-steel', 0x76808a, { roughness: 0.45, metalness: 0.55 }),
  domeWhite: makeMat('observatory-dome', 0xedeff2, { roughness: 0.35, metalness: 0.25 }),
  glass: makeMat('architectural-glass', 0x5c8aa8, { roughness: 0.16, metalness: 0.38 }),
  curtainGlass: makeMat('curtain-glass', 0x4b7c9c, { roughness: 0.12, metalness: 0.45 }),
  greenhouseGlass: makeMat('greenhouse-glass', 0x9bd4c8, {
    roughness: 0.12,
    metalness: 0.14,
    transparent: true,
    opacity: 0.54,
    doubleSided: true,
  }),
  wood: makeMat('warm-wood', 0xb07d4f, { roughness: 0.78 }),
  darkWood: makeMat('dark-wood', 0x7a5232, { roughness: 0.8 }),
  terracotta: makeMat('terracotta', 0xc96b45, { roughness: 0.8 }),
  awningCream: makeMat('awning-cream', 0xf3ece0, { roughness: 0.85 }),
  soil: makeMat('planter-soil', 0x594233, { roughness: 0.95 }),
  foliage: makeMat('planter-foliage', 0x4f8a4b, { roughness: 0.88 }),
  foliageBright: makeMat('planter-foliage-bright', 0x67a65c, { roughness: 0.85 }),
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
    addBox(parent, `${prefix}-win-fb-${lvl}`, width - 1.6, 1.5, depth + 0.14, 0, y, 0, glassMat)
    // Left & right bands
    addBox(parent, `${prefix}-win-lr-${lvl}`, width + 0.14, 1.5, depth - 1.6, 0, y, 0, glassMat)
    // Subtle horizontal sill/lintel
    addBox(parent, `${prefix}-sill-${lvl}`, width + 0.24, 0.18, depth + 0.24, 0, y - 0.18, 0, mullionMat)
  }
}

function addVerticalFins(parent, prefix, count, spanWidth, finHeight, yBase, zPos, material, finWidth = 0.26, finDepth = 0.5) {
  if (count <= 1) return
  const step = spanWidth / (count - 1)
  const startX = -spanWidth / 2
  for (let i = 0; i < count; i++) {
    addBox(parent, `${prefix}-fin-${i}`, finWidth, finHeight, finDepth, startX + i * step, yBase, zPos, material)
  }
}

function addCurtainWallBays(parent, prefix, bayCount, spanWidth, height, yBase, zPos, glassMat, mullionMat) {
  const bayW = spanWidth / bayCount
  const startX = -spanWidth / 2 + bayW / 2
  for (let i = 0; i < bayCount; i++) {
    const bx = startX + i * bayW
    addBox(parent, `${prefix}-bay-${i}`, bayW - 0.24, height, 0.24, bx, yBase, zPos, glassMat)
  }
  addVerticalFins(parent, `${prefix}-mullion`, bayCount + 1, spanWidth, height + 0.2, yBase - 0.1, zPos + 0.08, mullionMat, 0.22, 0.36)
}

function addRailing(parent, prefix, width, depth, yBase, railMat) {
  const railH = 0.95
  const postT = 0.08
  addBox(parent, `${prefix}-rail-f`, width, 0.08, 0.08, 0, yBase + railH, depth / 2, railMat)
  addBox(parent, `${prefix}-rail-b`, width, 0.08, 0.08, 0, yBase + railH, -depth / 2, railMat)
  addBox(parent, `${prefix}-rail-l`, 0.08, 0.08, depth, -width / 2, yBase + railH, 0, railMat)
  addBox(parent, `${prefix}-rail-r`, 0.08, 0.08, depth, width / 2, yBase + railH, 0, railMat)
  for (const px of [-width / 2, 0, width / 2]) {
    addBox(parent, `${prefix}-post-f-${px}`, postT, railH, postT, px, yBase, depth / 2, railMat)
    addBox(parent, `${prefix}-post-b-${px}`, postT, railH, postT, px, yBase, -depth / 2, railMat)
  }
}

function buildBiblioteca() {
  const g = new THREE.Group()
  g.name = 'biblioteca-eduard-bosca'

  // Base plinth, wide entrance steps & flanking planters
  addBox(g, 'plinth', 35, 0.5, 22, 0, 0, 0, PALETTE.plinth)
  addBox(g, 'steps-1', 14.4, 0.25, 3.2, 0, 0, 12.1, PALETTE.plinth)
  addBox(g, 'steps-2', 13.0, 0.25, 2.2, 0, 0.25, 11.6, PALETTE.terraceTile)
  for (const side of [-1, 1]) {
    addBox(g, `entry-planter-${side}`, 3.8, 0.55, 1.8, side * 9.5, 0.5, 11.2, PALETTE.warmConcrete)
    addBox(g, `entry-foliage-${side}`, 3.4, 0.45, 1.4, side * 9.5, 1.05, 11.2, PALETTE.foliage)
  }

  // Main body (3 levels) with side & rear window bands
  addBox(g, 'main-body', 33, 13.0, 20, 0, 0.5, 0, PALETTE.limestone)
  addWindowBands(g, 'bib', 33, 20, 3, 3.8, 1.8, PALETTE.glass, PALETTE.warmConcrete)

  // Glass curtain facade bays across front & back
  addCurtainWallBays(g, 'bib-curtain-f', 8, 29.6, 11.6, 1.2, 10.05, PALETTE.curtainGlass, PALETTE.mullion)
  addCurtainWallBays(g, 'bib-curtain-b', 6, 26.0, 11.2, 1.4, -10.05, PALETTE.curtainGlass, PALETTE.mullion)

  // Wide entrance portico + 4 columns + glazed vestibule
  addBox(g, 'front-atrium', 12.2, 12.6, 1.8, 0, 0.5, 10.2, PALETTE.curtainGlass)
  addBox(g, 'atrium-frame', 12.8, 0.75, 2.3, 0, 12.8, 10.2, PALETTE.accentLibrary)
  addBox(g, 'canopy', 14.0, 0.6, 4.6, 0, 4.4, 12.2, PALETTE.accentLibrary)
  addBox(g, 'canopy-soffit', 13.4, 0.15, 4.0, 0, 4.25, 12.2, PALETTE.wood)
  for (const cx of [-6.0, -2.2, 2.2, 6.0]) {
    addCylinder(g, `portico-col-${cx}`, 0.24, 0.26, 4.0, 10, cx, 0.5, 13.8, PALETTE.steel)
  }

  // Roof parapet, accessible roof terrace deck, skylight & solar array
  addBox(g, 'roof-parapet', 33.4, 0.65, 20.4, 0, 13.5, 0, PALETTE.darkSlate)
  addBox(g, 'roof-terrace-deck', 12.0, 0.2, 7.5, 8.5, 13.5, 3.5, PALETTE.terraceTile)
  addRailing(g, 'roof-terrace', 11.6, 7.1, 13.7, PALETTE.steel)
  addBox(g, 'terrace-pergola-top', 8.0, 0.18, 4.5, 8.5, 16.0, 3.5, PALETTE.wood)
  for (const px of [5.0, 12.0]) {
    for (const pz of [1.6, 5.4]) {
      addCylinder(g, `terrace-post-${px}-${pz}`, 0.1, 0.1, 2.3, 6, px, 13.7, pz, PALETTE.darkSlate)
    }
  }

  // Central skylight lantern with mullions
  addBox(g, 'skylight-base', 14, 1.0, 7, -3.5, 13.5, -1.5, PALETTE.steel)
  addBox(g, 'skylight-glass', 13.2, 0.65, 6.2, -3.5, 14.5, -1.5, PALETTE.curtainGlass)
  addVerticalFins(g, 'skylight-rib', 5, 12.4, 0.7, 14.5, 1.65, PALETTE.mullion, 0.16, 0.18)
  addBox(g, 'hvac-unit', 4.5, 1.4, 3.2, -11.5, 13.5, -5.5, PALETTE.steel)
  addBox(g, 'solar-array', 7.5, 0.22, 3.4, 8.5, 13.7, -5.0, PALETTE.solar)

  return g
}

function buildAulario() {
  const g = new THREE.Group()
  g.name = 'aulario-interfacultativo'

  // Central plinth & wide exterior entrance steps
  addBox(g, 'plinth', 40, 0.5, 25, 0, 0, 0, PALETTE.plinth)
  addBox(g, 'entrance-steps-1', 15.0, 0.25, 3.8, 0, 0, 12.8, PALETTE.plinth)
  addBox(g, 'entrance-steps-2', 13.6, 0.25, 2.4, 0, 0.25, 12.1, PALETTE.terraceTile)

  // West & East classroom wings + central connector hall
  addBox(g, 'west-wing', 13, 12.2, 23, -12.5, 0.5, 0, PALETTE.warmConcrete)
  addBox(g, 'east-wing', 13, 12.2, 23, 12.5, 0.5, 0, PALETTE.warmConcrete)
  addBox(g, 'center-hall', 14, 11.4, 15, 0, 0.5, -1.5, PALETTE.limestone)

  // Distinct window rhythms: horizontal classroom bands on wing flanks + vertical stair/lecture strips on wing fronts
  for (let lvl = 0; lvl < 3; lvl++) {
    const y = 1.8 + lvl * 3.5
    addBox(g, `w-win-${lvl}`, 13.2, 1.45, 21.2, -12.5, y, 0, PALETTE.glass)
    addBox(g, `e-win-${lvl}`, 13.2, 1.45, 21.2, 12.5, y, 0, PALETTE.glass)
    addBox(g, `c-win-${lvl}`, 12.4, 1.55, 15.2, 0, y, -1.5, PALETTE.curtainGlass)
    addBox(g, `w-sill-${lvl}`, 13.35, 0.16, 21.4, -12.5, y - 0.16, 0, PALETTE.mullion)
    addBox(g, `e-sill-${lvl}`, 13.35, 0.16, 21.4, 12.5, y - 0.16, 0, PALETTE.mullion)
  }

  // Vertical lecture-hall curtain strips on front of both wings
  for (const wx of [-12.5, 12.5]) {
    for (const dx of [-3.8, 0, 3.8]) {
      addBox(g, `wing-vstrip-${wx}-${dx}`, 1.8, 10.6, 0.24, wx + dx, 1.4, 11.55, PALETTE.curtainGlass)
      addBox(g, `wing-vmullion-${wx}-${dx}`, 0.22, 10.8, 0.35, wx + dx, 1.3, 11.6, PALETTE.mullion)
    }
  }

  // Central atrium glazed core & cantilevered terracotta entrance canopy
  addBox(g, 'center-atrium-glass', 10.6, 10.4, 0.3, 0, 1.0, 6.1, PALETTE.curtainGlass)
  addBox(g, 'canopy', 14.0, 0.6, 5.4, 0, 4.3, 8.6, PALETTE.accentAulario)
  addBox(g, 'canopy-fascia', 14.2, 0.22, 5.6, 0, 4.85, 8.6, PALETTE.darkSlate)
  for (const cx of [-5.8, -2.0, 2.0, 5.8]) {
    addCylinder(g, `canopy-col-${cx}`, 0.24, 0.24, 3.8, 8, cx, 0.5, 10.7, PALETTE.steel)
  }

  // Rooftop trim, stairwell penthouse & solar shading louvers
  addBox(g, 'roof-trim-w', 13.4, 0.55, 23.4, -12.5, 12.7, 0, PALETTE.accentAulario)
  addBox(g, 'roof-trim-e', 13.4, 0.55, 23.4, 12.5, 12.7, 0, PALETTE.accentAulario)
  addBox(g, 'penthouse', 8.5, 1.8, 6.5, 0, 11.9, -2.0, PALETTE.darkSlate)
  addBox(g, 'solar-w', 7.0, 0.22, 3.2, -12.5, 13.25, -4.0, PALETTE.solar)
  addBox(g, 'solar-e', 7.0, 0.22, 3.2, 12.5, 13.25, -4.0, PALETTE.solar)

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

  // Window bands + vertical bay mullions
  addWindowBands(g, id, w, d, variant.levels, variant.floorHeight, 1.8, PALETTE.glass, PALETTE.mullion)

  // Signature faculty accent band & architectural entrance portico
  addBox(g, 'accent-fascia', w + 0.35, 0.85, d + 0.35, 0, h - 0.35, 0, accentMat)
  addBox(g, 'portico-steps', 10.0, 0.25, 2.6, 0, 0, d / 2 + 1.3, PALETTE.plinth)
  addBox(g, 'portal-frame', 8.6, 5.2, 2.0, 0, 0.5, d / 2 + 0.7, accentMat)
  addBox(g, 'portal-glass', 6.8, 4.3, 2.15, 0, 0.5, d / 2 + 0.75, PALETTE.curtainGlass)
  addBox(g, 'entrance-canopy', 9.8, 0.45, 3.4, 0, 4.8, d / 2 + 1.85, PALETTE.darkSlate)
  for (const px of [-4.2, 4.2]) {
    addCylinder(g, `portico-col-${px}`, 0.2, 0.22, 4.3, 8, px, 0.5, d / 2 + 3.1, PALETTE.steel)
  }

  // Brise-soleil fins on front & rear
  addVerticalFins(g, `${id}-brise`, variant.finCount, w - 3, h - 1.8, 1.2, d / 2 + 0.25, PALETTE.warmConcrete)

  // Distinct rooftop details per faculty
  addBox(g, 'roof-parapet', w + 0.4, 0.5, d + 0.4, 0, h + 0.5, 0, PALETTE.darkSlate)

  if (variant.roofStyle === 'pharma-lab') {
    for (let i = -1; i <= 1; i++) {
      addCylinder(g, `stack-${i}`, 0.48, 0.58, 2.4, 10, i * 5.2, h + 1.0, -3.2, PALETTE.steel)
      addCylinder(g, `stack-cap-${i}`, 0.65, 0.48, 0.35, 10, i * 5.2, h + 3.4, -3.2, accentMat)
    }
    addBox(g, 'bio-lab-penthouse', 10.5, 1.8, 6.2, 4.5, h + 1.0, 2.5, PALETTE.warmConcrete)
    addBox(g, 'bio-solarium-glass', 8.0, 1.1, 2.4, -7.5, h + 1.0, 2.8, PALETTE.greenhouseGlass)
  } else if (variant.roofStyle === 'bio-terrace') {
    // Raised botanical green-roof planter + pergola + HVAC chiller
    addBox(g, 'bio-planter-curb', 11.0, 0.55, 6.4, -5.5, h + 1.0, 1.5, PALETTE.warmConcrete)
    addBox(g, 'bio-planter-soil', 10.4, 0.45, 5.8, -5.5, h + 1.15, 1.5, PALETTE.soil)
    addBox(g, 'bio-planter-foliage', 10.0, 0.55, 5.4, -5.5, h + 1.6, 1.5, PALETTE.foliage)
    addBox(g, 'bio-hvac', 6.5, 1.5, 4.2, 7.5, h + 1.0, -2.0, PALETTE.steel)
    addBox(g, 'bio-duct', 1.2, 0.8, 5.0, 7.5, h + 1.0, 2.5, PALETTE.steel)
  } else if (variant.roofStyle === 'chem-stacks') {
    for (let i = -1; i <= 2; i++) {
      const sx = (i - 0.5) * 4.4
      addCylinder(g, `chem-stack-${i}`, 0.5, 0.6, 2.8, 10, sx, h + 1.0, -3.0, PALETTE.steel)
      addCylinder(g, `chem-cap-${i}`, 0.7, 0.5, 0.4, 10, sx, h + 3.8, -3.0, PALETTE.darkSlate)
    }
    addBox(g, 'chem-penthouse', 11.5, 2.0, 6.5, 3.5, h + 1.0, 2.4, PALETTE.warmConcrete)
    addBox(g, 'chem-pipe-rack', 10.0, 0.35, 1.4, -6.5, h + 1.8, 2.5, accentMat)
  } else if (variant.roofStyle === 'observatory') {
    addCylinder(g, 'dome-drum', 2.85, 2.95, 1.2, 16, w * 0.22, h + 1.0, -1.2, PALETTE.warmConcrete)
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(2.75, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      PALETTE.domeWhite,
    )
    dome.name = 'optics-dome'
    dome.position.set(w * 0.22, h + 2.2, -1.2)
    g.add(dome)
    addBox(g, 'dome-slit', 0.65, 2.1, 2.8, w * 0.22, h + 2.3, 0.1, PALETTE.darkSlate)
    addBox(g, 'solar-1', 7.5, 0.25, 3.4, -w * 0.2, h + 1.2, 1.6, PALETTE.solar)
    addCylinder(g, 'weather-mast', 0.09, 0.12, 3.2, 6, -w * 0.34, h + 1.0, -3.5, PALETTE.steel)
  } else if (variant.roofStyle === 'clerestory') {
    addBox(g, 'clerestory', w * 0.56, 1.6, 5.6, 0, h + 1.0, 0, PALETTE.curtainGlass)
    addBox(g, 'clerestory-cap', w * 0.6, 0.38, 6.2, 0, h + 2.6, 0, accentMat)
    addVerticalFins(g, 'clerestory-mullions', 6, w * 0.5, 1.6, h + 1.0, 2.85, PALETTE.mullion, 0.18, 0.2)
    addBox(g, 'mates-hvac', 4.8, 1.2, 3.0, -w * 0.28, h + 1.0, -4.2, PALETTE.steel)
  }

  return g
}

function buildCafeteria() {
  const g = new THREE.Group()
  g.name = 'cafeteria-campus'

  // Raised terrace deck
  addBox(g, 'terrace-slab', 22, 0.35, 16, 0, 0, 0, PALETTE.terraceTile)
  // Main pavilion volume with full glass storefront & mullions
  addBox(g, 'pavilion-body', 18, 5.2, 9, 0, 0.35, -2.5, PALETTE.limestone)
  addBox(g, 'pavilion-glass', 16.2, 3.9, 9.2, 0, 0.75, -2.5, PALETTE.curtainGlass)
  addVerticalFins(g, 'cafeteria-mullion', 7, 15.6, 4.0, 0.7, 2.15, PALETTE.mullion, 0.18, 0.22)
  addBox(g, 'roof-overhang', 20.5, 0.5, 11.5, 0, 5.55, -1.5, PALETTE.terracotta)

  // Slatted pergola/awning over outdoor seating terrace
  addBox(g, 'awning-fascia-f', 18.8, 0.3, 0.35, 0, 3.6, 7.2, PALETTE.darkSlate)
  addBox(g, 'awning-fascia-b', 18.8, 0.3, 0.35, 0, 3.6, 2.2, PALETTE.darkSlate)
  for (let i = 0; i < 9; i++) {
    const sx = -8.4 + i * 2.1
    addBox(g, `pergola-slat-${i}`, 0.26, 0.22, 5.2, sx, 3.65, 4.7, PALETTE.awningCream)
  }
  for (const x of [-8.4, -2.8, 2.8, 8.4]) {
    addCylinder(g, `pergola-post-${x}`, 0.14, 0.14, 3.3, 8, x, 0.35, 7.1, PALETTE.darkSlate)
  }

  // Outdoor tables & chairs silhouettes
  const tablePositions = [
    [-6.0, 4.3],
    [0, 4.3],
    [6.0, 4.3],
    [-3.0, 6.2],
    [3.0, 6.2],
  ]
  tablePositions.forEach(([tx, tz], idx) => {
    addCylinder(g, `table-leg-${idx}`, 0.09, 0.24, 0.72, 6, tx, 0.35, tz, PALETTE.darkSlate)
    addCylinder(g, `table-top-${idx}`, 0.65, 0.65, 0.08, 10, tx, 1.07, tz, PALETTE.wood)
    // Two chairs flanking each table (seat + backrest)
    for (const side of [-1, 1]) {
      const cx = tx + side * 0.92
      addBox(g, `chair-seat-${idx}-${side}`, 0.42, 0.08, 0.42, cx, 0.78, tz, PALETTE.darkWood)
      addBox(g, `chair-leg-${idx}-${side}`, 0.08, 0.43, 0.08, cx, 0.35, tz, PALETTE.darkSlate)
      addBox(g, `chair-back-${idx}-${side}`, 0.08, 0.46, 0.42, cx + side * 0.17, 0.86, tz, PALETTE.darkWood)
    }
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
    // Translucent glazed wall box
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

    // Steel ridge beam, horizontal eaves & 5 metal frame ribs per bay
    addBox(g, `bay-${b}-ridge`, 0.16, 0.18, bayLength + 0.2, cx, 1.0 + wallH + ridgeH - 0.05, 0, PALETTE.steel)
    addBox(g, `bay-${b}-eave-l`, 0.14, 0.14, bayLength + 0.1, cx - hw + 0.08, 1.0 + wallH, 0, PALETTE.steel)
    addBox(g, `bay-${b}-eave-r`, 0.14, 0.14, bayLength + 0.1, cx + hw - 0.08, 1.0 + wallH, 0, PALETTE.steel)

    for (let r = 0; r < 5; r++) {
      const zRib = -bayLength / 2 + (r * bayLength) / 4
      addBox(g, `bay-${b}-rib-l-${r}`, 0.14, wallH, 0.14, cx - hw + 0.08, 1.0, zRib, PALETTE.steel)
      addBox(g, `bay-${b}-rib-r-${r}`, 0.14, wallH, 0.14, cx + hw - 0.08, 1.0, zRib, PALETTE.steel)
    }

    // Raised botanical planter beds inside each bay (2 parallel rows)
    for (const rowSide of [-1, 1]) {
      const px = cx + rowSide * 1.25
      addBox(g, `bay-${b}-curb-${rowSide}`, 1.65, 0.55, bayLength - 1.8, px, 0.25, 0, PALETTE.darkWood)
      addBox(g, `bay-${b}-soil-${rowSide}`, 1.45, 0.5, bayLength - 2.0, px, 0.35, 0, PALETTE.soil)
      addBox(g, `bay-${b}-plants-${rowSide}`, 1.35, 0.55, bayLength - 2.2, px, 0.85, 0, PALETTE.foliage)
      addBox(g, `bay-${b}-crown-${rowSide}`, 0.9, 0.35, bayLength - 3.0, px, 1.4, 0, PALETTE.foliageBright)
    }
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
        roofStyle: 'pharma-lab',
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
        roofStyle: 'bio-terrace',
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
        roofStyle: 'chem-stacks',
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
