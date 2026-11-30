import { useEffect, useState } from 'react'
import { useCampusStore } from '../state/useCampusStore'
import {
  computeSolarState,
  dateForBurjassotHour,
  formatHourHHMM,
  getBurjassotClockHour,
} from '../scene/solarPosition'

const MINUTES_MAX = 23 * 60 + 59 // 23:59

export function TimeOfDaySlider() {
  const hourOverride = useCampusStore((s) => s.hourOverride)
  const setHourOverride = useCampusStore((s) => s.setHourOverride)
  const [now, setNow] = useState<Date>(() => new Date())

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 15_000)
    return () => window.clearInterval(id)
  }, [])

  const isRealTime = hourOverride === null
  const activeHour = isRealTime ? getBurjassotClockHour(now) : hourOverride
  const activeDate = isRealTime ? now : dateForBurjassotHour(hourOverride, now)
  const solar = computeSolarState(activeDate)

  const sliderMinutes = Math.max(
    0,
    Math.min(MINUTES_MAX, Math.round((activeHour % 24) * 60)),
  )

  const handleToggleRealTime = () => {
    if (isRealTime) {
      setHourOverride(sliderMinutes / 60)
    } else {
      setHourOverride(null)
    }
  }

  return (
    <div
      style={{
        position: 'fixed',
        top: 16,
        right: 16,
        width: 248,
        padding: '10px 12px',
        borderRadius: 10,
        backgroundColor: 'rgba(11, 18, 32, 0.78)',
        border: '1px solid rgba(248, 250, 252, 0.14)',
        color: '#f8fafc',
        fontSize: 12,
        pointerEvents: 'auto',
        backdropFilter: 'blur(6px)',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          marginBottom: 8,
        }}
      >
        <div>
          <div style={{ fontWeight: 600, fontSize: 14 }}>
            {formatHourHHMM(activeHour)}
          </div>
          <div style={{ opacity: 0.78, fontSize: 11 }}>
            {solar.statusLabel} · Alt {Math.round(solar.altitudeDeg)}°
          </div>
        </div>

        <button
          type="button"
          onClick={handleToggleRealTime}
          aria-pressed={isRealTime}
          style={{
            cursor: 'pointer',
            padding: '4px 8px',
            borderRadius: 6,
            border: '1px solid rgba(248, 250, 252, 0.22)',
            backgroundColor: isRealTime ? '#2563eb' : 'rgba(255, 255, 255, 0.08)',
            color: '#f8fafc',
            fontSize: 11,
            fontWeight: 600,
          }}
        >
          {isRealTime ? 'Hora real' : 'Manual'}
        </button>
      </div>

      <input
        type="range"
        aria-label="Selector de hora del día"
        min={0}
        max={MINUTES_MAX}
        step={1}
        value={sliderMinutes}
        onChange={(e) => setHourOverride(Number(e.target.value) / 60)}
        style={{
          width: '100%',
          cursor: 'pointer',
          accentColor: '#f59e0b',
        }}
      />

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          marginTop: 4,
          fontSize: 11,
          opacity: 0.78,
        }}
      >
        <span>00:00</span>
        <span>
          Farolas:{' '}
          <strong style={{ color: solar.streetLampsOn ? '#fbbf24' : '#94a3b8' }}>
            {solar.streetLampsOn ? 'ON' : 'OFF'}
          </strong>
        </span>
        <span>23:59</span>
      </div>
    </div>
  )
}
