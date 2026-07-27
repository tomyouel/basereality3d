import { useEffect, useMemo, useState } from 'react'
import showreelUrl from './assets/showreel.mp4'

function bufferedProgress(el: HTMLVideoElement): number {
  if (!el.duration || !Number.isFinite(el.duration)) return 0
  if (!el.buffered.length) return 0
  const end = el.buffered.end(el.buffered.length - 1)
  return Math.min(1, Math.max(0, end / el.duration))
}

export function useShowreelVideo() {
  const [progress, setProgress] = useState(0)

  const video = useMemo(() => {
    const el = document.createElement('video')
    el.src = showreelUrl
    el.crossOrigin = 'anonymous'
    el.loop = true
    el.muted = true
    el.playsInline = true
    el.autoplay = true
    el.preload = 'auto'
    return el
  }, [])

  useEffect(() => {
    const update = () => {
      const next = bufferedProgress(video)
      setProgress((prev) => Math.max(prev, next))
    }
    const complete = () => setProgress(1)

    video.addEventListener('progress', update)
    video.addEventListener('loadeddata', update)
    video.addEventListener('canplaythrough', complete)
    video.addEventListener('error', complete)
    update()

    return () => {
      video.removeEventListener('progress', update)
      video.removeEventListener('loadeddata', update)
      video.removeEventListener('canplaythrough', complete)
      video.removeEventListener('error', complete)
    }
  }, [video])

  return { video, progress }
}
