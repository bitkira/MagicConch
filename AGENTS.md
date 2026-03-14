# MagicConch Agent Guide

## Project intent

MagicConch is a Quest-first immersive intelligence interface prototype.

The first version is not an anime homage and not a full NERV-style control room.
The first version should feel closer to a `Palantir / Maven-inspired` operational UI:

- realistic
- dense but legible
- spatial
- interactive
- useful-looking
- credible enough to demo

This project is for prototyping and open iteration, not for copying Palantir branding or recreating any proprietary interface 1:1.
Use the style as inspiration only. Do not use Palantir logos, Maven marks, or exact cloned screenshots.

## User context

- The user owns a `Meta Quest 3`.
- The user wants to connect `Quest 3` to a computer by `USB cable`, not rely on the same Wi-Fi network for local development.
- For this first version, the preferred testing path is `Quest Browser + local dev server + ADB reverse over USB`.
- The user wants something that can eventually be open-sourced and self-hosted.
- The user explicitly does not want paid assets for the first version.
- The user wants the first version to prioritize `realism + interaction`, not fandom styling.

## Primary decision

For the first implementation, prefer `WebXR`, not Unity.

Reason:

- the project is trending toward a front-end-like workflow
- dynamic UI generation is easier in a web stack than in Unity prefab-heavy workflows
- self-hosting and open-source distribution are easier
- iterative layout changes are faster
- the same codebase can support desktop preview and Quest testing

Do not spend the first iteration building a heavy cinematic environment.
Build the information system first.

## Default stack

Use this stack unless there is a concrete blocker:

- `Vite`
- `React`
- `TypeScript`
- `three`
- `@react-three/fiber`
- `@react-three/xr`
- `@react-three/drei`
- `zustand`
- `@react-three/uikit` if it accelerates spatial panel work

Optional:

- `zod` for schema validation
- `framer-motion` only for 2D shell UI, not as a core dependency
- a tiny Node or Python backend only if needed for live mock feeds or prompt-to-layout generation

## First-version goal

Ship a working prototype that runs in browser, enters XR on Quest, and demonstrates:

1. a believable spatial operations interface
2. a central 3D information surface
3. multiple coordinated data panels
4. direct user interaction with panels and tracked objects
5. a path toward AI-driven layout generation

The first version does not need a full LLM-driven autonomous layout engine.
It does need the architecture to support that later.

## First-version product shape

Target an `immersive-vr` experience first.

If browser/device support allows stable mixed reality or passthrough later, add it as a follow-up.
Do not let passthrough become a blocker for v1.

The initial scene should contain:

- a dark, restrained command-environment shell
- a central operations table or floating tactical board
- 4 to 6 panels around the user
- one main tracked-object or tracked-region interaction loop
- live-updating mock data

The user should be able to:

- enter the experience from a browser page
- point/select a tracked object
- see related panels update in sync
- move or reposition at least some panels
- trigger filters, detail views, or timeline changes

## UX direction for v1

This is the visual direction:

- operational
- enterprise
- intelligence-analyst
- defense-tech-adjacent
- grounded

This is not the visual direction:

- anime fan art
- EVA tribute UI
- neon chaos
- giant hexagons everywhere
- loud red alert overload

Use a Maven-inspired visual language:

- dark charcoal and desaturated slate backgrounds
- low-glow cyan, muted green, dim amber, restrained red for critical states
- thin separators and panel frames
- compact typography
- map overlays, tracks, event streams, status chips, sensor cards
- minimal but precise motion

Avoid exaggerated sci-fi effects that reduce credibility.
The interface should look like something a real operations center might prototype.

## Interaction requirements

The first version must be meaningfully interactive.
Do not ship a passive fly-through.

Minimum interaction set:

- pointer-based target selection
- panel focus/expand
- panel reposition or dock/undock
- one time control or scrubber control
- one filter or category toggle

Preferred interaction model:

