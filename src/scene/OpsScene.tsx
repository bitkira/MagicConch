import { useMemo } from 'react'

import {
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
import { EntityDetailPanel } from '../ui/panels/EntityDetailPanel'
import { MetricStrip } from '../ui/panels/MetricStrip'
import { RecommendationPanel } from '../ui/panels/RecommendationPanel'
import { SystemStatusBar } from '../ui/panels/SystemStatusBar'
import { TimelinePanel } from '../ui/panels/TimelinePanel'
import { TrackListPanel } from '../ui/panels/TrackListPanel'
import { DebugBeacon } from './DebugBeacon'
import { EnvironmentShell } from './EnvironmentShell'
import { OpsTable } from './OpsTable'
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
  const opsState = useOpsStore()
  const {
    layoutIntent,
    activeFilter,
    selectedRegionId,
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
  const visibleTrackIds = useMemo(
    () => new Set(visibleTracks.map((track) => track.id)),
    [visibleTracks],
  )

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

      <OpsTable
        regions={regions}
        tracks={tracks}
        selectedTrackId={selectedTrack.id}
        selectedRegionId={selectedRegionId}
        visibleTrackIds={visibleTrackIds}
        onSelectTrack={selectTrack}
        onSelectRegion={selectRegion}
      />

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
