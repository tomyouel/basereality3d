import { Suspense, useCallback, useEffect, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { GrainEffect } from './Effects'
import { LoadingOutline } from './LoadingOutline'
import { ModelLoadReporter, ModelReadySignal } from './ModelLoadReporter'
import { Phone3D } from './Phone3D'
import { useShowreelVideo } from './useShowreelVideo'
import BaseRealityLogo from './assets/br-logo.svg'
import './index.css'

const MOBILE_QUERY = '(max-width: 1024px) and (orientation: portrait)'

function useIsMobile(): boolean {
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia(MOBILE_QUERY).matches : false,
  )

  useEffect(() => {
    const media = window.matchMedia(MOBILE_QUERY)
    const onChange = () => setIsMobile(media.matches)
    onChange()
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

  return isMobile
}

function App() {
  const isMobile = useIsMobile()
  const { video, progress: videoProgress } = useShowreelVideo()
  const [modelProgress, setModelProgress] = useState(0)
  const [canvasVisible, setCanvasVisible] = useState(false)
  const [outlineDone, setOutlineDone] = useState(false)

  const onModelProgress = useCallback((value: number) => {
    setModelProgress((prev) => Math.max(prev, value))
  }, [])

  const onModelReady = useCallback(() => {
    setModelProgress(1)
  }, [])

  const onReveal = useCallback(() => {
    setCanvasVisible(true)
  }, [])

  const onOutlineFinished = useCallback(() => {
    setOutlineDone(true)
  }, [])

  const progress = (videoProgress + modelProgress) / 2
  const assetsReady = videoProgress >= 1 && modelProgress >= 1

  return (
    <>
      <main className="app-main">
        <div className="page-shell">
          <div className="header-flexbox">
            <img src={BaseRealityLogo} className="header-logo" />
            <span className="header-basereality">Base Reality Interactive</span>
            <span className="header-dynamic">Realtime 3D Web Frontend</span>
          </div>
          <div className="dot-line" />
          <div className="hero-flexbox">
            <div className="hero-details">
              <span className="hero-title">Design Engineering</span>
              <div className="hero-subtitles">
                <span className="hero-subtitle">Building end-to-end:</span>
                <span className="hero-subtitle">UX → Frontend</span>
              </div>
            </div>
            <div className="hero-stage">
              {!outlineDone && (
                <LoadingOutline
                  progress={progress}
                  assetsReady={assetsReady}
                  onReveal={onReveal}
                  onFinished={onOutlineFinished}
                />
              )}
              <Canvas
                className={`app-canvas${canvasVisible ? ' app-canvas--ready' : ' app-canvas--loading'}`}
                gl={{ alpha: true, premultipliedAlpha: false }}
                onCreated={({ gl, scene }) => {
                  scene.background = null
                  gl.setClearColor(0x000000, 0)
                }}
                camera={{ position: [0, 0, 2], fov: 60, near: 0.1, far: 100 }}
              >
                <ModelLoadReporter onProgress={onModelProgress} />
                <pointLight intensity={2.5} color={'#ffffff'} position={[0, 0.75, 1]} />
                <ambientLight intensity={1} color={'#ffffff'} />
                <Suspense fallback={null}>
                  <Phone3D
                    video={video}
                    reveal={canvasVisible}
                    isMobile={isMobile}
                    scale={0.275}
                    rotation={[Math.PI / 2, 0, Math.PI * 2.05]}
                  />
                  <ModelReadySignal onReady={onModelReady} />
                </Suspense>
                <GrainEffect />
              </Canvas>
            </div>
          </div>
        </div>
      </main>
    </>
  )
}

export default App
