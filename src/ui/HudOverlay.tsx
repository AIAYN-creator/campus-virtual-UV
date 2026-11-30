import { BURJASSOT_CAMPUS } from '../data/campusConfig'
import { useCampusStore } from '../state/useCampusStore'
import { CampusMapModal } from './CampusMapModal'
import { InteractionToast } from './InteractionToast'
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

export function HudOverlay() {
  const locomotionMode = useCampusStore((s) => s.locomotionMode)
  const cameraPerspective = useCampusStore((s) => s.cameraPerspective)
  const nearbyPrompt = useCampusStore((s) => s.nearbyPrompt)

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
          pointerEvents: 'none',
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
            <kbd
              style={{
                padding: '1px 5px',
                borderRadius: 4,
                backgroundColor: 'rgba(248, 250, 252, 0.14)',
                border: '1px solid rgba(248, 250, 252, 0.22)',
                color: '#f8fafc',
                fontFamily: 'inherit',
                fontWeight: 700,
                fontSize: 10,
              }}
            >
              {keyLabel}
            </kbd>
            <span>{actionLabel}</span>
          </span>
        ))}
      </div>

      <Minimap />
      <CampusMapModal />
    </>
  )
}
