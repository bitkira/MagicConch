import type { EarthVideoAnchor, Track } from '../data/types'

const anchorRegionMap: Record<string, string> = {
  'earth-anchor-taipei': 'ridge',
  'earth-anchor-tokyo': 'ridge',
  'earth-anchor-seoul': 'ridge',
  'earth-anchor-london': 'shoal',
  'earth-anchor-tel-aviv': 'shoal',
  'earth-anchor-washington-dc': 'delta',
  'earth-anchor-new-york': 'delta',
  'earth-anchor-starbase': 'delta',
  'earth-anchor-kennedy': 'delta',
}

function trackPriorityScore(track: Track) {
  const statusScore =
    track.status === 'priority' ? 30 : track.status === 'investigate' ? 20 : 10
  const affiliationScore = track.affiliation === 'watch' ? 6 : track.affiliation === 'unknown' ? 4 : 2

  return statusScore + affiliationScore + track.confidence * 10
}

export function resolveAnchorRegionId(anchor?: Pick<EarthVideoAnchor, 'id'>) {
  if (anchor == null) {
    return undefined
  }

  return anchorRegionMap[anchor.id]
}

export function resolveAnchorTrackId(
  anchor: Pick<EarthVideoAnchor, 'id'> | undefined,
  tracks: Track[],
) {
  const regionId = resolveAnchorRegionId(anchor)

  if (regionId == null) {
    return undefined
  }

  const regionTracks = tracks
    .filter((track) => track.regionId === regionId)
    .sort((left, right) => trackPriorityScore(right) - trackPriorityScore(left))

  return regionTracks[0]?.id
}
