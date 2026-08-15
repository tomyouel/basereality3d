import { useEffect, useId, useRef, useState } from 'react'

const PATH_LENGTH = 100
const PROGRESS_CATCH_UP_PER_SEC = 1.35
const COMPLETE_HOLD_MS = 0
const FADE_OUT_MS = 400
const COMPLETE_EPS = 0.99
const STROKE_PAD = 0.9

export type OutlineFrame = {
  width: number
  height: number
  rx: number
  ry: number
}

export type OutlineRect = {
  x: number
  y: number
  width: number
  height: number
  rx: number
  ry: number
}

export function outlineFromFrame(frame: OutlineFrame, pad = STROKE_PAD): OutlineRect {
  return {
    x: pad,
    y: pad,
    width: frame.width - pad * 2,
    height: frame.height - pad * 2,
    rx: frame.rx,
    ry: frame.ry,
  }
}

type LoadingOutlineProps = {
  progress: number
  assetsReady: boolean
  frame: OutlineFrame
  outline: OutlineRect
  onReveal: () => void
  onFinished: () => void
}

export function LoadingOutline({
  progress,
  assetsReady,
  frame,
  outline,
  onReveal,
  onFinished,
}: LoadingOutlineProps) {
  const maskId = useId().replace(/:/g, '')
  const [visualProgress, setVisualProgress] = useState(0)
  const [opacity, setOpacity] = useState(1)
  const targetRef = useRef(progress)
  const visualRef = useRef(0)
  const completeAtRef = useRef<number | null>(null)
  const revealedRef = useRef(false)
  const fadingRef = useRef(false)
  const fadeStartRef = useRef(0)
  const finishedRef = useRef(false)
  const onRevealRef = useRef(onReveal)
  const onFinishedRef = useRef(onFinished)

  onRevealRef.current = onReveal
  onFinishedRef.current = onFinished
  targetRef.current = Math.min(1, Math.max(0, progress))

  useEffect(() => {
    let raf = 0
    let last = performance.now()

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now

      const target = targetRef.current
      const prev = visualRef.current
      const delta = target - prev
      const step = PROGRESS_CATCH_UP_PER_SEC * dt
      const next =
        Math.abs(delta) <= step ? target : prev + Math.sign(delta) * step

      visualRef.current = next
      setVisualProgress(next)

      const visuallyComplete = next >= COMPLETE_EPS && assetsReady

      if (visuallyComplete) {
        if (completeAtRef.current === null) {
          completeAtRef.current = now
        }

        const heldFor = now - completeAtRef.current
        if (heldFor >= COMPLETE_HOLD_MS && !revealedRef.current) {
          revealedRef.current = true
          fadingRef.current = true
          fadeStartRef.current = now
          onRevealRef.current()
        }
      } else {
        completeAtRef.current = null
      }

      if (fadingRef.current) {
        const t = Math.min(1, (now - fadeStartRef.current) / FADE_OUT_MS)
        const opacityOut = 1 - Math.sin((t * Math.PI) / 2)
        setOpacity(opacityOut)
        if (t >= 1 && !finishedRef.current) {
          finishedRef.current = true
          setOpacity(0)
          onFinishedRef.current()
          return
        }
      }

      raf = requestAnimationFrame(tick)
    }

    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [assetsReady])

  const drawn = Math.min(PATH_LENGTH, Math.max(0, visualProgress * PATH_LENGTH))
  const viewBox = `0 0 ${frame.width} ${frame.height}`
  const frameAspect = `${frame.width} / ${frame.height}`
  const drawId = `loading-draw-${maskId}`

  return (
    <div
      className="loading-overlay"
      style={{ opacity }}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(visualProgress * 100)}
    >
      <div
        className="loading-blueprint"
        style={{
          aspectRatio: frameAspect,
          width: `min(${frame.width}px, 42vw)`,
        }}
      >
        <svg
          className="loading-blueprint__outline"
          viewBox={viewBox}
          preserveAspectRatio="xMidYMid meet"
          aria-hidden
        >
          <defs>
            <mask
              id={drawId}
              maskUnits="userSpaceOnUse"
              x={0}
              y={0}
              width={frame.width}
              height={frame.height}
            >
              <rect
                {...outline}
                fill="none"
                stroke="white"
                strokeWidth="4"
                pathLength={PATH_LENGTH}
                strokeDasharray={`${drawn} ${PATH_LENGTH}`}
              />
            </mask>
          </defs>

          <rect
            {...outline}
            fill="none"
            stroke="#0C16D8"
            strokeWidth="1.25"
            strokeDasharray="0.25 1"
            pathLength={PATH_LENGTH}
            mask={`url(#${drawId})`}
          />
        </svg>
      </div>
    </div>
  )
}
