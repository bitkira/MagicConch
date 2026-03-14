# 001 - Spatial Globe With Contextual Live Video and Orbital Video Anchors

## Summary

Add a globe-centric feature where the user can look at, point at, or focus on a region of Earth and immediately see relevant live video for that location.

The same system should support space-mode anchors:

- orbital tracks for spacecraft or stations
- moving spacecraft markers
- contextual live video popups for space assets when available

This should become the first major feature tracked in `MagicConch`, and it should feel credible inside a Quest-first immersive operations interface.

## Why

The current prototype already has a spatial operations language, but it still behaves mostly like a coordinated panel demo.

This feature adds a stronger "spatial intelligence loop":

1. user orients toward a place
2. the system understands the viewed region
3. nearby video anchors become available
4. a live visual feed appears in context
5. related panels can sync to the same focus target

That makes the globe feel operational instead of decorative.

## Product Goal

Build an interactive globe experience where live video is geographically attached to the world.

Examples:

- look toward Taiwan Strait -> Taipei / regional camera feeds appear
- look toward Eastern Mediterranean -> relevant city or regional feeds appear
- look toward Starbase or Kennedy area -> launch-site or related space feed appears
- look at ISS / orbital path -> a space video card can appear with current position, track, and source feed

## Core Interaction

### Earth mode

- The globe contains many video anchor points.
- Each anchor has at least:
  - label
  - city or area
  - lat/lon
  - feed type
  - source URL
  - priority
- When the user looks at a region or points at an anchor:
  - nearby anchors are highlighted
  - the best-matching feed is previewed
  - a video panel appears near the globe or in a docked detail panel

### Space mode

- Spacecraft markers move on orbit paths.
- Each tracked asset can have:
  - current position
  - trajectory trail
  - asset type
  - optional live video association
- When the user focuses a spacecraft:
  - the orbital track is emphasized
  - position and track details appear
  - a related live feed or mission stream appears if configured

## V1 Scope

The first implementation should stay constrained and demoable.

### In scope

- one central 3D globe
- geographically placed video anchors on Earth
- city-level anchoring is acceptable for v1
- curated public live feeds only
- manual feed metadata registry
- focus detection based on camera direction and/or controller ray hit
- a single contextual video card or panel
- orbital markers for a small set of space assets
- simple trajectory rendering for orbital assets
- configured mapping from some space assets to public streams
- fallback state when no live feed is available

### Out of scope

- full automated feed discovery
- unrestricted arbitrary external embeds
- complex rights management
- large-scale backend ingestion
- AI-generated runtime component types
- highly accurate mission-control telemetry

## UX Requirements

### Globe behavior

- The globe must be the primary visual object in the scene.
- Video anchors should be visible as restrained tactical markers, not loud media thumbnails by default.
- Anchor density should remain readable in VR.
- Looking at a region should feel intentional, not noisy.

### Trigger behavior

Support two ways to activate contextual video:

1. `view focus`
   - if the user keeps a region within the center focus cone for a short dwell window, candidate feeds surface
2. `direct select`
   - if the user ray-selects an anchor, that feed becomes active immediately

Direct select should always override passive focus.

### Video presentation

- Video should open in a controlled panel, not full-screen hijack the experience.
- Earth feeds and space feeds should use the same panel shell.
- The panel should include:
  - title
  - source
  - location or asset name
  - live status
  - open/close
  - pin or dock action

### Space presentation

- Orbital assets should not be treated like ground cities.
- Space tracks should visually read as moving paths in 3D.
- The video panel should clearly say whether the stream is:
  - asset-adjacent
  - mission stream
  - generic agency stream

## Data Model Proposal

### Earth video anchor

```ts
type EarthVideoAnchor = {
  id: string
  label: string
  region: string
  city?: string
  country?: string
  lat: number
  lon: number
  radiusKm?: number
  sourceType: "youtube" | "hls" | "webcam" | "mock"
  sourceUrl: string
  fallbackUrl?: string
  tags: string[]
  priority: number
}
```

### Orbital video anchor

```ts
type OrbitalVideoAnchor = {
  id: string
  label: string
  assetType: "station" | "crew_vehicle" | "launch_vehicle" | "mission_feed"
  positionMode: "tle" | "fixed" | "ephemeris"
  tle?: {
    line1: string
    line2: string
  }
  fixedLat?: number
  fixedLon?: number
  fixedAltKm?: number
  sourceType: "youtube" | "hls" | "mock"
  sourceUrl: string
  fallbackUrl?: string
  tags: string[]
  priority: number
}
```

## Suggested V1 Feed Set

### Earth anchors

Use a small curated starter set:

- Taipei
- Tokyo
- Seoul
- Kyiv
- London
- Washington DC
- New York
- Tel Aviv
- Jerusalem
- Tehran
- Starbase area
- Kennedy Space Center area

### Space anchors

Use a tiny, believable starter set:

- ISS Earth view
- NASA TV
- SpaceX live
- one EVA / spacewalk stream entry

## Technical Notes

### Rendering

- Implement the globe in the main XR scene, not as a flat video texture gimmick.
- Use restrained anchor markers with hover/focus states.
- Keep panel count low while video is active.

### Feed policy

- Prefer public, demo-safe sources only.
- Use a registry-driven system for feeds.
- Never hardcode random player logic into scene components.
- Use a small player abstraction:
  - YouTube embed
  - native HLS video
  - mock video fallback

### Focus detection

The system should expose a reusable focus signal:

- current globe focus point
- nearest anchors in focus cone
- selected anchor
- active video anchor

This should be stored centrally so other panels can react.

### Orbital logic

For v1, TLE-driven propagation is acceptable.

We do not need full mission-grade accuracy.
We do need:

- believable motion
- stable update cadence
- readable orbital trail
- clean focus/selection behavior

## Acceptance Criteria

- A user in VR can see a central globe with multiple video anchor points.
- Looking at a region surfaces relevant nearby feeds without overwhelming the scene.
- Pointing at a specific anchor opens the correct contextual video panel.
- At least one Earth-based feed can be pinned or docked.
- At least one orbital asset is rendered with a visible trajectory.
- Selecting a space asset opens a related live video panel or fallback panel.
- The feature runs in Quest Browser without collapsing frame rate.
- If a live stream fails, the UI shows a graceful unavailable state instead of breaking layout.

## Implementation Slices

### Slice 1

- globe entity
- earth anchor registry
- marker rendering
- direct select
- contextual video panel

### Slice 2

- focus cone logic
- auto-surface nearest anchor
- docking / pinning behavior
- synchronization with detail panel

### Slice 3

- orbital asset registry
- basic TLE propagation
- trajectory rendering
- space asset video association

### Slice 4

- performance pass for Quest
- state cleanup
- failover UX
- issue polish

## Risks

- Too many anchors will create clutter in VR.
- Live video embeds may behave differently across desktop browser vs Quest Browser.
- Space feeds often represent agencies or missions, not a true physical camera point.
- Orbit visualization can look fake if timing or scale is poorly tuned.

## Definition of Done

This issue is done when `MagicConch` has a globe-led interaction loop where location-aware or asset-aware live video can be opened from the world itself, including at least one space-track use case.
