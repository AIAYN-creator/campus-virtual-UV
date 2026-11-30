import { Suspense, useCallback, useEffect, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { Physics } from '@react-three/rapier'
import { BaseScene } from './scene/BaseScene'
import { HudOverlay } from './ui/HudOverlay'
import { LoadingScreen } from './ui/LoadingScreen'
import { SceneErrorBoundary } from './ui/SceneErrorBoundary'

function SceneReadySignal({ onReady }: { readonly onReady: () => void }) {
  useEffect(() => {
    onReady()
  }, [onReady])

  return null
}

export function App() {
  const [isSceneReady, setIsSceneReady] = useState(false)
  const handleSceneReady = useCallback(() => {
    setIsSceneReady(true)
  }, [])

  return (
    <div style={{ width: '100vw', height: '100vh', position: 'relative' }}>
      <SceneErrorBoundary>
        <Canvas shadows dpr={[1, 2]} camera={{ position: [8, 6, 8], fov: 50 }}>
          <Suspense fallback={null}>
            <Physics gravity={[0, -9.81, 0]}>
              <BaseScene />
              <SceneReadySignal onReady={handleSceneReady} />
            </Physics>
          </Suspense>
        </Canvas>
      </SceneErrorBoundary>
      <LoadingScreen isSceneReady={isSceneReady} />
      <HudOverlay />
    </div>
  )
}

export default App
