import { getCampusBuildingById } from '../data/campusBuildings'
import { BURJASSOT_CAMPUS } from '../data/campusConfig'
import { useCampusStore } from '../state/useCampusStore'
import { CampusMapModal } from './CampusMapModal'
import { InteractionToast } from './InteractionToast'
import { anchorToXZ, formatDistanceAndCompass } from './mapProjection'
import { Minimap } from './Minimap'
import { TimeOfDaySlider } from './TimeOfDaySlider'

const CONTROL_HINTS: ReadonlyArray<readonly [string, string]> = [
  ['WASD', 'mover'],
  ['Shift', 'correr'],
  ['Space', 'saltar'],
  ['V', 'cámara'],
  ['E', 'interactuar'],
  ['M', 'mapa'],
]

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

export function HudOverlay() {
  const locomotionMode = useCampusStore((s) => s.locomotionMode)
  const cameraPerspective = useCampusStore((s) => s.cameraPerspective)
  const nearbyPrompt = useCampusStore((s) => s.nearbyPrompt)
  const isRidingValenbisi = useCampusStore((s) => s.isRidingValenbisi)
  const setRidingValenbisi = useCampusStore((s) => s.setRidingValenbisi)
  const selectedDestinationId = useCampusStore((s) => s.selectedDestinationId)
  const setSelectedDestinationId = useCampusStore((s) => s.setSelectedDestinationId)
  const playerPosition = useCampusStore((s) => s.playerPosition)

  const destBuilding = selectedDestinationId
    ? getCampusBuildingById(selectedDestinationId)
    : undefined
  const destDistanceLabel = destBuilding
    ? formatDistanceAndCompass(anchorToXZ(playerPosition), anchorToXZ(destBuilding.anchor))
    : null

  return (
    <>
      <div
        style={{
          position: 'fixed',
          top: 16,
          left: 16,
          padding: '8px 12px',
          borderRadius: 8,
          backgroundColor: 'rgba(11, 18, 32, 0.72)',
          color: '#f8fafc',
          fontSize: 13,
          pointerEvents: 'none',
        }}
      >
        <div style={{ fontWeight: 600 }}>{BURJASSOT_CAMPUS.name}</div>
        <div style={{ opacity: 0.8, marginTop: 2 }}>
          Modo: {locomotionMode} · Cámara: {cameraPerspective}
        </div>
      </div>

      {destBuilding && destDistanceLabel && (
        <div
          role="status"
          aria-live="polite"
          style={{
            position: 'fixed',
            top: 16,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 25,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 10,
            maxWidth: 'calc(100vw - 540px)',
            padding: '7px 12px',
            borderRadius: 999,
            backgroundColor: 'rgba(11, 18, 32, 0.86)',
            border: '1px solid rgba(251, 191, 36, 0.55)',
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.35)',
            backdropFilter: 'blur(8px)',
            color: '#f8fafc',
            fontSize: 12,
            pointerEvents: 'auto',
          }}
        >
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              backgroundColor: '#fbbf24',
              boxShadow: '0 0 8px #fbbf24',
              flexShrink: 0,
            }}
          />
          <span
            style={{
              fontWeight: 600,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            Ruta a <strong style={{ color: '#fef08a' }}>{destBuilding.shortName}</strong> ·{' '}
            <span style={{ color: '#fbbf24' }}>{destDistanceLabel}</span>
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur()
              setSelectedDestinationId(null)
            }}
            style={{
              cursor: 'pointer',
              flexShrink: 0,
              padding: '3px 9px',
              borderRadius: 999,
              border: '1px solid rgba(251, 191, 36, 0.5)',
              backgroundColor: 'rgba(251, 191, 36, 0.16)',
              color: '#fef08a',
              fontSize: 11,
              fontWeight: 700,
            }}
          >
            Cancelar
          </button>
        </div>
      )}

      {nearbyPrompt && (
        <div
          style={{
            position: 'fixed',
            bottom: 72,
            left: '50%',
            transform: 'translateX(-50%)',
            padding: '8px 14px',
            borderRadius: 999,
            backgroundColor: 'rgba(15, 23, 42, 0.88)',
            border: '1px solid rgba(248, 250, 252, 0.22)',
            color: '#f8fafc',
            fontSize: 13,
            fontWeight: 600,
            pointerEvents: 'none',
            zIndex: 20,
          }}
        >
          {nearbyPrompt}
        </div>
      )}

      <InteractionToast />
      <TimeOfDaySlider />

      <div
        aria-label="Controles"
        style={{
          position: 'fixed',
          bottom: 16,
          left: 16,
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: '4px 8px',
          maxWidth: 'calc(100vw - 232px)',
          padding: '7px 11px',
          borderRadius: 8,
          backgroundColor: 'rgba(11, 18, 32, 0.74)',
          border: '1px solid rgba(248, 250, 252, 0.14)',
          color: '#e2e8f0',
          fontSize: 11,
          pointerEvents: 'auto',
          backdropFilter: 'blur(6px)',
        }}
      >
        {CONTROL_HINTS.map(([keyLabel, actionLabel], index) => (
          <span
            key={keyLabel}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
          >
            {index > 0 && (
              <span aria-hidden="true" style={{ opacity: 0.45, marginRight: 4 }}>
                ·
              </span>
            )}
            <kbd style={KBD_STYLE}>{keyLabel}</kbd>
            <span>{actionLabel}</span>
          </span>
        ))}

        <span aria-hidden="true" style={{ opacity: 0.45 }}>
          ·
        </span>

        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur()
            setRidingValenbisi(!isRidingValenbisi)
          }}
          aria-pressed={isRidingValenbisi}
          title={
            isRidingValenbisi
              ? 'Soltar bici Valenbisi (tecla B)'
              : 'Pedir bici Valenbisi aquí (tecla B)'
          }
          style={{
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            padding: '2px 8px',
            borderRadius: 6,
            border: isRidingValenbisi
              ? '1px solid rgba(239, 68, 68, 0.65)'
              : '1px solid rgba(56, 189, 248, 0.45)',
            backgroundColor: isRidingValenbisi
              ? 'rgba(220, 38, 38, 0.24)'
              : 'rgba(56, 189, 248, 0.16)',
            color: '#f8fafc',
            fontFamily: 'inherit',
            fontSize: 11,
            fontWeight: 600,
          }}
        >
          <kbd style={KBD_STYLE}>B</kbd>
          <span>{isRidingValenbisi ? 'Soltar bici' : 'Pedir Valenbisi'}</span>
        </button>
      </div>

      <Minimap />
      <CampusMapModal />
    </>
  )
}
