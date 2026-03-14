import { useEffect, useMemo, useState } from 'react'

import {
  selectActiveEarthVideoAnchor,
  selectEarthVideoAnchorRegistry,
  selectSelectedRecommendations,
  selectSelectedTrack,
  selectSummaryMetrics,
  selectVisibleAlerts,
  selectVisibleTracks,
  timelineWeights,
  useOpsStore,
} from '../data/store'
import type { LayoutIntent, PanelSpec } from '../generators/layoutSchema'
import { buildLayoutSpec } from '../generators/layoutEngine'
import { TIMELINE_WINDOWS } from '../lib/constants'
import { DockablePanelFrame, type PanelAction } from '../ui/frames/DockablePanelFrame'
import { AlertFeedPanel } from '../ui/panels/AlertFeedPanel'
import { ContextualVideoPanel } from '../ui/panels/ContextualVideoPanel'
import { EntityDetailPanel } from '../ui/panels/EntityDetailPanel'
import { MetricStrip } from '../ui/panels/MetricStrip'
import { RecommendationPanel } from '../ui/panels/RecommendationPanel'
import { SystemStatusBar } from '../ui/panels/SystemStatusBar'
import { TimelinePanel } from '../ui/panels/TimelinePanel'
import { TrackListPanel } from '../ui/panels/TrackListPanel'
import { resolveAnchorRegionId, resolveAnchorTrackId } from './contextualAnchorSync'
import { DebugBeacon } from './DebugBeacon'
import { EnvironmentShell } from './EnvironmentShell'
import { OpsGlobe } from './OpsGlobe'
import { OrbitalAssetLayer, buildOrbitalVideoAssets } from './OrbitalAssetLayer'
import { zoneTransforms } from './zones'

function resolvePresentation(
  panel: PanelSpec,
  overrideZone: PanelSpec['zone'] | undefined,
  focused: boolean,
) {
  const zone = overrideZone ?? panel.zone
  const base = zoneTransforms[zone]
  const position = focused
    ? ([base.position[0] * 0.84, base.position[1] + 0.14, base.position[2] * 0.84] as [
        number,
        number,
        number,
      ])
    : base.position

  return {
    position,
    rotation: base.rotation,
    width: panel.size?.width ?? base.width,
    height: panel.size?.height ?? base.height,
  }
}

function isLayoutIntent(value: string): value is LayoutIntent {
  return value === 'regional-surveillance' || value === 'air-picture'
}

