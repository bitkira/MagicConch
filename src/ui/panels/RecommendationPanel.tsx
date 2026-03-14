import type { Recommendation } from '../../data/types'
import { PanelRow, SectionLabel, Separator } from './shared'

interface RecommendationPanelProps {
  recommendations: Recommendation[]
  onSelectTrack?: (trackId: string) => void
}

function priorityTone(priority: Recommendation['priority']) {
  switch (priority) {
    case 'high':
      return 'critical' as const
    case 'medium':
      return 'warning' as const
    default:
      return 'positive' as const
  }
}

export function RecommendationPanel({
  recommendations,
  onSelectTrack,
}: RecommendationPanelProps) {
  return (
    <group>
      <SectionLabel y={0} label="Agent Queue" value={`${recommendations.length} active`} tone="positive" />
      <Separator y={-0.14} />
      {recommendations.slice(0, 3).map((recommendation, index) => (
        <PanelRow
          key={recommendation.id}
          y={-0.36 - index * 0.31}
          title={recommendation.title}
          detail={`${recommendation.rationale}  |  ${recommendation.actionLabel}`}
          rightLabel={`${Math.round(recommendation.confidence * 100)}%`}
          tone={priorityTone(recommendation.priority)}
          dimmed={recommendation.acknowledged}
          onClick={
            recommendation.trackId != null
              ? () => onSelectTrack?.(recommendation.trackId!)
              : undefined
          }
        />
      ))}
    </group>
  )
}
