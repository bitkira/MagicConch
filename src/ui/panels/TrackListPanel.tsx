import type { Track } from '../../data/types'
import { StatusChip, PanelRow, SectionLabel, Separator } from './shared'

interface TrackListPanelProps {
  tracks: Track[]
  selectedTrackId?: string
  activeCategory: string
  onSelectTrack?: (trackId: string) => void
  onCycleCategory?: () => void
}

function trackTone(track: Track) {
  if (track.status === 'priority') {
    return 'critical' as const
  }

  if (track.status === 'investigate') {
    return 'warning' as const
  }

  return track.affiliation === 'friendly' ? ('positive' as const) : ('info' as const)
}

export function TrackListPanel({
  tracks,
  selectedTrackId,
  activeCategory,
  onSelectTrack,
  onCycleCategory,
}: TrackListPanelProps) {
  const visibleTracks = tracks.slice(0, 4)

  return (
    <group>
      <SectionLabel y={0} label="Filter" value={activeCategory} tone="info" />
      <StatusChip
        x={1.46}
        y={-0.11}
        label="Cycle"
        tone="info"
        active
      />
      <mesh position={[1.46, -0.11, 0.02]} onClick={onCycleCategory}>
        <planeGeometry args={[0.46, 0.16]} />
        <meshBasicMaterial transparent opacity={0} />
      </mesh>

      <Separator y={-0.21} />

      {visibleTracks.map((track, index) => {
        const latest = track.history[track.history.length - 1]

        return (
          <PanelRow
            key={track.id}
            y={-0.43 - index * 0.27}
            title={`${track.callsign}  ${track.label}`}
            detail={`${track.missionTag}  |  ${Math.round(latest.speedKts)}kts  |  ${Math.round(track.confidence * 100)}% conf`}
            rightLabel={
              track.kind === 'surface'
                ? `${Math.round(track.fuelPct)}%`
                : `${Math.round(latest.altitudeFt / 100)}k`
            }
            tone={trackTone(track)}
            active={track.id === selectedTrackId}
            onClick={() => onSelectTrack?.(track.id)}
          />
        )
      })}
    </group>
  )
}
