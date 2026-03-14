import { RoundedBox, Text } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import type { Mesh } from 'three'

import { opsColorTokens, toneHex, type OpsTone } from '../../lib/colors'
import { SectionLabel, Separator, StatusChip } from './shared'

export type ContextualVideoSourceType = 'youtube' | 'hls' | 'webcam' | 'mock'
export type ContextualVideoFocusState = 'passive' | 'pinned'

export interface ContextualVideoPanelProps {
  title: string
  source: string
  location: string
  coordinates?: string
  summary?: string
  sourceType?: ContextualVideoSourceType
  live?: boolean
  available?: boolean
  width?: number
  surfaceHeight?: number
  tone?: OpsTone
  focusState?: ContextualVideoFocusState
  timestampLabel?: string
  tags?: string[]
}

const defaultSignalBars = [0.08, 0.13, 0.2, 0.15, 0.1]

export function ContextualVideoPanel({
  title,
  source,
  location,
  coordinates = 'AOI 35.676N / 139.650E',
  summary = 'Urban observation relay with stabilized visible-spectrum framing and low-latency cueing.',
  sourceType = 'mock',
  live = true,
  available = true,
  width = 1.78,
  surfaceHeight = 0.78,
  tone = 'info',
  focusState = 'passive',
  timestampLabel = '14:22:18Z',
  tags = ['urban', 'traffic', 'overview'],
}: ContextualVideoPanelProps) {
  const sweepRef = useRef<Mesh>(null)
  const pulseRef = useRef<Mesh>(null)
  const signalBars = useMemo(
    () =>
      defaultSignalBars.map((height, index) => ({
        id: `signal-${index}`,
        x: width / 2 - 0.18 - index * 0.06,
        height,
      })),
    [width],
  )
  const scanlineOffsets = useMemo(
    () =>
      Array.from({ length: 10 }, (_, index) => -surfaceHeight / 2 + 0.08 + index * 0.07),
    [surfaceHeight],
  )

  const postureTone: OpsTone = !available
    ? 'critical'
    : focusState === 'pinned'
      ? live
        ? 'positive'
        : 'warning'
      : live
        ? tone
        : 'warning'
  const statusLabel = !available
    ? 'UNAVAILABLE'
    : focusState === 'pinned'
      ? live
        ? 'PINNED LIVE'
        : 'PINNED HOLD'
      : live
        ? 'PASSIVE FOCUS'
        : 'STANDBY'
  const sourceTypeLabel = sourceType.toUpperCase()
  const tagLabel = tags.slice(0, 2).join('  |  ').toUpperCase()
  const focusChipLabel = focusState === 'pinned' ? 'Pinned' : 'Passive'
  const transportLabel = live ? 'Live' : 'Standby'
  const linkLabel = available ? 'Linked' : 'Fallback'
  const modeBanner = focusState === 'pinned' ? 'PINNED FEED' : 'PASSIVE FOLLOW'
  const modeBannerTone: OpsTone = available
    ? focusState === 'pinned'
      ? 'positive'
      : 'info'
    : 'critical'
  const latencyLabel = !available
    ? 'RETRYING'
    : focusState === 'pinned'
      ? live
        ? 'HARD LINK'
        : 'HOLDING'
      : live
        ? 'SOFT FOLLOW'
        : 'QUEUEING'
  const contextStatusCopy = !available
    ? 'Primary stream offline. Layout preserved for fallback content.'
    : focusState === 'pinned'
      ? live
        ? 'Pinned feed held on the operator-selected earth anchor.'
        : 'Anchor pinned while live transport re-establishes.'
      : 'Passive focus follows the currently selected earth anchor.'
  const accentOpacity = focusState === 'pinned' ? 0.34 : 0.22
  const secondaryAccentOpacity = focusState === 'pinned' ? 0.28 : 0.18
  const scanlineBaseOpacity = focusState === 'pinned' ? 0.16 : 0.1

  useFrame((state) => {
    if (!available || !live) {
      return
    }

    const elapsed = state.clock.getElapsedTime()
    const travel = surfaceHeight - 0.18

    if (sweepRef.current != null) {
      sweepRef.current.position.y = surfaceHeight / 2 - 0.09 - ((elapsed * 0.18) % 1) * travel
    }

    if (pulseRef.current != null) {
      const scale = 1 + Math.sin(elapsed * 3.8) * (focusState === 'pinned' ? 0.12 : 0.06)
      pulseRef.current.scale.setScalar(scale)
    }
  })

  return (
    <group>
      <SectionLabel y={0} label="Feed Status" value={statusLabel} tone={postureTone} />

      <group position={[0.23, -0.12, 0]}>
        <StatusChip
          x={0}
          y={0}
          label={focusChipLabel}
          tone={postureTone}
          active={available}
        />
      </group>
      <group position={[0.79, -0.12, 0]}>
        <StatusChip
          x={0}
          y={0}
          label={transportLabel}
          tone={live ? postureTone : 'warning'}
          active={available && live}
        />
      </group>
      <group position={[1.35, -0.12, 0]}>
        <StatusChip
          x={0}
          y={0}
          label={linkLabel}
          tone={available ? 'positive' : 'critical'}
          active
        />
      </group>

      <Separator y={-0.27} width={width} />

      <group position={[width / 2, -0.78, 0]}>
        <RoundedBox args={[width, surfaceHeight, 0.01]} radius={0.04} smoothness={4}>
          <meshBasicMaterial
            color={available ? '#07101c' : '#120d12'}
            transparent
            opacity={0.98}
            toneMapped={false}
          />
        </RoundedBox>

        <mesh position={[0, 0, 0.008]}>
          <planeGeometry args={[width - 0.06, surfaceHeight - 0.06]} />
          <meshBasicMaterial
            color={available ? '#0a1725' : '#140d14'}
            transparent
            opacity={0.98}
            toneMapped={false}
          />
        </mesh>

        <mesh position={[-0.24, 0.04, 0.01]} rotation={[0, 0, -0.34]}>
          <planeGeometry args={[width * 0.72, surfaceHeight * 0.24]} />
          <meshBasicMaterial
            color={available ? '#12314c' : '#2b1823'}
            transparent
            opacity={accentOpacity}
            toneMapped={false}
          />
        </mesh>

        <mesh position={[0.21, -0.06, 0.012]}>
          <planeGeometry args={[width * 0.46, surfaceHeight * 0.32]} />
          <meshBasicMaterial
            color={available ? '#153956' : '#311825'}
            transparent
            opacity={secondaryAccentOpacity}
            toneMapped={false}
          />
        </mesh>

        <mesh position={[-width / 2 + 0.05, 0, 0.02]}>
          <planeGeometry args={[0.024, surfaceHeight - 0.12]} />
          <meshBasicMaterial
            color={toneHex(modeBannerTone)}
            transparent
            opacity={focusState === 'pinned' ? 0.88 : 0.52}
            toneMapped={false}
          />
        </mesh>

        <mesh position={[0.02, 0, 0.015]}>
          <planeGeometry args={[0.52, 0.3]} />
          <meshBasicMaterial
            color={available ? '#163851' : '#2d1a22'}
            transparent
            opacity={0.18}
            toneMapped={false}
          />
        </mesh>
        <mesh position={[0.02, 0, 0.017]}>
          <planeGeometry args={[0.36, 0.18]} />
          <meshBasicMaterial
            color={available ? toneHex(tone) : toneHex('critical')}
            transparent
            opacity={0.24}
            toneMapped={false}
          />
        </mesh>

        <mesh ref={pulseRef} position={[0.02, 0, 0.022]}>
          <ringGeometry args={[0.055, 0.07, 24]} />
          <meshBasicMaterial
            color={available ? toneHex(tone) : toneHex('critical')}
            transparent
            opacity={0.94}
            toneMapped={false}
          />
        </mesh>

        <mesh position={[0.02, 0, 0.023]}>
          <circleGeometry args={[0.018, 20]} />
          <meshBasicMaterial
            color={available ? '#c8f4ff' : '#f5b0b6'}
            transparent
            opacity={0.98}
            toneMapped={false}
          />
        </mesh>

        {scanlineOffsets.map((offset, index) => (
          <mesh key={`scanline-${index}`} position={[0, offset, 0.018]}>
            <planeGeometry args={[width - 0.12, 0.008]} />
            <meshBasicMaterial
              color={available ? '#76cfff' : '#d2878b'}
              transparent
              opacity={scanlineBaseOpacity + index * 0.01}
              toneMapped={false}
            />
          </mesh>
        ))}

        <mesh ref={sweepRef} position={[0, surfaceHeight / 2 - 0.09, 0.019]}>
          <planeGeometry args={[width - 0.12, 0.04]} />
          <meshBasicMaterial
            color={available ? toneHex(tone) : toneHex('critical')}
            transparent
            opacity={focusState === 'pinned' ? 0.3 : 0.18}
            toneMapped={false}
          />
        </mesh>

        <mesh position={[0, surfaceHeight / 2 - 0.08, 0.019]}>
          <planeGeometry args={[width - 0.12, 0.012]} />
          <meshBasicMaterial color={opsColorTokens.lineStrong} toneMapped={false} />
        </mesh>

        <mesh position={[0, -surfaceHeight / 2 + 0.1, 0.019]}>
          <planeGeometry args={[width - 0.12, 0.16]} />
          <meshBasicMaterial color="#061220" transparent opacity={0.8} toneMapped={false} />
        </mesh>

        <Text
          position={[-width / 2 + 0.1, surfaceHeight / 2 - 0.09, 0.024]}
          anchorX="left"
          anchorY="middle"
          fontSize={0.045}
          color={opsColorTokens.textMuted}
          letterSpacing={0.01}
          outlineWidth={0.0025}
          outlineColor={opsColorTokens.background}
        >
          {available ? 'AOI LOCK' : 'FEED DEGRADED'}
        </Text>
        <Text
          position={[-width / 2 + 0.1, surfaceHeight / 2 - 0.17, 0.024]}
          anchorX="left"
          anchorY="middle"
          fontSize={0.038}
          color={toneHex(modeBannerTone)}
          letterSpacing={0.012}
          outlineWidth={0.0025}
          outlineColor={opsColorTokens.background}
        >
          {modeBanner}
        </Text>
        <Text
          position={[width / 2 - 0.1, surfaceHeight / 2 - 0.09, 0.024]}
          anchorX="right"
          anchorY="middle"
          fontSize={0.045}
          color={available ? toneHex(modeBannerTone) : toneHex('warning')}
          letterSpacing={0.01}
          outlineWidth={0.0025}
          outlineColor={opsColorTokens.background}
        >
          {latencyLabel}
        </Text>

        <Text
          position={[-width / 2 + 0.1, -surfaceHeight / 2 + 0.1, 0.024]}
          anchorX="left"
          anchorY="middle"
          fontSize={0.042}
          color={opsColorTokens.text}
          maxWidth={width - 0.9}
          outlineWidth={0.0025}
          outlineColor={opsColorTokens.background}
        >
          {location.toUpperCase()}
        </Text>
        <Text
          position={[width / 2 - 0.1, -surfaceHeight / 2 + 0.1, 0.024]}
          anchorX="right"
          anchorY="middle"
          fontSize={0.042}
          color={opsColorTokens.textMuted}
          outlineWidth={0.0025}
          outlineColor={opsColorTokens.background}
        >
          {timestampLabel}
        </Text>

        <Text
          position={[-width / 2 + 0.1, -surfaceHeight / 2 + 0.02, 0.024]}
          anchorX="left"
          anchorY="middle"
          fontSize={0.038}
          color={opsColorTokens.textDim}
          maxWidth={width - 0.26}
          outlineWidth={0.002}
          outlineColor={opsColorTokens.background}
        >
          {coordinates}
        </Text>

        {signalBars.map((bar) => (
          <mesh key={bar.id} position={[bar.x, surfaceHeight / 2 - 0.11 - bar.height / 2, 0.024]}>
            <planeGeometry args={[0.028, bar.height]} />
            <meshBasicMaterial
              color={available ? toneHex('positive') : toneHex('warning')}
              transparent
              opacity={0.85}
              toneMapped={false}
            />
          </mesh>
        ))}

        {!available ? (
          <group position={[0, -0.02, 0.03]}>
            <RoundedBox args={[width - 0.36, 0.34, 0.01]} radius={0.03} smoothness={4}>
              <meshBasicMaterial color="#1d1015" transparent opacity={0.96} toneMapped={false} />
            </RoundedBox>
            <Text
              anchorX="center"
              anchorY="middle"
              fontSize={0.08}
              color={toneHex('critical')}
              letterSpacing={0.02}
              outlineWidth={0.003}
              outlineColor={opsColorTokens.background}
            >
              FEED UNAVAILABLE
            </Text>
            <Text
              position={[0, -0.1, 0.01]}
              anchorX="center"
              anchorY="middle"
              fontSize={0.046}
              color={opsColorTokens.textMuted}
              maxWidth={width - 0.52}
              outlineWidth={0.0025}
              outlineColor={opsColorTokens.background}
            >
              Awaiting fallback relay or alternate public stream.
            </Text>
          </group>
        ) : null}
      </group>

      <Text
        position={[0, -1.25, 0]}
        anchorX="left"
        anchorY="middle"
        fontSize={0.11}
        color={opsColorTokens.text}
        maxWidth={width}
        outlineWidth={0.003}
        outlineColor={opsColorTokens.background}
      >
        {title}
      </Text>

      <Text
        position={[0, -1.38, 0]}
        anchorX="left"
        anchorY="middle"
        fontSize={0.05}
        color={opsColorTokens.textMuted}
        maxWidth={width}
        outlineWidth={0.0025}
        outlineColor={opsColorTokens.background}
      >
        SOURCE {source.toUpperCase()}  |  {sourceTypeLabel}  |  {tagLabel}
      </Text>

      <Text
        position={[0, -1.49, 0]}
        anchorX="left"
        anchorY="middle"
        fontSize={0.048}
        color={available ? toneHex(modeBannerTone) : toneHex('warning')}
        maxWidth={width}
        outlineWidth={0.0025}
        outlineColor={opsColorTokens.background}
      >
        {contextStatusCopy}
      </Text>

      <Text
        position={[0, -1.62, 0]}
        anchorX="left"
        anchorY="middle"
        fontSize={0.048}
        color={opsColorTokens.textDim}
        maxWidth={width}
        outlineWidth={0.0025}
        outlineColor={opsColorTokens.background}
      >
        {summary}
      </Text>
    </group>
  )
}
