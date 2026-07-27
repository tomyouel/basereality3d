import { useEffect, useId, useRef, useState } from 'react'

const PATH_LENGTH = 100
const PROGRESS_EASE = 2
const COMPLETE_HOLD_MS = 100
const FADE_OUT_MS = 50
const COMPLETE_EPS = 0.99

const STROKE_PAD = 0.9

const FRAME = {
  width: 140,
  height: 225,
  rx: 16,
  ry: 16,
} as const

const OUTLINE = {
  x: STROKE_PAD,
  y: STROKE_PAD,
  width: FRAME.width - STROKE_PAD * 2,
  height: FRAME.height - STROKE_PAD * 2,
  rx: FRAME.rx,
  ry: FRAME.ry,
} as const

const VIEWBOX = `0 0 ${FRAME.width} ${FRAME.height}`
const FRAME_ASPECT = `${FRAME.width} / ${FRAME.height}`

type LoadingOutlineProps = {
  /** Aggregate asset progress 0–1 (may jump). */
  progress: number
  /** True when video + model are both ready. */
  assetsReady: boolean
  /** Fired after the complete outline has held for COMPLETE_HOLD_MS. */
  onReveal: () => void
  /** Fired when the outline fade-out finishes. */
  onFinished: () => void
}

export function LoadingOutline({
  progress,
  assetsReady,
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
      const next =
        Math.abs(target - prev) < 0.0005
          ? target
          : prev + (target - prev) * (1 - Math.exp(-PROGRESS_EASE * dt))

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

  return (
    <div
      className="loading-overlay"
      style={{ opacity }}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(visualProgress * 100)}
    >
      <div className="loading-blueprint" style={{ aspectRatio: FRAME_ASPECT }}>
        <svg
          className="loading-blueprint__outline"
          viewBox={VIEWBOX}
          preserveAspectRatio="none"
          aria-hidden
        >
          <defs>
            <mask
              id={`loading-draw-${maskId}`}
              maskUnits="userSpaceOnUse"
              x={0}
              y={0}
              width={FRAME.width}
              height={FRAME.height}
            >
              {/* Solid stroke grows along the path — reveals the dotted outline */}
              <rect
                {...OUTLINE}
                fill="none"
                stroke="white"
                strokeWidth="4"
                pathLength={PATH_LENGTH}
                strokeDasharray={`${drawn} ${PATH_LENGTH}`}
              />
            </mask>
          </defs>

          {/* Faint full dotted blueprint */}
          <rect
            {...OUTLINE}
            fill="none"
            stroke="rgba(255, 255, 255, 0.18)"
            strokeWidth="1.25"
            strokeDasharray="0.25 1"
            pathLength={PATH_LENGTH}
          />

          {/* Bright dotted outline, revealed by mask */}
          <rect
            {...OUTLINE}
            fill="none"
            stroke="rgba(255, 255, 255, 0.92)"
            strokeWidth="1.25"
            strokeDasharray="0.25 1"
            pathLength={PATH_LENGTH}
            mask={`url(#loading-draw-${maskId})`}
          />
        </svg>
      </div>
    </div>
  )
}
