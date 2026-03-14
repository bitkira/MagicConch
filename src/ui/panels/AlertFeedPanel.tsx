import type { Alert } from '../../data/types'
import { PanelRow, SectionLabel, Separator } from './shared'

interface AlertFeedPanelProps {
  alerts: Alert[]
  focusedTrackId?: string
}

function severityTone(alert: Alert) {
  switch (alert.severity) {
    case 'critical':
      return 'critical' as const
    case 'warning':
      return 'warning' as const
    default:
      return 'info' as const
  }
}

export function AlertFeedPanel({
  alerts,
  focusedTrackId,
}: AlertFeedPanelProps) {
  return (
    <group>
      <SectionLabel y={0} label="Feed State" value="Live" tone="critical" />
      <Separator y={-0.14} />
      {alerts.slice(0, 4).map((alert, index) => (
        <PanelRow
          key={alert.id}
          y={-0.34 - index * 0.27}
          title={alert.title}
          detail={alert.detail}
          rightLabel={alert.source}
          tone={severityTone(alert)}
          active={alert.trackId != null && alert.trackId === focusedTrackId}
        />
      ))}
    </group>
  )
}
