# Aslockton & Orston FC U11

Match-day and training board for The Cranmers under-11s (Nottinghamshire Youth Football League, 7v7). The shape is **3-2-1**. The idea is simple: stay close, be safe in our own third, then play forward to the striker.

Open `index.html` through a local server after a build (`node build.mjs`, then `python3 -m http.server` in this folder). The site is a static PWA. It is meant to be added to an iPad home screen and used at the side of the pitch with no signal.

## Pages

- Home — the 3-2-1 pitch. Tap a player. Switch between having the ball and not having it.
- Jobs — goalkeeper, left / centre / right defender, Shield (deeper midfielder), Link (closer to the striker), striker.
- Set pieces — corner kick-ins and touchline kick-ins, attacking and defending.
- Goal kicks & keeper distribution — goal kick on the floor, what to do when they sprint, a quick roll, and a throw to the Shield.
- 5 golden rules.
- One-page printable sheet.

There is no offside and no heading. Corners and touchline restarts are kick-ins. On a goal kick the other team retreats into their own half until the ball is played.

## Coach voice

Scripts live in [`content/narration.json`](content/narration.json). Each animation has an `id`, a `title`, and ordered `steps`. A step has `n` (starting at 1), `keyframe` (the picture), `phase`, and `say` (the line to record).

Put the recordings here:

- `audio/<id>-<n>.mp3` — one file per step. The picture moves on when that clip ends.
- `audio/<id>.mp3` — optional single take of the whole animation, same words in order.

The full list is generated in [`audio/EXPECTED.txt`](audio/EXPECTED.txt). The lines, in order, are in [`audio/SCRIPTS.txt`](audio/SCRIPTS.txt). British English, like a coach talking to 9- and 10-year-olds. If a file is missing, that animation stays on captions. There is a Speak lines button which uses the device voice.

`audio/_range-probe.mp3` is a short silent file so offline playback can be checked. It is not a coaching clip.

After adding MP3s, run `node build.mjs` (the Pages workflow does this on every deploy) so the new files are saved for offline use.

## Offline on an iPad

1. Join Wi-Fi or a hotspot and open the site.
2. Wait until the header says **Available offline**.
3. Share → **Add to Home Screen**. The name is AOFC U11 Tactics.
4. Open it from the home screen next time. Pages, pictures, and any voice files already saved on the iPad play with no signal.

The service worker is built by `node build.mjs`. It precaches every page, script, style, image, font, and `audio/*.mp3`, and it answers range requests so iOS Safari can play audio from the cache.

## Go live

The site is published with GitHub Actions from `main` (see `.github/workflows/pages.yml`).

In the repo: **Settings → Pages → Build and deployment → Source: GitHub Actions**.

The custom domain is `aofc-tactics.co.uk` (`CNAME`). At the domain registrar, point the apex at GitHub Pages:

- `A` `@` `185.199.108.153`
- `A` `@` `185.199.109.153`
- `A` `@` `185.199.110.153`
- `A` `@` `185.199.111.153`
- `CNAME` `www` `dhall1505.github.io`

Until those records exist, the github.io address may redirect to the custom domain and not load. After DNS is in place, GitHub will issue HTTPS. The app scope is the domain root (`https://aofc-tactics.co.uk/`), which is what the iPad home-screen icon needs.
