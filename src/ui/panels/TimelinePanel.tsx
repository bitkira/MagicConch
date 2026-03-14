import { Text } from '@react-three/drei'

import type { OpsEvent } from '../../data/types'
import type { TimelineWindow } from '../../lib/constants'
import { opsColorTokens } from '../../lib/colors'
import { ProgressBar, SectionLabel, Separator, StatusChip } from './shared'

interface TimelinePanelProps {
  events: OpsEvent[]
  timeline: {
    current: TimelineWindow
    options: readonly TimelineWindow[]
    weights?: Array<{
      window: TimelineWindow
      weight: number
    }>
  }
  onTimelineChange?: (window: TimelineWindow) => void
}

export function TimelinePanel({
  events,
  timeline,
  onTimelineChange,
}: TimelinePanelProps) {
  const weightsByWindow = new Map(
    (timeline.weights ?? []).map((entry) => [entry.window, entry.weight]),
  )

  return (
    <group>
      <SectionLabel y={0} label="Timeline Window" value={timeline.current} tone="info" />
      {timeline.options.map((option, index) => (
        <group key={option} position={[0.24 + index * 0.58, -0.12, 0]}>
          <StatusChip
            x={0}
            y={0}
            label={option}
            tone="info"
            active={timeline.current === option}
          />
          <mesh onClick={() => onTimelineChange?.(option)}>
            <planeGeometry args={[0.46, 0.16]} />
            <meshBasicMaterial transparent opacity={0} />
          </mesh>
        </group>
      ))}

      <Separator y={-0.27} width={2.84} />

      {timeline.options.map((option, index) => (
        <group key={`bar-${option}`} position={[0.06 + index * 0.94, -0.48, 0]}>
          <Text
            anchorX="left"
            anchorY="middle"
            fontSize={0.048}
            color={opsColorTokens.textMuted}
            outlineWidth={0.0025}
            outlineColor={opsColorTokens.background}
          >
            {option.toUpperCase()}
          </Text>
          <ProgressBar
            x={0}
            y={-0.08}
            width={0.72}
            value={weightsByWindow.get(option) ?? 0.5}
            tone={timeline.current === option ? 'info' : 'warning'}
          />
        </group>
      ))}

      {events.slice(0, 3).map((event, index) => (
        <Text
          key={event.id}
          position={[0, -0.74 - index * 0.12, 0]}
          anchorX="left"
          anchorY="middle"
          fontSize={0.052}
          color={opsColorTokens.text}
          maxWidth={2.84}
          outlineWidth={0.0025}
          outlineColor={opsColorTokens.background}
        >
          {event.title}: {event.detail}
        </Text>
      ))}
    </group>
  )
}
