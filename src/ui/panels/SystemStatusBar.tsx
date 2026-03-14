import type { SummaryMetric } from '../../data/types'
import { LAYOUT_INTENTS } from '../../lib/constants'
import { MetricTile, SectionLabel, Separator, StatusChip } from './shared'

interface SystemStatusBarProps {
  status: SummaryMetric[]
  activeMode: string
  onChangeMode?: (nextMode: string) => void
}

export function SystemStatusBar({
  status,
  activeMode,
  onChangeMode,
}: SystemStatusBarProps) {
  return (
    <group>
      <SectionLabel y={0} label="System Posture" value="Stable" tone="positive" />

      {LAYOUT_INTENTS.map((intent, index) => (
        <group key={intent.id} position={[1.48 + index * 0.54, 0.01, 0]}>
          <StatusChip
            x={0}
            y={0}
            label={intent.id === 'air-picture' ? 'Air' : 'Regional'}
            tone="info"
            active={intent.id === activeMode}
          />
          <mesh onClick={() => onChangeMode?.(intent.id)}>
            <planeGeometry args={[0.46, 0.16]} />
            <meshBasicMaterial transparent opacity={0} />
          </mesh>
        </group>
      ))}

      <Separator y={-0.16} width={2.82} />

      {status.slice(0, 3).map((metric, index) => (
        <MetricTile
          key={metric.id}
          x={0.43 + index * 0.94}
          y={-0.42}
          label={metric.label}
          value={metric.value}
          tone={metric.tone === 'info' ? 'info' : metric.tone}
        />
      ))}
    </group>
  )
}
