import { latLonToLocal } from './campusConfig'

export type CampusBuildingCategory =
  | 'Servicio'
  | 'Aulario'
  | 'Facultad'
  | 'Instalación'

export interface CampusBuilding {
  readonly id: string
  readonly name: string
  readonly shortName: string
  readonly category: CampusBuildingCategory
  readonly anchor: readonly [number, number, number]
  readonly description: string
  readonly lore: string
}

function toAnchor(lat: number, lon: number, y = 0): readonly [number, number, number] {
  const { x, z } = latLonToLocal(lat, lon, y)
  return [Number(x.toFixed(2)), y, Number(z.toFixed(2))]
}

/**
 * Approved Burjassot-Paterna Campus building catalog (dec-campus-data v1).
 * Excludes ETSE (located in Tarongers/Burjassot-adjacent? — explicitly excluded per dec-campus-data)
 * and includes the iconic Hivernacles next to Biblioteca Eduard Boscà.
 */
export const CAMPUS_BUILDINGS: readonly CampusBuilding[] = [
  {
    id: 'biblioteca-eduard-bosca',
    name: 'Biblioteca de Ciències Eduard Boscà',
    shortName: 'Biblioteca Eduard Boscà',
    category: 'Servicio',
    anchor: toAnchor(39.50965, -0.42145),
    description:
      'Biblioteca central del campus de ciencias con salas de estudio, préstamo de portátiles y zonas silenciosas.',
    lore: 'Templo del estudio en exámenes. Aquí habitan las legendarias expendedoras.',
  },
  {
    id: 'hivernacles-biblioteca',
    name: 'Invernaderos (junto a la Biblioteca)',
    shortName: 'Hivernacles',
    category: 'Instalación',
    anchor: toAnchor(39.50995, -0.42165),
    description:
      'Invernaderos de prácticas botánicas y experimentación situados junto a la Biblioteca Eduard Boscà.',
    lore: 'Invernaderos de prácticas junto a la Biblioteca Eduard Boscà, icónicos del paisaje del campus.',
  },
  {
    id: 'aulario-interfacultativo',
    name: 'Aulario Interfacultativo',
    shortName: 'Aulario',
    category: 'Aulario',
    anchor: toAnchor(39.510139, -0.421017),
    description:
      'Edificio compartido de aulas magistrales y seminarios para todas las titulaciones del campus.',
    lore: 'Donde todo el mundo se ha perdido buscando el aula 1.X el primer día.',
  },
  {
    id: 'fac-farmacia',
    name: "Facultat de Farmàcia i Ciències de l'Alimentació",
    shortName: 'Farmàcia',
    category: 'Facultad',
    anchor: toAnchor(39.509644, -0.420559),
    description:
      'Sede de Farmacia, Nutrición Humana y Ciencia y Tecnología de los Alimentos.',
    lore: 'Bloque norte; cuidado con las rampas si vienes fuerte en Valenbisi.',
  },
  {
    id: 'fac-biologia',
    name: 'Facultat de Ciències Biològiques',
    shortName: 'Biología',
    category: 'Facultad',
    anchor: toAnchor(39.507908, -0.421084),
    description:
      'Bloque A del campus con laboratorios de genética, microbiología, zoología y botánica.',
    lore: 'Batas blancas y olor a laboratorio.',
  },
  {
    id: 'fac-quimica',
    name: 'Facultat de Química',
    shortName: 'Química',
    category: 'Facultad',
    anchor: toAnchor(39.50773, -0.419347),
    description:
      'Bloque F dedicado a la docencia e investigación en química orgánica, inorgánica y analítica.',
    lore: 'Síntesis, probetas y supervivencia en orgánica.',
  },
  {
    id: 'fac-fisica',
    name: 'Facultat de Física',
    shortName: 'Física',
    category: 'Facultad',
    anchor: toAnchor(39.50825, -0.41995),
    description:
      'Facultad de Física y Óptica con talleres experimentales y laboratorios de fotónica.',
    lore: 'Donde g = 9.81 se comprueba saltando desde el bordillo.',
  },
  {
    id: 'fac-matematiques',
    name: 'Facultat de Ciències Matemàtiques',
    shortName: 'Matemàtiques',
    category: 'Facultad',
    anchor: toAnchor(39.508146, -0.420779),
    description:
      'Sede de Matemáticas con aulas de informática, seminarios y departamentos de análisis y álgebra.',
    lore: 'Tizas, pizarras infinitas y café cargado.',
  },
  {
    id: 'cafeteria-campus',
    name: 'Cafetería del Campus',
    shortName: 'Cafetería',
    category: 'Servicio',
    anchor: toAnchor(39.50925, -0.42095),
    description:
      'Zona de restauración, menús diarios y terraza al aire libre en el corazón del campus.',
    lore: 'Centro neurálgico de esmorzarets, bocadillos y cafés entre clases.',
  },
] as const

export function getCampusBuildingById(id: string): CampusBuilding | undefined {
  return CAMPUS_BUILDINGS.find((building) => building.id === id)
}
