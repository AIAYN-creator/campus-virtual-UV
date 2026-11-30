import { BURJASSOT_CAMPUS } from '../data/campusConfig'
import { useCampusStore } from '../state/useCampusStore'
import { TimeOfDaySlider } from './TimeOfDaySlider'

export function HudOverlay() {
  const locomotionMode = useCampusStore((s) => s.locomotionMode)
  const cameraPerspective = useCampusStore((s) => s.cameraPerspective)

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
      <TimeOfDaySlider />
    </>
  )
}
