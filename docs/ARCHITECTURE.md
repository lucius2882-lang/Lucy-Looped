# Architecture — Lucy Looped (v23 rebuild)

The v23 build is a wholesale rewrite of the app source in one vision. The data layer and the avatar assets were carried over verbatim; everything else was written fresh, and the dead code of earlier passes (the WebView scene, FractalRegion, CallPopover) was deleted by omission.

## Layers

### The sky (`src/components/SkyBackdrop.tsx`) and the mirror's light (`src/components/MirrorSurface.tsx`)
The backdrop is a living sky: three bundled photographs (blue morning, orange afternoon, black storm night) chosen by local hour — morning 05:00–12:00, afternoon 12:00–19:00, night 19:00–05:00 — re-checked every 30s and on foregrounding. Band changes crossfade over 1.6s (instant under reduced motion). Each sky carries a legibility veil of black tuned to its brightness: morning 0.58, afternoon 0.50, night 0.48. A dormant harness hook (`?sky=` on web, or a `__LUCY_SKY__` global) can force a sky for verification. Over the sky rides the mirror's light as an SVG overlay: diagonal sheen, narrow chrome specular lines, a vignette, and one animated specular sweep band (15s each way; parked under reduced motion). Every glass panel blurs this sky behind it — the frost samples the live backdrop, never a stored copy.

### The glass (`src/components/Glass.tsx`, tokens in `src/theme.ts`)
Glassmorphism, the named style: `GlassPanel` is a frosted pane — expo-blur `BlurView` (the platform backdrop-filter on web) under a translucent smoked tint, with a bright hairline along the top rim, a softer one down the left, a breath of shade at the foot, a lit border, and a deep soft shadow. `GlassFill` provides the same layers inside pressable surfaces (buttons, chips, the composer is a panel; message bubbles and the folded rail handle use fills). Where a platform cannot blur, the translucent tint alone carries the panel. Intensities: dock 55, drawer 68, composer 54, rail 48, cards 44–46, toolbar/search 42, buttons 34, chips 26, message bubbles 22.

### The type (`src/components/SurfaceText.tsx` / `.web.tsx`)
Playfair Display for everything named. Native builds the recessed glyph from layered copies (rim, upper wall, lower wall, cut floor, lit face) with 18px of glow room inside the frame, repaid with negative margin, so iOS shadow clipping can never box the glow. Web uses a gradient-clipped interior with stacked drop-shadows. Small text (≤17px) takes a simpler carved groove. Body copy stays system.

### Her face (`LucyBubble.tsx`, `LucyScene.tsx` / `.web.tsx`)
`LucyBubble` measures its container (onLayout) and takes the smaller dimension as a true disc — no fixed avatar sizes anywhere, the artwork at exactly 100% inside it. The bowl is real glass (v26): the artwork carries its own alpha (figures keyed out of their dark water, fitted at 78% of the frame), and the glass is a coded treatment laid over it — a lit rim graded around the circle, a specular crescent at the top inner edge, a faint refraction crescent low inside, and two whisper arcs of violet and teal at the lower rim where her oil-slick sheen survives as glass tint. The backdrop shows through the pane around her. Native plays the true-alpha animated WebP through expo-image with the alpha still as fallback and resting face; web plays the VP9-alpha WebM unmasked. While she speaks, the scene leans (translate only, breathing on the shell pulse). The Controls switch bar (Pause + passcode-guarded Kill) is a fixed footer below the page's ScrollView — pinned above the dock at every scroll position, by layout and by measurement.

### The atlas (`src/components/AtlasMap.tsx`, data in `src/data/`)
The network is seeded and recursive over the real concept tree (63 concepts, 5 regions), projected with a fly-to camera, growth reveal per generation, a 15px minimum separation pass for deeper nodes, ghost twigs one generation past the cap, and collision-aware labels. The core is a coded radiant violet heart (white → lavender → violet) with Mandelbulb-hued lobes rotating inside; violet at strength exists only here. Depth is honest: 1–4.

The sparkles are fractals, not star shapes: each is grown by the same seeded recursive family as the network — a four-ray burst (vertical rays long, horizontal short, per her composition) whose rays birth smaller bursts of the same star at seeded fractions of their length, ratio 0.38, three generations deep, rendered as translucent tapered gold segments over a soft gold halo, shimmering on the map's frame clock. They sit in the non-interactive layer behind the web at her seven composed positions, two running off-frame.

### Pages (`src/pages/`)
- **EcosystemPage**: masthead (bubble + eyebrow + title + regions line), glass depth toolbar, the atlas, glass search card with ranked cross-region results, glass concept detail card. No header bar; the masthead bubble is the page's one Lucy.
- **ChatPage**: left rail of glass sized to its contents (History, New, Read/Stop, Call; the call stack — Front, Back, Share (honestly unavailable: native broadcast extension), Mute, Record (the real device recorder), Silence, End call — while a call is live), a Fold control animating the rail to a slim glass edge handle, conversation column with title/status, camera preview during calls, auto-scroll, and a glass composer. History is a frosted drawer. Conversations persist in AsyncStorage (`lucy.conversations.v1`) via `src/data/conversations.ts`.
- **PresencePage**: type-alone hero, a real glass activate button, and the real senses under switches (`src/hooks/useSenses.ts`): expo-audio recording on-device (stops on background), expo-camera previews, the back camera's preview and capture as separate switches with an on-device frame capture, and the silent-presence preference.
- **ControlsPage**: the Pause · Stop · Hold foundation card, stated honestly (in this shell the controls live where they act), and the six rooms as glass cards with medallions.

### Speech (`src/hooks/useSpeech.ts`)
Two voices by law. `speak` is Lucy: memory and answers, rate 0.91, word boundaries driving the speaking lean. `speakSystem` is Starry: system things only, pitched up, a different device voice where one exists. Presence announcements use the system voice and only when silent presence is off.

### The call
Tapping any Lucy (header bubble, Ecosystem masthead, Chat welcome) calls `startCall` in the shell: the Chat tab opens with the call live and the rail's call stack engaged. No intermediate UI. Every Lucy pressable is labeled "Call Lucy".

## Boundaries kept

- Zero network calls. Chat and captures stay on this device.
- Plug-ready dormant open ends; connected only on the owner's explicit word.
- Screen sharing requires a native broadcast extension; the Share action stays disabled with that stated.
- Reduced motion is respected by the mirror sweep, the scene, the atlas camera, the rail fold, and the drawer.
