# Lucy-Looped Architecture Notes

## Product boundary

Lucy-Looped is a standalone interface prototype. It must not connect to Lucy's actual runtime, backend, memory, private network, Mac mini, or devices. The current app makes no service requests and stores no persistent user data.

## Current module boundaries

### App shell: `App.tsx`

Loads the fonts (Inter and JetBrains Mono), shows the door, and owns the header, the tab bar and the sheets. The header carries Lucy's presence (it opens the Override sheet), Pause, and the press-and-hold STOP. When she is stopped or paused, a banner sits under the header on every tab until you lift or resume it. It does not own any backend client.

### The house boundary: `src/link/house.tsx`

One typed boundary for everything the app shows and does: her presence, the Override, cards waiting on your word, drafts, chat, her records, the Orders, the corpus counts, guest mode and the rest. `useLocalHouse` keeps it all as sample data in memory and every action only changes that memory. A real connection would replace it with a client of the same shape, and only after its own design, security review and explicit authorization.

Her charter's words, her mothers' names and her records never live in this repository. The preview carries their structure and numbers only, and every screen that shows them is marked "Sample".

### Screens: `src/screens/`

- `Her.tsx`: the orbit hero (Lucy in her bubble, who greets you once the gate is open and says the next line when tapped, with a caption; a tilted orbit with tappable satellites that open a frosted popover), day stats, the 24-hour day scrubber, the status strip, cards waiting on your word, tonight's reflection, her three hours, the morning report and this day in your years.
- `Talk.tsx`: local chat with drafts (use, edit, drop), quick, deep and speechwriter modes, guest mode, the corpus inbox sheet, and the call preview, where she speaks each line with captions.
- `Mind.tsx`: the live fractal, the region pills and depth control, the subject atlas, its search and the relationship map.
- `Mother.tsx`: the gate, the Override with its event timeline, and nine rooms: your word, her records, the Orders, the charter, her mothers, the examiners, the clauses, her growth and what was set aside.
- `House.tsx`: her controls, your corpus, your rules, keys and guests, safety and the rooms.

### The kit: `src/ui/`

- `kit.tsx` holds every shared piece: `Glass` panes (blur, a smoked fill, a 1 px edge and a top sheen), buttons, pills, chips, toggles, tick `Meter`s and `Ring` gauges, `Stat`s, `DotMatrix`, `DayScrubber`, `Steps`, `StatusStrip`, `Sheet` and `HoldButton`.
- `atmosphere.tsx` draws the room: a deep gradient, two lamp glows (one flickers, one drifts), soft bokeh, a faint dot grid and a vignette. It also exports `useReducedMotion`, which every moving piece follows.
- `lucy.tsx` draws Lucy round, in a bubble with a thin-film rim, a glow in her presence colour, and rings that leave the bubble while she speaks. With her private look installed it plays her clip: all of her when the bubble is big enough to see her, and her face in the smallest places. While she speaks it draws her mouth over the clip from the look's mouth sheet, and if the look has a path, the mouth follows her head, read from the clip's clock every frame. Without her look it draws the bubble (a pearl that brightens as she speaks, and rising bubbles). `LucyFace` is her face for the header and chat. When she is paused or stopped she holds still and says nothing.
- `speech.ts` turns a line into mouth shapes timed like speech (about thirteen letters a second, with breaths at commas and full stops). It reads the words, not a voice: there is no audio, and nothing listens. It drives only animated values, so nothing re-renders as her mouth moves.

### Design tokens: `src/theme/tokens.ts`

Colours, type, radii and the four moods. A mood sets the room's colours and the two lamps; the ember accent stays the same in all of them. The moods follow local time: morning 05:00 to 10:00, day 10:00 to 16:00, golden 16:00 to 20:00, night after that.

- Ember (`#FF8A3D`) marks anything you press. It is never used for a status.
- Good, warning and critical are kept for state, and each always appears with an icon and a word.
- Numerals use Inter ExtraLight; labels use JetBrains Mono in capitals with wide tracking.

### The live fractal: `src/fractal/`

`mandelbulb.ts` is a GLSL ES 1.00 ray marcher (up to 120 march steps, 24 soft-shadow steps, ambient occlusion). It is coloured by how far each point sits from the centre: garnet and crimson in the hollows, pine to green up the walls, blush to cream on the florets, with a rose sheen from the orbit trap. Colours are written in sRGB and converted to linear light in the shader.

`Fractal.tsx` runs it through `expo-gl`:
- Each region has its own power (mind 8, world 6, creation 4, identity 7, knowledge 9), so each has its own shape.
- Depth 1 to 4 maps to 1, 2, 4 and 8 iterations.
- It draws at part resolution (half on phones, three quarters on the web) and the view scales it up.
- It redraws only when something changed. The slow turn is held to about 30 frames a second, and a dragging finger gets every frame.
- It turns on its own only while she is running and the phone has not asked for less motion.
- Screen readers get it as an adjustable element with turn-left and turn-right actions.
- If WebGL is missing or the shader does not compile, the flat `FractalRegion` drawing stands in.

