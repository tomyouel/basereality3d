import { useEffect, useMemo, useRef } from 'react'
import { useFrame, type ThreeElements } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'

const INTRO_DURATION = 2.5
const INTRO_SPIN_Z = Math.PI / 1
const INTRO_Z_OFFSET_DESKTOP = 1.2
const INTRO_Z_OFFSET_MOBILE = 0.45
const VIDEO_PLAY_AT = INTRO_DURATION * 0.4

function easeOutSine(t: number) {
  return Math.sin((t * Math.PI) / 2)
}

type Phone3DProps = Omit<ThreeElements['group'], 'rotation' | 'position'> & {
  video: HTMLVideoElement
  modelUrl: string
  maskUrl: string
  rotation: [number, number, number]
  position?: [number, number, number]
  reveal?: boolean
  isMobile?: boolean
  meshPosition: [number, number, number]
  meshScale: [number, number, number]
}

export function Phone3D({
  video,
  rotation,
  position = [0, 0, 0],
  reveal = false,
  isMobile = false,
  modelUrl,
  maskUrl,
  meshPosition,
  meshScale,
  ...props
}: Phone3DProps) {
  const { scene } = useGLTF(modelUrl)
  const groupRef = useRef<THREE.Group>(null)
  const introElapsed = useRef(0)
  const introStarted = useRef(false)
  const videoPlayTriggered = useRef(false)
  const introZOffset = isMobile ? INTRO_Z_OFFSET_MOBILE : INTRO_Z_OFFSET_DESKTOP

  const endRotation = useMemo(
    () => new THREE.Euler(rotation[0], rotation[1], rotation[2]),
    [rotation],
  )

  const startRotation = useMemo(
    () => new THREE.Euler(endRotation.x, endRotation.y, endRotation.z + INTRO_SPIN_Z),
    [endRotation],
  )

  const endPosition = useMemo(
    () => new THREE.Vector3(position[0], position[1], position[2]),
    [position[0], position[1], position[2]],
  )

  const startPosition = useMemo(
    () => new THREE.Vector3(endPosition.x, endPosition.y, endPosition.z - introZOffset),
    [endPosition, introZOffset],
  )

  const tryPlay = () => {
    const promise = video.play()
    if (promise && typeof promise.catch === 'function') {
      promise.catch(() => {
        const resume = () => {
          video.play().catch(() => {})
          window.removeEventListener('pointerdown', resume)
          window.removeEventListener('keydown', resume)
        }
        window.addEventListener('pointerdown', resume, { once: true })
        window.addEventListener('keydown', resume, { once: true })
      })
    }
  }

  useEffect(() => {
    if (!reveal) {
      introElapsed.current = 0
      introStarted.current = false
      videoPlayTriggered.current = false
      video.pause()
      if (groupRef.current) {
        groupRef.current.rotation.copy(startRotation)
        groupRef.current.position.copy(startPosition)
      }
      return
    }
    if (!introStarted.current) {
      introStarted.current = true
      introElapsed.current = 0
      videoPlayTriggered.current = false
      video.pause()
      video.currentTime = 0
      if (groupRef.current) {
        groupRef.current.position.copy(startPosition)
      }
    }
  }, [reveal, startRotation, startPosition, video])

  useFrame((_, delta) => {
    const group = groupRef.current
    if (!group || !introStarted.current) return

    if (introElapsed.current >= INTRO_DURATION) {
      group.rotation.copy(endRotation)
      group.position.copy(endPosition)
      return
    }

    introElapsed.current = Math.min(INTRO_DURATION, introElapsed.current + delta)

    if (!videoPlayTriggered.current && introElapsed.current >= VIDEO_PLAY_AT) {
      videoPlayTriggered.current = true
      tryPlay()
    }

    const t = easeOutSine(introElapsed.current / INTRO_DURATION)
    group.rotation.set(
      THREE.MathUtils.lerp(startRotation.x, endRotation.x, t),
      THREE.MathUtils.lerp(startRotation.y, endRotation.y, t),
      THREE.MathUtils.lerp(startRotation.z, endRotation.z, t),
    )
    group.position.set(
      THREE.MathUtils.lerp(startPosition.x, endPosition.x, t),
      THREE.MathUtils.lerp(startPosition.y, endPosition.y, t),
      THREE.MathUtils.lerp(startPosition.z, endPosition.z, t),
    )
  })

  const videoTexture = useMemo(() => {
    const tex = new THREE.VideoTexture(video)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.minFilter = THREE.LinearFilter
    tex.magFilter = THREE.LinearFilter
    tex.generateMipmaps = false
    return tex
  }, [video])

  const alphaTexture = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 413
    canvas.height = 735
    const ctx = canvas.getContext('2d')

    const texture = new THREE.CanvasTexture(canvas)
    texture.minFilter = THREE.LinearFilter
    texture.magFilter = THREE.LinearFilter
    texture.generateMipmaps = false

    if (ctx) {
      const img = new Image()
      img.crossOrigin = 'anonymous'
      img.onload = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height)
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        ctx.globalCompositeOperation = 'source-in'
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        texture.needsUpdate = true
      }
      img.src = maskUrl
    }

    return texture
  }, [maskUrl])

  const videoScreenUniforms = useMemo(
    () => ({
      map: { value: videoTexture },
      alphaMap: { value: alphaTexture },
      uContrast: { value: 0.95 },
      uLift: { value: 0.045 },
      uShoulder: { value: 0.92 },
    }),
    [videoTexture, alphaTexture],
  )

  const cloned = useMemo(() => {
    const root = scene.clone(true)
    root.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return
      child.material = new THREE.MeshStandardMaterial({
        color: '#0C16D8',
      })
    })
    root.position.set(-0.125, 0.032, 0.36)
    return root
  }, [scene])

  const overlay = useMemo(() => {
    const box = new THREE.Box3().setFromObject(cloned)
    const size = box.getSize(new THREE.Vector3())
    const center = box.getCenter(new THREE.Vector3())
    const eps = Math.max(size.x, size.y, size.z) * 0.005
    const inset = 0.96

    return {
      width: size.x * inset,
      height: size.z * inset,
      position: [center.x, box.max.y + eps, center.z] as [number, number, number],
      rotation: [-Math.PI / 2, 0, 0] as [number, number, number],
    }
  }, [cloned])

  useEffect(() => {
    video.pause()

    return () => {
      video.pause()
      videoTexture.dispose()
      alphaTexture.dispose()
    }
  }, [video, videoTexture, alphaTexture])

  return (
    <group ref={groupRef} rotation={startRotation} position={startPosition} {...props}>
      <primitive object={cloned} />
      <mesh position={meshPosition} rotation={overlay.rotation} scale={meshScale}>
        <planeGeometry args={[overlay.width, overlay.height]} />
        <shaderMaterial
          uniforms={videoScreenUniforms}
          transparent
          toneMapped={false}
          depthWrite={false}
          vertexShader={`
            varying vec2 vUv;
            void main() {
              vUv = uv;
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
          `}
          fragmentShader={`
            uniform sampler2D map;
            uniform sampler2D alphaMap;
            uniform float uContrast;
            uniform float uLift;
            uniform float uShoulder;
            varying vec2 vUv;

            void main() {
              vec4 tex = texture2D(map, vUv);
              float mask = texture2D(alphaMap, vUv).r;
              if (mask < 0.5) discard;

              vec3 c = tex.rgb;
              c = (c - 0.5) * uContrast + 0.425;
              c += uLift;
              c = pow(max(c, vec3(1e-6)), vec3(uShoulder));

              gl_FragColor = vec4(c, tex.a);
            }
          `}
        />
      </mesh>
    </group>
  )
}
