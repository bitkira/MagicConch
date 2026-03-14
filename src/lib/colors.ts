import type {
  AlertSeverity,
  RecommendationPriority,
  TrackAffiliation,
  TrackKind,
  TrackStatus,
} from '../data/types'

export type OpsTone = 'neutral' | 'info' | 'positive' | 'warning' | 'critical'

export const opsColorTokens = {
  background: '#050816',
  backgroundAlt: '#0d1627',
  panel: '#101b2b',
  panelSoft: '#162539',
  line: '#35567e',
  lineStrong: '#84addd',
  text: '#f6fbff',
  textMuted: '#bfd2ea',
  textDim: '#8ea5c2',
  info: '#7edcff',
  positive: '#59d89b',
  warning: '#efbe64',
  critical: '#e07b80',
} as const

export function toneHex(tone: OpsTone): string {
  switch (tone) {
    case 'info':
      return opsColorTokens.info
    case 'positive':
      return opsColorTokens.positive
    case 'warning':
      return opsColorTokens.warning
    case 'critical':
      return opsColorTokens.critical
    default:
      return opsColorTokens.lineStrong
  }
}

export const alertSeverityTone: Record<AlertSeverity, OpsTone> = {
  info: 'info',
  warning: 'warning',
  critical: 'critical',
}

export const trackStatusTone: Record<TrackStatus, OpsTone> = {
  nominal: 'info',
  investigate: 'warning',
  priority: 'critical',
}

export const trackKindTone: Record<TrackKind, OpsTone> = {
  uav: 'info',
  rotary: 'positive',
  'fixed-wing': 'info',
  surface: 'warning',
}

export const affiliationTone: Record<TrackAffiliation, OpsTone> = {
  friendly: 'positive',
  watch: 'warning',
  unknown: 'critical',
}

export const recommendationTone: Record<RecommendationPriority, OpsTone> = {
  low: 'info',
  medium: 'warning',
  high: 'critical',
}
