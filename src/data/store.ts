import { create } from 'zustand'

import type { PanelZone } from '../generators/layoutSchema'
import { FILTER_MODES, TIMELINE_WINDOWS, type FilterMode } from '../lib/constants'
import { clamp, cycleInList, wrap } from '../lib/math'
import { buildSeedState } from './mock/seed'
import type {
  Alert,
  GlobeFocusSignal,
  OpsEvent,
  PanelPlacement,
  OpsState,
  Recommendation,
  Region,
  SummaryMetric,
  Track,
} from './types'

const seed = buildSeedState()
const defaultPanelPlacement: PanelPlacement = {
  position: [0, 0, 0],
  rotation: [0, 0, 0],
  scale: 1,
}

const defaultGlobeFocus: GlobeFocusSignal = {
  point: undefined,
  candidateAnchorId: undefined,
  candidateAnchorIds: [],
}

function isDefaultPlacement(placement: PanelPlacement) {
  return (
    placement.position.every((value) => Math.abs(value) < 0.001) &&
    placement.rotation.every((value) => Math.abs(value) < 0.001) &&
    Math.abs(placement.scale - 1) < 0.001
  )
}

function updatePanelPlacement(
  panelPlacements: OpsState['panelPlacements'],
  panelId: string,
  placement?: PanelPlacement,
) {
  if (placement == null || isDefaultPlacement(placement)) {
    const { [panelId]: _ignored, ...rest } = panelPlacements
    return rest
  }

  return {
    ...panelPlacements,
    [panelId]: placement,
  }
}

function sameGlobeFocus(left: GlobeFocusSignal, right: GlobeFocusSignal) {
  if (left.candidateAnchorId !== right.candidateAnchorId) {
    return false
  }

  if (left.candidateAnchorIds.length !== right.candidateAnchorIds.length) {
    return false
  }

  if (
    left.point?.[0] !== right.point?.[0] ||
    left.point?.[1] !== right.point?.[1] ||
    left.point?.[2] !== right.point?.[2]
  ) {
    return false
  }

  return left.candidateAnchorIds.every((anchorId, index) => anchorId === right.candidateAnchorIds[index])
}

function advanceTrack(track: Track, index: number, tick: number, now: number): Track {
  const current = track.history[track.history.length - 1]
  const phase = tick * 0.18 + index * 0.84
  const heading = current.heading + Math.sin(phase) * 0.08
  const baseDrift = 0.015 + index * 0.0015
  const nextX = wrap(
    current.x + Math.cos(heading) * baseDrift + Math.sin(phase * 0.8) * 0.006,
    -0.88,
    0.88,
  )
  const nextZ = wrap(
    current.z + Math.sin(heading) * baseDrift * 0.82 + Math.cos(phase * 0.65) * 0.006,
    -0.6,
    0.6,
  )

  const nextSnapshot = {
    x: nextX,
    z: nextZ,
    heading,
    speedKts: clamp(current.speedKts + Math.sin(phase * 0.7) * 8, 28, 360),
    altitudeFt: clamp(
      current.altitudeFt + Math.cos(phase * 0.48) * (track.kind === 'surface' ? 0 : 240),
      track.kind === 'surface' ? 0 : 5_500,
      29_000,
    ),
    signalQuality: clamp(current.signalQuality + Math.sin(phase * 0.33) * 0.04, 0.46, 0.98),
    timestampMs: now,
  }

  return {
    ...track,
    fuelPct: clamp(track.fuelPct - 0.18, 18, 99),
    history: [...track.history.slice(-11), nextSnapshot],
  }
}

function buildRotatingAlert(track: Track, tick: number, now: number): Alert {
  const severity =
    track.status === 'priority'
      ? 'critical'
      : track.status === 'investigate'
        ? 'warning'
        : 'info'

  return {
    id: `alert-live-${tick}`,
    timestampMs: now,
    severity,
    source: 'Ops Synth',
    title:
      severity === 'critical'
        ? 'Priority track update'
        : severity === 'warning'
          ? 'Investigation track refresh'
          : 'Baseline track refresh',
    detail: `${track.callsign} refreshed with ${Math.round(track.confidence * 100)}% model confidence.`,
    regionId: track.regionId,
    trackId: track.id,
  }
}

function buildRotatingEvent(track: Track, tick: number, now: number): OpsEvent {
  return {
    id: `event-live-${tick}`,
    timestampMs: now,
    regionId: track.regionId,
    trackId: track.id,
    title: tick % 2 === 0 ? 'Track reassessed' : 'Sensor dwell shifted',
    detail:
      tick % 2 === 0
        ? `${track.callsign} route model refreshed against current corridor bias.`
        : `Regional dwell shifted to maintain contact quality on ${track.callsign}.`,
    category: tick % 2 === 0 ? 'track' : 'sensor',
  }
}

