import { useEffect, useMemo, useState } from 'react'
import type { ThreeElements } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import PhoneModelUrl from './assets/phone.glb'
import showreelUrl from './assets/showreel.mp4'
import phoneMaskUrl from './assets/phonemask.svg'

export function Phone3D(props: ThreeElements['group']) {
  const { scene } = useGLTF(PhoneModelUrl)

  const [videoLoaded, setVideoLoaded] = useState<boolean>(false)

  const video = useMemo(() => {
    const el = document.createElement('video')
    el.src = showreelUrl
    el.crossOrigin = 'anonymous'
    el.loop = true
    el.muted = true
    el.playsInline = true
    el.autoplay = true
    el.preload = 'auto'
    el.addEventListener('loadedmetadata', () => {
      console.log('video loaded')
      setVideoLoaded(true)
    })
    return el
  }, [])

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
      img.src = phoneMaskUrl
    }

    return texture
  }, [])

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
        color: '#0C16D8'
      })
    })
    root.position.set(-0.125, 0.032, 0.36);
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
    tryPlay()

    return () => {
      video.pause()
      video.removeAttribute('src')
      video.load()
      videoTexture.dispose()
      alphaTexture.dispose()
    }
  }, [video, videoTexture, alphaTexture])

  return (
    <group {...props} visible={videoLoaded}>
      <primitive object={cloned} />
      <mesh position={[0, 0.1, 0]} rotation={overlay.rotation} scale={[1, 1.005, 1]}>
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

useGLTF.preload(PhoneModelUrl)
