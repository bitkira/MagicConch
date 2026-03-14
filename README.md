# MagicConch

Quest-first immersive intelligence interface prototype built with `Vite`, `React`, `TypeScript`, `three`, `@react-three/fiber`, `@react-three/xr`, and `zustand`.

The current prototype ships a grounded regional surveillance console with:

- a central spatial ops table
- coordinated alert, track, detail, recommendation, timeline, and status panels
- live synthetic data updates
- panel focus and dock cycling
- Quest Browser XR entry from the same web app

## Run

```bash
npm install
npm run dev
```

Optional HTTPS for browsers that require secure context:

```bash
npm run dev:https
```

Production build:

```bash
npm run build
npm run preview
```

## Quest 3 USB Test Flow

Preferred local workflow is USB-first with `adb reverse`.

```bash
adb devices
adb reverse tcp:5173 tcp:5173
```

Then open this in Quest Browser:

```text
http://localhost:5173
```

If you are running the HTTPS dev server instead:

```bash
adb reverse tcp:5173 tcp:5173
```

Open:

```text
https://localhost:5173
```

## Interaction Checklist

- Select a moving track on the central ops table.
- Confirm alert feed, detail, and recommendation panels update together.
- Use panel `FOCUS` and `DOCK` actions to verify spatial rearrangement.
- Cycle the track filter in the queue panel.
- Change timeline windows in the lower ring panel.
- Enter immersive VR from Quest Browser.

## Architecture

- `src/data/`: synthetic operational state, live updates, selectors
- `src/generators/`: typed layout schema and constrained layout engine
- `src/scene/`: environment shell, ops table, spatial zone mapping
- `src/ui/`: reusable XR-safe panel frames and panel content
- `src/xr/`: XR store and canvas root

## Notes

- Data is synthetic and demo-safe.
- Layout generation is constrained through a typed registry, not arbitrary runtime UI code.
- Current build includes heavy `@react-three/xr` emulator-related chunks from upstream packages. Runtime works, but this is a follow-up optimization target for Quest-first payload reduction.
