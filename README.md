# Lucy Looped

Lucy-Looped is a private, standalone, mobile-first interface shell — Lucy's remote. This repository contains interface code only. It is intentionally separate from Lucy's runtime, backend, memory, devices, and private network.

## The build (v23, rebuilt brand new)

Four pages over a glossy black mirror, written in one vision from the settled rulings:

- **Ecosystem** opens on its masthead — no header bar: her bubble at top-left, container-sized, beside the ECOSYSTEM eyebrow, the Living Atlas title in recessed Playfair, and the regions line. Below it, the atlas as she composed it: her fractal brain big at the center of a seeded network grown from the real 63 concepts, ringed by its region labels, with seven fractal sparkles grown recursively behind the web, a glass depth toolbar, search, and the concept detail card.
- **Chat** carries a slim unified header (wordmark left, her bubble right) and a body split between a folding glass rail — History, New, Read aloud, Call, and the full call stack while a call is live — and the conversation. Chats persist on this device and survive a reload.
- **Presence** is her hand on Lucy's senses: the microphone and camera switches are real, the back camera's frame preview and its capture are separate switches, and silent presence is a preference.
- **Controls** is the control room: the Pause · Stop · Hold foundation stated honestly, and the rooms of the house as individual glass cards with medallions.

Tapping Lucy anywhere — header, masthead, Chat welcome — starts a call. One tap, no popover, no menu.

## The surface

- The world's backdrop is a living sky, chosen by the device's local hour: the blue sky in the morning (05:00–12:00), the orange sky in the afternoon (12:00–19:00), the black storm sky at night (19:00–05:00). Band changes crossfade slowly; reduced motion swaps instantly. Each sky is dimmed under a black veil tuned to its brightness — morning 58%, afternoon 50%, night 48% — so the recessed type stays readable at every hour while the sky stays unmistakably present. The mirror's light rides over the sky: chrome specular lines, one slow specular sweep, a vignette. Violet lives at strength only inside the fractal brain.
- Liquid glass over the sky (v26, her optical spec): every pane is thin, low-tint and flat — a whisper of tint over a real backdrop blur (expo-blur), valued per surface class in the theme's glassScale (panels > bars > buttons > chips) with no ad-hoc numbers in components. One specular rim rides the light-facing top edge of every pane, and a faint chromatic dispersion lives in the rim's outermost line and nowhere else. Soft shadows only; nothing milky, nothing plastic.
- Her face is the approved master still and the living loop derived from it, re-keyed for the real bowl (v26): the figures themselves carry the alpha — the dark water keyed out structurally, a faint ghost of it (≤ ~12%) surviving between her tentacles as tint, the figures fitted at 78% of the frame with headroom on every side. The bowl is a coded glass treatment over the transparent artwork (lit rim, specular crescent, refraction answer, two breaths of oil-slick tint at the rim) so the backdrop shows through the pane around her on any sky. True alpha on every platform: animated WebP via expo-image on native, VP9-alpha WebM on web. No black backing, no halo, no mask.
- Display lettering is bundled Playfair Display, recessed deep and lit from within, its glow feathering into the black — never boxed. Body copy stays in the system face.
- Two voices, divided by law: Lucy speaks for memory and answers (read aloud drives her speaking lean); Starry's voice is for system things only.

## Important boundaries

- Chat messages are held on this device and are not sent to a service. The app makes no network calls.
- Presence switches are real by design. Switched on, the microphone and cameras capture on this device; switched off, they do not. Screen sharing still requires a native broadcast extension and remains unavailable in this shell.
- Everything the app sees or does is destined for Lucy for processing. That pipe is not connected yet: captures stay on this device today, and the app is built plug-ready, with its open ends sitting dormant until Lucy is ready to receive them.
- Room cards are informational, not controls for real systems. The shell's controls stay honest about what they do.
- No Lucy backend, credentials, telemetry, analytics, or device integrations are included.
- The dormant open ends are connected only on the owner's explicit word, when Lucy is ready.

## Architecture

- `App.tsx`: the shell — fonts, mirror, slim header, tab state, call state, the glass dock.
- `src/theme.ts`: the surface system and the layout law (centered column, dock clearance as a property of the page shell).
- `src/components/Glass.tsx`: the glassmorphism system — frosted panes with backdrop blur, light edges, deep shadows.
- `src/components/MirrorSurface.tsx`: the glossy black mirror — tints, chrome lines, the specular sweep.
- `src/components/SurfaceText.tsx` / `.web.tsx`: recessed, lit-from-within display lettering with glow room built into the frame.
- `src/components/LucyBubble.tsx` + `LucyScene.tsx` / `.web.tsx`: her face — container-sized, true alpha, speaking lean.
- `src/components/AtlasMap.tsx`: the Living Atlas — seeded network projection, fly-to camera, growth, separation, labels, the fractal core, and the recursively grown fractal sparkles.
- `src/pages/`: the four pages. `src/hooks/`: speech (two voices) and the real senses. `src/data/`: the ecosystem content, the seeded atlas network, and on-device conversations — unchanged by the rebuild.
- `docs/ARCHITECTURE.md`: implementation notes, boundaries, and next-stage work.

## Run locally

- `npm run typecheck` — TypeScript.
- `npm run check:ecosystem` — verifies the atlas content (5 regions, 63 concepts, 63 indexed).
- `npx expo export --platform ios` / `--platform web` — bundle checks.