### The likeness slot: `metro.config.js`, `src/her/`, `scripts/her-clip.cjs`

`@lucy/her` resolves to `private/her.ts` when it exists and to `src/her/none.ts` (no look) when it does not; `tsconfig.json` points type checks at `none.ts`, and `src/her/types.ts` gives the shape of a look. `npm run her -- <look folder>` copies a look (its clip, poster and mouth sheet, with `look.json` checked number by number, including the mouth's path if there is one) into `private/` and writes `private/her.ts`; `npm run her -- <clip>` does the same for a bare clip; `--remove` deletes what it put there. `private/` is git-ignored. `expo-video` is configured with background playback and picture-in-picture turned off, so the clip adds no background modes or services.

### Domain data: `src/data/ecosystem.ts`

Defines the five top-level regions and recursive concept trees. A concept has a stable ID, label, explanatory description, and child concepts. Region-level connections are explicit IDs rather than inferred from display order.

Traversal helpers:
- `findConcept` locates a concept within a region.
- `findConceptTrail` returns the ordered ancestry path used for tappable breadcrumbs.
- `allConcepts` produces a flat search index while preserving region identity.

The content model is independent of the renderer. Future persistence or data-source work should preserve that separation.

### Atlas renderers: `src/components/`

`EcosystemMap.tsx` draws a data-driven relationship map: nodes and edges come from the selected concept's actual parent-child structure, selecting a node navigates to that concept, and the map renders two semantic levels. `FractalRegion.tsx` draws each region's procedural silhouette; it is the fallback for the live fractal.

## Interaction model

- STOP is press and hold (1.1 seconds, a ring filling under your thumb). With a screen reader on, it asks once instead. Lifting STOP always asks once.
- Pause is one tap and is disabled while she is stopped. While stopped or paused, the Override's timeline becomes an event log with the time it happened.
- The step timeline lays out side by side when every step has room for its longest word, and one under another when it does not.
- The day scrubber covers 24 hours and snaps to 15 minutes. It shows her night, her play hours and therapy, with a marker for now.
- Selecting a top-level region resets the selected concept. Selecting a concept reveals its children, and "Up one level" follows the tree's parent relationship.
- Connected regions are navigable links, not duplicated concept data.
- Search indexes concept labels and descriptions across all regions, ranks exact and label matches ahead of description matches, and returns direct navigation targets.
- The time-of-day mood refreshes once per minute and immediately when the app returns to the foreground.
- The local chat preview keeps at most 100 recent messages per app session. Its composer is pinned below the message list, and the list scrolls to the newest message on arrival.
- Haptics confirm presses, warnings and completed actions. They use the phone's own vibration and nothing else.

## Privacy and safety requirements

- Presence switches are presentation state only. They must not imply that a sensor is active.
- Chat is explicitly local-only and must not be described as connected to Lucy.
- The call screen is a preview. It requests no microphone, camera or screen access.
- Rooms are descriptive placeholders; no commands are sent to physical or software systems.
- Her clip stays in `private/`. Do not commit it, and do not commit anything else from that folder.
- Any future integration requires a separately reviewed interface, explicit user authorization, scoped permissions, and clear status feedback.
- Do not commit credentials, tokens, personal data, or private runtime configuration.

## Quality gates before calling a release ready

1. Run `npm install` after pulling the latest changes.
2. Run `npm run typecheck`.
3. Run `npm run check:ecosystem` to verify concept IDs, ancestry, search index coverage, and reciprocal region connections.
4. Run `npx expo-doctor`.
5. Run `git status --ignored` and confirm `private/` shows as ignored and nothing from it is staged.
6. Run `npx expo start` and test on a physical iPhone in Expo Go.
7. Test small and large screen sizes, keyboard behavior, tab switching, ranked search, breadcrumbs, parent navigation, accessibility labels, reduced motion, and all switches.
8. Inspect the fractal's frame rate at depth 4 while dragging, and confirm the flat drawing appears when WebGL is unavailable.
9. Confirm the app remains disconnected from all Lucy services.

## Known limitations in this build

- The atlas is a finite curated concept tree, not an infinite or AI-generated knowledge graph.
- The live fractal shows each region's character, not the semantic topology of its concept graph.
- The relationship map is a compact two-level radial view. Cross-links between individual concepts, pan and zoom, and deeper graph navigation remain future stages.
- Chat does not communicate with an AI service.
- Presence switches do not access device sensors.
- Room controls are informational only.
- The Mother gate opens with a tap; it is not real authentication.
- The moods use local device time, not live weather, geolocation, or real window or city data.
