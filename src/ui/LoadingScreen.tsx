import { useEffect, useState } from 'react'
import { useProgress } from '@react-three/drei'

export interface LoadingScreenProps {
  /** True once the 3D Canvas, Suspense assets, and Rapier WASM physics have mounted. */
  readonly isSceneReady?: boolean
}

function formatAssetLabel(item: string): string {
  if (!item) return ''
  const segments = item.split('/')
  return segments[segments.length - 1] || item
}

/**
 * Full-screen loading overlay tracking Three.js `.glb` asset progress via
 * `@react-three/drei`'s `useProgress` and waiting until Rapier WASM is ready.
 */
export function LoadingScreen({ isSceneReady = true }: LoadingScreenProps) {
  const { active, progress, loaded, total, item, errors } = useProgress()
  const [dismissed, setDismissed] = useState(false)

  const isLoading = active || !isSceneReady

  useEffect(() => {
    if (isLoading) {
      setDismissed(false)
      return
    }
    const timerId = window.setTimeout(() => {
      setDismissed(true)
    }, 360)
    return () => window.clearTimeout(timerId)
  }, [isLoading])

  if (dismissed) return null

  const normalizedProgress =
    total > 0 ? Math.min(100, Math.max(0, Math.round(progress))) : isSceneReady ? 100 : 12

  const assetName = formatAssetLabel(item)
  const statusText =
    errors.length > 0
      ? `Aviso al cargar ${errors.length} recurso(s). Continuando…`
      : active && assetName
        ? `Cargando ${assetName} (${loaded}/${total})`
        : !isSceneReady
          ? 'Inicializando físicas Rapier y entorno 3D…'
          : 'Campus listo'

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Cargando Campus Virtual UV — Burjassot Simulator"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 60,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
        background:
          'radial-gradient(circle at 50% 35%, rgba(30, 58, 138, 0.32), rgba(11, 18, 32, 0.98) 70%)',
        backgroundColor: '#0b1220',
        color: '#f8fafc',
        opacity: isLoading ? 1 : 0,
        pointerEvents: isLoading ? 'auto' : 'none',
        transition: 'opacity 320ms ease',
      }}
    >
      <div
        style={{
          width: 'min(420px, 100%)',
          padding: '24px 26px',
          borderRadius: 16,
          backgroundColor: 'rgba(15, 23, 42, 0.86)',
          border: '1px solid rgba(148, 163, 184, 0.22)',
          boxShadow: '0 24px 56px rgba(0, 0, 0, 0.55)',
          backdropFilter: 'blur(10px)',
        }}
      >
        <div
          style={{
            fontSize: 11,
            fontWeight: 700,
            letterSpacing: 1.1,
            textTransform: 'uppercase',
            color: '#38bdf8',
          }}
        >
          Universitat de València
        </div>
        <h1
          style={{
            margin: '6px 0 4px',
            fontSize: 20,
            fontWeight: 700,
            lineHeight: 1.25,
            color: '#f8fafc',
          }}
        >
          Burjassot Simulator
        </h1>
        <p style={{ margin: 0, fontSize: 13, color: '#94a3b8' }}>
          Preparando edificios, mapa y físicas del campus
        </p>

        <div
          role="progressbar"
          aria-valuenow={normalizedProgress}
          aria-valuemin={0}
          aria-valuemax={100}
          style={{
            marginTop: 18,
            height: 8,
            width: '100%',
            borderRadius: 999,
            overflow: 'hidden',
            backgroundColor: 'rgba(148, 163, 184, 0.2)',
          }}
        >
          <div
            style={{
              height: '100%',
              width: `${normalizedProgress}%`,
              borderRadius: 999,
              background: 'linear-gradient(90deg, #38bdf8 0%, #60a5fa 60%, #fbbf24 100%)',
              transition: 'width 180ms ease-out',
            }}
          />
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            marginTop: 10,
            fontSize: 12,
            color: '#cbd5e1',
          }}
        >
          <span
            style={{
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {statusText}
          </span>
          <span style={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums', flexShrink: 0 }}>
            {normalizedProgress}%
          </span>
        </div>
      </div>
    </div>
  )
}
