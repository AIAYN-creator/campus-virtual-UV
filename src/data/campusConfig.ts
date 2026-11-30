export interface CampusCoordinates {
  readonly latitude: number
  readonly longitude: number
}

export interface CampusConfig {
  readonly id: 'burjassot'
  readonly name: string
  readonly coordinates: CampusCoordinates
}

export const BURJASSOT_CAMPUS: CampusConfig = {
  id: 'burjassot',
  name: 'Campus de Burjassot-Paterna (UV)',
  coordinates: {
    latitude: 39.512,
    longitude: -0.419,
  },
}
