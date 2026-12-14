# HIDE

Browser illusion tool: hides a shape, words or the user's own picture or video in moving noise ("noise") or in an animated magic eye stereogram, and records MP4 reels. Live at hide.jas.black. Part of the JAS.BLACK tools family (same design kit as Fault, Snap, Code Painter).

## Tech stack

- **No framework, no build step, no package.json.** Plain HTML, CSS and vanilla JS, served as static files.
- Canvas 2D rendering. Takes render frame by frame and encode with **WebCodecs** into MP4 via **mp4-muxer 5.2.2** (vendored in `js/vendor/`, MIT). Without WebCodecs it falls back to MediaRecorder (WebM, live).
- Interface fonts are bundled (`fonts/`: Archivo 800, IBM Plex Mono 400/500/600, OFL). Only the reel title fonts load from Google Fonts.
- Hosted on GitHub Pages from `main` / root. `CNAME` = hide.jas.black, `.nojekyll` so files are served as-is.

## Files

```
index.html               page: top bar, stage, settings panels, guide dialog (#guide)
css/hide.css             family look + HIDE layout (desktop 3 columns, <1180px 2 columns, phones <=600px tabs)
css/fonts.css, fonts/    bundled fonts with their OFL licences
js/engine.js             renderer: motion-only noise, stereograms, carriers, text, reel frame, HD (1080x1920)
js/figures.js            built-in figures: shapes, topical, rebus, movers (mv_*) and pause games
js/figures3d.js          3D figures (a3_*): lazy-loads js/vendor/three-hide.js and models/<id>.glb, puts whole particles on the skin and the ground (CPU)
js/tiles.js              look-tile preview sprite (one big embedded image, ~1.2 MB)
js/ui.js                 controls, looks, recording/saving, keys, theme, guide, phone layout (placeMode)
js/family-eye.js         family eye key + menu (SLUG = 'hide'); defines window.jbAfterExport
js/right-click-reset.js  family: right-click a setting resets it
js/vendor/mp4-muxer.js   vendored muxer + LICENSE
js/vendor/three-hide.js  three.js r170 + GLTFLoader as one IIFE (window.HIDE3D), MIT; entry in three-hide-entry.js.txt
models/                  3D figure GLBs (stripped) + CREDITS.txt; CC BY credits also in README
og.png, favicons, icon-192/512.png, site.webmanifest, tool-icon-hide.png   link card and icons (stereo ghost mark)
```

Script order matters (index.html bottom): engine, figures, figures3d, tiles, ui, family-eye, right-click-reset.

3D figures: `three-hide.js` is loaded by URL with its own `?v=` inside `js/figures3d.js` (LIB); update it by hand if the bundle changes. Rebuild with esbuild from the entry file (named imports only, so it stays small). `E.ready()` resolves once the picked 3D model has loaded; a take awaits it. In noise mode the body is skinned on the CPU each frame, its cover and nearest depth go on a 3 px grid, and skin dots are kept by screen area over rest area so the body matches the ground's particle density (pause-proof at any turn). Ground dots are the engine's own first layer (`E.x0`, `E.order`). WebGL only draws the depth for "show the source" and magic eye. `E._3d.stats` = { body, ground, skin, want } for tests.

CSS and JS links in index.html carry `?v=<first 8 of the file's md5>` so a new page never runs with cached old files (Pages caches for 10 minutes). After changing a CSS or JS file, re-stamp:

```
python3 -c "import hashlib,re;s=open('index.html').read();s=re.sub(r'(href|src)=\"((?:css|js)/[a-z0-9-]+\.(?:css|js))(?:\?v=[0-9a-f]+)?\"',lambda m:m.group(1)+'=\"'+m.group(2)+'?v='+hashlib.md5(open(m.group(2),'rb').read()).hexdigest()[:8]+'\"',s);open('index.html','w').write(s)"
```

## Things to know

- `window.HIDE_MUXER_URL` (set in index.html) points the muxer at the bundled copy; ui.js falls back to jsDelivr if it is unset.
- Theme is kept in `localStorage` under `hide.v1.ui` ('light' / 'dark'); wrapped in try/catch.
- Keys: space freezes (so does a tap or click on the picture, or the pause key in the top bar), O open, R record, M mode, G guide. There are no open or hold keys; files come in through source > your file or a drop on the stage. The family eye isolates its own keys while focused.
- Movers draw a red "pause game" outline unless `outline: false` (and `flash: false` for the pause tiles). Turn both off when the hidden shape must stay secret.
- Test hook: `window.__ghost` = { E (engine: E.p params, E.set(patch)), ui, applyLook(id), setFigure(id), loadArt(file), loadFont, sync(), setPlaying(bool), getTake() }. Uploading via `#file` sets `E.p.source = 'image'`.
- The eye menu sign-up posts to jas.black/subscribe.php, which only answers `https://*.jas.black` origins.

## Conventions

- British spelling, no em dashes in visible copy, plain short sentences.
- Family design kit rules: console look (keys with a ledge, LEDs, trays, faders), dark by default. IBM Plex Mono for all chrome, Archivo 800 for the title only; Inter only inside the canvas reel titles.
- Phones: title 13px Archivo 800 with .2em letter-spacing; the guide key reads "guide", never "?".
- Nothing is uploaded: everything stays in the browser. Keep it that way.
- Check after changes: no console errors, no sideways scroll at 1280x720, 1000x760, 390x664 (iPhone 14) and 844x390 landscape; a take records and saves.

## Licence

MIT with the Commons Clause (LICENSE). Vendored fonts and mp4-muxer keep their own licences.
