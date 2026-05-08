import { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import { GrainEffect } from './Effects'
import { Phone3D } from './Phone3D'
import { SubtleOrbitIdle } from './SubtleOrbitIdle'
import './App.css'

function App() {
  return (
    <>
      <main className="app-main">
        <Canvas
          className="app-canvas"
          gl={{ alpha: true, premultipliedAlpha: false }}
          onCreated={({ gl, scene }) => {
            scene.background = null
            gl.setClearColor(0x000000, 0)
          }}
          camera={{ position: [0, 0, 2], fov: 60, near: 0.1, far: 100 }}
        >
          <pointLight intensity={1} color={'#ee650a'} position={[0, 0.75, 1]} />
          <ambientLight intensity={1} color={'#ee650a'} />
          <Suspense fallback={null}>
            <Phone3D scale={0.275} rotation={[0, Math.PI, 0]} />
          </Suspense>
          <GrainEffect />
          <SubtleOrbitIdle />
        </Canvas>
        <div className="bottom-glass-blur" aria-hidden />
      </main>
    </>
  )
}

export default App
