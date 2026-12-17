# Soulsoothe: public demo
 
Midnight Bells · Santa and two elves dance under the moon.  Press Play Jingle Bells for a 32-second music box. Follow the highlighted bells or improvise with keys 1–5. Escape stops playback. The song is synthesised locally. Choose Classic demo for the original track.


Soulsoothe turns music into gentle touch at the feet, wrist and head.
This repository holds the public visual demo, a static site with no build step.

Live demo: https://haptics-public.vercel.app
Website and beta waitlist: https://haptics-beta-waitlist.vercel.app
Contact: soulsoothebeta@proton.me

## What the demo shows

- **Start demo** plays a soft generated track, so the visuals run without any file or account.
- **Soles, Wristband, Headband, All three**: each wearable lights up in its own palette
  (Sunset, Lagoon, Blossom). Points glow and send out concentric ripples as the
  deep, middle and bright parts of the music change.
- **Music** follows the track closely. **Calm** softens and slows the response.
- **Play your own track** uses a local audio file. Audio stays in the browser.

Positions are illustrative. No device is connected and nothing is recorded.
This is a wellness concept demo, not a medical device.

## Landing page and waitlist

`landing/` is the Soulsoothe website with the beta waitlist form. Deploy it as a second
Vercel project with Root Directory `landing`. Setup steps are in `landing/README.md`.

## Run locally

```sh
npm start            # http://localhost:4173
npm run verify       # unit tests and the public boundary check
```

## Deploy on Vercel

Import this repository in Vercel with the framework preset **Other**, no build command
and the project root as the output directory. Set the project name to
`haptics-public` to get https://haptics-public.vercel.app.

## Contributing

`npm run check` must pass before anything is merged. It blocks wording that belongs
in private work. If it flags a word, rephrase rather than edit the check.

© 2026 Soulsoothe. All rights reserved. See LICENSE.

