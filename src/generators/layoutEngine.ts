import type { LayoutIntent, LayoutSpec, PanelSpec } from './layoutSchema'
import { validateLayoutSpec } from './layoutSchema'

function withDefaults(panel: PanelSpec): PanelSpec {
  return {
    ...panel,
    dockTargets: panel.dockTargets ?? [panel.zone],
  }
}

const sharedPanels: PanelSpec[] = [
  withDefaults({
    id: 'system-status',
    type: 'SystemStatusBar',
    zone: 'upper-band',
    priority: 100,
    bind: 'system.summary',
    state: 'default',
    title: 'System Status',
    dockTargets: ['upper-band', 'lower-ring'],
  }),
  withDefaults({
    id: 'timeline',
    type: 'TimelinePanel',
    zone: 'lower-ring',
    priority: 95,
    bind: 'timeline.window',
    state: 'compact',
    title: 'Timeline Control',
    dockTargets: ['lower-ring', 'upper-band'],
  }),
]

const regionalPanels: PanelSpec[] = [
  withDefaults({
    id: 'alerts',
    type: 'AlertFeedPanel',
    zone: 'left-primary',
    priority: 92,
    bind: 'alerts.live',
    state: 'critical',
    title: 'Live Alert Feed',
    dockTargets: ['left-primary', 'left-secondary'],
  }),
  withDefaults({
    id: 'track-list',
    type: 'TrackListPanel',
    zone: 'left-secondary',
    priority: 89,
    bind: 'tracks.filtered',
    state: 'default',
    title: 'Regional Track Set',
    dockTargets: ['left-secondary', 'right-secondary'],
  }),
  withDefaults({
    id: 'entity-detail',
    type: 'EntityDetailPanel',
    zone: 'right-primary',
    priority: 91,
    bind: 'tracks.selected',
    state: 'highlight',
    title: 'Selected Entity',
    dockTargets: ['right-primary', 'right-secondary'],
  }),
  withDefaults({
    id: 'recommendations',
    type: 'RecommendationPanel',
    zone: 'right-secondary',
    priority: 86,
    bind: 'recommendations.selected',
    state: 'default',
    title: 'Agent Recommendations',
    dockTargets: ['right-secondary', 'left-secondary'],
  }),
]

const airPicturePanels: PanelSpec[] = [
  withDefaults({
    id: 'track-list',
    type: 'TrackListPanel',
    zone: 'left-primary',
    priority: 93,
    bind: 'tracks.filtered',
    state: 'highlight',
    title: 'Air Picture',
    dockTargets: ['left-primary', 'right-primary'],
  }),
  withDefaults({
    id: 'metric-strip',
    type: 'MetricStrip',
    zone: 'left-secondary',
    priority: 88,
    bind: 'metrics.rollup',
    state: 'compact',
    title: 'Mission Metrics',
    dockTargets: ['left-secondary', 'upper-band'],
  }),
  withDefaults({
    id: 'entity-detail',
    type: 'EntityDetailPanel',
    zone: 'right-primary',
    priority: 91,
    bind: 'tracks.selected',
    state: 'highlight',
    title: 'Track Detail',
    dockTargets: ['right-primary', 'left-primary'],
  }),
  withDefaults({
    id: 'alerts',
    type: 'AlertFeedPanel',
    zone: 'right-secondary',
    priority: 87,
    bind: 'alerts.live',
    state: 'critical',
    title: 'Alert Feed',
    dockTargets: ['right-secondary', 'left-secondary'],
  }),
]

export function buildLayoutSpec(intent: LayoutIntent): LayoutSpec {
  const panels = [
    ...sharedPanels,
    ...(intent === 'air-picture' ? airPicturePanels : regionalPanels),
  ].sort((left, right) => right.priority - left.priority)

  return validateLayoutSpec({
    scene: 'ops-room-v1',
    intent,
    panels,
  })
}
