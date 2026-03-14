import type {
  Agent,
  Alert,
  OpsEvent,
  Recommendation,
  Region,
  SeedState,
  Track,
  TrackSnapshot,
} from '../types'
import { buildEarthVideoAnchors } from './earthVideoAnchors'

const seedNow = Date.now()

function createHistory(
  origin: { x: number; z: number },
  heading: number,
  altitudeFt: number,
  speedKts: number,
  signalQuality: number,
) {
  const history: TrackSnapshot[] = []

  for (let index = 7; index >= 0; index -= 1) {
    history.push({
      x: origin.x - Math.cos(heading) * index * 0.02,
      z: origin.z - Math.sin(heading) * index * 0.015,
      heading,
      altitudeFt,
      speedKts,
      signalQuality,
      timestampMs: seedNow - index * 90_000,
    })
  }

  return history
}

function track(
  id: string,
  callsign: string,
  label: string,
  kind: Track['kind'],
  affiliation: Track['affiliation'],
  regionId: string,
  status: Track['status'],
  origin: { x: number; z: number },
  heading: number,
  speedKts: number,
  altitudeFt: number,
  confidence: number,
  missionTag: string,
  fuelPct: number,
): Track {
  return {
    id,
    callsign,
    label,
    kind,
    affiliation,
    regionId,
    status,
    confidence,
    missionTag,
    fuelPct,
    history: createHistory(origin, heading, altitudeFt, speedKts, 0.76 + confidence * 0.16),
  }
}

export function buildSeedState(): SeedState {
  const earthVideoAnchors = buildEarthVideoAnchors()
  const regions: Region[] = [
    {
      id: 'ridge',
      name: 'Ridge Corridor',
      code: 'RC-12',
      center: { x: -0.42, z: -0.22 },
      radius: 0.28,
      activity: 0.74,
      riskLevel: 'warning',
    },
    {
      id: 'shoal',
      name: 'Eastern Shoal',
      code: 'ES-04',
      center: { x: 0.18, z: 0.16 },
      radius: 0.22,
      activity: 0.58,
      riskLevel: 'info',
    },
    {
      id: 'delta',
      name: 'South Delta',
      code: 'SD-31',
      center: { x: 0.46, z: -0.18 },
      radius: 0.25,
      activity: 0.81,
      riskLevel: 'critical',
    },
  ]

  const tracks: Track[] = [
    track(
      'track-ridge-12',
      'Ridge-12',
      'ISR sweep',
      'uav',
      'watch',
      'ridge',
      'priority',
      { x: -0.56, z: -0.24 },
      0.42,
      242,
      18_600,
      0.92,
      'Persistent ISR',
      71,
    ),
    track(
      'track-halcyon-4',
      'Halcyon-4',
      'Relay escort',
      'fixed-wing',
      'friendly',
      'shoal',
      'nominal',
      { x: 0.08, z: 0.11 },
      1.16,
      318,
      23_400,
      0.88,
      'Comms relay',
      83,
    ),
    track(
      'track-vanta-9',
      'Vanta-9',
      'Pattern shift',
      'uav',
      'unknown',
      'delta',
      'investigate',
      { x: 0.38, z: -0.28 },
      2.44,
      196,
      12_900,
      0.78,
      'Irregular pattern',
      54,
    ),
    track(
      'track-ember-3',
      'Ember-3',
      'Coast watch',
      'rotary',
      'watch',
      'shoal',
      'investigate',
      { x: 0.2, z: 0.33 },
      3.12,
      162,
      7_400,
      0.8,
      'Low-alt scan',
      62,
    ),
    track(
      'track-sable-7',
      'Sable-7',
      'Transit',
      'surface',
      'friendly',
      'delta',
      'nominal',
      { x: 0.58, z: -0.12 },
      3.7,
      38,
      0,
      0.86,
      'Node support',
      96,
    ),
  ]

  const alerts: Alert[] = [
    {
      id: 'alert-1',
      timestampMs: seedNow - 180_000,
      severity: 'critical',
      source: 'Fusion Gate',
      title: 'Pattern deviation',
      detail: 'Ridge-12 crossed predicted corridor by 18nm equivalent.',
      regionId: 'ridge',
      trackId: 'track-ridge-12',
    },
    {
      id: 'alert-2',
      timestampMs: seedNow - 390_000,
      severity: 'warning',
      source: 'EO Cluster',
      title: 'Confidence decay',
      detail: 'Vanta-9 signal confidence fell below regional baseline.',
      regionId: 'delta',
      trackId: 'track-vanta-9',
    },
    {
      id: 'alert-3',
      timestampMs: seedNow - 520_000,
      severity: 'info',
      source: 'Harbor Node',
      title: 'Relay lock restored',
      detail: 'Halcyon-4 relay mesh returned to expected latency.',
      regionId: 'shoal',
      trackId: 'track-halcyon-4',
    },
  ]

  const events: OpsEvent[] = [
    {
      id: 'event-1',
      timestampMs: seedNow - 240_000,
      regionId: 'ridge',
      trackId: 'track-ridge-12',
      title: 'Sensor handoff',
      detail: 'Sector radar handed Ridge-12 to wide-area optical net.',
      category: 'sensor',
    },
    {
      id: 'event-2',
      timestampMs: seedNow - 420_000,
      regionId: 'delta',
      trackId: 'track-vanta-9',
      title: 'Holding pattern break',
      detail: 'Track changed from orbital path to southbound drift.',
      category: 'track',
    },
    {
      id: 'event-3',
      timestampMs: seedNow - 690_000,
      regionId: 'shoal',
      title: 'Model refresh',
      detail: 'Regional anomaly model rolled to 6m refresh cadence.',
      category: 'system',
    },
  ]

  const agents: Agent[] = [
    {
      id: 'agent-aegis',
      name: 'Aegis',
      specialty: 'Track fusion',
      state: 'monitoring',
      latencyMs: 182,
    },
    {
      id: 'agent-lattice',
      name: 'Lattice',
      specialty: 'Regional anomaly scoring',
      state: 'modeling',
      latencyMs: 226,
    },
    {
      id: 'agent-cinder',
      name: 'Cinder',
      specialty: 'Operator action routing',
      state: 'queued',
      latencyMs: 341,
    },
  ]

  const recommendations: Recommendation[] = [
    {
      id: 'rec-1',
      agentId: 'agent-aegis',
      trackId: 'track-ridge-12',
      regionId: 'ridge',
      title: 'Tighten ridge track gate',
      rationale: 'Observed drift exceeds current gate tolerance and is still rising.',
      confidence: 0.82,
      priority: 'high',
      actionLabel: 'Gate Corridor',
      acknowledged: false,
    },
    {
      id: 'rec-2',
      agentId: 'agent-lattice',
      trackId: 'track-vanta-9',
      regionId: 'delta',
      title: 'Bias delta sensor dwell',
      rationale: 'Delta region shows the strongest correlation to unresolved track motion.',
      confidence: 0.74,
      priority: 'medium',
      actionLabel: 'Increase Dwell',
      acknowledged: false,
    },
    {
      id: 'rec-3',
      agentId: 'agent-cinder',
      regionId: 'shoal',
      title: 'Preserve relay escort',
      rationale: 'Halcyon-4 remains the lowest-latency relay path for eastern feed health.',
      confidence: 0.68,
      priority: 'low',
      actionLabel: 'Keep Current',
      acknowledged: false,
    },
  ]

  return {
    regions,
    tracks,
    events,
    alerts,
    agents,
    recommendations,
    earthVideoAnchors,
  }
}
