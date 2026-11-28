# Lucy Looped

Lucy-Looped is a private, standalone, mobile-first interface shell. This repository contains interface code only. It is intentionally separate from Lucy's runtime, backend, memory, devices, Mac mini, and private network.

## Current build

- Four mobile sections: Ecosystem, Chat, Presence, and Controls.
- A subject-organized knowledge atlas with five top-level regions.
- Procedurally drawn branching forms layered with distinct region silhouettes.
- Expandable concept trees, tappable ancestry breadcrumbs, cross-region links, and ranked local concept search.
- Adjustable fractal growth depth, from 1 to 4, driving the region silhouettes.
- A dark Night Garden palette that shifts with the time of day and refreshes while the app remains open.
- Local-only chat preview with a pinned composer and auto-scroll.
- Explicitly nonfunctional presence toggles and room placeholders.

## Important boundaries

- Chat messages are held only in local component state and are not sent to a service.
- Presence switches do not request microphone, camera, or screen-capture permissions.
- Room rows are informational placeholders, not controls for real systems.
- No Lucy backend, credentials, telemetry, analytics, or device integrations are included.
- Do not add a runtime connection without a separate design, security review, and explicit authorization.

## Architecture

- `App.tsx`: navigation state and screen composition.
- `src/data/ecosystem.ts`: typed region and concept content, traversal helpers, and cross-region relationships.
- `src/components/FractalRegion.tsx`: deterministic procedural branching and region-specific SVG silhouettes.
- `docs/ARCHITECTURE.md`: implementation notes, boundaries, and next-stage work.

## Run locally

Install dependencies:

```bash
npm install
```

Start Expo:

```bash
npx expo start
```

Open Expo Go on an iPhone and scan the QR code. Run the source checks:

```bash
npm run typecheck
npm run check:ecosystem
npx expo-doctor
```

The app has not been verified on a physical device by this repository update. Run it in Expo Go and test the interaction and layout on the target iPhone.

## Next engineering stages

1. Test and refine the current mobile implementation on a physical iPhone.
2. Move the fractal geometry into a dedicated engine with semantic layout, spatial hit targets, and performance-aware rendering.
3. Add gesture-based pan/zoom and a spatially navigable atlas.
4. Build richer environmental reflections and subtle motion while respecting reduced-motion preferences.
5. Add automated tests for concept traversal, search, and navigation.
6. Design any future service integration separately, with explicit permissions and a security boundary.
