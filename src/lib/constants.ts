export const APP_TITLE = 'MagicConch'
export const LIVE_TICK_MS = 1200

export const TIMELINE_WINDOWS = ['15m', '1h', '6h'] as const
export type TimelineWindow = (typeof TIMELINE_WINDOWS)[number]

export const FILTER_MODES = ['all', 'watch', 'priority'] as const
export type FilterMode = (typeof FILTER_MODES)[number]

export const LAYOUT_INTENTS = [
  {
    id: 'regional-surveillance',
    label: 'Regional Surveillance',
    description: 'Balanced ops view for live tracks, alerts, and recommendations.',
  },
  {
    id: 'air-picture',
    label: 'Air Picture',
    description: 'Track-heavy layout with denser list and status emphasis.',
  },
] as const

export const OPS_MODES = LAYOUT_INTENTS.map((intent) => intent.id)

export const XR_CLARITY_PROFILES = [
  {
    id: 'balanced',
    label: 'Balanced',
    description: 'Keeps more frame-rate headroom for longer Quest sessions.',
    canvasDpr: [1, 2] as [number, number],
    framebufferScaleFactor: 1,
    foveation: 0.45,
  },
  {
    id: 'high-clarity',
    label: 'High Clarity',
    description: 'Pushes sharper XR text with a higher render scale and lower foveation.',
    canvasDpr: [1.15, 2] as [number, number],
    framebufferScaleFactor: 1.3,
    foveation: 0,
  },
] as const

export type XRClarityProfile = (typeof XR_CLARITY_PROFILES)[number]
export type XRClarityMode = XRClarityProfile['id']

export function getXRClarityProfile(mode: XRClarityMode): XRClarityProfile {
  return (
    XR_CLARITY_PROFILES.find((profile) => profile.id === mode) ?? XR_CLARITY_PROFILES[0]
  )
}

export const PANEL_TYPES = [
  'TrackListPanel',
  'AlertFeedPanel',
  'EntityDetailPanel',
  'RecommendationPanel',
  'TimelinePanel',
  'SystemStatusBar',
  'MetricStrip',
] as const

export const PANEL_ZONES = [
  'left-primary',
  'left-secondary',
  'right-primary',
  'right-secondary',
  'upper-band',
  'lower-ring',
] as const

export const PANEL_BINDINGS = [
  'tracks.filtered',
  'alerts.live',
  'tracks.selected',
  'recommendations.selected',
  'timeline.window',
  'system.summary',
  'metrics.rollup',
  'selection.current',
] as const