function buildRecommendations(tracks: Track[], selectedTrackId: string): Recommendation[] {
  const selected = tracks.find((track) => track.id === selectedTrackId) ?? tracks[0]
  const supporting = tracks.filter((track) => track.id !== selected.id)

  return [
    {
      id: `rec-live-${selected.id}-1`,
      agentId: 'agent-aegis',
      trackId: selected.id,
      regionId: selected.regionId,
      title: `Hold ${selected.callsign} in focused watch`,
      rationale: `${selected.missionTag} remains the highest-value object in current picture.`,
      confidence: clamp(selected.confidence + 0.05, 0.55, 0.97),
      priority: selected.status === 'priority' ? 'high' : 'medium',
      actionLabel: 'Maintain Focus',
      acknowledged: false,
    },
    {
      id: `rec-live-${selected.id}-2`,
      agentId: 'agent-lattice',
      trackId: supporting[0]?.id,
      regionId: selected.regionId,
      title: 'Rebalance supporting dwell',
      rationale: `Use ${supporting[0]?.callsign ?? 'nearest escort'} to stabilize sensor overlap for the active region.`,
      confidence: 0.71,
      priority: 'medium',
      actionLabel: 'Shift Dwell',
      acknowledged: false,
    },
    {
      id: `rec-live-${selected.id}-3`,
      agentId: 'agent-cinder',
      regionId: selected.regionId,
      title: 'Preserve operator bandwidth',
      rationale: 'Keep alert volume under the current timeline window to avoid triage spillover.',
      confidence: 0.64,
      priority: 'low',
      actionLabel: 'Keep Queue',
      acknowledged: false,
    },
  ]
}

export const useOpsStore = create<OpsState>((set) => ({
  ...seed,
  layoutIntent: 'regional-surveillance',
  liveTick: 0,
  activeFilter: 'all',
  timelineWindow: '1h',
  selectedTrackId: seed.tracks[0].id,
  selectedRegionId: seed.tracks[0].regionId,
  selectedEarthVideoAnchorId: undefined,
  activeEarthVideoAnchorId: undefined,
  globeFocus: defaultGlobeFocus,
  contextualVideoPinned: false,
  selectedPanelId: undefined,
  panelZones: {},
  panelPlacements: {},
  focusedPanelId: undefined,
  setLayoutIntent: (layoutIntent) => set({ layoutIntent }),
  selectTrack: (selectedTrackId) =>
    set((state) => {
      const selectedTrack =
        state.tracks.find((track) => track.id === selectedTrackId) ?? state.tracks[0]

      return {
        selectedTrackId,
        selectedRegionId: selectedTrack.regionId,
        recommendations: buildRecommendations(state.tracks, selectedTrackId),
      }
    }),
  selectRegion: (selectedRegionId) => set({ selectedRegionId }),
  selectEarthVideoAnchor: (selectedEarthVideoAnchorId) =>
    set((state) => ({
      selectedEarthVideoAnchorId: state.earthVideoAnchors.some(
        (anchor) => anchor.id === selectedEarthVideoAnchorId,
      )
        ? selectedEarthVideoAnchorId
        : undefined,
    })),
  activateEarthVideoAnchor: (activeEarthVideoAnchorId, options) =>
    set((state) => {
      const anchorExists = state.earthVideoAnchors.some(
        (anchor) => anchor.id === activeEarthVideoAnchorId,
      )
      const syncSelected = options?.syncSelected ?? true

      return {
        activeEarthVideoAnchorId: anchorExists ? activeEarthVideoAnchorId : undefined,
        selectedEarthVideoAnchorId: syncSelected
          ? anchorExists
            ? activeEarthVideoAnchorId
            : undefined
          : state.selectedEarthVideoAnchorId,
      }
    }),
  setGlobeFocus: (globeFocus) =>
    set((state) => (sameGlobeFocus(state.globeFocus, globeFocus) ? state : { globeFocus })),
  setContextualVideoPinned: (contextualVideoPinned) => set({ contextualVideoPinned }),
  setSelectedPanel: (selectedPanelId) => set({ selectedPanelId }),
  setFilter: (activeFilter) => set({ activeFilter }),
  cycleFilter: () =>
    set((state) => ({
      activeFilter: cycleInList(FILTER_MODES, state.activeFilter as FilterMode),
    })),
  setTimelineWindow: (timelineWindow) => set({ timelineWindow }),
  cyclePanelZone: (panelId, allowedZones) =>
    set((state) => {
      const currentZone = state.panelZones[panelId] ?? allowedZones[0]
      const nextZone = cycleInList(allowedZones, currentZone)

      return {
        panelZones: {
          ...state.panelZones,
          [panelId]: nextZone,
        },
        panelPlacements: updatePanelPlacement(state.panelPlacements, panelId),
      }
    }),
  setPanelPlacement: (panelId, placement) =>
    set((state) => ({
      panelPlacements: updatePanelPlacement(state.panelPlacements, panelId, placement),
    })),
  resetPanelPlacement: (panelId) =>
    set((state) => ({
      panelPlacements: updatePanelPlacement(
        state.panelPlacements,
        panelId,
        defaultPanelPlacement,
      ),
    })),
  togglePanelFocus: (panelId) =>
    set((state) => ({
      focusedPanelId: state.focusedPanelId === panelId ? undefined : panelId,
    })),
  acknowledgeRecommendation: (recommendationId) =>
    set((state) => ({
      recommendations: state.recommendations.map((recommendation) =>
        recommendation.id === recommendationId
          ? { ...recommendation, acknowledged: true }
          : recommendation,
      ),
    })),
  tick: (now = Date.now()) =>
    set((state) => {
      const liveTick = state.liveTick + 1
      const tracks = state.tracks.map((track, index) =>
        advanceTrack(track, index, liveTick, now),
      )
      const selectedTrackId = tracks.some((track) => track.id === state.selectedTrackId)
        ? state.selectedTrackId
        : tracks[0].id
      const selectedTrack = tracks.find((track) => track.id === selectedTrackId) ?? tracks[0]
      const alerts =
        liveTick % 2 === 0
          ? [buildRotatingAlert(selectedTrack, liveTick, now), ...state.alerts].slice(0, 6)
          : state.alerts
      const events =
        liveTick % 3 === 0
          ? [buildRotatingEvent(selectedTrack, liveTick, now), ...state.events].slice(0, 8)
          : state.events

      return {
        liveTick,
        tracks,
        alerts,
        events,
        recommendations: buildRecommendations(tracks, selectedTrackId),
      }
    }),
}))

