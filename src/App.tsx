import { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import { GrainEffect } from './Effects'
import { Phone3D } from './Phone3D'
import BaseRealityLogo from './assets/br-logo.svg'
import './index.css'

function App() {
  return (
    <>
      <main className="app-main">
        <div className='header-flexbox'>
            <img src={BaseRealityLogo} className='header-logo'/>
            <span className='header-basereality'>Base Reality Interactive</span>
            <span className='header-dynamic'>Realtime 3D Web Frontend</span>
        </div>
        <div className='dot-line'/>
        <div className='hero-flexbox'>
          <div className='hero-details'>
            <span className='hero-title'>Design Engineering</span>
            <span className='hero-subtitle'>Building end-to-end: UX → Frontend</span>
          </div>
          <Canvas
            className="app-canvas"
            gl={{ alpha: true, premultipliedAlpha: false }}
            onCreated={({ gl, scene }) => {
              scene.background = null
              gl.setClearColor(0x000000, 0)
            }}
            camera={{ position: [0, 0, 2], fov: 60, near: 0.1, far: 100 }}
          >
            <pointLight intensity={3} color={'#ffffff'} position={[0, 0.75, 1]} />
            <ambientLight intensity={1} color={'#ffffff'} />
            <Suspense fallback={null}>
              <Phone3D scale={0.275} rotation={[Math.PI / 2, 0, Math.PI * 2.05]} />
            </Suspense>
            <GrainEffect />
          </Canvas>
        </div>
      </main>
    </>
  )
}

export default App
