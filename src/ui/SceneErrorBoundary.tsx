import { Component, type ErrorInfo, type ReactNode } from 'react'

export interface SceneErrorBoundaryProps {
  readonly children: ReactNode
}

interface SceneErrorBoundaryState {
  readonly error: Error | null
}

/**
 * Lightweight React error boundary wrapping the WebGL/R3F Canvas to present a
 * clean fallback UI if WebGL context creation or 3D runtime initialization fails.
 */
export class SceneErrorBoundary extends Component<
  SceneErrorBoundaryProps,
  SceneErrorBoundaryState
> {
  state: SceneErrorBoundaryState = { error: null }

  static getDerivedStateFromError(error: Error): SceneErrorBoundaryState {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Error al inicializar la escena 3D:', error, info.componentStack)
  }

  private readonly handleRetry = (): void => {
    this.setState({ error: null })
  }

  private readonly handleReload = (): void => {
    window.location.reload()
  }

  render(): ReactNode {
    const { error } = this.state
    if (!error) {
      return this.props.children
    }

    return (
      <div
        role="alert"
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 70,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
          backgroundColor: '#0b1220',
          color: '#f8fafc',
        }}
      >
        <div
          style={{
            width: 'min(460px, 100%)',
            padding: '24px 26px',
            borderRadius: 16,
            backgroundColor: 'rgba(15, 23, 42, 0.92)',
            border: '1px solid rgba(248, 113, 113, 0.35)',
            boxShadow: '0 24px 56px rgba(0, 0, 0, 0.55)',
          }}
        >
          <div
            style={{
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: 1,
              textTransform: 'uppercase',
              color: '#f87171',
            }}
          >
            Error de renderizado 3D
          </div>
          <h1 style={{ margin: '6px 0 8px', fontSize: 19, fontWeight: 700 }}>
            No se pudo iniciar WebGL en este navegador
          </h1>
          <p style={{ margin: 0, fontSize: 13, lineHeight: 1.5, color: '#cbd5e1' }}>
            Campus Virtual UV necesita aceleración gráfica WebGL para cargar el campus de
            Burjassot. Comprueba que WebGL esté activado o vuelve a intentarlo.
          </p>

          {error.message && (
            <pre
              style={{
                margin: '14px 0 0',
                padding: '10px 12px',
                borderRadius: 8,
                backgroundColor: 'rgba(2, 6, 23, 0.72)',
                border: '1px solid rgba(148, 163, 184, 0.18)',
                color: '#94a3b8',
                fontSize: 11,
                lineHeight: 1.4,
                overflowX: 'auto',
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
              }}
            >
              {error.message}
            </pre>
          )}

          <div style={{ display: 'flex', gap: 10, marginTop: 18 }}>
            <button
              type="button"
              onClick={this.handleRetry}
              style={{
                cursor: 'pointer',
                padding: '8px 14px',
                borderRadius: 8,
                border: '1px solid rgba(56, 189, 248, 0.6)',
                backgroundColor: 'rgba(56, 189, 248, 0.18)',
                color: '#f8fafc',
                fontSize: 13,
                fontWeight: 600,
              }}
            >
              Reintentar
            </button>
            <button
              type="button"
              onClick={this.handleReload}
              style={{
                cursor: 'pointer',
                padding: '8px 14px',
                borderRadius: 8,
                border: '1px solid rgba(148, 163, 184, 0.3)',
                backgroundColor: 'rgba(255, 255, 255, 0.08)',
                color: '#e2e8f0',
                fontSize: 13,
                fontWeight: 600,
              }}
            >
              Recargar página
            </button>
          </div>
        </div>
      </div>
    )
  }
}
