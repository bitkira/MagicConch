import { RoundedBox, Text } from '@react-three/drei'

import { opsColorTokens, toneHex, type OpsTone } from '../../lib/colors'

interface SectionLabelProps {
  y: number
  label: string
  value?: string
  tone?: OpsTone
}

export function SectionLabel({
  y,
  label,
  value,
  tone = 'neutral',
}: SectionLabelProps) {
  return (
    <group position={[0, y, 0]}>
      <Text
        anchorX="left"
        anchorY="middle"
        fontSize={0.06}
        color={opsColorTokens.textDim}
        letterSpacing={0.012}
        outlineWidth={0.003}
        outlineColor={opsColorTokens.background}
      >
        {label.toUpperCase()}
      </Text>
      {value != null ? (
        <Text
          position={[1.7, 0, 0]}
          anchorX="right"
          anchorY="middle"
          fontSize={0.06}
          color={toneHex(tone)}
          letterSpacing={0.012}
          outlineWidth={0.003}
          outlineColor={opsColorTokens.background}
        >
          {value.toUpperCase()}
        </Text>
      ) : null}
    </group>
  )
}

export function Separator({
  y,
  width = 1.78,
}: {
  y: number
  width?: number
}) {
  return (
    <mesh position={[width / 2, y, 0]}>
      <planeGeometry args={[width, 0.014]} />
      <meshBasicMaterial color={opsColorTokens.lineStrong} toneMapped={false} />
    </mesh>
  )
}

export function StatusChip({
  x,
  y,
  label,
  tone = 'info',
  active = false,
}: {
  x: number
  y: number
  label: string
  tone?: OpsTone
  active?: boolean
}) {
  return (
    <group position={[x, y, 0]}>
      <RoundedBox args={[0.46, 0.16, 0.01]} radius={0.03} smoothness={4}>
        <meshBasicMaterial
          color={active ? toneHex(tone) : '#152132'}
          transparent
          opacity={0.98}
        />
      </RoundedBox>
      <Text
        position={[0, 0, 0.01]}
        anchorX="center"
        anchorY="middle"
        fontSize={0.05}
        color={active ? opsColorTokens.background : opsColorTokens.textMuted}
        letterSpacing={0.008}
        outlineWidth={0.0025}
        outlineColor={opsColorTokens.background}
      >
        {label.toUpperCase()}
      </Text>
    </group>
  )
}

interface PanelRowProps {
  y: number
  width?: number
  title: string
  detail?: string
  rightLabel?: string
  tone?: OpsTone
  active?: boolean
  dimmed?: boolean
  onClick?: () => void
}

export function PanelRow({
  y,
  width = 1.78,
  title,
  detail,
  rightLabel,
  tone = 'info',
  active = false,
  dimmed = false,
  onClick,
}: PanelRowProps) {
  return (
    <group position={[width / 2, y, 0]}>
      <RoundedBox args={[width, 0.22, 0.01]} radius={0.03} smoothness={4}>
        <meshBasicMaterial
          color={active ? '#16304c' : '#0c1625'}
          transparent
          opacity={dimmed ? 0.58 : 0.98}
          toneMapped={false}
        />
      </RoundedBox>
      <mesh position={[-width / 2 + 0.03, 0, 0.01]}>
        <planeGeometry args={[0.024, 0.18]} />
        <meshBasicMaterial color={toneHex(tone)} toneMapped={false} />
      </mesh>
      <mesh onClick={onClick}>
        <planeGeometry args={[width, 0.22]} />
        <meshBasicMaterial transparent opacity={0} />
      </mesh>
      <Text
        position={[-width / 2 + 0.09, 0.04, 0.02]}
        anchorX="left"
        anchorY="middle"
        fontSize={0.07}
        color={dimmed ? opsColorTokens.textDim : opsColorTokens.text}
        maxWidth={width - 0.5}
        outlineWidth={0.003}
        outlineColor={opsColorTokens.background}
      >
        {title}
      </Text>
      {detail != null ? (
        <Text
          position={[-width / 2 + 0.09, -0.045, 0.02]}
          anchorX="left"
          anchorY="middle"
          fontSize={0.05}
          color={opsColorTokens.textMuted}
          maxWidth={width - 0.5}
          outlineWidth={0.0025}
          outlineColor={opsColorTokens.background}
        >
          {detail}
        </Text>
      ) : null}
      {rightLabel != null ? (
        <Text
          position={[width / 2 - 0.09, 0.04, 0.02]}
          anchorX="right"
          anchorY="middle"
          fontSize={0.054}
          color={toneHex(tone)}
          letterSpacing={0.006}
          outlineWidth={0.0025}
          outlineColor={opsColorTokens.background}
        >
          {rightLabel}
        </Text>
      ) : null}
    </group>
  )
}

export function ProgressBar({
  x,
  y,
  width,
  value,
  tone = 'info',
}: {
  x: number
  y: number
  width: number
  value: number
  tone?: OpsTone
}) {
  return (
    <group position={[x, y, 0]}>
      <mesh position={[width / 2, 0, 0]}>
        <planeGeometry args={[width, 0.04]} />
        <meshBasicMaterial color={opsColorTokens.backgroundAlt} toneMapped={false} />
      </mesh>
      <mesh position={[Math.max(width * value, 0.04) / 2, 0, 0.01]}>
        <planeGeometry args={[Math.max(width * value, 0.04), 0.04]} />
        <meshBasicMaterial color={toneHex(tone)} toneMapped={false} />
      </mesh>
    </group>
  )
}

export function MetricTile({
  x,
  y,
  label,
  value,
  tone = 'info',
}: {
  x: number
  y: number
  label: string
  value: string
  tone?: OpsTone
}) {
  return (
    <group position={[x, y, 0]}>
      <RoundedBox args={[0.86, 0.28, 0.01]} radius={0.03} smoothness={4}>
        <meshBasicMaterial color="#152132" transparent opacity={0.98} toneMapped={false} />
      </RoundedBox>
      <Text
        position={[-0.35, 0.05, 0.01]}
        anchorX="left"
        anchorY="middle"
        fontSize={0.048}
        color={opsColorTokens.textDim}
        letterSpacing={0.012}
        outlineWidth={0.0025}
        outlineColor={opsColorTokens.background}
      >
        {label.toUpperCase()}
      </Text>
      <Text
        position={[-0.35, -0.045, 0.01]}
        anchorX="left"
        anchorY="middle"
        fontSize={0.092}
        color={toneHex(tone)}
        outlineWidth={0.003}
        outlineColor={opsColorTokens.background}
      >
        {value}
      </Text>
    </group>
  )
}
