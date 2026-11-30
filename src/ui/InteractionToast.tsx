import { useEffect, useState } from 'react'
import type { CampusBuildingCategory } from '../data/campusBuildings'
import {
  VENDING_MACHINES_META,
  getVendingItemsByMachine,
  rollVendingOutcome,
  type VendingItem,
  type VendingMachineType,
} from '../data/vendingItems'
import { useCampusStore } from '../state/useCampusStore'
import { BUILDING_CATEGORY_META } from './mapProjection'

export const UV_INTERACTION_EVENT = 'uv-interaction'

const AUTO_DISMISS_MS = 9500

export interface VendingInteractionDetail {
  readonly kind: 'vending'
  readonly sourceId: string
  readonly machineType: VendingMachineType
  readonly title: string
  readonly subtitle: string
  readonly message: string
  readonly item: VendingItem
}

export interface FacultySignInteractionDetail {
  readonly kind: 'faculty-sign'
  readonly sourceId: string
  readonly buildingId: string
  readonly name: string
  readonly shortName: string
  readonly category: CampusBuildingCategory
  readonly description: string
  readonly lore: string
}

export interface GenericInteractionDetail {
  readonly kind?: string
  readonly sourceId?: string
  readonly title?: string
  readonly name?: string
  readonly shortName?: string
  readonly subtitle?: string
  readonly message?: string
  readonly description?: string
  readonly lore?: string
}

export type UvInteractionDetail =
  | VendingInteractionDetail
  | FacultySignInteractionDetail
  | GenericInteractionDetail

export function dispatchUvInteraction(detail: UvInteractionDetail): void {
  if (typeof window === 'undefined') return
  window.dispatchEvent(
    new CustomEvent<UvInteractionDetail>(UV_INTERACTION_EVENT, { detail }),
  )
}

function isVendingDetail(detail: UvInteractionDetail): detail is VendingInteractionDetail {
  return detail.kind === 'vending' && 'machineType' in detail && 'item' in detail
}

function isFacultySignDetail(
  detail: UvInteractionDetail,
): detail is FacultySignInteractionDetail {
  return (
    detail.kind === 'faculty-sign' &&
    'name' in detail &&
    'shortName' in detail &&
    'description' in detail &&
    'lore' in detail
  )
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable
  )
}

interface ToastAppearance {
  readonly badgeText: string
  readonly accentColor: string
  readonly heading: string
  readonly subheading?: string
  readonly body?: string
  readonly lore?: string
  readonly priceLabel?: string
  readonly canRollAnother: boolean
}

function getToastAppearance(detail: UvInteractionDetail): ToastAppearance {
  if (isVendingDetail(detail)) {
    const meta = VENDING_MACHINES_META[detail.machineType]
    return {
      badgeText: `${meta.label} · ${detail.item.badge}`,
      accentColor: meta.accentColor,
      heading: detail.item.title,
      subheading: meta.locationLabel,
      body: detail.message,
      priceLabel: detail.item.priceLabel,
      canRollAnother: true,
    }
  }

  if (isFacultySignDetail(detail)) {
    const meta = BUILDING_CATEGORY_META[detail.category]
    return {
      badgeText: meta.label,
      accentColor: meta.color,
      heading: detail.shortName,
      subheading: detail.name !== detail.shortName ? detail.name : undefined,
      body: detail.description,
      lore: detail.lore,
      canRollAnother: false,
    }
  }

  return {
    badgeText: 'Campus UV',
    accentColor: '#38bdf8',
    heading: detail.shortName ?? detail.title ?? detail.name ?? 'Interacción',
    subheading: detail.subtitle ?? (detail.shortName && detail.name ? detail.name : undefined),
    body: detail.description ?? detail.message,
    lore: detail.lore,
    canRollAnother: false,
  }
}

/**
 * Interactive HUD toast/card anchored at the bottom-center of the viewport.
 * Listens for `window` `'uv-interaction'` CustomEvents from campus interactables
 * (vending machines, faculty info totems, etc.).
 */
