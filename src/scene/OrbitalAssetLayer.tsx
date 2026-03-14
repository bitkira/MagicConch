import { Line, Text } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef, useState } from 'react'
import type { Group, Vector3Tuple } from 'three'

import { opsColorTokens } from '../lib/colors'

export type OrbitalVideoAssetType =
  | 'station'
  | 'crew_vehicle'
  | 'launch_vehicle'
  | 'mission_feed'

export type OrbitalFeedClass = 'asset-adjacent' | 'mission-stream' | 'agency-stream'

export interface OrbitalVideoAsset {
  id: string
  label: string
  shortLabel: string
  assetType: OrbitalVideoAssetType
  feedClass: OrbitalFeedClass
  sourceType: 'youtube' | 'hls' | 'mock'
  sourceUrl: string
  priority: number
  radius: number
  inclinationDeg: number
  rightAscensionDeg: number
  orbitalPeriodSeconds: number
  phaseOffset: number
  summary: string
  tags: string[]
}

interface OrbitalAssetLayerProps {
  assets: OrbitalVideoAsset[]
  activeAssetId?: string
  onSelectAsset?: (assetId: string) => void
}

const ORBIT_CENTER: Vector3Tuple = [0, 1.18, -0.02]

function degToRad(value: number) {
  return (value * Math.PI) / 180
}

function buildOrbitRing(radius: number, segments = 96): Vector3Tuple[] {
  return Array.from({ length: segments + 1 }, (_, index) => {
    const theta = (index / segments) * Math.PI * 2

    return [Math.cos(theta) * radius, 0, Math.sin(theta) * radius]
  })
}

export function buildOrbitalVideoAssets(): OrbitalVideoAsset[] {
  return [
    {
      id: 'orbital-iss-earth-view',
      label: 'ISS Earth View',
      shortLabel: 'ISS',
      assetType: 'station',
      feedClass: 'asset-adjacent',
      sourceType: 'mock',
      sourceUrl: 'mock://orbit/iss-earth-view',
      priority: 100,
      radius: 1.18,
      inclinationDeg: 51.6,
      rightAscensionDeg: 22,
      orbitalPeriodSeconds: 18,
      phaseOffset: 0.3,
      summary:
        'Crewed low-earth-orbit station pass with Earth-view framing and persistent mission context.',
      tags: ['iss', 'leo', 'earth-view', 'crew'],
    },
    {
      id: 'orbital-nasa-tv',
      label: 'NASA Mission Relay',
      shortLabel: 'NASA',
      assetType: 'mission_feed',
      feedClass: 'agency-stream',
      sourceType: 'mock',
      sourceUrl: 'mock://orbit/nasa-tv',
      priority: 84,
      radius: 1.34,
      inclinationDeg: 28.5,
      rightAscensionDeg: 120,
      orbitalPeriodSeconds: 24,
      phaseOffset: 1.5,
      summary:
        'Agency mission relay representing a broader orbital operations stream rather than a fixed camera payload.',
      tags: ['nasa', 'mission', 'relay', 'agency'],
    },
    {
      id: 'orbital-spacex-live',
      label: 'SpaceX Ascent Net',
      shortLabel: 'SX',
      assetType: 'launch_vehicle',
      feedClass: 'mission-stream',
      sourceType: 'mock',
      sourceUrl: 'mock://orbit/spacex-live',
      priority: 88,
      radius: 1.46,
      inclinationDeg: 43,
      rightAscensionDeg: 230,
      orbitalPeriodSeconds: 21,
      phaseOffset: 2.4,
      summary:
        'Launch-adjacent mission stream bound to an orbital visualization layer for ascent and on-orbit context.',
      tags: ['spacex', 'launch', 'mission', 'vehicle'],
    },
  ]
}

export function OrbitalAssetLayer({
  assets,
  activeAssetId,
  onSelectAsset,
}: OrbitalAssetLayerProps) {
  const [hoveredAssetId, setHoveredAssetId] = useState<string>()
  const markerRefs = useRef<Record<string, Group | null>>({})
  const orbitPoints = useMemo(
    () =>
      Object.fromEntries(
        assets.map((asset) => [asset.id, buildOrbitRing(asset.radius)]),
      ) as Record<string, Vector3Tuple[]>,
    [assets],
  )

  useFrame((state) => {
    for (const asset of assets) {
      const markerGroup = markerRefs.current[asset.id]

      if (markerGroup == null) {
        continue
      }

      markerGroup.rotation.y =
        (state.clock.getElapsedTime() / asset.orbitalPeriodSeconds) * Math.PI * 2 +
        asset.phaseOffset
    }
  })

  return (
    <group position={ORBIT_CENTER}>
      {assets.map((asset) => {
        const active = asset.id === activeAssetId
        const hovered = asset.id === hoveredAssetId
        const labelVisible = active || hovered
        const tone =
          asset.feedClass === 'asset-adjacent'
            ? opsColorTokens.positive
            : asset.feedClass === 'mission-stream'
              ? opsColorTokens.warning
              : opsColorTokens.info

        return (
          <group
            key={asset.id}
            rotation={[degToRad(asset.inclinationDeg), degToRad(asset.rightAscensionDeg), 0]}
          >
            <Line
              points={orbitPoints[asset.id]}
              color={tone}
              transparent
              opacity={active ? 0.46 : 0.2}
              lineWidth={active ? 1.6 : 1}
            />

            <group
              ref={(node) => {
                markerRefs.current[asset.id] = node
              }}
            >
              <group position={[asset.radius, 0, 0]}>
                <mesh
                  onPointerOver={(event) => {
                    event.stopPropagation()
                    setHoveredAssetId(asset.id)
                  }}
                  onPointerOut={(event) => {
                    event.stopPropagation()
                    setHoveredAssetId((current) =>
                      current === asset.id ? undefined : current,
                    )
                  }}
                  onClick={(event) => {
                    event.stopPropagation()
                    onSelectAsset?.(asset.id)
                  }}
                >
                  <sphereGeometry args={[active ? 0.048 : 0.036, 18, 18]} />
                  <meshBasicMaterial color={tone} toneMapped={false} />
                </mesh>

                {active ? (
                  <mesh>
                    <ringGeometry args={[0.072, 0.084, 28]} />
                    <meshBasicMaterial
                      color={tone}
                      transparent
                      opacity={0.94}
                      toneMapped={false}
                    />
                  </mesh>
                ) : null}

                {labelVisible ? (
                  <group position={[0, 0.12, 0]}>
                    <Text
                      anchorX="center"
                      anchorY="middle"
                      fontSize={0.05}
                      color={opsColorTokens.text}
                      outlineWidth={0.003}
                      outlineColor={opsColorTokens.background}
                    >
                      {asset.shortLabel}
                    </Text>
                    <Text
                      position={[0, -0.075, 0]}
                      anchorX="center"
                      anchorY="middle"
                      fontSize={0.034}
                      color={opsColorTokens.textMuted}
                      outlineWidth={0.0025}
                      outlineColor={opsColorTokens.background}
                    >
                      {asset.feedClass.toUpperCase()}
                    </Text>
                  </group>
                ) : null}
              </group>
            </group>
          </group>
        )
      })}
    </group>
  )
}
