import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import type { ShaderMaterial } from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'

export function WavePlane() {
  const materialRef = useRef<ShaderMaterial>(null)

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uColorA: { value: new THREE.Color('#5e4b8f') },
      uColorB: { value: new THREE.Color('#b69be6') },
    }),
    [],
  )

  useFrame((state) => {
    if (!materialRef.current) return
    materialRef.current.uniforms.uTime.value = state.clock.getElapsedTime()
  })

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} scale={[1, 1, 0.5]}>
      <planeGeometry args={[10, 10, 180, 180]} />
      <shaderMaterial
        ref={materialRef}
        uniforms={uniforms}
        vertexShader={`
          uniform float uTime;
          varying vec2 vUv;
          varying float vWave;

          void main() {
            vUv = uv;
            vec3 pos = position;

            float waveA = sin((pos.x * 2.2) + uTime * 10.0) * 0.01;
            float waveB = cos((pos.y * 1.8) - uTime * 1.5) * 0.01;
            float ripple = sin((length(pos.xy) * 4.0) - uTime * 2.0) * 0.025;

            pos.z += waveA + waveB + ripple;
            vWave = pos.z;

            gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
          }
        `}
        fragmentShader={`
          uniform vec3 uColorA;
          uniform vec3 uColorB;
          varying vec2 vUv;
          varying float vWave;

          void main() {
            float gradient = smoothstep(0.0, 1.0, vUv.y);
            float waveTint = smoothstep(-0.12, 0.12, vWave);
            vec3 col = mix(uColorA, uColorB, gradient * 0.75 + waveTint * 0.25);
            gl_FragColor = vec4(col, 1.0);
          }
        `}
      />
    </mesh>
  )
}

export function CloudsLayer() {
  const materialRef = useRef<ShaderMaterial>(null)

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uCloudColor: { value: new THREE.Color('#a893cc') },
    }),
    [],
  )

  useFrame((state) => {
    if (!materialRef.current) return
    materialRef.current.uniforms.uTime.value = state.clock.getElapsedTime()
  })

  return (
    <mesh position={[0, 0, -3.5]} renderOrder={-1}>
      <planeGeometry args={[18, 10, 1, 1]} />
      <shaderMaterial
        ref={materialRef}
        uniforms={uniforms}
        depthWrite={false}
        transparent
        vertexShader={`
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `}
        fragmentShader={`
          uniform float uTime;
          uniform vec3 uCloudColor;
          varying vec2 vUv;

          float hash(vec2 p) {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
          }

          float noise(vec2 p) {
            vec2 i = floor(p);
            vec2 f = fract(p);

            float a = hash(i);
            float b = hash(i + vec2(1.0, 0.0));
            float c = hash(i + vec2(0.0, 1.0));
            float d = hash(i + vec2(1.0, 1.0));

            vec2 u = f * f * (3.0 - 2.0 * f);
            return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
          }

          float fbm(vec2 p) {
            float value = 0.0;
            float amplitude = 0.5;
            for (int i = 0; i < 5; i++) {
              value += amplitude * noise(p);
              p *= 2.0;
              amplitude *= 0.25;
            }
            return value;
          }

          void main() {
            vec2 uv = vUv;
            vec2 wind = vec2(uTime * 0.09, uTime * 0.012);
            float n = fbm(uv * 4.0 + wind);
            float n2 = fbm(uv * 8.0 - wind * 2.0);
            float cloud = smoothstep(0.25, 0.8, n * 0.25 + n2 * 0.8);

            float horizonFade = smoothstep(0.0, 0.35, uv.y);
            float alpha = cloud * horizonFade * 0.7;
            vec3 col = uCloudColor;

            gl_FragColor = vec4(col, alpha);
          }
        `}
      />
    </mesh>
  )
}

