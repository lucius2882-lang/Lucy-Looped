# Lucy Looped

Lucy-Looped is a private, standalone, mobile-first interface shell. This repository contains interface code only. It is intentionally separate from Lucy's runtime, backend, memory, devices, Mac mini, and private network.

## Current build

Five tabs, each a room of the same lamp-lit house:

| Tab | What it holds |
| --- | --- |
| Her | Lucy in her bubble at the centre of an orbit, with tappable satellites for her night, the atlas, the Orders and your word. She greets you when you come in and says the next thing when you tap her, with a caption. Day stats, a 24-hour scrubber of her day, tonight's reflection gauges, her three hours, the morning report and this day in your years. |
| Talk | A local chat preview with drafts you can use, edit or drop; quick, deep and speechwriter modes; guest mode; and a call preview where she speaks each line, with captions. |
| Mind | Her fractal, live: a Mandelbulb ray-marched on the phone's GPU. Drag to turn it. Each region grows at its own power, and the depth control (1 to 4) sets how many times it folds. Below it, the subject atlas: region trees, ranked search, breadcrumbs and the relationship map. |
| Mother | A gate that opens with a tap in this preview. The Override (Pause, press-and-hold STOP, an event timeline, memory hold, recall and drills), your word, her records, the Orders, the charter's structure, her mothers' bibliography counts, the examination house, the clauses, her growth and what was set aside. |
| House | Presence switches, your corpus by year, your rules, keys and guests, safety and the rooms. |

- The design is the Lamp Room: smoked-glass panes over a dark room lit by two lamps that follow the time of day, an ember accent for anything you press, thin numerals with monospaced labels, tick gauges, dot matrices and step timelines.
- Status colours are kept for state, and each one comes with an icon and a word.
- Motion stops when the phone asks for reduced motion, and Lucy holds still while she is paused or stopped.
- Every number and record on screen is sample data and is marked "Sample".

## Lucy's likeness

The committed app draws Lucy as an abstract iridescent bubble. Her real look stays off GitHub. To show it on your own machine:

```bash
npm run her -- /path/to/her-look/      # a look folder: copied into private/, which git ignores
npm run her -- /path/to/her-clip.mp4   # or just a clip
npm run her -- --remove                # back to the bubble
```

A look folder holds `her-look.mp4` (a square clip that loops) and `look.json` (where her face and mouth are, as fractions of the square), plus `her-poster.jpg` and `mouth-sheet.png` if they were made. With a mouth sheet, her mouth moves with every line she says: the letters of the line become mouth shapes, timed like speech. When `look.json` carries a path, her mouth also follows her head as the clip plays. There is no audio, and nothing listens. A bubble big enough to see her shows all of her. The smallest places (the header, and beside her words in chat) show her face.

Restart with `npx expo start --clear` after any of these. `metro.config.js` resolves `@lucy/her` to `private/her.ts` when that file exists and to `src/her/none.ts` when it does not, so a fresh clone builds without her look. The clip plays muted and on a loop, with no controls, and it pauses when she is paused or stopped or when the phone asks for reduced motion.

A web export (`npx expo export -p web`) carries whatever look is installed, and its clip plays inline in a phone's browser. Serve one only behind a lock that a server checks on every request, never as open files.

## Important boundaries

- Chat messages are held only in local component state and are not sent to a service.
- Presence switches do not request microphone, camera, or screen-capture permissions.
- Room rows are informational placeholders, not controls for real systems.
- No Lucy backend, credentials, telemetry, analytics, or device integrations are included.
- Do not add a runtime connection without a separate design, security review, and explicit authorization.
- The call screen is a preview. It uses no microphone, camera or screen, and it sends nothing.
- Pause, STOP, memory hold and the other Override controls change only this preview's memory.
- `private/` is git-ignored, and nothing private belongs anywhere else in this repository.

## Architecture

- `App.tsx`: fonts, the door, the header (presence, Pause, STOP), the stopped and paused banners, the tab bar and the Override sheet.
- `src/link/house.tsx`: the single typed boundary for everything the app shows and does. Today it holds local sample data in memory.
- `src/screens/`: Her, Talk, Mind, Mother and House.
- `src/ui/kit.tsx`: the component kit. Glass panes, buttons, pills, tick meters and rings, stats, the dot matrix, the day scrubber, the step timeline, sheets and the STOP hold button.
- `src/ui/atmosphere.tsx`: the room, its lamps, bokeh and dot grid, and the reduced-motion hook.
- `src/ui/lucy.tsx`: Lucy's bubble, showing her look or the drawn bubble, her mouth while she speaks, the voice ripple, and her face for small places.
- `src/ui/speech.ts`: turns a line of text into timed mouth shapes. It reads words, not a voice.
- `src/her/`: the likeness slot: `none.ts` is the committed default (no look) and `types.ts` is the shape of a look.
- `src/theme/tokens.ts`: colours, the four time-of-day moods, type and radii.
- `src/fractal/`: the Mandelbulb shader and its `expo-gl` view. The flat drawing stands in when a phone cannot run it.
- `src/data/ecosystem.ts` and `src/components/`: the subject atlas, its region silhouettes and its relationship map.
- `scripts/`: the atlas check and the look helper (`npm run her`).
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

Open the iPhone camera and scan the QR code; it opens the app in Expo Go. No Expo account is needed, and the phone and the computer must be on the same Wi-Fi (or run `npx expo start --tunnel`). The app is on Expo SDK 58, the SDK the App Store's Expo Go opens; if Expo Go says the project is incompatible, update Expo Go. Press `w` to open the same app in a browser at phone size. Run the source checks:

```bash
npm run typecheck
npm run check:ecosystem
npx expo-doctor
```

The app has not been verified on a physical device by this repository update. It was checked in a browser through Expo's web build at iPhone size. Run it in Expo Go and test the interaction, the fractal's frame rate and the layout on the target iPhone.

## Next engineering stages

1. Test on a physical iPhone: the fractal's frame rate, the clip, haptics, and every screen at small and large sizes.
2. Let the fractal pick its own resolution from measured frame time, so older phones stay smooth.
3. Replace the Mother gate's tap with on-device authentication, after its own design and review.
4. Add automated tests for the house boundary's actions, the atlas traversal and search.
5. Design any future service integration separately, with explicit permissions and a security boundary.