export function selectSelectedTrack(state: OpsState) {
  return state.tracks.find((track) => track.id === state.selectedTrackId) ?? state.tracks[0]
}

export function selectSelectedRegion(state: OpsState): Region | undefined {
  return state.regions.find((region) => region.id === state.selectedRegionId)
}

export function selectEarthVideoAnchorById(state: OpsState, anchorId?: string) {
  if (anchorId == null) {
    return undefined
  }

  return state.earthVideoAnchors.find((anchor) => anchor.id === anchorId)
}

export function selectSelectedEarthVideoAnchor(state: OpsState) {
  return selectEarthVideoAnchorById(state, state.selectedEarthVideoAnchorId)
}

export function selectActiveEarthVideoAnchor(state: OpsState) {
  return selectEarthVideoAnchorById(state, state.activeEarthVideoAnchorId)
}

export function selectEarthVideoAnchorRegistry(state: OpsState) {
  return [...state.earthVideoAnchors].sort((left, right) => right.priority - left.priority)
}

export function selectVisibleTracks(state: OpsState) {
  switch (state.activeFilter) {
    case 'watch':
      return state.tracks.filter((track) => track.affiliation === 'watch')
    case 'priority':
      return state.tracks.filter((track) => track.status !== 'nominal')
    default:
      return state.tracks
  }
}

export function selectVisibleAlerts(state: OpsState) {
  return state.alerts.filter((alert) => {
    if (state.activeFilter === 'all') {
      return true
    }

    if (state.activeFilter === 'priority') {
      return alert.severity !== 'info'
    }

    return alert.trackId === state.selectedTrackId || alert.regionId === state.selectedRegionId
  })
}

export function selectSelectedRecommendations(state: OpsState) {
  return state.recommendations.filter(
    (recommendation) =>
      recommendation.trackId == null || recommendation.trackId === state.selectedTrackId,
  )
}

export function selectTimelineEvents(state: OpsState) {
  return state.events.slice(0, TIMELINE_WINDOWS.length + 2)
}

export function selectSummaryMetrics(state: OpsState): SummaryMetric[] {
  const priorityCount = state.tracks.filter((track) => track.status === 'priority').length
  const investigateCount = state.tracks.filter((track) => track.status === 'investigate').length
  const healthyAgents = state.agents.filter((agent) => agent.state !== 'queued').length
  const signalMean =
    state.tracks.reduce(
      (sum, track) => sum + track.history[track.history.length - 1].signalQuality,
      0,
    ) / state.tracks.length

  return [
    {
      id: 'metric-priority',
      label: 'Priority Tracks',
      value: String(priorityCount),
      tone: priorityCount > 0 ? 'critical' : 'info',
    },
    {
      id: 'metric-investigate',
      label: 'Investigate',
      value: String(investigateCount),
      tone: investigateCount > 1 ? 'warning' : 'info',
    },
    {
      id: 'metric-signal',
      label: 'Signal Mean',
      value: `${Math.round(signalMean * 100)}%`,
      tone: signalMean > 0.72 ? 'positive' : 'warning',
    },
    {
      id: 'metric-agents',
      label: 'Agents Ready',
      value: `${healthyAgents}/${state.agents.length}`,
      tone: healthyAgents === state.agents.length ? 'positive' : 'warning',
    },
  ]
}

export function timelineWeights(state: OpsState) {
  const base = state.events.slice(0, TIMELINE_WINDOWS.length)

  return TIMELINE_WINDOWS.map((window, index) => ({
    window,
    weight: clamp((base[index]?.timestampMs ?? Date.now()) / Date.now(), 0.32, 1),
  }))
}