export function RippleText() {
  const materialRef = useRef<ShaderMaterial>(null)
  const [fontReady, setFontReady] = useState(false)

  useEffect(() => {
    let cancelled = false
    document.fonts
      .load('700 220px "Clash Grotesk"')
      .then(() => {
        if (!cancelled) setFontReady(true)
      })
      .catch(() => {
        if (!cancelled) setFontReady(true)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const textTexture = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 2048
    canvas.height = 512
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      return new THREE.CanvasTexture(canvas)
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = '#5e4b8f'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = '700 220px "Clash Grotesk", "Helvetica", "Arial", sans-serif'
    ctx.fillText('BASE REALITY', canvas.width / 2, canvas.height / 2)

    const texture = new THREE.CanvasTexture(canvas)
    texture.minFilter = THREE.LinearFilter
    texture.magFilter = THREE.LinearFilter
    texture.generateMipmaps = false
    texture.needsUpdate = true
    return texture
  }, [fontReady])

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uTextMap: { value: textTexture },
    }),
    [textTexture],
  )

  useEffect(() => {
    return () => {
      textTexture.dispose()
    }
  }, [textTexture])

  useFrame((state) => {
    if (!materialRef.current) return
    materialRef.current.uniforms.uTime.value = state.clock.getElapsedTime()
  })

  return (
    <mesh position={[0, 1.35, 0.2]}>
      <planeGeometry args={[4.8, 1.2, 1, 1]} />
      <shaderMaterial
        ref={materialRef}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        vertexShader={`
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `}
        fragmentShader={`
          uniform float uTime;
          uniform sampler2D uTextMap;
          varying vec2 vUv;

          void main() {
            float head = fract(uTime * 0.045);
            float distToHead = abs(vUv.x - head);
            float envelope = exp(-distToHead * 8.0);
            float wave = sin((vUv.x - head) * 26.0 - uTime * 4.0) * 0.14 * envelope;

            vec2 uv = vec2(vUv.x, clamp(vUv.y + wave, 0.0, 1.0));
            vec4 textSample = texture2D(uTextMap, uv);

            if (textSample.a < 0.02) discard;
            gl_FragColor = vec4(textSample.rgb, textSample.a);
          }
        `}
      />
    </mesh>
  )
}

export function GrainEffect() {
  const { gl, camera, scene, size } = useThree()
  const composerRef = useRef<EffectComposer>(null)
  const passRef = useRef<ShaderPass>(null)
  const bloomRef = useRef<UnrealBloomPass>(null)

  const grainShader = useMemo(
    () => ({
      uniforms: {
        tDiffuse: { value: null },
        amount: { value: 0.03 },
        shadowFadeStart: { value: 0.1 },
        shadowFadeEnd: { value: 0.9 },
        blendOpacity: { value: 0.5 },
        resolution: { value: new THREE.Vector2(size.width, size.height) },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        uniform sampler2D tDiffuse;
        uniform float amount;
        uniform float shadowFadeStart;
        uniform float shadowFadeEnd;
        uniform float blendOpacity;
        uniform vec2 resolution;

        float random(vec2 p) {
          return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453);
        }

        void main() {
          vec4 col = texture2D(tDiffuse, vUv);
          float luma = dot(col.rgb, vec3(0.299, 0.587, 0.114));
          vec2 px = vUv * resolution;
          vec2 reactiveSeed = vec2(
            floor(luma * 255.0),
            floor((1.0 - luma) * 255.0)
          );
          float n = random(floor(px) + reactiveSeed) * 2.0 - 1.0;
          float shadowMask = smoothstep(shadowFadeStart, shadowFadeEnd, 1.0 - luma);
          float darkFloor = clamp(luma * 3.0 + 0.2, 0.3, 1.0);
          float grainStrength = amount * shadowMask * darkFloor;
          vec3 grainDelta = vec3(n * grainStrength);
          col.rgb = mix(col.rgb, col.rgb + grainDelta, blendOpacity);
          gl_FragColor = col;
        }
      `,
    }),
    [size.height, size.width],
  )

  useEffect(() => {
    const previousToneMapping = gl.toneMapping
    const previousExposure = gl.toneMappingExposure
    gl.toneMapping = THREE.ACESFilmicToneMapping
    gl.toneMappingExposure = 1

    const composer = new EffectComposer(gl)
    const renderPass = new RenderPass(scene, camera)
    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(size.width, size.height),
      0.08,
      1.0,
      0.8,
    )
    const grainPass = new ShaderPass(grainShader)

    composer.addPass(renderPass)
    composer.addPass(bloomPass)
    composer.addPass(grainPass)

    composerRef.current = composer
    bloomRef.current = bloomPass
    passRef.current = grainPass

    return () => {
      composer.dispose()
      gl.toneMapping = previousToneMapping
      gl.toneMappingExposure = previousExposure
    }
  }, [camera, gl, grainShader, scene, size.height, size.width])

  useEffect(() => {
    composerRef.current?.setSize(size.width, size.height)
    bloomRef.current?.setSize(size.width, size.height)
    const resolution = passRef.current?.uniforms.resolution
    if (resolution) {
      resolution.value.set(size.width, size.height)
    }
  }, [size.height, size.width])

  useFrame(() => {
    if (!composerRef.current || !passRef.current) return
    composerRef.current.render()
  }, 1)

  return null
}
