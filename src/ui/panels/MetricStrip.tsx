import type { SummaryMetric } from '../../data/types'
import { MetricTile, SectionLabel, Separator } from './shared'

interface MetricStripProps {
  metrics: SummaryMetric[]
}

export function MetricStrip({
  metrics,
}: MetricStripProps) {
  return (
    <group>
      <SectionLabel y={0} label="Metric Strip" value={`${metrics.length} tiles`} tone="info" />
      <Separator y={-0.16} />
      {metrics.slice(0, 4).map((metric, index) => (
        <MetricTile
          key={metric.id}
          x={0.43 + (index % 2) * 0.94}
          y={-0.42 - Math.floor(index / 2) * 0.34}
          label={metric.label}
          value={metric.value}
          tone={metric.tone === 'info' ? 'info' : metric.tone}
        />
      ))}
    </group>
  )
}
