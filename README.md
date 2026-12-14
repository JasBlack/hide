# HIDE

Pictures you can only see in motion, or only in depth.

**Use it free at [hide.jas.black](https://hide.jas.black)**

HIDE is a free browser tool from [jas.black](https://jas.black) for making illusion reels. It hides a shape, your words or your own picture in a field of pattern, two ways:

- **Noise:** the picture exists only while the noise moves. Pause it or screenshot it and every frame is plain noise.
- **Magic eye:** an animated stereogram. Relax your eyes until the two dots become three and the picture lifts off the pattern.

**3D figures:** eighteen animals and a runner (horse, wolf, husky, tiger, T. rex, shark, dolphin, seagull and more) gallop, swim or fly with the noise fixed to their bodies, so every leg carries its own patch of noise and the figure looks solid. Pick an action (most of them can also walk, jump, attack, eat or stand still), speed and size, and let it run with the ground sliding past, on the spot, or across the frame. In magic eye mode they give their real depth.

Drop in your own picture or video and size it, turn it or drag it into place. A file with a plain or see-through background (an icon, a logo, a product shot) is cut out automatically, so only the object is hidden.

Takes render frame by frame and save as MP4 (or WebM), ready for Instagram at 720 × 1280, or 1080 × 1920 with HD on. Everything runs in the browser and nothing is uploaded.

Made by Jas Black. If you post something made with it, tag [@jas___black](https://instagram.com/jas___black).

## See it in action

Three reels made with HIDE. Each one hides something you can only see while it moves, then shows how you make your own: upload a photo or video, type some words, or pick a preset. Click a preview for the MP4.

| Pause it | Magic eye | Secret message |
|:---:|:---:|:---:|
| [<img src="docs/reels/hide-pause-it.webp" width="240" alt="A shark hidden in moving noise disappears when the video is paused">](docs/reels/hide-pause-it.mp4) | [<img src="docs/reels/hide-magic-eye.webp" width="240" alt="An animated magic eye with a hidden ghost">](docs/reels/hide-magic-eye.mp4) | [<img src="docs/reels/hide-secret-message.webp" width="240" alt="Three words hidden in moving noise, readable only in motion">](docs/reels/hide-secret-message.mp4) |
| A shark circles in the noise. Pause it and it's gone. | Relax your eyes until the two dots become three. | Screenshot it and you get nothing. |

The hidden shapes need motion, so a still frame of these previews shows only noise. That is the point.

## Run it

No build step and no install: plain HTML, CSS and JavaScript.

- Serve the folder, for example `python3 -m http.server`, and open http://localhost:8000, or
- open `index.html` straight from disk in Chrome or Edge.

The interface fonts and the MP4 library are bundled, so the tool keeps working offline. Only the title fonts used inside the reels come from Google Fonts.

## Put it online

The page is set up for **hide.jas.black**:

- `og:image` in `index.html` points at `https://hide.jas.black/og.png`.
- The sign-up in the eye menu posts to `jas.black/subscribe.php`, which answers any `https://*.jas.black` origin. On another domain, add that domain to `subscribe.php` first, or the sign-up only shows its error note.

GitHub Pages serves the repository as it is (no build step):

1. Settings › Pages › Source: "Deploy from a branch", branch `main`, folder `/ (root)`.
2. The `CNAME` file already holds `hide.jas.black`. At your DNS host, add a CNAME record for `hide` pointing at `jasblack.github.io`.
3. Once the certificate is issued, tick "Enforce HTTPS".

`.nojekyll` tells Pages to serve the files untouched.

## The family pieces

HIDE follows the JAS.BLACK tools design kit:

- **Look:** the console look from `css/tokens.css` and `css/tool-ui.css` (case, keys with a ledge, LEDs, segmented trays, faders, pill switches, the dot-grid tile), all in `css/hide.css`. Dark by default; the half-circle key switches to light and the choice is kept.
- **Top bar:** OPEN, HOLD and RECORD on the left, the title centred, then guide, full screen, light/dark and the eye last.
- **The eye:** `js/family-eye.js` with `SLUG = 'hide'`. Its menu has Stay in the loop (sign-up: jas.black first, then Kit from the browser), Tip on Ko-fi and jas.black. After the 2nd saved take, and every 5th after that, it shows the "tag @jas___black" note.
- **Right-click a setting resets it** (`js/right-click-reset.js`).
- **Key-hint bar** under the stage: space hold, O open, R record, M mode, G guide.
- **Guide card:** the guide key opens it on the page.
- **Phones:** the iOS no-zoom script, flat keys with a drop shadow, the title row and action keys pinned with the picture, and one settings tab at a time.

## Files

| Path | What it holds |
|---|---|
| `index.html` | The page: top bar, stage, settings panels, guide card |
| `css/hide.css` | The family look plus HIDE's layout for desktop, tablet and phone |
| `css/fonts.css`, `fonts/` | Archivo 800 and IBM Plex Mono 400/500/600, with their OFL licences |
| `js/engine.js` | The renderer: motion-only noise, stereograms, carriers, text and the reel frame |
| `js/figures.js` | The built-in figures, including the topical shapes, movers and pause games |
| `js/figures3d.js` | The 3D figures: loads the model, poses it and lays the look's particles on its skin and on the ground |
| `js/vendor/three-hide.js` | [three.js](https://threejs.org) r170 with its GLTF loader, bundled (MIT, licence alongside). Loads only when a 3D figure is picked |
| `models/` | The 3D figures as small GLB files (textures and unused animations removed), with `CREDITS.txt` |
| `js/tiles.js` | Preview pictures for the look tiles, as one embedded sprite |
| `js/ui.js` | Controls, recording, saving, keys, theme and guide |
| `js/family-eye.js` | The family eye key and menu |
| `js/right-click-reset.js` | The family right-click reset |
| `js/vendor/mp4-muxer.js` | [mp4-muxer](https://github.com/Vanilagy/mp4-muxer) 5.2.2 (MIT, licence alongside) |
| `favicon.svg`, `favicon.ico`, `favicon-32.png`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png` | HIDE's icon: two ghosts, purple and green, that overlap into a white one, the way a magic eye fuses two pictures into three |
| `site.webmanifest` | App name and icons for installing the page |
| `og.png` | The link-preview card (1200 × 630, family layout) |
| `LICENSE` | MIT with the Commons Clause, for HIDE's own code |
| `CNAME`, `.nojekyll` | GitHub Pages: the custom domain, and serve the files as they are |
| `CLAUDE.md` | Notes for working on the code |
| `docs/reels/` | The three example reels: animated WebP previews for this page and 720 × 1280 MP4s |
| `tool-icon-hide.png` | HIDE's 96 × 96 tool icon, for the design kit's `logos/tool-icons/` and the tools page |

## How it works in short

Motion only: the hidden shape and the background are filled with the same kind of noise, but the noise inside the shape moves a different way. Any single frame is uniform, so the shape exists only in the difference between frames.

3D figures: the ground is the look's own particles. More of the same particles are scattered evenly over the animal's skin and stay fixed to it, so as the legs move their noise moves with them. In each frame the body keeps just as many particles on screen as the ground has (a patch of skin seen edge on keeps few, one seen face on keeps many), ground particles behind the body are left out, and every particle is drawn whole. A paused frame is one even field at any angle: no outline, seam or stretched particle. WebGL is only needed for "show the source" and magic eye.

Magic eye: each row repeats a pattern, and the repeat distance shifts where the hidden shape is nearer. Your two eyes fuse neighbouring repeats and read the shift as depth.

## Browser support

Tested in Chrome, which encodes MP4 frame by frame with WebCodecs (Edge uses the same engine). In a browser without WebCodecs it records live for the take length instead, so keep the tab in front. Phone layouts were checked in emulated iPhone 14 and Android sizes, not on real devices.

## Licence

MIT with the Commons Clause, see [LICENSE](LICENSE). You may use, copy, change and share HIDE, including for paid or commercial work made with it. You may not sell the tool itself, or a product or service built substantially on it, without written permission.

The bundled fonts (SIL Open Font License), mp4-muxer (MIT) and three.js (MIT) keep their own licences, in `fonts/` and `js/vendor/`.

### 3D model credits

Horse, deer, stag, wolf, husky, Shiba Inu, fox, T. rex, raptor, duck-billed dinosaur, shark, dolphin, fish and runner are by [Quaternius](https://quaternius.com) (CC0). The others are used under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) and were changed for HIDE (textures and unused animations removed):

- Tiger: "[Running Tiger](https://sketchfab.com/3d-models/running-tiger-fc2c7fd74dd04e39935803b884c77258)" by [Amil (francescolima74)](https://sketchfab.com/francescolima74)
- Panther: "[Panther - red - animated](https://sketchfab.com/3d-models/panther-red-animated-5d7aec71bf1e4036a455824d57371585)" by [nolanfa](https://sketchfab.com/nolanfa)
- Leopard: "[Leopard Animation Run](https://sketchfab.com/3d-models/leopard-animation-run-5a36868106f843d4a24d87334f1550fe)" by [GremorySaiyan](https://sketchfab.com/GremorySaiyan)
- Rabbit: "[Rabbit Rigged](https://sketchfab.com/3d-models/rabbit-rigged-e7213589744d436b9d96e2dbb31198a5)" by [FourthGreen](https://sketchfab.com/FourthGreen)
- Seagull: "[Low-Poly Seagull Animated](https://sketchfab.com/3d-models/low-poly-seagull-animated-bff3cd3d48e249e8b5afa7416c6c39f8)" by [Jamie McFarlane](https://sketchfab.com/jamiemcfarlane)

Full list with sources: `models/CREDITS.txt`.
