# Lucy-Looped Architecture Notes

## Product boundary

Lucy-Looped is a standalone interface prototype. It must not connect to Lucy's actual runtime, backend, memory, private network, Mac mini, or devices. The current app makes no service requests and stores no persistent user data.

## Current module boundaries

### App shell — `App.tsx`

Owns the four top-level tabs and ephemeral screen state. It composes the Ecosystem, Chat, Presence, and Controls experiences. It does not own any backend client.

### Domain data — `src/data/ecosystem.ts`

Defines the five top-level regions and recursive concept trees. A concept has a stable ID, label, explanatory description, and child concepts. Region-level connections are explicit IDs rather than inferred from display order.

Traversal helpers:
- `findConcept` locates a concept within a region.
- `findConceptTrail` returns the ordered ancestry path used for tappable breadcrumbs.
- `allConcepts` produces a flat search index while preserving region identity.

The content model is independent of the renderer. Future persistence or data-source work should preserve that separation.

### Visual renderer — `src/components/FractalRegion.tsx`

Uses a data-driven relationship map in `EcosystemMap.tsx`. Nodes and edges are generated from the selected concept's actual parent-child structure; selecting a node navigates to that concept, and the map renders two semantic levels. The silhouette renderer in `FractalRegion.tsx` is mounted above the map as the region hero in the fractal field card, and the fractal depth control (1 to 4) drives its branching growth.

The current visual is a first procedural layer, not a finished spatial knowledge engine. The next iteration should separate:
1. Semantic graph layout.
2. Subject-specific geometry templates.
3. Branch generation and level-of-detail.
4. Gesture and hit-target mapping.
5. Rendering and animation.

## Interaction model

- Selecting a top-level region resets the selected concept.
- Selecting a concept reveals its children.
- “Up one level” follows the concept tree's parent relationship.
- Connected regions are navigable links, not duplicated concept data.
- Search indexes concept labels and descriptions across all regions, ranks exact and label matches ahead of description matches, and returns direct navigation targets.
- Breadcrumbs let the user jump directly to any ancestor or back to the region root.
- The time-of-day palette refreshes once per minute and immediately when the app returns to the foreground. All four phases are dark Night Garden variants; the phase changes the garden's hue and glow, never its darkness.
- The local chat preview retains at most 100 recent messages per app session. Its composer is pinned below the message list, and the list scrolls to the newest message on arrival.
- Fractal depth runs from 1 to 4 to keep rendering predictable.

## Privacy and safety requirements

- Presence switches are presentation state only. They must not imply that a sensor is active.
- Chat is explicitly local-only and must not be described as connected to Lucy.
- Rooms are descriptive placeholders; no commands are sent to physical or software systems.
- Any future integration requires a separately reviewed interface, explicit user authorization, scoped permissions, and clear status feedback.
- Do not commit credentials, tokens, personal data, or private runtime configuration.

## Quality gates before calling a release ready

1. Run `npm install` after pulling the latest changes.
2. Run `npm run typecheck`.
3. Run `npm run check:ecosystem` to verify concept IDs, ancestry, search index coverage, and reciprocal region connections.
4. Run `npx expo-doctor`.
5. Run `npx expo start` and test on a physical iPhone in Expo Go.
6. Test small and large screen sizes, keyboard behavior, tab switching, ranked search, breadcrumbs, parent navigation, accessibility labels, and all switches.
7. Inspect performance at maximum fractal depth.
8. Confirm the app remains disconnected from all Lucy services.

## Known limitations in this build

- The atlas is a finite curated concept tree, not an infinite or AI-generated knowledge graph.
- Branching forms are procedurally drawn but do not yet encode the full semantic topology of the concept graph.
- The map now draws real parent-child relationships and supports node selection, but it is a compact two-level radial view rather than a full spatial/fractal knowledge universe. Cross-links between individual concepts, pan/zoom, and deeper graph navigation remain future stages.
- Chat does not communicate with an AI service.
- Presence switches do not access device sensors.
- Room controls are informational only.
- The Night Garden palette uses local device time, not live weather, geolocation, or real window/city data.
