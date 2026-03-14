import { OrbitControls } from '@react-three/drei'
import { Canvas, useThree } from '@react-three/fiber'
import { XR, XROrigin, useXR } from '@react-three/xr'
import { useEffect } from 'react'
import type { ReactNode } from 'react'

import type { XRClarityProfile } from '../lib/constants'
import { xrStore } from './xrStore'

function DesktopOrbitControls() {
  const isPresenting = useXR((state) => state.session != null)

  return (
    <OrbitControls
      enabled={!isPresenting}
      makeDefault
      enablePan={false}
      minDistance={3.6}
      maxDistance={8.5}
      target={[0, 1.3, 0]}
      maxPolarAngle={Math.PI / 2.05}
      minPolarAngle={Math.PI / 4}
    />
  )
}

function WorldAnchor({ children }: { children: ReactNode }) {
  const isPresenting = useXR((state) => state.session != null)

  return <group position={isPresenting ? [0, -0.04, -1.74] : [0, 0, 0]}>{children}</group>
}

function XRClarityManager({ clarityProfile }: { clarityProfile: XRClarityProfile }) {
  const gl = useThree((state) => state.gl)
  const isPresenting = useXR((state) => state.session != null)

  useEffect(() => {
    gl.xr.setFoveation(clarityProfile.foveation)
  }, [clarityProfile.foveation, gl])

  useEffect(() => {
    if (isPresenting) {
      return
    }

    gl.xr.setFramebufferScaleFactor(clarityProfile.framebufferScaleFactor)
  }, [clarityProfile.framebufferScaleFactor, gl, isPresenting])

  return null
}

export function XRRoot({
  children,
  clarityProfile,
}: {
  children: ReactNode
  clarityProfile: XRClarityProfile
}) {
  return (
    <Canvas
      camera={{ position: [0, 1.8, 5.6], fov: 46 }}
      dpr={clarityProfile.canvasDpr}
      gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
    >
      <color attach="background" args={['#050816']} />
      <fog attach="fog" args={['#050816', 18, 34]} />
      <ambientLight intensity={1.35} color="#b6d7ff" />
      <hemisphereLight
        color="#8fd1ff"
        groundColor="#10304d"
        intensity={1.15}
      />
      <directionalLight position={[4.2, 5.4, 3.6]} intensity={1.9} color="#a8d5ff" />
      <pointLight position={[0, 3.2, 1.4]} intensity={7.5} color="#2f8e5f" distance={14} />
      <pointLight position={[0, 1.8, -1.1]} intensity={8} color="#64d4ff" distance={9} />
      <XR store={xrStore}>
        <XRClarityManager clarityProfile={clarityProfile} />
        <DesktopOrbitControls />
        <XROrigin position={[0, 0, 0]} />
        <WorldAnchor>{children}</WorldAnchor>
      </XR>
    </Canvas>
  )
}
