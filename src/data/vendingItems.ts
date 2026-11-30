export type VendingMachineType = 'coffee' | 'snack'

export interface VendingMachineMeta {
  readonly machineType: VendingMachineType
  readonly label: string
  readonly locationLabel: string
  readonly accentColor: string
}

export interface VendingItem {
  readonly id: string
  readonly machineType: VendingMachineType
  readonly title: string
  readonly message: string
  readonly priceLabel: string
  readonly badge: string
}

export const VENDING_MACHINES_META: Readonly<Record<VendingMachineType, VendingMachineMeta>> = {
  coffee: {
    machineType: 'coffee',
    label: 'Expendedora de Café',
    locationLabel: 'Biblioteca Eduard Boscà (exterior)',
    accentColor: '#d97706',
  },
  snack: {
    machineType: 'snack',
    label: 'Expendedora de Snacks',
    locationLabel: 'Biblioteca Eduard Boscà (exterior)',
    accentColor: '#0284c7',
  },
} as const

export const COFFEE_VENDING_ITEMS: readonly VendingItem[] = [
  {
    id: 'coffee-no-sugar',
    machineType: 'coffee',
    title: 'Café con leche (sin azúcar)',
    message: 'Error: no queda azúcar otra vez',
    priceLabel: '0,60 €',
    badge: 'ERROR AZÚCAR',
  },
  {
    id: 'coffee-monday-830',
    machineType: 'coffee',
    title: 'Café solo doble',
    message: 'Café solo que resucita un lunes a las 8:30',
    priceLabel: '0,60 €',
    badge: 'MODO EXAMEN',
  },
  {
    id: 'coffee-decaf-hope',
    machineType: 'coffee',
    title: 'Descafeinado de máquina',
    message: 'Descafeinado con sabor a esperanza de aprobado',
    priceLabel: '0,55 €',
    badge: 'FE EN EL 5,0',
  },
] as const

export const SNACK_VENDING_ITEMS: readonly VendingItem[] = [
  {
    id: 'snack-chocobooms',
    machineType: 'snack',
    title: 'Chocobooms',
    message: 'Chocobooms — el combustible oficial de enero y junio',
    priceLabel: '1,20 €',
    badge: 'CLÁSICO UV',
  },
  {
    id: 'snack-stuck-chips',
    machineType: 'snack',
    title: 'Bolsa de patatas',
    message: 'Patatas que se quedan atascadas en la espiral',
    priceLabel: '1,10 €',
    badge: 'ESPIRAL B4',
  },
  {
    id: 'snack-lukewarm-water',
    machineType: 'snack',
    title: 'Botella de agua 50 cl',
    message: 'Agua tibia a precio de aeropuerto',
    priceLabel: '1,40 €',
    badge: 'HIDRATACIÓN',
  },
] as const

export const VENDING_ITEMS_BY_MACHINE: Readonly<Record<VendingMachineType, readonly VendingItem[]>> = {
  coffee: COFFEE_VENDING_ITEMS,
  snack: SNACK_VENDING_ITEMS,
} as const

export const VENDING_ITEMS: readonly VendingItem[] = [
  ...COFFEE_VENDING_ITEMS,
  ...SNACK_VENDING_ITEMS,
] as const

export function getVendingItemsByMachine(machineType: VendingMachineType): readonly VendingItem[] {
  return VENDING_ITEMS_BY_MACHINE[machineType]
}

/**
 * Picks an outcome from the vending machine catalog for `machineType`.
 * When a finite `index` is provided, wraps safely across the machine's items
 * so callers and tests get deterministic results.
 */
export function rollVendingOutcome(
  machineType: VendingMachineType,
  index?: number,
): VendingItem {
  const items = VENDING_ITEMS_BY_MACHINE[machineType]
  if (index !== undefined && Number.isFinite(index)) {
    const truncated = Math.trunc(index)
    const wrapped = ((truncated % items.length) + items.length) % items.length
    return items[wrapped]
  }
  const randomIndex = Math.floor(Math.random() * items.length)
  return items[randomIndex]
}
