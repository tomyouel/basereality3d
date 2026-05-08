import type { ReactNode } from 'react'
import { Environment } from '@react-three/drei'
import { FlipboardSingle, FLIPBOARD_HALF_STACK } from './FlipboardSingle'
import potsdamerHdrUrl from './assets/potsdamer_platz_1k.hdr'

const COUPLE_COLS = 3
const COUPLE_ROWS = 2

const COUPLE_PADDING = 0.05

const COUPLE_PITCH_X = 0.25 + COUPLE_PADDING

const COUPLE_PITCH_Y = FLIPBOARD_HALF_STACK * 2 + 0.36 + COUPLE_PADDING

export function Flipboard() {
  const originX = ((COUPLE_COLS - 1) * COUPLE_PITCH_X) / 2
  const originY = ((COUPLE_ROWS - 1) * COUPLE_PITCH_Y) / 2


  const couples: ReactNode[] = []
  for (let row = 0; row < COUPLE_ROWS; row++) {
    for (let col = 0; col < COUPLE_COLS; col++) {
      const cx = col * COUPLE_PITCH_X - originX
      const cy = originY - row * COUPLE_PITCH_Y
      const key = `${row}-${col}`
      couples.push(<FlipboardSingle key={key} position={[cx, cy, 0]} scale={0.14} />)
    }
  }

  return (
    <>
      <Environment files={potsdamerHdrUrl} />
      <group>{couples}</group>
    </>
  )
}
