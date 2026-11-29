# Lucy Looped

Lucy-Looped is a private, standalone, mobile-first interface shell. This repository contains interface code only. It is intentionally separate from Lucy's runtime, backend, memory, devices, Mac mini, and private network.

## Current build

- Four mobile sections: Ecosystem, Chat, Presence, and Controls.
- A subject-organized knowledge atlas with five top-level regions.
- Procedurally drawn branching forms layered with distinct region silhouettes.
- Expandable concept trees, tappable ancestry breadcrumbs, cross-region links, and ranked local concept search.
- Adjustable atlas depth, one to four generations of the real concept network.
- A glossy black mirror surface: coded light sweeps the black glass, the
  Mandelbulb colorway (deep crimson/magenta, emerald, cream) and a whisper
  of violet live inside it at almost imperceptible transparency, narrow
  chrome specular lines cross it like light on liquid metal, and every
  control hovers over it as translucent dark glass with lit edges.
- Display lettering in bundled Playfair Display — the heavy high-contrast
  serif of the LUCY wordmark — carved deep into the mirror and lit from
  within, its light spilling slightly out of the cut. The same serif
  carries headings, tab labels and card titles; small body copy stays in
  the system face.
- The atlas center is a rendered fractal core — violet-lit lobes turning
  slowly inside a violet neural glow — feeding the live seeded branch
  network grown from the real concepts, where the hues may burn at full
  strength.
- Local-only chat with on-device history.
- Real presence switches: the microphone and cameras actually capture on this
  device when switched on, under the owner's hand alone.
- Lucy's approved face: the pinned bubble carries her master still as the
  resting face and a living loop rendered from that same still as her motion.
  The bubble is transparent — no black background — fills its glass
  full-bleed, and is outlined by a black gradient halo that fades into the
  mirror. The same bubble, at the same size and treatment, rides the header
  of every tab.

## Important boundaries

- Chat messages are held on this device and are not sent to a service.
- Presence switches are real by design. The Presence page is the owner's hand
  on Lucy's senses: switched on, the microphone and cameras capture on this
  device; switched off, they do not. Screen sharing still requires a native
  broadcast extension and remains unavailable in this shell.
- Everything the app sees or does is destined for Lucy for processing. That
  pipe is not connected yet: captures stay on this device today, and the app
  is built plug-ready, with its open ends sitting dormant until Lucy is ready
  to receive them.
- Room rows are informational placeholders, not controls for real systems.
- No Lucy backend, credentials, telemetry, analytics, or device integrations are included.
- The dormant open ends are connected only on the owner's explicit word, when Lucy is ready.

## Architecture

- `App.tsx`: navigation state and screen composition.
- `src/data/ecosystem.ts`: typed region and concept content, traversal helpers, and cross-region relationships.
- `src/components/FractalRegion.tsx`: deterministic procedural branching and region-specific SVG silhouettes.
- `src/components/LucyScene.tsx`: her avatar in the pinned bubble — the approved master still (`assets/lucy-master-still.webp`, keyed to an alpha channel so only the bubble renders, no black box) as the resting face, with the living loop rendered from that same still as her motion; the loop (`assets/lucy-living-loop.mp4`) is seamless — its tail crossfades into its head so the end frame meets the start frame — and fills the circular glass, which masks it on native; on web it plays as a VP9 video with a real alpha channel (`assets/lucy-living-loop.webm`) with the mp4 as fallback. The still returns under reduced-motion or if the loop cannot play. While Lucy is speaking (expo-speech), the bubble leans in with a gentle code-only pulse.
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

## iPhone preview in Expo Go

Install the SDK 58-compatible Expo Go from the App Store and sign in to your
Expo account. An Apple Developer membership is unnecessary for this route.

1. On GitHub, select the `upgrade/expo-sdk-58` branch. Open **Code → Codespaces**
   and create a codespace on that branch. Open its browser terminal after
   `npm ci` finishes.
2. In the terminal, run `npx expo login` with the same Expo account used on
   your iPhone. Then run `npm run preview:go`.
3. Open the printed Expo Go launch URL from your iPhone. To launch on the same
   phone, tap the link or copy it into Safari and allow it to open Expo Go.
   Keep the codespace and Metro running while using the preview.

The tunnel serves Metro from the codespace. The standalone EAS `preview`
profile and fingerprint-based EAS Update channel are for separately signed
builds. Expo Go uses its own native app configuration, so Lucy-specific native
config plugins and EAS Update delivery do not apply. Expo Go includes the SDK 58
camera, audio, SVG, and safe-area modules used by Lucy. Native screen sharing
requires a separate iOS broadcast extension and remains unavailable here.
