import { useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'

const SWAY_AZ_SPEED = 1
const SWAY_AZ_AMP = 0.1
const SWAY_POL_SPEED = 0.5
const SWAY_POL_AMP = 0.048

export function SubtleOrbitIdle() {
  const controlsRef = useRef<OrbitControlsImpl>(null)
  const dragging = useRef(false)
  const baseline = useRef({ theta: 0, phi: Math.PI / 2 })
  const synced = useRef(false)
  const clock = useThree((s) => s.clock)

  useFrame(() => {
    const c = controlsRef.current
    if (!c) return
    const t = clock.elapsedTime
    if (!synced.current) {
      baseline.current.theta =
        c.getAzimuthalAngle() - Math.sin(t * SWAY_AZ_SPEED) * SWAY_AZ_AMP
      baseline.current.phi =
        c.getPolarAngle() - Math.cos(t * SWAY_POL_SPEED) * SWAY_POL_AMP
      synced.current = true
    }
    if (dragging.current) return
    c.setAzimuthalAngle(baseline.current.theta + Math.sin(t * SWAY_AZ_SPEED) * SWAY_AZ_AMP)
    c.setPolarAngle(baseline.current.phi + Math.cos(t * SWAY_POL_SPEED) * SWAY_POL_AMP)
  }, 1)

  return (
    <OrbitControls
      ref={controlsRef}
      enableDamping
      dampingFactor={0.02}
      enableZoom={false}
      enablePan={false}
      onStart={() => {
        dragging.current = true
      }}
      onEnd={() => {
        dragging.current = false
        const c = controlsRef.current
        if (!c) return
        const t = clock.elapsedTime
        baseline.current.theta =
          c.getAzimuthalAngle() - Math.sin(t * SWAY_AZ_SPEED) * SWAY_AZ_AMP
        baseline.current.phi =
          c.getPolarAngle() - Math.cos(t * SWAY_POL_SPEED) * SWAY_POL_AMP
      }}
    />
  )
}
