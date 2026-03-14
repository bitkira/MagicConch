import { Text } from '@react-three/drei'

import type { OpsEvent, Region, Track } from '../../data/types'
import { opsColorTokens, toneHex } from '../../lib/colors'
import { ProgressBar, SectionLabel, Separator } from './shared'

interface EntityDetailPanelProps {
  track?: Track
  region?: Region
  relatedEvents?: OpsEvent[]
}

export function EntityDetailPanel({
  track,
  region,
  relatedEvents = [],
}: EntityDetailPanelProps) {
  if (track == null || region == null) {
    return (
      <group>
        <SectionLabel y={0} label="Selection" value="Awaiting track" />
        <Separator y={-0.14} />
        <Text
          position={[0, -0.42, 0]}
          anchorX="left"
          anchorY="middle"
          fontSize={0.076}
          color={opsColorTokens.textMuted}
          maxWidth={1.78}
          outlineWidth={0.003}
          outlineColor={opsColorTokens.background}
        >
          Select a track on the table or list to populate detail, history, and regional context.
        </Text>
      </group>
    )
  }

  const latest = track.history[track.history.length - 1]
  const tone =
    track.status === 'priority'
      ? 'critical'
      : track.status === 'investigate'
        ? 'warning'
        : track.affiliation === 'friendly'
          ? 'positive'
          : 'info'

  return (
    <group>
      <SectionLabel y={0} label="Selected Track" value={track.callsign} tone={tone} />
      <Separator y={-0.14} />

      <Text
        position={[0, -0.3, 0]}
        anchorX="left"
        anchorY="middle"
        fontSize={0.13}
        color={opsColorTokens.text}
        outlineWidth={0.004}
        outlineColor={opsColorTokens.background}
      >
        {track.label}
      </Text>
      <Text
        position={[0, -0.4, 0]}
        anchorX="left"
        anchorY="middle"
        fontSize={0.056}
        color={opsColorTokens.textMuted}
        outlineWidth={0.003}
        outlineColor={opsColorTokens.background}
      >
        {region.name}  |  {track.missionTag}
      </Text>

      <SectionLabel y={-0.58} label="Confidence" value={`${Math.round(track.confidence * 100)}%`} tone={tone} />
      <ProgressBar x={0} y={-0.68} width={1.76} value={track.confidence} tone={tone} />

      <SectionLabel y={-0.84} label="Signal Quality" value={`${Math.round(latest.signalQuality * 100)}%`} tone="info" />
      <ProgressBar x={0} y={-0.94} width={1.76} value={latest.signalQuality} tone="info" />

      <Text
        position={[0, -1.14, 0]}
        anchorX="left"
        anchorY="middle"
        fontSize={0.054}
        color={opsColorTokens.textDim}
        letterSpacing={0.02}
        outlineWidth={0.003}
        outlineColor={opsColorTokens.background}
      >
        REGION RISK
      </Text>
      <Text
        position={[1.78, -1.14, 0]}
        anchorX="right"
        anchorY="middle"
        fontSize={0.054}
        color={toneHex(region.riskLevel === 'info' ? 'info' : region.riskLevel)}
        letterSpacing={0.02}
        outlineWidth={0.003}
        outlineColor={opsColorTokens.background}
      >
        {region.code}
      </Text>
      <Text
        position={[0, -1.26, 0]}
        anchorX="left"
        anchorY="middle"
        fontSize={0.06}
        color={opsColorTokens.text}
        maxWidth={1.78}
        outlineWidth={0.003}
        outlineColor={opsColorTokens.background}
      >
        Activity {Math.round(region.activity * 100)}%  |  Fuel {Math.round(track.fuelPct)}%  |  Heading {Math.round((latest.heading * 57.3) % 360)}°
      </Text>

      {relatedEvents.slice(0, 2).map((event, index) => (
        <Text
          key={event.id}
          position={[0, -1.46 - index * 0.12, 0]}
          anchorX="left"
          anchorY="middle"
          fontSize={0.048}
          color={opsColorTokens.textMuted}
          maxWidth={1.78}
          outlineWidth={0.0025}
          outlineColor={opsColorTokens.background}
        >
          {event.title}: {event.detail}
        </Text>
      ))}
    </group>
  )
}
