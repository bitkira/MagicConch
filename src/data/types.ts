import type { LayoutIntent, PanelZone } from '../generators/layoutSchema'
import type { FilterMode, TimelineWindow } from '../lib/constants'

export type TrackKind = 'uav' | 'rotary' | 'fixed-wing' | 'surface'
export type TrackAffiliation = 'friendly' | 'watch' | 'unknown'
export type TrackStatus = 'nominal' | 'investigate' | 'priority'
export type AlertSeverity = 'info' | 'warning' | 'critical'
export type AgentState = 'monitoring' | 'modeling' | 'queued'
export type RecommendationPriority = 'low' | 'medium' | 'high'

export interface MapPosition {
  x: number
  z: number
}

export interface Region {
  id: string
  name: string
  code: string
  center: MapPosition
  radius: number
  activity: number
  riskLevel: AlertSeverity
}

export interface TrackSnapshot extends MapPosition {
  heading: number
  speedKts: number
  altitudeFt: number
  signalQuality: number
  timestampMs: number
}

export interface Track {
  id: string
  callsign: string
  label: string
  kind: TrackKind
  affiliation: TrackAffiliation
  regionId: string
  status: TrackStatus
  confidence: number
  missionTag: string
  fuelPct: number
  history: TrackSnapshot[]
}

export interface OpsEvent {
  id: string
  timestampMs: number
  regionId: string
  trackId?: string
  title: string
  detail: string
  category: 'sensor' | 'track' | 'system'
}

export interface Alert {
  id: string
  timestampMs: number
  severity: AlertSeverity
  source: string
  title: string
  detail: string
  regionId: string
  trackId?: string
}

export interface Agent {
  id: string
  name: string
  specialty: string
  state: AgentState
  latencyMs: number
}

export interface Recommendation {
  id: string
  agentId: string
  trackId?: string
  regionId?: string
  title: string
  rationale: string
  confidence: number
  priority: RecommendationPriority
  actionLabel: string
  acknowledged: boolean
}

export interface SummaryMetric {
  id: string
  label: string
  value: string
  tone: AlertSeverity | 'positive'
}

export interface SeedState {
  regions: Region[]
  tracks: Track[]
  events: OpsEvent[]
  alerts: Alert[]
  agents: Agent[]
  recommendations: Recommendation[]
}

export type PanelVector3 = [number, number, number]

export interface PanelPlacement {
  position: PanelVector3
  rotation: PanelVector3
  scale: number
}

export interface OpsState extends SeedState {
  layoutIntent: LayoutIntent
  liveTick: number
  activeFilter: FilterMode
  timelineWindow: TimelineWindow
  selectedTrackId: string
  selectedRegionId: string
  selectedPanelId?: string
  panelZones: Partial<Record<string, PanelZone>>
  panelPlacements: Partial<Record<string, PanelPlacement>>
  focusedPanelId?: string
  setLayoutIntent: (intent: LayoutIntent) => void
  selectTrack: (trackId: string) => void
  selectRegion: (regionId: string) => void
  setSelectedPanel: (panelId?: string) => void
  setFilter: (filter: FilterMode) => void
  cycleFilter: () => void
  setTimelineWindow: (window: TimelineWindow) => void
  cyclePanelZone: (panelId: string, allowedZones: PanelZone[]) => void
  setPanelPlacement: (panelId: string, placement: PanelPlacement) => void
  resetPanelPlacement: (panelId: string) => void
  togglePanelFocus: (panelId: string) => void
  acknowledgeRecommendation: (recommendationId: string) => void
  tick: (now?: number) => void
}
