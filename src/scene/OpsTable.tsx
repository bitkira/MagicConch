import { Line, RoundedBox, Text } from '@react-three/drei'

import type { Region, Track } from '../data/types'
import { opsColorTokens, toneHex } from '../lib/colors'

interface OpsTableProps {
  regions: Region[]
  tracks: Track[]
  selectedTrackId?: string
  selectedRegionId?: string
  visibleTrackIds: Set<string>
  onSelectTrack?: (trackId: string) => void
  onSelectRegion?: (regionId: string) => void
}

function mapX(value: number) {
  return value * 1.28
}

function mapZ(value: number) {
  return value * 0.92
}

function trackTone(track: Track) {
  if (track.status === 'priority') {
    return 'critical' as const
  }

  if (track.status === 'investigate') {
    return 'warning' as const
  }

  return track.affiliation === 'friendly' ? ('positive' as const) : ('info' as const)
}

export function OpsTable({
  regions,
  tracks,
  selectedTrackId,
  selectedRegionId,
  visibleTrackIds,
  onSelectTrack,
  onSelectRegion,
}: OpsTableProps) {
  return (
    <group position={[0, 1.02, 0]}>
      <mesh position={[0, -0.58, 0]}>
        <cylinderGeometry args={[0.34, 0.44, 1.05, 12]} />
        <meshStandardMaterial color="#0a1321" roughness={0.86} metalness={0.18} />
      </mesh>

      <RoundedBox args={[3.4, 0.12, 2.2]} radius={0.08} smoothness={6}>
        <meshStandardMaterial
          color="#0d1726"
          emissive="#06111f"
          emissiveIntensity={0.34}
          metalness={0.24}
          roughness={0.72}
        />
      </RoundedBox>

      <mesh position={[0, 0.07, 0]}>
        <planeGeometry args={[3.04, 1.86]} />
        <meshBasicMaterial color="#0b1724" transparent opacity={0.97} />
      </mesh>

      {Array.from({ length: 7 }, (_, index) => {
        const x = -1.28 + index * 0.42
        return (
          <mesh key={`grid-x-${index}`} position={[x, 0.078, 0]}>
            <planeGeometry args={[0.01, 1.74]} />
            <meshBasicMaterial color="#14304f" transparent opacity={0.7} />
          </mesh>
        )
      })}

      {Array.from({ length: 5 }, (_, index) => {
        const z = -0.7 + index * 0.35
        return (
          <mesh
            key={`grid-z-${index}`}
            position={[0, 0.078, z]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <planeGeometry args={[2.72, 0.01]} />
            <meshBasicMaterial color="#14304f" transparent opacity={0.7} />
          </mesh>
        )
      })}

      {regions.map((region) => {
        const points = Array.from({ length: 33 }, (_, index) => {
          const angle = (index / 32) * Math.PI * 2
          return [
            mapX(region.center.x + Math.cos(angle) * region.radius),
            0.09,
            mapZ(region.center.z + Math.sin(angle) * region.radius),
          ] as [number, number, number]
        })
        const active = selectedRegionId === region.id

        return (
          <group key={region.id}>
            <Line
              points={points}
              color={toneHex(region.riskLevel === 'info' ? 'info' : region.riskLevel)}
              lineWidth={active ? 1.8 : 1.1}
              transparent
              opacity={active ? 0.92 : 0.7}
            />
            <mesh
              position={[mapX(region.center.x), 0.085, mapZ(region.center.z)]}
              rotation={[-Math.PI / 2, 0, 0]}
              onClick={() => onSelectRegion?.(region.id)}
            >
              <circleGeometry args={[region.radius * 0.58, 24]} />
              <meshBasicMaterial
                color="#0b2238"
                transparent
                opacity={active ? 0.42 : 0.24}
              />
            </mesh>
            <Text
              position={[mapX(region.center.x), 0.11, mapZ(region.center.z)]}
              anchorX="center"
              anchorY="middle"
              fontSize={0.078}
              color={active ? opsColorTokens.text : opsColorTokens.textMuted}
              outlineWidth={0.003}
              outlineColor={opsColorTokens.background}
            >
              {region.code}
            </Text>
          </group>
        )
      })}

      {tracks.map((track) => {
        const latest = track.history[track.history.length - 1]
        const active = track.id === selectedTrackId
        const visible = visibleTrackIds.has(track.id)
        const trailPoints = track.history.map((point) => [
          mapX(point.x),
          0.09,
          mapZ(point.z),
        ]) as Array<[number, number, number]>
        const color = toneHex(trackTone(track))

        return (
          <group key={track.id}>
            <Line
              points={trailPoints}
              color={color}
              lineWidth={active ? 1.8 : 1.1}
              transparent
              opacity={visible ? (active ? 0.94 : 0.62) : 0.14}
            />
            <mesh
              position={[mapX(latest.x), 0.12, mapZ(latest.z)]}
              onClick={() => onSelectTrack?.(track.id)}
            >
              <sphereGeometry args={[active ? 0.065 : 0.05, 14, 14]} />
              <meshStandardMaterial
                color={color}
                emissive={color}
                emissiveIntensity={active ? 0.72 : 0.38}
                transparent
                opacity={visible ? 1 : 0.2}
              />
            </mesh>
            {active ? (
              <mesh
                position={[mapX(latest.x), 0.1, mapZ(latest.z)]}
                rotation={[-Math.PI / 2, 0, 0]}
              >
                <ringGeometry args={[0.1, 0.125, 24]} />
                <meshBasicMaterial color={color} transparent opacity={0.92} />
              </mesh>
            ) : null}
            <Text
              position={[mapX(latest.x), 0.22, mapZ(latest.z)]}
              anchorX="center"
              anchorY="middle"
              fontSize={0.062}
              color={visible ? opsColorTokens.text : opsColorTokens.textDim}
              outlineWidth={0.003}
              outlineColor={opsColorTokens.background}
            >
              {track.callsign}
            </Text>
          </group>
        )
      })}

      <Text
        position={[-1.34, 0.13, -0.95]}
        anchorX="left"
        anchorY="middle"
        fontSize={0.076}
        color={opsColorTokens.textMuted}
        letterSpacing={0.03}
        outlineWidth={0.003}
        outlineColor={opsColorTokens.background}
      >
        OPS TABLE
      </Text>
    </group>
  )
}
