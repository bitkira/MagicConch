import { Line } from '@react-three/drei'
import { useMemo } from 'react'
import type { Vector3Tuple } from 'three'

function buildRing(radius: number, y: number, segments = 64): Vector3Tuple[] {
  return Array.from({ length: segments + 1 }, (_, index) => {
    const angle = (index / segments) * Math.PI * 2
    return [Math.cos(angle) * radius, y, Math.sin(angle) * radius]
  })
}

export function EnvironmentShell() {
  const innerRing = useMemo(() => buildRing(2.7, 0.04), [])
  const outerRing = useMemo(() => buildRing(4.55, 0.02), [])
  const canopyRing = useMemo(() => buildRing(5.25, 3.2), [])

  const struts = useMemo(
    () =>
      Array.from({ length: 10 }, (_, index) => {
        const angle = (index / 10) * Math.PI * 2
        return [Math.cos(angle) * 5.1, 1.55, Math.sin(angle) * 5.1] as Vector3Tuple
      }),
    [],
  )

  return (
    <group>
      <mesh position={[0, -0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[8.5, 96]} />
        <meshStandardMaterial color="#040915" metalness={0.55} roughness={0.92} />
      </mesh>

      <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.58, 2.92, 96]} />
        <meshBasicMaterial color="#173250" transparent opacity={0.55} />
      </mesh>

      <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[4.45, 4.68, 96]} />
        <meshBasicMaterial color="#10253d" transparent opacity={0.4} />
      </mesh>

      <mesh position={[0, 1.65, -5.9]}>
        <planeGeometry args={[8.8, 3.8]} />
        <meshBasicMaterial color="#07101a" transparent opacity={0.16} />
      </mesh>

      <mesh position={[0, 3.1, -4.8]}>
        <planeGeometry args={[6.2, 0.08]} />
        <meshBasicMaterial color="#31567d" transparent opacity={0.48} />
      </mesh>

      <Line points={innerRing} color="#3c7eb5" transparent opacity={0.45} lineWidth={1} />
      <Line points={outerRing} color="#214768" transparent opacity={0.34} lineWidth={1} />
      <Line points={canopyRing} color="#2b5273" transparent opacity={0.12} lineWidth={1} />

      {struts.map((position, index) => (
        <group key={index} position={position}>
          <mesh>
            <boxGeometry args={[0.04, 3.1, 0.04]} />
            <meshBasicMaterial color="#17314a" transparent opacity={0.24} />
          </mesh>
          <mesh position={[0, 1.58, 0]}>
            <boxGeometry args={[0.18, 0.06, 0.18]} />
            <meshBasicMaterial color="#4c84b2" transparent opacity={0.3} />
          </mesh>
        </group>
      ))}
    </group>
  )
}
