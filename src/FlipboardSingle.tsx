import { useEffect, useMemo } from 'react'
import { Center, Clone, useGLTF, type CenterProps } from '@react-three/drei'
import * as THREE from 'three'
import flipboardModelUrl from './assets/flipboard.glb'

export const FLIPBOARD_HALF_STACK = 0.14

const GLYPH_PLANE = 0.22
const PLANE_Z_EPS = 0

export type FlipboardSingleProps = Omit<CenterProps, 'position' | 'rotation'> & {
  position: [number, number, number]
}

function createHalfGlyphTextures(char: string): {
  upper: THREE.CanvasTexture
  lower: THREE.CanvasTexture
} {
  const w = 256
  const fullH = 512
  const halfH = 256

  const full = document.createElement('canvas')
  full.width = w
  full.height = fullH
  const ctx = full.getContext('2d')
  if (!ctx) {
    const empty = new THREE.CanvasTexture(document.createElement('canvas'))
    return { upper: empty, lower: empty }
  }

  ctx.clearRect(0, 0, w, fullH)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = '700 380px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
  ctx.fillStyle = '#ffffff'
  ctx.fillText(char, w / 2, fullH / 2)

  const makeTex = (sy: number) => {
    const c = document.createElement('canvas')
    c.width = w
    c.height = halfH
    const cctx = c.getContext('2d')
    if (!cctx) return new THREE.CanvasTexture(c)
    cctx.clearRect(0, 0, w, halfH)
    cctx.drawImage(full, 0, sy, w, halfH, 0, 0, w, halfH)
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.minFilter = THREE.LinearFilter
    t.magFilter = THREE.LinearFilter
    t.generateMipmaps = false
    t.flipY = false
    t.premultiplyAlpha = true
    t.needsUpdate = true
    return t
  }

  return {
    upper: makeTex(0),
    lower: makeTex(halfH),
  }
}

function GlyphFlapPlanes({ map }: { map: THREE.CanvasTexture }) {
  return (
    <>
      <mesh position={[0, 0, PLANE_Z_EPS]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[GLYPH_PLANE, GLYPH_PLANE]} />
        <meshStandardMaterial
          map={map}
          transparent
          alphaTest={0.06}
          roughness={0.42}
          metalness={0.06}
          depthWrite={false}
          side={THREE.FrontSide}
        />
      </mesh>
      <mesh position={[0, 0, -PLANE_Z_EPS]} rotation={[Math.PI / 2, Math.PI, 0]}>
        <planeGeometry args={[GLYPH_PLANE, GLYPH_PLANE]} />
        <meshStandardMaterial
          map={map}
          transparent
          alphaTest={0.06}
          roughness={0.42}
          metalness={0.06}
          depthWrite={false}
          side={THREE.FrontSide}
        />
      </mesh>
    </>
  )
}

export function FlipboardSingle({ position, ...centerProps }: FlipboardSingleProps) {
  const { scene } = useGLTF(flipboardModelUrl)
  const cloneHigher = useMemo(() => scene.clone(true), [scene])
  const cloneLower = useMemo(() => scene.clone(true), [scene])

  const { upper: upperMap, lower: lowerMap } = useMemo(() => createHalfGlyphTextures('A'), [])

  useEffect(() => {
    return () => {
      upperMap.dispose()
      lowerMap.dispose()
    }
  }, [upperMap, lowerMap])

  const frameColor = '#716399'
  const roughness = 0.6
  const metalness = 0.2

  return (
    <group position={position}>
      <group position={[0, FLIPBOARD_HALF_STACK, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <Center {...centerProps}>
          <Clone
            object={cloneHigher}
            castShadow
            receiveShadow
            inject={
              <meshStandardMaterial color={frameColor} roughness={roughness} metalness={metalness} />
            }
          />
          <GlyphFlapPlanes map={upperMap} />
        </Center>
      </group>
      <group position={[0, -FLIPBOARD_HALF_STACK, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <Center {...centerProps}>
          <Clone
            object={cloneLower}
            castShadow
            receiveShadow
            inject={
              <meshStandardMaterial color={frameColor} roughness={roughness} metalness={metalness} />
            }
          />
          <GlyphFlapPlanes map={lowerMap} />
        </Center>
      </group>
    </group>
  )
}