export function OpsScene() {
  const [activeOrbitalAssetId, setActiveOrbitalAssetId] = useState<string>()
  const opsState = useOpsStore()
  const {
    layoutIntent,
    activeFilter,
    selectedRegionId,
    selectedEarthVideoAnchorId,
    globeFocus,
    contextualVideoPinned,
    selectedPanelId,
    regions,
    tracks,
    events,
    timelineWindow,
    panelZones,
    panelPlacements,
    focusedPanelId,
    selectTrack,
    selectRegion,
    setContextualVideoPinned,
    activateEarthVideoAnchor,
    cycleFilter,
    setTimelineWindow,
    setLayoutIntent,
    setSelectedPanel,
    cyclePanelZone,
    setPanelPlacement,
    resetPanelPlacement,
    togglePanelFocus,
  } = opsState

  const selectedTrack = useMemo(() => selectSelectedTrack(opsState), [opsState])
  const selectedRegion = useMemo(
    () => regions.find((region) => region.id === selectedRegionId),
    [regions, selectedRegionId],
  )
  const visibleTracks = useMemo(() => selectVisibleTracks(opsState), [opsState])
  const visibleAlerts = useMemo(() => selectVisibleAlerts(opsState), [opsState])
  const globeAnchors = useMemo(() => selectEarthVideoAnchorRegistry(opsState), [opsState])
  const orbitalAssets = useMemo(() => buildOrbitalVideoAssets(), [])
  const activeEarthVideoAnchor = useMemo(
    () => selectActiveEarthVideoAnchor(opsState),
    [opsState],
  )
  const activeOrbitalAsset = useMemo(
    () => orbitalAssets.find((asset) => asset.id === activeOrbitalAssetId),
    [activeOrbitalAssetId, orbitalAssets],
  )
  const recommendations = useMemo(
    () => selectSelectedRecommendations(opsState),
    [opsState],
  )
  const summaryMetrics = useMemo(() => selectSummaryMetrics(opsState), [opsState])
  const weights = useMemo(() => timelineWeights(opsState), [opsState])
  const relatedEvents = useMemo(
    () =>
      events.filter(
        (event) =>
          event.trackId === selectedTrack.id || event.regionId === selectedTrack.regionId,
      ),
    [events, selectedTrack.id, selectedTrack.regionId],
  )
  const layoutSpec = useMemo(() => buildLayoutSpec(layoutIntent), [layoutIntent])
  const activeContextSourceType =
    activeOrbitalAsset?.sourceType ?? activeEarthVideoAnchor?.sourceType ?? 'mock'
  const activeContextTitle =
    activeOrbitalAsset?.label ?? activeEarthVideoAnchor?.label ?? 'Awaiting Anchor Selection'
  const activeContextLocation =
    activeOrbitalAsset != null
      ? `${activeOrbitalAsset.assetType.replace('_', ' ')} orbit`
      : activeEarthVideoAnchor != null
        ? `${activeEarthVideoAnchor.city ?? activeEarthVideoAnchor.label}, ${activeEarthVideoAnchor.country ?? activeEarthVideoAnchor.region}`
        : 'Earth and orbital registry'
  const activeContextCoordinates =
    activeOrbitalAsset != null
      ? `INC ${activeOrbitalAsset.inclinationDeg.toFixed(1)}° / RAAN ${activeOrbitalAsset.rightAscensionDeg.toFixed(0)}°`
      : activeEarthVideoAnchor != null
        ? `${Math.abs(activeEarthVideoAnchor.lat).toFixed(3)}${activeEarthVideoAnchor.lat >= 0 ? 'N' : 'S'} / ${Math.abs(activeEarthVideoAnchor.lon).toFixed(3)}${activeEarthVideoAnchor.lon >= 0 ? 'E' : 'W'}`
        : 'Select a globe anchor or orbiting asset to inspect contextual feed metadata.'
  const activeContextSummary =
    activeOrbitalAsset?.summary ??
    (activeEarthVideoAnchor != null
      ? `Context-bound ${activeEarthVideoAnchor.sourceType} feed for ${activeEarthVideoAnchor.region}. Tags: ${activeEarthVideoAnchor.tags.join(', ')}.`
      : 'Point at a globe anchor to pin a contextual feed card near the globe. Orbital assets and dwell-triggered focus layer into the same panel shell.')
  const activeContextTags =
    activeOrbitalAsset?.tags ?? activeEarthVideoAnchor?.tags ?? ['registry', 'focus']
  const contextualTone =
    activeOrbitalAsset?.feedClass === 'mission-stream'
      ? 'warning'
      : activeOrbitalAsset?.feedClass === 'asset-adjacent'
        ? 'positive'
        : activeContextSourceType === 'youtube'
          ? 'warning'
          : activeContextSourceType === 'webcam'
            ? 'positive'
            : 'info'
  const contextualFocused = focusedPanelId === 'contextual-video'
  const contextualPlacement = panelPlacements['contextual-video']
  const contextualHasManualPlacement = contextualPlacement != null
  const contextualFocusState = contextualVideoPinned || activeOrbitalAsset != null ? 'pinned' : 'passive'
  const contextualSubtitle =
    activeOrbitalAsset != null
      ? `${activeOrbitalAsset.shortLabel}  |  ${activeOrbitalAsset.feedClass}`
      : activeEarthVideoAnchor != null
        ? `${activeEarthVideoAnchor.city ?? activeEarthVideoAnchor.label}  |  ${activeEarthVideoAnchor.region}`
        : globeFocus.candidateAnchorId != null
          ? `Focus candidate  |  ${globeFocus.candidateAnchorIds.length} anchors in cone`
          : 'Select an earth or orbital anchor'
  const contextualActions: PanelAction[] = [
    {
      id: 'pin',
      label: contextualVideoPinned || activeOrbitalAsset != null ? 'Pinned' : 'Pin',
      active: contextualVideoPinned || activeOrbitalAsset != null,
      tone: 'positive',
    },
    {
      id: 'focus',
      label: contextualFocused ? 'Close' : 'Focus',
      active: contextualFocused,
      tone: 'info',
    },
    {
      id: 'dock',
      label: contextualHasManualPlacement ? 'Reset' : 'Docked',
      active: !contextualHasManualPlacement,
      tone: 'warning',
    },
  ]

  useEffect(() => {
    if (activeEarthVideoAnchor == null) {
      return
    }

    const syncedRegionId = resolveAnchorRegionId(activeEarthVideoAnchor)

    if (syncedRegionId != null && syncedRegionId !== selectedRegionId) {
      selectRegion(syncedRegionId)
    }

    const syncedTrackId = resolveAnchorTrackId(activeEarthVideoAnchor, tracks)

    if (syncedTrackId != null && syncedTrackId !== selectedTrack.id) {
      selectTrack(syncedTrackId)
    }
  }, [
    activeEarthVideoAnchor,
    selectedRegionId,
    selectedTrack.id,
    selectRegion,
    selectTrack,
    tracks,
  ])

  return (
    <group
      position={[0, 0.08, 0.08]}
      scale={0.78}
      onPointerMissed={() => {
        setSelectedPanel(undefined)
      }}
    >
      <EnvironmentShell />
      <DebugBeacon />

      <OpsGlobe
        anchors={globeAnchors}
        selectedAnchorId={selectedEarthVideoAnchorId}
        onSelectAnchor={(anchorId) => {
          setActiveOrbitalAssetId(undefined)
          setContextualVideoPinned(true)
          activateEarthVideoAnchor(anchorId)
          setSelectedPanel('contextual-video')
        }}
      />
      <OrbitalAssetLayer
        assets={orbitalAssets}
        activeAssetId={activeOrbitalAssetId}
        onSelectAsset={(assetId) => {
          setActiveOrbitalAssetId(assetId)
          setContextualVideoPinned(true)
          activateEarthVideoAnchor(undefined)
          setSelectedPanel('contextual-video')
        }}
      />

      <DockablePanelFrame
        key="contextual-video"
        title="Contextual Live Video"
        subtitle={contextualSubtitle}
        width={2.24}
        height={2.42}
        tone={
          activeOrbitalAsset?.feedClass === 'mission-stream'
            ? 'warning'
            : activeOrbitalAsset?.feedClass === 'asset-adjacent'
              ? 'positive'
              : activeEarthVideoAnchor?.sourceType === 'mock'
                ? 'info'
                : activeEarthVideoAnchor?.sourceType === 'youtube'
                  ? 'warning'
                  : 'positive'
        }
        selected={selectedPanelId === 'contextual-video'}
        focused={contextualFocused}
        actions={contextualActions}
        position={contextualPlacement?.position ?? [1.18, 1.18, 0.42]}
        rotation={contextualPlacement?.rotation ?? [0, -0.24, 0]}
        panelScale={contextualPlacement?.scale ?? 1}
        onSelect={() => {
          setSelectedPanel('contextual-video')
        }}
        onPlacementChange={(nextPlacement) => {
          setPanelPlacement('contextual-video', nextPlacement)
        }}
        onAction={(actionId) => {
          if (actionId === 'pin') {
            const nextPinned = !(contextualVideoPinned || activeOrbitalAsset != null)

            setContextualVideoPinned(nextPinned)

            if (!nextPinned && activeOrbitalAsset != null) {
              setActiveOrbitalAssetId(undefined)
            }

            return
          }

          if (actionId === 'focus') {
            togglePanelFocus('contextual-video')
            return
          }

          if (actionId === 'dock' && contextualHasManualPlacement) {
            resetPanelPlacement('contextual-video')
          }
        }}
      >
        <ContextualVideoPanel
          title={activeContextTitle}
          source={
            activeOrbitalAsset?.feedClass ?? activeEarthVideoAnchor?.sourceType ?? 'mock'
          }
          location={activeContextLocation}
          coordinates={activeContextCoordinates}
          summary={activeContextSummary}
          sourceType={activeContextSourceType}
          live={activeOrbitalAsset != null || activeEarthVideoAnchor != null}
          available={
            activeOrbitalAsset != null
              ? activeOrbitalAsset.sourceUrl.length > 0
              : activeEarthVideoAnchor != null && activeEarthVideoAnchor.sourceUrl.length > 0
          }
          width={1.88}
          surfaceHeight={0.84}
          tone={contextualTone}
          focusState={contextualFocusState}
          timestampLabel={new Date().toISOString().slice(11, 19) + 'Z'}
          tags={activeContextTags}
        />
      </DockablePanelFrame>

      {layoutSpec.panels.map((panel) => {
        const focused = focusedPanelId === panel.id
        const selected = selectedPanelId === panel.id
        const presentation = resolvePresentation(panel, panelZones[panel.id], focused)
        const panelPlacement = panelPlacements[panel.id]
        const hasManualPlacement = panelPlacement != null
        const actions: PanelAction[] = [
          {
            id: 'focus',
            label: focused ? 'Close' : 'Focus',
            active: focused,
            tone: 'info',
          },
          {
            id: 'dock',
            label: hasManualPlacement ? 'Reset' : 'Dock',
            active: hasManualPlacement,
            tone: 'warning',
          },
        ]

        let content = null
        let tone: 'neutral' | 'info' | 'positive' | 'warning' | 'critical' = 'neutral'
        let subtitle = panel.bind

        switch (panel.type) {
          case 'TrackListPanel':
            tone = 'info'
            subtitle = `${visibleTracks.length} tracks in view`
            content = (
              <TrackListPanel
                tracks={visibleTracks}
                selectedTrackId={selectedTrack.id}
                activeCategory={activeFilter}
                onSelectTrack={selectTrack}
                onCycleCategory={cycleFilter}
              />
            )
            break
          case 'AlertFeedPanel':
            tone = 'critical'
            subtitle = `${visibleAlerts.length} live alerts`
            content = (
              <AlertFeedPanel
                alerts={visibleAlerts}
                focusedTrackId={selectedTrack.id}
              />
            )
            break
          case 'EntityDetailPanel':
            tone =
              selectedTrack.status === 'priority'
                ? 'critical'
                : selectedTrack.status === 'investigate'
                  ? 'warning'
                  : 'info'
            subtitle = selectedTrack.regionId
            content = (
              <EntityDetailPanel
                track={selectedTrack}
                region={selectedRegion}
                relatedEvents={relatedEvents}
              />
            )
            break
          case 'RecommendationPanel':
            tone = 'positive'
            subtitle = `${recommendations.length} agent actions`
            content = (
              <RecommendationPanel
                recommendations={recommendations}
                onSelectTrack={selectTrack}
              />
            )
            break
          case 'TimelinePanel':
            tone = 'info'
            subtitle = `${timelineWindow} window`
            content = (
              <TimelinePanel
                events={events}
                timeline={{
                  current: timelineWindow,
                  options: TIMELINE_WINDOWS,
                  weights,
                }}
                onTimelineChange={setTimelineWindow}
              />
            )
            break
          case 'SystemStatusBar':
            tone = 'positive'
            subtitle = layoutIntent
            content = (
              <SystemStatusBar
                status={summaryMetrics}
                activeMode={layoutIntent}
                onChangeMode={(nextMode) => {
                  if (isLayoutIntent(nextMode)) {
                    setLayoutIntent(nextMode)
                  }
                }}
              />
            )
            break
          case 'MetricStrip':
            tone = 'info'
            subtitle = 'rollup'
            content = <MetricStrip metrics={summaryMetrics} />
            break
        }

        return (
          <DockablePanelFrame
            key={panel.id}
            title={panel.title ?? panel.type}
            subtitle={subtitle}
            width={presentation.width}
            height={presentation.height}
            tone={tone}
            focused={focused}
            selected={selected}
            actions={actions}
            position={panelPlacement?.position ?? presentation.position}
            rotation={panelPlacement?.rotation ?? presentation.rotation}
            panelScale={panelPlacement?.scale ?? 1}
            onSelect={() => {
              setSelectedPanel(panel.id)
            }}
            onPlacementChange={(nextPlacement) => {
              setPanelPlacement(panel.id, nextPlacement)
            }}
            onAction={(actionId) => {
              if (actionId === 'focus') {
                togglePanelFocus(panel.id)
                return
              }

              if (actionId === 'dock') {
                if (hasManualPlacement) {
                  resetPanelPlacement(panel.id)
                  return
                }

                cyclePanelZone(panel.id, panel.dockTargets ?? [panel.zone])
              }
            }}
          >
            {content}
          </DockablePanelFrame>
        )
      })}
    </group>
  )
}
