import { useEffect, useState } from 'react'
import { Media3D } from './Media3D'
import BaseRealityLogo from './assets/br-logo.svg'
import DesktopModelUrl from './assets/geicops.glb'
import GeicoPSUrl from './assets/geicopixelstream.mp4'
import desktopMaskUrl from './assets/desktopmask.svg'

import PhoneModelUrl from './assets/phone.glb'
import showreelUrl from './assets/creativehighlights.mp4'
import phoneMaskUrl from './assets/phonemask.svg'

import './App.css'

const MOBILE_QUERY = '(max-width: 1024px) and (orientation: portrait)'
const LANDSCAPE_QUERY = '(max-width: 1024px) and (orientation: landscape)'
const WIDTH_RESIZE_PX = 32

function applyAppHeight(height: number) {
  document.documentElement.style.setProperty('--app-height', `${height}px`)
}

/** Ignore iOS in-app chrome show/hide (height-only resizes). Update on width or orientation. */
function useStableAppHeight() {
  useEffect(() => {
    let lastWidth = window.innerWidth
    applyAppHeight(window.innerHeight)

    const onResize = () => {
      const width = window.innerWidth
      const widthChanged = Math.abs(width - lastWidth) >= WIDTH_RESIZE_PX
      if (widthChanged) lastWidth = width

      const isCompact = window.matchMedia('(max-width: 1024px)').matches
      if (isCompact && !widthChanged) return

      applyAppHeight(window.innerHeight)
    }

    const onOrientation = () => {
      window.setTimeout(() => {
        lastWidth = window.innerWidth
        applyAppHeight(window.innerHeight)
      }, 400)
    }

    window.addEventListener('resize', onResize)
    window.addEventListener('orientationchange', onOrientation)
    return () => {
      window.removeEventListener('resize', onResize)
      window.removeEventListener('orientationchange', onOrientation)
    }
  }, [])
}

function useIsMobile(): boolean {
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia(MOBILE_QUERY).matches : false,
  )

  useEffect(() => {
    const media = window.matchMedia(MOBILE_QUERY)
    const onChange = () => setIsMobile(media.matches)
    onChange()
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

  return isMobile
}

function useIsLandscape(): boolean {

  const [isLandscape, setIsLandscape] = useState(() => 
    typeof window !== 'undefined' ? window.matchMedia(LANDSCAPE_QUERY).matches : false
  )

  useEffect(() => {
    const media = window.matchMedia(LANDSCAPE_QUERY)
    const onChange = () => setIsLandscape(media.matches)
    onChange()
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

  return isLandscape
}

function App() {
  useStableAppHeight()
  const isMobile = useIsMobile()
  const isLandscape = useIsLandscape()

  return (
    <>
      <main className="app-main">
        <div className="page-shell">
          <div className="header-flexbox">
            <img src={BaseRealityLogo} className="header-logo" />
            <span className="header-basereality">Base Reality Interactive</span>
            <span className="header-dynamic">Realtime 3D Web Frontend</span>
          </div>
          <div className="dot-line" />
          
          <div className="hero-flexbox">
            <div className="hero-details">
              <span className="hero-title">Design<br/>Engineering</span>
              <div className="hero-subtitles">
                <span className="hero-subtitle">Building end-to-end:</span>
                <span className="hero-subtitle">UX → Frontend</span>
              </div>
            </div>
            <Media3D
              videoUrl={GeicoPSUrl}
              modelUrl={DesktopModelUrl}
              maskUrl={desktopMaskUrl}
              isMobile={isMobile}
              scale={0.275}
              rotation={[Math.PI / 2, 0, Math.PI * 2.03]}
              canvasRescale={3}
              meshPosition={[-0.1, 0.095, 0.35]}
              meshScale={[1, 0.975, 1]}
              position={[0, 0.15, 0]}
              frame={isMobile ? { width: 800, height: 400, rx: 12, ry: 12 } : { width: 410, height: 230, rx: 12, ry: 12 }}
            />
          </div>

          <div className="content-flexbox">
          <Media3D
              videoUrl={showreelUrl}
              modelUrl={PhoneModelUrl}
              maskUrl={phoneMaskUrl}
              isMobile={isMobile}
              scale={0.275}
              rotation={[Math.PI / 2, 0, Math.PI * 1.95]}
              canvasRescale={2.5}
              meshPosition={[0, 0.1, 0]}
              meshScale={[1, 1.005, 1]}
              frame={{ width: 200, height: 360, rx: 12, ry: 12 }}
            />
            <div className="hero-details">
              <span className="creative-title">Creative<br/>Web Frontend</span>
              <div className="hero-subtitles">
                <span className="creative-subtitle">2D & 3D Rendered:</span>
                <span className="creative-subtitle">Responsive Design</span>
              </div>
            </div>
          </div>
        </div>
      </main>
    </>
  )
}

export default App
