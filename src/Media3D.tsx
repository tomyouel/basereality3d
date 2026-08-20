import { Suspense, useCallback, useLayoutEffect, useState } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { PerspectiveCamera } from 'three'
import { GrainEffect } from './Effects'
import { LoadingOutline, outlineFromFrame, type OutlineFrame } from './LoadingOutline'
import { ModelLoadReporter, ModelReadySignal } from './ModelLoadReporter'
import { Phone3D } from './Phone3D'
import { useBufferedVideo } from './useBufferedVideo'
import { useGLTF } from '@react-three/drei'

const HORIZONTAL_FOV_DEG = 55

function FitCamera({ z }: { z: number }) {
  const camera = useThree((state) => state.camera)
  const size = useThree((state) => state.size)

  useLayoutEffect(() => {
    if (!(camera instanceof PerspectiveCamera)) return
    const aspect = size.width / Math.max(size.height, 1)
    const hFov = (HORIZONTAL_FOV_DEG * Math.PI) / 180
    camera.fov = (2 * Math.atan(Math.tan(hFov / 2) / aspect) * 180) / Math.PI
    camera.position.z = z
    camera.updateProjectionMatrix()
  }, [camera, size.width, size.height, z])

  return null
}

type Media3DProps = {
  videoUrl: string
  modelUrl: string
  maskUrl: string
  isMobile: boolean
  scale?: number
  rotation: [number, number, number]
  position?: [number, number, number]
  canvasRescale: number
  meshPosition: [number, number, number]
  meshScale: [number, number, number]
  frame: OutlineFrame
}

export function Media3D({
  videoUrl,
  modelUrl,
  maskUrl,
  isMobile,
  scale = 1,
  rotation,
  position,
  canvasRescale = 1,
  meshPosition,
  meshScale,
  frame,
}: Media3DProps) {

  const { video, progress: videoProgress } = useBufferedVideo(videoUrl)
  const [modelProgress, setModelProgress] = useState(0)
  const [canvasVisible, setCanvasVisible] = useState(false)
  const [outlineDone, setOutlineDone] = useState(false)

  useGLTF.preload(modelUrl)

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
    <div className="hero-stage">
      {!outlineDone && (
        <LoadingOutline
          progress={progress}
          assetsReady={assetsReady}
          frame={frame}
          outline={outlineFromFrame(frame)}
          onReveal={onReveal}
          onFinished={onOutlineFinished}
        />
      )}
      <Canvas
        className={`app-canvas${canvasVisible ? ' app-canvas--ready' : ' app-canvas--loading'}`}
        gl={{ alpha: true, premultipliedAlpha: false }}
        resize={{ scroll: false }}
        onCreated={({ gl, scene }) => {
          scene.background = null
          gl.setClearColor(0x000000, 0)
        }}
        camera={{ position: [0, 0, canvasRescale], fov: 60, near: 0.1, far: 100 }}
      >
        <FitCamera z={canvasRescale} />
        <ModelLoadReporter onProgress={onModelProgress} />
        <pointLight intensity={2.5} color={'#ffffff'} position={[0, 0.75, 1]} />
        <ambientLight intensity={1} color={'#ffffff'} />
        <Suspense fallback={null}>
          <Phone3D
            video={video}
            reveal={canvasVisible}
            isMobile={isMobile}
            scale={scale}
            rotation={rotation}
            position={position}
            maskUrl={maskUrl}
            modelUrl={modelUrl}
            meshPosition={meshPosition}
            meshScale={meshScale}
          />
          <ModelReadySignal onReady={onModelReady} />
        </Suspense>
        <GrainEffect />
      </Canvas>
    </div>
  )
}
