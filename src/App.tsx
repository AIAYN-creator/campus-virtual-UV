import { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import { Physics } from '@react-three/rapier'
import { BaseScene } from './scene/BaseScene'
import { HudOverlay } from './ui/HudOverlay'

export function App() {
  return (
    <div style={{ width: '100vw', height: '100vh', position: 'relative' }}>
      <Canvas shadows camera={{ position: [8, 6, 8], fov: 50 }}>
        <Suspense fallback={null}>
          <Physics gravity={[0, -9.81, 0]}>
            <BaseScene />
          </Physics>
        </Suspense>
      </Canvas>
      <HudOverlay />
    </div>
  )
}

export default App