- Quest controller ray first
- hand interaction second if easy

Do not block the first version on perfect hand tracking.

## Data direction

Do not use real military, intelligence, or restricted data.
Do not pretend the system is using real classified feeds.

For v1, use `synthetic but realistic` data.

Examples of acceptable mock domains:

- tracked aerial objects
- sensor detections
- regional incidents
- network anomalies
- logistics node status
- AI agent assessments and recommended actions

The data should feel operational, but be fully fake or sourced from safe public examples.

Good v1 data model:

- `regions`
- `tracks`
- `events`
- `alerts`
- `agents`
- `recommendations`

## Architecture rule

Do not let an LLM directly generate arbitrary runtime UI code.

Use a constrained pipeline:

1. user intent
2. structured layout spec
3. component registry
4. runtime renderer

In other words:

- AI may choose components
- AI may choose zone placement
- AI may choose priority
- AI may choose bindings
- AI should not invent random component types at runtime

## Device connection rule

For local development, assume `USB-first` Quest testing.

Default device path:

1. connect `Meta Quest 3` to the development machine with a USB cable
2. use `adb` to confirm the headset is visible
3. run the local web app on the computer
4. use `adb reverse` so Quest Browser can reach the local server through USB
5. open the app inside `Quest Browser`
6. enter XR from the headset browser

Do not assume the headset and computer share a Wi-Fi network.
Do not make same-network discovery a requirement for local development.

Useful commands:

```bash
adb devices
adb reverse tcp:5173 tcp:5173
```

If the dev server runs on another port, reverse that port instead.

Example:

```bash
adb reverse tcp:8081 tcp:8081
```

Then open the matching URL inside `Quest Browser`, such as:

```text
http://localhost:5173
```

If a feature requires secure context, support local HTTPS development as needed, but USB + ADB remains the preferred path.

## Suggested scene composition

Keep the space simple and strong:

- center: tactical table or floating map volume
- left: event stream / alerts
- right: entity detail / recommendation panel
- upper band: system status / mode chips
- lower or near-table: timeline and filter controls

Do not build a full enclosed cinematic room before the core loop works.
A sparse black-space or dim command shell is acceptable for v1 if the UI is strong.

## Suggested component inventory

Build a small, high-quality component set instead of many weak ones.

Recommended initial components:

- `OpsTable`
- `TrackMapPanel`
- `TrackListPanel`
- `AlertFeedPanel`
- `EntityDetailPanel`
- `RecommendationPanel`
- `TimelinePanel`
- `SystemStatusBar`
- `MetricStrip`
- `DockablePanelFrame`

Each component should be reusable and data-driven.

## Suggested layout spec

Create a typed JSON schema for generated layout.

Example shape:

```json
{
  "scene": "ops-room-v1",
  "panels": [
    {
      "id": "track-map",
      "type": "TrackMapPanel",
      "zone": "center",
      "priority": 100,
      "bind": "tracks.active",
      "state": "default"
    },
    {
      "id": "alerts",
      "type": "AlertFeedPanel",
      "zone": "left-primary",
      "priority": 90,
      "bind": "alerts.live",
      "state": "critical"
    }
  ]
}
```

The runtime should validate the schema and only instantiate known components.

## Recommended repo structure

Use a structure close to this:

```text
src/
  app/
    App.tsx
    routes.tsx
  xr/
    xrStore.ts
    XRRoot.tsx
  scene/
    OpsScene.tsx
    EnvironmentShell.tsx
    OpsTable.tsx
  ui/
    panels/
    frames/
    layout/
    theme/
  data/
    mock/
    types.ts
    store.ts
  generators/
    layoutSchema.ts
    layoutEngine.ts
    mockPromptRouter.ts
  interactions/
    select.ts
    drag.ts
    focus.ts
  lib/
    colors.ts
    math.ts
    constants.ts
public/
  assets/
```

## Engineering priorities

Priority order:

1. desktop browser preview works
2. Quest Browser can enter XR
3. central interaction loop works
4. panel system is reusable
5. mock live data updates correctly
6. layout spec can drive panel composition
7. visual polish

If there is a conflict between “looks amazing” and “works on Quest”, choose “works on Quest”.

## Performance guardrails

Treat Quest performance as a real constraint even if early testing also happens on desktop.

Rules:

- keep geometry simple
- prefer procedural panels over heavy models
- compress textures
- avoid many transparent layers
- avoid heavy post-processing
- avoid expensive real-time lights
- keep panel count controlled
- use instancing for repeated markers if needed

The first version should feel sharp and responsive, not overloaded.

## Free asset rule

Use only free assets for the first version.

Preferred sources:

- self-built primitives and shaders
- `Kenney`
- `Quaternius`
- other clearly free/open assets with compatible licenses

Do not add paid Unity or marketplace assets.
Do not add ambiguous fan-made EVA or NERV assets.

## Visual design notes

Typography:

- clean sans or mono
- compact labels
- high information density
- avoid decorative sci-fi fonts as the main text font

Color:

- default: off-white text on dark neutral panels
- info: muted cyan or soft green
- warning: amber
- critical: restrained red

Motion:

- short fades
- crisp panel expansion
- subtle scan or sweep motion
- no flashy arcade transitions

Shapes:

- rectangles and disciplined grids first
- occasional clipped corners are fine
- do not make hexagons the core of every component

## What to build before any “AI”

Before adding a real model-driven layout engine, build these foundations:

1. panel registry
2. zone system
3. layout schema
4. mock prompt-to-layout mapper
5. coordinated shared state between panels

Example:

- user chooses “air picture”
- local mapper returns a layout spec
- scene rebuilds into map + alerts + detail + timeline

Only after this works should an actual LLM be introduced.

## Testing plan for Quest

Preferred workflow:

1. develop locally on desktop
2. verify mouse and keyboard fallback works
3. connect `Quest 3` by USB cable
4. confirm device visibility with `adb devices`
5. start the local dev server
6. run `adb reverse` for the dev-server port
7. open the app from `Quest Browser` using `localhost`
8. enter XR on device
9. validate selection, panel focus, and layout updates

Do not assume desktop browser success means Quest success.
Quest testing is part of the feature definition.

## Definition of done for v1

The first version is successful if all of the following are true:

- it runs locally without paid services
- it opens on desktop and Quest
- Quest can enter XR mode
- there is a central operations surface
- at least 4 data panels are visible
- selecting a track or region updates related panels
- at least one panel can be moved, focused, or expanded
- data changes over time without reloading
- the visual style reads as “real ops tool”, not “anime homage”

## Explicit non-goals for v1

Do not spend v1 on:

- full NERV recreation
- detailed room architecture
- perfect mixed reality passthrough
- voice input
- real-time multi-agent orchestration
- real OSINT integrations
- heavy backend infrastructure
- overfitted cinematic shaders

## Good first demo scenario

If unsure what scenario to implement, use this:

`Regional surveillance console`

The scene contains:

- a central map/table with several moving tracks
- a live alert feed on the left
- a selected-track detail panel on the right
- a recommendation panel with 2 to 3 machine-generated suggestions
- a timeline or recent-events strip near the table

User flow:

1. enter XR
2. inspect live scene
3. select one track
4. detail panel updates
5. alerts filter to that entity or region
6. user opens recommendation panel
7. user repositions one panel

This is enough for a credible first video and Quest test.

## Agent behavior for this repo

When working in this repository:

- prefer implementation over abstract discussion
- keep scope tight
- bias toward shippable results
- use mocks before external integrations
- use typed schemas instead of loose dynamic objects
- preserve free/open asset constraints
- keep the style grounded and enterprise-like

If there is uncertainty, choose the path that makes the first Quest-testable prototype appear faster.