export function InteractionToast() {
  const [detail, setDetail] = useState<UvInteractionDetail | null>(null)
  const [interactionTick, setInteractionTick] = useState(0)
  const isMapOpen = useCampusStore((s) => s.isMapOpen)

  useEffect(() => {
    const handleInteraction = (event: Event) => {
      const customEvent = event as CustomEvent<UvInteractionDetail | undefined>
      if (!customEvent.detail) return
      setDetail(customEvent.detail)
      setInteractionTick((tick) => tick + 1)
    }

    window.addEventListener(UV_INTERACTION_EVENT, handleInteraction)
    return () => {
      window.removeEventListener(UV_INTERACTION_EVENT, handleInteraction)
    }
  }, [])

  useEffect(() => {
    if (!detail) return
    const timerId = window.setTimeout(() => {
      setDetail(null)
    }, AUTO_DISMISS_MS)
    return () => window.clearTimeout(timerId)
  }, [detail, interactionTick])

  useEffect(() => {
    if (!detail) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (isEditableTarget(event.target)) return
      if (event.code === 'Escape' && !useCampusStore.getState().isMapOpen) {
        setDetail(null)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [detail])

  if (!detail || isMapOpen) return null

  const appearance = getToastAppearance(detail)

  const handleRollAnother = () => {
    if (!isVendingDetail(detail)) return
    const items = getVendingItemsByMachine(detail.machineType)
    let nextItem = rollVendingOutcome(detail.machineType)
    if (items.length > 1 && nextItem.id === detail.item.id) {
      const currentIndex = items.findIndex((entry) => entry.id === detail.item.id)
      nextItem = rollVendingOutcome(detail.machineType, currentIndex + 1)
    }
    const meta = VENDING_MACHINES_META[detail.machineType]
    setDetail({
      kind: 'vending',
      sourceId: detail.sourceId,
      machineType: detail.machineType,
      title: `${meta.label} · Biblioteca`,
      subtitle: `${nextItem.title} · ${nextItem.priceLabel}`,
      message: nextItem.message,
      item: nextItem,
    })
    setInteractionTick((tick) => tick + 1)
  }

  return (
    <section
      role="status"
      aria-live="polite"
      aria-label={appearance.heading}
      style={{
        position: 'fixed',
        bottom: 64,
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 35,
        width: 'min(460px, calc(100vw - 32px))',
        padding: '14px 16px',
        borderRadius: 14,
        backgroundColor: 'rgba(11, 18, 32, 0.9)',
        border: `1px solid ${appearance.accentColor}66`,
        boxShadow: '0 18px 40px rgba(0, 0, 0, 0.48)',
        backdropFilter: 'blur(10px)',
        color: '#f8fafc',
        pointerEvents: 'auto',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          marginBottom: 6,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span
            style={{
              fontSize: 10,
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: 0.45,
              padding: '2px 8px',
              borderRadius: 999,
              backgroundColor: `${appearance.accentColor}26`,
              border: `1px solid ${appearance.accentColor}`,
              color: '#f8fafc',
            }}
          >
            {appearance.badgeText}
          </span>
          {appearance.priceLabel && (
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: '#cbd5e1',
              }}
            >
              {appearance.priceLabel}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => setDetail(null)}
          aria-label="Cerrar aviso"
          style={{
            cursor: 'pointer',
            width: 26,
            height: 26,
            borderRadius: 8,
            border: '1px solid rgba(148, 163, 184, 0.28)',
            backgroundColor: 'rgba(255, 255, 255, 0.08)',
            color: '#e2e8f0',
            fontSize: 14,
            fontWeight: 700,
            lineHeight: 1,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          ×
        </button>
      </div>

      <div style={{ fontSize: 15, fontWeight: 700, color: '#f8fafc' }}>
        {appearance.heading}
      </div>

      {appearance.subheading && (
        <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>
          {appearance.subheading}
        </div>
      )}

      {appearance.body && (
        <p
          style={{
            margin: '8px 0 0',
            fontSize: 13,
            lineHeight: 1.45,
            color: '#e2e8f0',
          }}
        >
          {appearance.body}
        </p>
      )}

      {appearance.lore && (
        <p
          style={{
            margin: '7px 0 0',
            fontSize: 12,
            lineHeight: 1.4,
            fontStyle: 'italic',
            color: '#fbbf24',
          }}
        >
          “{appearance.lore}”
        </p>
      )}

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          marginTop: 12,
        }}
      >
        <span style={{ fontSize: 11, color: '#94a3b8' }}>
          Pulsa <kbd style={KBD_STYLE}>E</kbd> para interactuar ·{' '}
          <kbd style={KBD_STYLE}>Esc</kbd> para cerrar
        </span>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {appearance.canRollAnother && (
            <button
              type="button"
              onClick={handleRollAnother}
              style={{
                cursor: 'pointer',
                padding: '5px 11px',
                borderRadius: 8,
                border: `1px solid ${appearance.accentColor}`,
                backgroundColor: `${appearance.accentColor}30`,
                color: '#f8fafc',
                fontSize: 12,
                fontWeight: 700,
              }}
            >
              Sacar otro
            </button>
          )}

          <button
            type="button"
            onClick={() => setDetail(null)}
            style={{
              cursor: 'pointer',
              padding: '5px 10px',
              borderRadius: 8,
              border: '1px solid rgba(148, 163, 184, 0.28)',
              backgroundColor: 'rgba(255, 255, 255, 0.08)',
              color: '#e2e8f0',
              fontSize: 12,
              fontWeight: 600,
            }}
          >
            Cerrar
          </button>
        </div>
      </div>
    </section>
  )
}

const KBD_STYLE = {
  padding: '1px 5px',
  borderRadius: 4,
  backgroundColor: 'rgba(248, 250, 252, 0.14)',
  border: '1px solid rgba(248, 250, 252, 0.22)',
  color: '#f8fafc',
  fontFamily: 'inherit',
  fontWeight: 700,
  fontSize: 10,
} as const
