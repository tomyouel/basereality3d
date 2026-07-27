import { useEffect } from 'react'
import { useProgress } from '@react-three/drei'

type ModelLoadReporterProps = {
  onProgress: (progress: number) => void
}

export function ModelLoadReporter({ onProgress }: ModelLoadReporterProps) {
  const { progress, active, loaded, total } = useProgress()

  useEffect(() => {
    if (total > 0 && loaded >= total && !active) {
      onProgress(1)
      return
    }
    if (progress >= 100) {
      onProgress(1)
      return
    }
    onProgress(Math.min(1, Math.max(0, progress / 100)))
  }, [progress, active, loaded, total, onProgress])

  return null
}

export function ModelReadySignal({ onReady }: { onReady: () => void }) {
  useEffect(() => {
    onReady()
  }, [onReady])

  return null
}
