import { startTransition, useEffect, useMemo, useState } from 'react'

import {
  selectActiveEarthVideoAnchor,
  selectSelectedTrack,
  useOpsStore,
} from '../data/store'
import { routePromptToIntent } from '../generators/mockPromptRouter'
import {
  APP_TITLE,
  getXRClarityProfile,
  LIVE_TICK_MS,
  LAYOUT_INTENTS,
  XR_CLARITY_PROFILES,
  type XRClarityMode,
} from '../lib/constants'
import { OpsScene } from '../scene/OpsScene'
import { XRRoot } from '../xr/XRRoot'
import { xrStore } from '../xr/xrStore'

export function App() {
  const opsState = useOpsStore()
  const { tick, layoutIntent, setLayoutIntent, activeFilter, timelineWindow } = opsState
  const selectedTrack = useMemo(() => selectSelectedTrack(opsState), [opsState])
  const activeEarthVideoAnchor = useMemo(
    () => selectActiveEarthVideoAnchor(opsState),
    [opsState],
  )
  const [prompt, setPrompt] = useState('regional surveillance')
  const [xrClarityMode, setXrClarityMode] = useState<XRClarityMode>('high-clarity')
  const xrSupported = typeof navigator !== 'undefined' && 'xr' in navigator
  const xrClarityProfile = useMemo(
    () => getXRClarityProfile(xrClarityMode),
    [xrClarityMode],
  )

  useEffect(() => {
    const intervalId = window.setInterval(() => tick(Date.now()), LIVE_TICK_MS)

    return () => {
      window.clearInterval(intervalId)
    }
  }, [tick])

  const applyPromptLayout = () => {
    startTransition(() => {
      setLayoutIntent(routePromptToIntent(prompt))
    })
  }

  return (
    <div className="app-shell">
      <XRRoot clarityProfile={xrClarityProfile}>
        <OpsScene />
      </XRRoot>

      <div className="app-hud">
        <div className="hud-card hud-brand">
          <div className="eyebrow">PC-hosted immersive intelligence prototype</div>
          <h1>{APP_TITLE}</h1>
          <p>
            Globe-led operations console with contextual earth video anchors, coordinated
            panels, synthetic live feeds, and a PCVR-first WebXR runtime path.
          </p>
        </div>

        <div className="hud-card hud-status">
          <div className="eyebrow">Active focus</div>
          <strong>{activeEarthVideoAnchor?.city ?? selectedTrack.callsign}</strong>
          <span>{activeEarthVideoAnchor?.region ?? selectedTrack.label}</span>
          <div className="status-inline">
            <span>Filter {activeFilter}</span>
            <span>Window {timelineWindow}</span>
          </div>
        </div>

        <div className="hud-card hud-layout">
          <div className="eyebrow">Layout intent</div>
          <div className="chip-row">
            {LAYOUT_INTENTS.map((intent) => (
              <button
                key={intent.id}
                type="button"
                className={intent.id === layoutIntent ? 'chip active' : 'chip'}
                onClick={() => setLayoutIntent(intent.id)}
              >
                {intent.label}
              </button>
            ))}
          </div>
          <label className="prompt-label">
            <span>Mock prompt router</span>
            <input
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              placeholder="Try: regional surveillance"
            />
          </label>
          <button type="button" className="primary-button" onClick={applyPromptLayout}>
            Apply Prompt Layout
          </button>
        </div>

        <div className="hud-card hud-actions">
          <div className="eyebrow">PCVR test path</div>
          <p>
            Open this app on the Windows PC browser attached to your PCVR runtime, then
            enter XR and view it through Quest Link, Steam Link, or Virtual Desktop.
          </p>
          <div className="eyebrow secondary-eyebrow">XR clarity</div>
          <div className="chip-row">
            {XR_CLARITY_PROFILES.map((profile) => (
              <button
                key={profile.id}
                type="button"
                className={profile.id === xrClarityMode ? 'chip active' : 'chip'}
                onClick={() => setXrClarityMode(profile.id)}
              >
                {profile.label}
              </button>
            ))}
          </div>
          <p className="support-copy">
            {xrClarityProfile.description} This branch now assumes PC-hosted WebXR first,
            so clarity presets are for browser-side render scaling before Quest displays
            the streamed frame.
          </p>
          <button
            type="button"
            className="primary-button"
            onClick={() => {
              void xrStore.enterVR().catch((error: unknown) => {
                console.error('Failed to enter VR session.', error)
              })
            }}
            disabled={!xrSupported}
          >
            {xrSupported ? 'Enter Immersive VR' : 'WebXR Unavailable'}
          </button>
        </div>
      </div>
    </div>
  )
}
