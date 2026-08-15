import { useEffect, useMemo, useState } from 'react'

export function useBufferedVideo(src: string) {
  const [progress, setProgress] = useState(0)

  const video = useMemo(() => {
    const el = document.createElement('video')
    el.crossOrigin = 'anonymous'
    el.loop = true
    el.muted = true
    el.playsInline = true
    el.preload = 'auto'
    return el
  }, [src])

  useEffect(() => {
    let cancelled = false
    let objectUrl: string | null = null

    setProgress(0)

    const load = async () => {
      const res = await fetch(src)
      if (!res.ok) return

      const total = Number(res.headers.get('Content-Length')) || 0
      const reader = res.body?.getReader()

      if (!reader) {
        const blob = await res.blob()
        if (cancelled) return
        objectUrl = URL.createObjectURL(blob)
        video.src = objectUrl
        setProgress(1)
        return
      }

      const chunks: Uint8Array[] = []
      let received = 0

      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        if (cancelled) {
          await reader.cancel()
          return
        }
        if (value) {
          chunks.push(value)
          received += value.byteLength
          if (total > 0) {
            setProgress(Math.min(0.99, received / total))
          }
        }
      }

      if (cancelled) return

      const blob = new Blob(chunks as BlobPart[], {
        type: res.headers.get('Content-Type') || 'video/mp4',
      })
      objectUrl = URL.createObjectURL(blob)
      video.src = objectUrl
      setProgress(1)
    }

    load().catch(() => {})

    return () => {
      cancelled = true
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [src, video])

  return { video, progress }
}
