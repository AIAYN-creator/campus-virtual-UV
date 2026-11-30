import { describe, expect, it, vi } from 'vitest'
import {
  COFFEE_VENDING_ITEMS,
  SNACK_VENDING_ITEMS,
  VENDING_ITEMS,
  VENDING_MACHINES_META,
  getVendingItemsByMachine,
  rollVendingOutcome,
} from './vendingItems'

describe('vendingItems catalog', () => {
  it('contains the iconic coffee machine outcomes for Biblioteca Eduard Boscà', () => {
    const messages = COFFEE_VENDING_ITEMS.map((item) => item.message)

    expect(COFFEE_VENDING_ITEMS.length).toBeGreaterThanOrEqual(3)
    expect(messages).toContain('Error: no queda azúcar otra vez')
    expect(messages).toContain('Café solo que resucita un lunes a las 8:30')
    expect(messages).toContain('Descafeinado con sabor a esperanza de aprobado')
  })

  it('contains the iconic snack machine outcomes including Chocobooms', () => {
    const messages = SNACK_VENDING_ITEMS.map((item) => item.message)

    expect(SNACK_VENDING_ITEMS.length).toBeGreaterThanOrEqual(3)
    expect(messages).toContain('Chocobooms — el combustible oficial de enero y junio')
    expect(messages).toContain('Patatas que se quedan atascadas en la espiral')
    expect(messages).toContain('Agua tibia a precio de aeropuerto')
  })

  it('has unique ids, matching machineType, and metadata for every machine', () => {
    const ids = VENDING_ITEMS.map((item) => item.id)
    expect(new Set(ids).size).toBe(VENDING_ITEMS.length)

    for (const item of COFFEE_VENDING_ITEMS) {
      expect(item.machineType).toBe('coffee')
    }
    for (const item of SNACK_VENDING_ITEMS) {
      expect(item.machineType).toBe('snack')
    }

    expect(getVendingItemsByMachine('coffee')).toBe(COFFEE_VENDING_ITEMS)
    expect(getVendingItemsByMachine('snack')).toBe(SNACK_VENDING_ITEMS)
    expect(VENDING_MACHINES_META.coffee.label).toBeTruthy()
    expect(VENDING_MACHINES_META.snack.label).toBeTruthy()
  })
})

describe('rollVendingOutcome', () => {
  it('returns deterministic items when given an explicit index and wraps out-of-bounds indices', () => {
    expect(rollVendingOutcome('coffee', 0)).toBe(COFFEE_VENDING_ITEMS[0])
    expect(rollVendingOutcome('coffee', 1)).toBe(COFFEE_VENDING_ITEMS[1])
    expect(rollVendingOutcome('coffee', 2)).toBe(COFFEE_VENDING_ITEMS[2])
    expect(rollVendingOutcome('coffee', 3)).toBe(COFFEE_VENDING_ITEMS[0])
    expect(rollVendingOutcome('coffee', -1)).toBe(COFFEE_VENDING_ITEMS[2])

    expect(rollVendingOutcome('snack', 0)).toBe(SNACK_VENDING_ITEMS[0])
    expect(rollVendingOutcome('snack', 4)).toBe(SNACK_VENDING_ITEMS[1])
  })

  it('picks a valid random item from the requested machine when index is omitted', () => {
    const randomSpy = vi.spyOn(Math, 'random').mockReturnValue(0.67)
    try {
      const coffeePick = rollVendingOutcome('coffee')
      const snackPick = rollVendingOutcome('snack')

      expect(COFFEE_VENDING_ITEMS).toContain(coffeePick)
      expect(SNACK_VENDING_ITEMS).toContain(snackPick)
      expect(coffeePick).toBe(COFFEE_VENDING_ITEMS[2])
      expect(snackPick).toBe(SNACK_VENDING_ITEMS[2])
    } finally {
      randomSpy.mockRestore()
    }
  })
})
