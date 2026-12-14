(function () {
  'use strict';
  const $ = function (id) { return document.getElementById(id); };
  const app = $('app'), canvas = $('screen'), E = new window.MotionOnly(canvas);

  const PALETTES = {
    fault: ['#39ff88', '#8b6cff', '#e4e4e1', '#7fd7e9'],
    sprinkles: ['#e6282b', '#1e6ee6', '#f5be1e', '#3caaeb'],
    phosphor: ['#ff2f2f', '#2dff55', '#3d63ff'],
    snow: ['#ffffff', '#c8ccd2', '#8d9199'],
    ember: ['#ff8a2a', '#ff5a3c', '#fba0dc', '#d8f76b'],
    jas: ['#922cff', '#c855f5', '#3dfea0', '#f1edff'],
    acid: ['#f5ff3d', '#ff3df2', '#3dfff5', '#ffffff'],
    blood: ['#ff2a2a', '#b3001b', '#f4ede4'],
    signal: ['#ff2f2f', '#ffffff', '#f2f2f2'],
    wood: ['#7a3b10', '#c8742a', '#f1c27d', '#fbe6b8'],
    lava: ['#ff2400', '#ff9a00', '#9aa6ee', '#eef2e6'],
    bluetube: ['#1fc4ff', '#2f6bff', '#03040c', '#c9f6ff'],
    voidworm: ['#922cff', '#c855f5', '#0b0616', '#3dfea0'],
    slick: ['#ff5ad6', '#ffe45a', '#5dff8f', '#4fd0ff', '#b06bff'],
    gummy: ['#eef4d2', '#cfe9c6', '#ff9be0', '#15101c'],
    gold: ['#e2a82e', '#fff6cf', '#9a6a1c', '#fffaf0'],
    enamel: ['#ff8a1e', '#ffe23a', '#ff5fa8', '#2a4dff', '#bfe8ff']/*pal_x*/,
    x_zebra_neon: ["#f4f1e6", "#0a0a0a", "#ff3fa4"],
    x_zebra_cobalt: ["#fff3d6", "#0a1fb0", "#ff7a00", "#ffd21e"],
    x_cosmos_candy: ["#ff8a1e", "#ffe23a", "#ff5fa8", "#2a4dff", "#3dfea0"],
    x_cosmos_mint: ["#3dfec0", "#ff2fd0", "#f6f2ff", "#8a35e8", "#ffe23a"],
    x_chrome_silver: ["#0b1030", "#7f8aa6", "#ffffff", "#3d7bff"],
    x_chrome_gold: ["#1a0b00", "#d9921e", "#fff3c0", "#1e4dff"],
    x_bubbles_grape: ["#8a35e8", "#2a0a5e", "#ff8a1e", "#ffffff"],
    x_bubbles_cobalt: ["#1e5bff", "#061a66", "#ff8a1e", "#ffffff"],
    x_maze_neon: ["#ff2fa0", "#19e0ff", "#b6ff2e", "#ff8a1e", "#ffe83a"],
    x_maze_cobalt: ["#1437e0", "#ff7a00", "#ffe83a", "#f4f1e6", "#ff2fa0"],
    x_pearls_cream: ["#f3e6c4", "#b98f5a", "#fff4e0", "#ff5fa8"],
    x_pearls_rose: ["#ff8fc8", "#c21a4a", "#ffe6f2", "#ffe23a"],
    x_pearls_silver: ["#d9dde6", "#6f7686", "#ffffff", "#3dfea0"],
    x_holes_hot: ["#ff1fa0", "#ff2a1a", "#ff9a10", "#1a0012"],
    x_holes_cobalt: ["#2a4dff", "#1e9bff", "#3dfec0", "#060318", "#ffb04a"],
    x_collage_neon: ["#ff2fa0", "#19e0ff", "#b6ff2e", "#ff8a1e", "#ffe83a"],
    x_collage_grape: ["#8a35e8", "#b6ff2e", "#ff2fa0", "#ffe83a", "#3dfec0"],
    cobaltlava: ["#ff7a1a", "#ffc23d", "#1b2fd6", "#fff3d6"],
    pinkmelt: ["#ff4fd0", "#ffa6ea", "#c8141e", "#fff0fa"],
    mintjelly: ["#3dfea0", "#c8ffe6", "#b0128f", "#ffffff"],
    goldworm: ["#e2a82e", "#fff6cf", "#1a1033", "#ffffff"],
    limeworm: ["#b6ff2e", "#f4ffc2", "#5a16c8", "#ffffff"],
    acidslick: ["#d8ff3a", "#ff4fd0", "#3dfea0", "#fff36b", "#35e0ff"],
    iceslick: ["#4fd0ff", "#b06bff", "#f1edff", "#3d63ff", "#3dfec0"],
    lilacgummy: ["#d9d2ff", "#a99cf0", "#ff7a1a", "#1a1033"],
    peachgummy: ["#ffe1c4", "#ffc49a", "#2a4dff", "#1a0b2e"],
    neonenamel: ["#ff3fa4", "#35e0ff", "#b6ff3a", "#ffffff", "#ff8a1e"],
    candyenamel: ["#ff5fa8", "#3dfea0", "#8a35e8", "#ffe23a", "#ffffff"],
    x_chrome_rose: ["#2a0618", "#c2578a", "#fff0f6", "#ff3fa4"],
    x_chrome_mint: ["#04201c", "#4fae98", "#f2fffb", "#8a35e8"],
    x_bubbles_cherry: ["#e6282b", "#5e0a14", "#ffe23a", "#ffffff"],
    x_bubbles_mint: ["#22c9a0", "#06382e", "#ff5fa8", "#ffffff"],
    x_maze_grape: ["#8a35e8", "#b6ff2e", "#ff2fa0", "#ffe83a", "#3dfec0"],
    x_holes_lime: ["#b6ff2e", "#3dfea0", "#19e0ff", "#0a1420", "#ff2fa0"],
    voidworm_m: ["#922cff", "#c855f5", "#3dfea0", "#f1edff"],
    lava_m: ["#ff2400", "#ff9a00", "#9aa6ee", "#eef2e6"],
    m_question: ["#ffe23a", "#ff3fa4", "#35e0ff", "#ffffff"],
    m_hearts: ["#ff3fa4", "#ff8fc8", "#e6282b", "#fff0fa"],
    m_stars: ["#ffe23a", "#fff6cf", "#ff8a1e", "#8b6cff"],
    m_tris: ["#ff2fa0", "#19e0ff", "#b6ff2e", "#ff8a1e", "#ffe83a"],
    m_boxes: ["#8a35e8", "#b6ff2e", "#ff2fa0", "#3dfec0"],
    m_kisses: ["#2a4dff", "#ff7a1a", "#ffd21e", "#fff3d6"],
    m_zigzag: ["#3dfea0", "#19e0ff", "#f1edff", "#922cff"],
    m_moons: ["#c9d2dc", "#ffffff", "#7fa8ff", "#ffd23a"],
    m_bolts: ["#ffe83a", "#ffffff", "#35e0ff"],
    m_cash: ["#39ff88", "#ffe23a", "#ffffff"],
    m_swear: ["#ff8a2a", "#ff5a3c", "#fba0dc", "#d8f76b"],
    m_smileys: ["#ffe23a", "#ff8fc8", "#3dfea0", "#35e0ff"],
    m_daisies: ["#ff5fa8", "#ffffff", "#ffe23a", "#b06bff"],
    m_pills: ["#eef4d2", "#cfe9c6", "#ff9be0", "#a99cf0"],
    a_milk: ["#f2f1ec", "#8f9099", "#060607", "#ffffff"],
    a_curl: ["#eef3f7", "#7c8798", "#05060a", "#ffffff"],
    a_goggle: ["#f0efe9", "#9792a6", "#0e0a1a", "#ffffff"],
    a_horn: ["#f6efe0", "#a39279", "#090706", "#ffffff"],
    a_bones: ["#eef3c8", "#b3c794", "#8c5fb8", "#4a2f66"],
    a_cutter: ["#f7f0cc", "#cfc68e", "#b84f92", "#6d2456"],
    a_wax: ["#f3ebda", "#b5a48a", "#2b1431", "#6a3a70"],
    a_sea: ["#7fe0d0", "#c4f2e4", "#4aa8c8", "#0a1622", "#eafff8"],
    a_noodle: ["#e6f0cf", "#9fb78a", "#140f1d", "#7a5aa0"],
    a_knuckle: ["#dcd5ff", "#8f83d8", "#100b22", "#ffffff"]/*end pal_x*/
  };
  const BASE = { mode: 'motion', carrier: 'sticks', motion: 'drift', speed: 9, angle: 180, life: 0, size: 1, density: 1, decoyText: '', glyphs: 'JAS',
    pattern: 'contour', repeat: 104, relief: 0.16, pdrift: 0, guides: true, fresh: true, puff: 0.5, wordtime: 0 };
  const LOOKS = [
    { id: "ghost", name: "ghost signal", note: "sticks in FAULT colours", palette: "fault", patch: {} },
    { id: "sprinkles", name: "sprinkles", note: "the original trick", palette: "sprinkles", patch: {} },
    { id: "plus", name: "plus field", note: "a wall of crosses", palette: "signal", patch: {"carrier": "plus", "speed": 7} },
    { id: "chainmail", name: "chainmail", note: "linked rings", palette: "fault", patch: {"carrier": "rings", "speed": 7} },
    { id: "shards", name: "shards", note: "cut-paper confetti", palette: "acid", patch: {"carrier": "shards", "speed": 8} },
    { id: "barcode", name: "barcode", note: "upright bars, slow drift", palette: "snow", patch: {"carrier": "bars", "speed": 5} },
    { id: "worms", name: "worms", note: "curled strokes", palette: "ember", patch: {"carrier": "worms", "speed": 7} },
    { id: "eyes", name: "thousand eyes", note: "the noise looks back", palette: "jas", patch: {"carrier": "eyes", "speed": 7} },
    { id: "petri", name: "petri", note: "fat dots", palette: "acid", patch: {"carrier": "dots", "size": 1.7, "speed": 8} },
    { id: "candydots", name: "candy dots", note: "fat dots in enamel colours", palette: "enamel", patch: {"carrier": "dots", "size": 1.5, "speed": 8} },
    { id: "violet", name: "violet sticks", note: "sticks in void-worm colours", palette: "voidworm_m", patch: {"speed": 8} },
    { id: "lavagrain", name: "lava grain", note: "red and orange grain", palette: "lava_m", patch: {"carrier": "grain", "speed": 8} },
    { id: "question", name: "question marks", note: "a storm of ?", palette: "m_question", patch: {"carrier": "glyphs", "glyphs": "?", "size": 1.9, "density": 1.35, "speed": 8} },
    { id: "hearts", name: "hearts", note: "pink and red hearts", palette: "m_hearts", patch: {"carrier": "hearts", "size": 1.25, "speed": 8} },
    { id: "stars", name: "stars", note: "gold stars", palette: "m_stars", patch: {"carrier": "stars", "size": 1.15, "speed": 8} },
    { id: "moons", name: "moons", note: "silver crescents", palette: "m_moons", patch: {"carrier": "moons", "size": 1.15, "speed": 8} },
    { id: "bolts", name: "bolts", note: "little lightning bolts", palette: "m_bolts", patch: {"carrier": "bolts", "size": 1.3, "speed": 8} },
    { id: "triangles", name: "triangles", note: "neon outlines", palette: "m_tris", patch: {"carrier": "tris", "size": 1.1, "speed": 8} },
    { id: "boxes", name: "boxes", note: "grape and lime squares", palette: "m_boxes", patch: {"carrier": "boxes", "size": 1.1, "speed": 8} },
    { id: "kisses", name: "kisses", note: "cobalt and orange crosses", palette: "m_kisses", patch: {"carrier": "kisses", "size": 1.15, "speed": 8} },
    { id: "zigzag", name: "zigzag", note: "mint and violet squiggles", palette: "m_zigzag", patch: {"carrier": "zigzag", "size": 1.1, "speed": 8} },
    { id: "static", name: "tv static", note: "classic white snow", palette: "snow", patch: {"carrier": "grain", "size": 0.85, "density": 1.1, "speed": 8} },
    { id: "xo", name: "noughts and crosses", note: "X and O in sprinkle colours", palette: "sprinkles", patch: {"carrier": "glyphs", "glyphs": "XO", "size": 1.6, "speed": 8} },
    { id: "cash", name: "cash rain", note: "dollar signs", palette: "m_cash", patch: {"carrier": "glyphs", "glyphs": "$", "size": 1.7, "speed": 8} },
    { id: "swear", name: "cartoon swearing", note: "#@!%&", palette: "m_swear", patch: {"carrier": "glyphs", "glyphs": "#@!%&", "size": 1.6, "speed": 8} },
    { id: "smileys", name: "smileys", note: "tiny faces", palette: "m_smileys", patch: {"carrier": "smileys", "size": 1.2, "speed": 8} },
    { id: "daisies", name: "daisies", note: "little flowers", palette: "m_daisies", patch: {"carrier": "flowers", "size": 1.2, "speed": 8} },
    { id: "pills", name: "pills", note: "pastel capsules", palette: "m_pills", patch: {"carrier": "pills", "size": 1.1, "speed": 8} },
    { id: "lava", name: "puffy lava", note: "embossed worms, red on periwinkle", palette: "lava", patch: { mode: 'stereo', pattern: "relief" } },
    { id: "cobaltlava", name: "cobalt lava", note: "orange worms on cobalt", palette: "cobaltlava", patch: { mode: 'stereo', pattern: "relief" } },
    { id: "pinkmelt", name: "pink melt", note: "pink worms on red", palette: "pinkmelt", patch: { mode: 'stereo', pattern: "relief" } },
    { id: "mintjelly", name: "mint jelly", note: "mint worms on magenta", palette: "mintjelly", patch: { mode: 'stereo', pattern: "relief" } },
    { id: "bluetube", name: "blue tube", note: "phosphor worms with grain", palette: "bluetube", patch: { mode: 'stereo', pattern: "relief" } },
    { id: "voidworm", name: "void worms", note: "violet ridges, mint shine", palette: "voidworm", patch: { mode: 'stereo', pattern: "relief" } },
    { id: "goldworm", name: "gold worms", note: "gold ridges on ink", palette: "goldworm", patch: { mode: 'stereo', pattern: "relief" } },
    { id: "slick", name: "oil slick", note: "iridescent ridges on black", palette: "slick", patch: { mode: 'stereo', pattern: "slick" } },
    { id: "acidslick", name: "acid slick", note: "lime and pink ridges", palette: "acidslick", patch: { mode: 'stereo', pattern: "slick" } },
    { id: "gummy", name: "gummy", note: "pale blobs with eye holes", palette: "gummy", patch: { mode: 'stereo', pattern: "gummy" } },
    { id: "lilacgummy", name: "lilac gummy", note: "lilac blobs on orange", palette: "lilacgummy", patch: { mode: 'stereo', pattern: "gummy" } },
    { id: "peachgummy", name: "peach gummy", note: "peach blobs on cobalt", palette: "peachgummy", patch: { mode: 'stereo', pattern: "gummy" } },
    { id: "chrome-silver", name: "liquid chrome", note: "poured silver", palette: "x_chrome_silver", patch: { mode: 'stereo', pattern: "chrome" } },
    { id: "chrome-gold", name: "poured gold", note: "poured gold", palette: "x_chrome_gold", patch: { mode: 'stereo', pattern: "chrome" } },
    { id: "chrome-rose", name: "rose chrome", note: "poured pink metal", palette: "x_chrome_rose", patch: { mode: 'stereo', pattern: "chrome" } },
    { id: "chrome-mint", name: "mint chrome", note: "poured mint metal", palette: "x_chrome_mint", patch: { mode: 'stereo', pattern: "chrome" } },
    { id: "bubbles-grape", name: "grape blisters", note: "glossy purple bubbles", palette: "x_bubbles_grape", patch: { mode: 'stereo', pattern: "bubbles" } },
    { id: "bubbles-cherry", name: "cherry blisters", note: "glossy red bubbles", palette: "x_bubbles_cherry", patch: { mode: 'stereo', pattern: "bubbles" } },
    { id: "bubbles-mint", name: "mint droplets", note: "glossy mint bubbles", palette: "x_bubbles_mint", patch: { mode: 'stereo', pattern: "bubbles" } },
    { id: "pearls-cream", name: "cream pearls", note: "strings of cream pearls", palette: "x_pearls_cream", patch: { mode: 'stereo', pattern: "pearls" } },
    { id: "pearls-rose", name: "rose pearls", note: "strings of pink pearls", palette: "x_pearls_rose", patch: { mode: 'stereo', pattern: "pearls" } },
    { id: "pearls-silver", name: "concrete silver", note: "silver beads", palette: "x_pearls_silver", patch: { mode: 'stereo', pattern: "pearls" } },
    { id: "holes-hot", name: "hot melt", note: "melting pink and orange", palette: "x_holes_hot", patch: { mode: 'stereo', pattern: "holes" } },
    { id: "holes-lime", name: "lime melt", note: "melting lime and cyan", palette: "x_holes_lime", patch: { mode: 'stereo', pattern: "holes" } },
    { id: "milkglass", name: "milk glass", note: "frosted blobs with an engraved line", palette: "a_milk", patch: { mode: 'stereo', pattern: "milkglass" } },
    { id: "frostcurl", name: "frost curls", note: "frosted spirals on black", palette: "a_curl", patch: { mode: 'stereo', pattern: "frostcurl" } },
    { id: "goggles", name: "goggle eyes", note: "frosted domes with ring and pupil", palette: "a_goggle", patch: { mode: 'stereo', pattern: "goggles" } },
    { id: "horns", name: "horns", note: "ivory crescents on black", palette: "a_horn", patch: { mode: 'stereo', pattern: "horns" } },
    { id: "gummybones", name: "gummy bones", note: "pale jelly bones on lilac", palette: "a_bones", patch: { mode: 'stereo', pattern: "gummybones" } },
    { id: "cutters", name: "cookie cutters", note: "rimmed cream blobs on pink", palette: "a_cutter", patch: { mode: 'stereo', pattern: "cutters" } },
    { id: "seaglass", name: "sea glass", note: "frosted pebbles on navy", palette: "a_sea", patch: { mode: 'stereo', pattern: "seaglass" } },
    { id: "noodles", name: "glass noodles", note: "jelly tubes on dark violet", palette: "a_noodle", patch: { mode: 'stereo', pattern: "noodles" } },
    { id: "knuckles", name: "knuckles", note: "lilac finger rows on ink", palette: "a_knuckle", patch: { mode: 'stereo', pattern: "knuckles" } }
  /*end looks*/];
  const FIG_ORDER = ['jaseye', 'eye', 'goat', 'elephant', 'giraffe', 'parade', 'dancer', 'dancers', 'conga', 'skull', 'finger', 'ghost', 'shocker', 'haunt', 'ufo', 'cat', 'peek', 'bounce', 'boo', 'pong', 'heart', 'bum'];
  const FIG_TONES = { eye: 3, jaseye: 3 };
  const MODE_HINT = {
    motion: 'Visible only while it plays. A paused frame or a screenshot is plain noise.',
    stereo: 'A stereogram. Look through the screen, not at it, until the two dots become three. The figure then floats in front of the pattern.'
  };
  const MOTION_HINT = {
    drift: 'Dark tones run fastest, the brightest tone stands still.',
    shear: 'Dark and bright tones pull in opposite directions.',
    compass: 'Same speed everywhere. Every tone takes its own heading.'
  };

  const ui = { look: 'ghost', palette: 'fault', dur: 10, playing: true, heldByPointer: false, busy: false, cancel: false };
  let t = 0, last = performance.now(), take = null, mediaURL = null;

  let sayTimer = 0;
  function say(text, bad) {
    const m = $('msg'); m.textContent = text; m.classList.toggle('bad', !!bad);
    // on a phone the message sits over the picture, so it shows for a moment and then leaves (it stays while a take is being made)
    app.classList.add('said'); clearTimeout(sayTimer);
    sayTimer = setTimeout(function hide() { if (ui.busy) sayTimer = setTimeout(hide, 1000); else app.classList.remove('said'); }, bad ? 6000 : 3500);
  }

  // ---- controls ----------------------------------------------------------------------------
  const FMT = {
    levels: function (v) { return v + ' tones'; },
    balance: function (v) { return (+v).toFixed(2); },
    sway: function (v) { return (+v).toFixed(2); },
    speed: function (v) { return (+v).toFixed(1) + ' px/frame'; },
    angle: function (v) { return v + '°'; },
    a3speed: function (v) { return (+v).toFixed(2) + '×'; },
    a3turn: function (v) { return +v === 0 ? 'side on' : v + '°'; },
    a3size: function (v) { return Math.round(v * 100) + '%'; },
    life: function (v) { return +v === 0 ? 'forever' : v + ' frames'; },
    size: function (v) { return (+v).toFixed(2) + '×'; },
    density: function (v) { return (+v).toFixed(2) + '×'; },
    reveal: function (v) { return Math.round(v * 100) + '%'; },
    clean: function (v) { return +v > 0 ? Math.round(v * 100) + '%' : 'raw'; },
    repeat: function (v) { return v + ' px'; },
    relief: function (v) { return Math.round(v * 100) + '%'; },
    puff: function (v) { return Math.round(v * 100) + '%'; },
    textsize: function (v) { return Math.round(v * 100) + '%'; },
    mscale: function (v) { return Math.round(v * 100) + '%'; },
    cuttol: function (v) { return Math.round(v * 100) + '%'; },
    mrot: function (v) { return Math.round(v) + '°'; },
    titlesize: function (v) { return Math.round(v * 100) + '%'; },
    wordtime: function (v) { return v > 0 ? (+v).toFixed(1) + ' s' : 'auto'; },
    pdrift: function (v) { return (+v).toFixed(1) + ' px/frame'; }
  };

  function sync() {
    const p = E.p;
    document.querySelectorAll('input[data-p]').forEach(function (el) {
      const k = el.dataset.p;
      if (el.type === 'checkbox') el.checked = !!p[k];
      else {
        el.value = p[k]; const o = $(el.id + '-o'); if (o) o.textContent = FMT[k] ? FMT[k](p[k]) : p[k];
        if (el.type === 'range') el.style.setProperty('--pct', (100 * (el.value - el.min) / ((el.max - el.min) || 1)) + '%');   // filled part of the phone slider track
      }
    });
    document.querySelectorAll('.seg[data-p]').forEach(function (seg) {
      seg.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === String(p[seg.dataset.p]))); });
    });
    const src = p.source === 'image' || p.source === 'video' ? 'file' : p.source;
    $('source').querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === src)); });
    $('dur').querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(+b.dataset.v === ui.dur)); });
    $('looks').querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === ui.look)); });
    if ($('colorshift')) { const cs = $('colorshift'), sv = ui.shift || 0; cs.value = sv; cs.style.setProperty('--pct', (100 * sv) + '%'); $('colorshift-o').textContent = sv > 0 ? Math.round(sv * 360) + '°' : 'original'; }
    $('palettes').querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === ui.palette)); });
    const stereo = p.mode === 'stereo';
    let shown = 0;
    $('looks').querySelectorAll('button').forEach(function (b) { b.hidden = (b.dataset.mode === 'stereo') !== stereo; if (!b.hidden) shown++; });
    // tiles carry no names, so the grid is nothing but pictures: pick a column count that leaves no empty cell in the last row
    $('looks').style.setProperty('--cols', [4, 3, 5, 6, 2].filter(function (c) { return shown % c === 0; })[0] || 4);
    $('p-motion').hidden = stereo; $('p-still').hidden = stereo; $('p-depth').hidden = !stereo; $('levelsrow').hidden = stereo;
    $('arthint').hidden = p.pattern !== 'art';
    $('figrow').hidden = p.source !== 'figure';
    $('cleanrow').hidden = p.source !== 'image' && p.source !== 'video';
    $('placerow').hidden = p.source !== 'image' && p.source !== 'video';
    canvas.style.touchAction = $('placerow').hidden ? '' : 'none';
    $('cuttolrow').hidden = $('cuthint').hidden = !p.cutout;
    if (document.activeElement !== $('figure')) $('figure').value = p.figure;
    $('state').textContent = ui.playing ? 'LIVE' : (stereo ? 'HELD \u00b7 a stereogram works paused too' : 'HELD \u00b7 this still holds no picture');
    $('textrow').hidden = p.source !== 'text'; $('wordtimerow').hidden = p.source !== 'text'; $('textsizerow').hidden = p.source !== 'text';
    $('font').value = p.font || 'archivo'; $('titlefont').value = p.titlefont || 'inter'; $('titlestyle').value = p.titlestyle || 'plain'; $('accent').value = p.accent || '#39ff88';
    $('outlinerow').hidden = $('flashrow').hidden = !(FIGS[p.figure] && FIGS[p.figure].overlay);
    const f3 = p.source === 'figure' && FIGS[p.figure] && FIGS[p.figure].three;
    $('fig3row').hidden = !f3;
    if (f3) {
      const acts = f3.acts, sel = $('a3act');
      if (sel.dataset.fig !== p.figure) {
        sel.textContent = ''; acts.forEach(function (a) { const o = document.createElement('option'); o.value = a; o.textContent = (window.MotionOnly.FIGURE_ACTS || {})[a] || a; sel.appendChild(o); });
        sel.dataset.fig = p.figure;
      }
      sel.value = acts.indexOf(p.a3act) >= 0 ? p.a3act : acts[0]; $('a3actrow').hidden = acts.length < 2;   // one action only: nothing to choose
      $('a3credit').textContent = f3.credit ? 'Model: ' + f3.credit + '. Simplified for HIDE.' : ''; $('a3credit').hidden = !f3.credit;
      $('a3drift').closest('label').hidden = stereo; $('a3hint').hidden = stereo;
    }
    $('glyphrow').hidden = p.carrier !== 'glyphs';
    $('motionhint').textContent = MOTION_HINT[p.motion];
    if (document.activeElement !== $('text')) $('text').value = p.text;
    if (document.activeElement !== $('title')) $('title').value = p.title || '';
    $('reelrow').hidden = $('hdrow').hidden = p.format !== 'reel';
    if (document.activeElement !== $('decoy')) $('decoy').value = p.decoyText;
    if (document.activeElement !== $('glyphs')) $('glyphs').value = p.glyphs;
    const wide = canvas.width > canvas.height;
    canvas.style.maxHeight = wide ? 'none' : '';
    app.dataset.shape = wide ? 'wide' : (canvas.width === canvas.height ? 'square' : 'tall');
    $('tab-tune').textContent = stereo ? 'depth' : 'motion';
    const lk = LOOKS.filter(function (l) { return l.id === ui.look; })[0];
    $('lookname').textContent = lk ? lk.name : ui.look;
  }

  // colour shift: one slider that turns the selected look's colours round the wheel. Every colour keeps its
  // lightness, so depth and motion still read. Greys and whites pick up a tint of their own, so a white-on-black
  // look becomes multi-coloured too. 0 gives the look's own colours back.
  function shiftPalette(pal, v) {
    if (!(v > 0)) return pal.slice();
    const k = Math.min(1, v / 0.06);
    return pal.map(function (hex, i) {
      const n = parseInt(hex.slice(1), 16), r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let l = (mx + mn) / 2, s = d ? d / (1 - Math.abs(2 * l - 1) + 1e-6) : 0, h = 0;
      if (d) h = (mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60;
      if (d < 0.1) { h = 200 + i * 67; s = Math.min(s, 1) + (0.72 - Math.min(s, 1)) * k; if (l > 0.78) l += (0.78 - l) * k; }
      h = (h + v * 360) % 360; s = Math.min(1, s);
      const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2, q = Math.floor(h / 60) % 6;
      const rgb = q === 0 ? [c, x, 0] : q === 1 ? [x, c, 0] : q === 2 ? [0, c, x] : q === 3 ? [0, x, c] : q === 4 ? [x, 0, c] : [c, 0, x];
      return '#' + rgb.map(function (u) { return ('0' + Math.round(Math.max(0, Math.min(1, u + m)) * 255).toString(16)).slice(-2); }).join('');
    });
  }
  function applyShift() { E.set({ palette: shiftPalette(PALETTES[ui.palette] || E.p.palette, ui.shift || 0) }); sync(); }

  function applyLook(id) {
    const look = LOOKS.filter(function (l) { return l.id === id; })[0]; if (!look) return;
    ui.look = id; ui.palette = look.palette; ui.shift = 0;
    const patch = Object.assign({}, BASE, look.patch, { palette: PALETTES[look.palette] });
    if (!('levels' in look.patch)) patch.levels = E.p.levels;
    E.set(patch); sync();
  }

  let TILES = window.__HIDDEN_TILES || null;
  // a look's preview: its square in the tile sprite, or its colours as a gradient until the sprite is there
  function paintTile(pic, l) {
    const k = TILES ? TILES.ids.indexOf(l.id) : -1;
    if (k >= 0) {
      const rows = Math.ceil(TILES.ids.length / TILES.cols);
      pic.style.background = '';
      pic.style.backgroundImage = 'url(' + TILES.src + ')'; pic.style.backgroundSize = (TILES.cols * 100) + '% ' + (rows * 100) + '%';
      pic.style.backgroundPosition = ((k % TILES.cols) / Math.max(1, TILES.cols - 1) * 100) + '% ' + (Math.floor(k / TILES.cols) / Math.max(1, rows - 1) * 100) + '%';
    } else pic.style.background = 'linear-gradient(135deg, ' + PALETTES[l.palette].slice(0, 3).join(', ') + ')';
  }
  LOOKS.forEach(function (l, i) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'look'; b.dataset.v = l.id;
    b.dataset.mode = l.patch.mode === 'stereo' ? 'stereo' : 'motion'; b.title = l.name + ': ' + l.note;
    const pic = document.createElement('i');
    paintTile(pic, l);
    b.setAttribute('aria-label', l.name); b.appendChild(pic);
    b.addEventListener('click', function () { applyLook(l.id); });
    $('looks').appendChild(b);
  });
  // the sprite is one big file; if it failed to load (a flaky connection, or a visit mid-deploy), fetch it once more
  if (!TILES) {
    const tag = document.createElement('script'); tag.src = 'js/tiles.js?retry=' + Date.now();
    tag.onload = function () {
      TILES = window.__HIDDEN_TILES || null; if (!TILES) return;
      document.querySelectorAll('#looks .look').forEach(function (b) {
        const l = LOOKS.filter(function (x) { return x.id === b.dataset.v; })[0]; if (l) paintTile(b.querySelector('i'), l);
      });
    };
    document.head.appendChild(tag);
  }
  // The colour fader turns any set round the colour wheel, so the grid only offers sets that differ in more than
  // hue (brightness, softness, how many colours). The looks keep their own sets in PALETTES.
  const PALETTE_GRID = ['fault', 'jas', 'sprinkles', 'phosphor', 'x_collage_neon', 'x_cosmos_candy', 'signal', 'lava', 'pinkmelt', 'peachgummy',
    'lilacgummy', 'gummy', 'x_bubbles_mint', 'x_chrome_mint', 'bluetube', 'x_zebra_cobalt', 'wood', 'a_wax', 'snow', 'a_milk'];
  PALETTE_GRID.filter(function (name) { return PALETTES[name]; }).forEach(function (name) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'swatch'; b.dataset.v = name;
    b.setAttribute('aria-label', name + ' colours'); b.title = name;
    PALETTES[name].forEach(function (c) { const i = document.createElement('i'); i.style.background = c; b.appendChild(i); });
    b.addEventListener('click', function () { ui.palette = name; applyShift(); });
    $('palettes').appendChild(b);
  });
  document.querySelectorAll('input[data-p]').forEach(function (el) {
    el.addEventListener('input', function () {
      const patch = {}; patch[el.dataset.p] = el.type === 'checkbox' ? el.checked : +el.value;
      E.set(patch); sync();
    });
  });
  document.querySelectorAll('.seg[data-p]').forEach(function (seg) {
    seg.addEventListener('click', function (ev) {
      const b = ev.target.closest('button'); if (!b) return;
      if (seg.dataset.p === 'mode') {
        if (b.dataset.v !== E.p.mode) {
          applyLook(b.dataset.v === 'stereo' ? 'lava' : 'ghost');
          say(b.dataset.v === 'stereo' ? 'Hold it close, look through it, pull back until the two dots become three.'
            : 'Tap the picture to freeze it.');
        }
        return;
      }
      if (seg.dataset.p === 'pattern' && b.dataset.v === 'art' && !E.art) { $('artfile').click(); return; }
      const patch = {}; patch[seg.dataset.p] = b.dataset.v; E.set(patch); sync();
    });
  });
  $('dur').addEventListener('click', function (ev) { const b = ev.target.closest('button'); if (b) { ui.dur = +b.dataset.v; sync(); } });
  $('source').addEventListener('click', function (ev) {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.v === 'file') { if (E.media) { E.set({ source: E.media.tagName === 'VIDEO' ? 'video' : 'image' }); sync(); } else $('file').click(); return; }
    E.set({ source: b.dataset.v }); sync();
  });
  const FIGS = window.MotionOnly.FIGURES;
  FIG_ORDER.concat(Object.keys(FIGS).filter(function (k) { return FIG_ORDER.indexOf(k) < 0; })).forEach(function (id) {
    if (!FIGS[id]) return;
    const o = document.createElement('option'); o.value = id; o.textContent = FIGS[id].label || id;
    // grouped figures (the 3D animals) sit together under their own heading
    let box = $('figure');
    if (FIGS[id].group) {
      box = Array.prototype.find.call($('figure').children, function (g) { return g.tagName === 'OPTGROUP' && g.label === FIGS[id].group; });
      if (!box) { box = document.createElement('optgroup'); box.label = FIGS[id].group; $('figure').insertBefore(box, $('figure').firstChild); }
    }
    box.appendChild(o);
  });
  function setFigure(id) {
    E.set({ source: 'figure', figure: id, levels: FIG_TONES[id] || 2 }); if (FIGS[id] && FIGS[id].patch) E.set(FIGS[id].patch);
    if (FIGS[id] && FIGS[id].three) {
      if (window.MotionOnly.supports3D && !window.MotionOnly.supports3D()) say('3D figures need WebGL, which this browser has turned off.', true);
      else E.ready().then(function (ok) { if (!ok) say('The 3D figure could not load. Check the connection and pick it again.', true); });
    }
    sync();
  }
  $('a3act').addEventListener('change', function () { E.set({ a3act: $('a3act').value }); sync(); });
  // loop length: speed a figure up or down so one loop lasts exactly 3 or 6 seconds
  const LOOPS = {"cctv": 8, "scroll": 7.5, "robot": 6.5, "flood": 8, "bear": 8, "strings": 8, "vote": 6, "fist": 6, "censor": 7, "spider": 7, "shark": 8, "aubergine": 6, "kiss": 6, "pole": 7, "flasher": 6, "devil": 6, "hand": 7, "roach": 7, "dino": 6, "banana": 7, "ghost": 2.5, "boo": 4, "cat": 5, "ufo": 6, "peek": 5, "bounce": 8, "pong": 6, "heart": 3, "jaseye": 5, "goat": 2, "skull": 2.5, "finger": 2.5, "bum": 4};
  function applyLoop() {
    const n = +$('looplen').value, L = (FIGS[E.p.figure] || {}).loop || LOOPS[E.p.figure];
    E.set({ tscale: n > 0 && L ? L / n : 1 });
    if (n > 0) { ui.dur = n; }
    sync();
  }
  $('looplen').addEventListener('change', applyLoop);
  $('figure').addEventListener('change', function () { setFigure($('figure').value); applyLoop(); });
  // your own picture as the stereogram strip
  let artURL = null;
  function loadArt(file) {
    if (!file) return;
    if (!/^image\//.test(file.type)) { say('The pattern has to be a picture.', true); return; }
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = function () {
      if (artURL) URL.revokeObjectURL(artURL);
      artURL = url; E.art = im; E.artRev = (E.artRev | 0) + 1; E._pat = null;
      E.set({ mode: 'stereo', pattern: 'art' }); sync();
      say('Your picture is now the pattern. Busy, detailed art holds depth best.');
    };
    im.onerror = function () { URL.revokeObjectURL(url); say('That picture would not decode here. PNG and JPG work.', true); };
    im.src = url;
  }
  $('artfile').addEventListener('change', function () { loadArt($('artfile').files[0]); $('artfile').value = ''; });
  $('artpick').addEventListener('click', function () { $('artfile').click(); });
  $('text').addEventListener('input', function () { E.set({ text: $('text').value.toUpperCase() }); });
  $('title').addEventListener('input', function () { E.set({ title: $('title').value }); });
  $('titlestyle').addEventListener('change', function () { E.set({ titlestyle: $('titlestyle').value }); });
  $('accent').addEventListener('input', function () { E.set({ accent: $('accent').value }); });
  if ($('colorshift')) $('colorshift').addEventListener('input', function () { ui.shift = +$('colorshift').value; applyShift(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { E._skey = null; if (E.p.carrier === 'glyphs') E.set({ glyphs: E.p.glyphs }); });
  // fonts: a canvas only draws a web font once it has loaded, so load it first and redraw when it arrives
  const FONTS = window.MotionOnly.FONTS;
  function loadFont(k) {
    const F = FONTS[k]; if (!F || !document.fonts || !document.fonts.load) return Promise.resolve();
    return Promise.all([document.fonts.load(F.w + ' 40px "' + F.load + '"'), document.fonts.load(F.tw + ' 40px "' + F.load + '"')]).then(function () { E._skey = null; E.set({}); }).catch(function () {});
  }
  ['font', 'titlefont'].forEach(function (id) {
    Object.keys(FONTS).forEach(function (k) { const o = document.createElement('option'); o.value = k; o.textContent = FONTS[k].label; $(id).appendChild(o); });
    $(id).addEventListener('change', function () { const patch = {}; patch[id] = $(id).value; E.set(patch); loadFont($(id).value); sync(); });
  });
  $('decoy').addEventListener('input', function () { E.set({ decoyText: $('decoy').value.toUpperCase() }); });
  $('glyphs').addEventListener('input', function () { E.set({ glyphs: $('glyphs').value.replace(/\s/g, '') || 'X' }); });

  // ---- files -------------------------------------------------------------------------------
  function loadFile(file) {
    if (!file) return;
    const isVideo = /^video\//.test(file.type), isImage = /^image\//.test(file.type);
    if (!isVideo && !isImage) { say('That file is not a picture or a video.', true); return; }
    const url = URL.createObjectURL(file);
    function ready(el) {
      if (mediaURL) URL.revokeObjectURL(mediaURL);
      if (E.media && E.media.tagName === 'VIDEO') E.media.pause();
      mediaURL = url; E.media = el;
      // a plain or see-through background (an icon, a logo, a product shot) is cut out straight away
      const bg = E.mediaBg(0), cut = !isVideo && bg.flat;
      E.set({ source: isVideo ? 'video' : 'image', levels: Math.max(3, E.p.levels), mscale: 1, mrot: 0, mx: 0, my: 0, cutout: cut }); sync();
      say(cut ? 'Source loaded. It has a plain background, so only the object is hidden. Untick cut out background to keep the background.'
        : 'Source loaded. Bright areas and dark areas now move differently. Try 3 to 5 tones. Clean up smooths grain and flicker.');
    }
    function failed() { URL.revokeObjectURL(url); say('This file would not decode here. MP4 (H.264), WebM, PNG and JPG work.', true); }
    if (isVideo) {
      const v = document.createElement('video'); v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto';
      v.addEventListener('loadeddata', function () { ready(v); if (ui.playing) v.play().catch(function () {}); }, { once: true });
      v.addEventListener('error', failed, { once: true }); v.src = url;
    } else {
      const im = new Image(); im.onload = function () { ready(im); }; im.onerror = failed; im.src = url;
    }
  }
    $('file').addEventListener('change', function () { loadFile($('file').files[0]); $('file').value = ''; });
  const mon = $('monitor');
  ['dragenter', 'dragover'].forEach(function (n) { mon.addEventListener(n, function (e) { e.preventDefault(); mon.classList.add('drop'); }); });
  ['dragleave', 'drop'].forEach(function (n) { mon.addEventListener(n, function (e) { e.preventDefault(); mon.classList.remove('drop'); }); });
  mon.addEventListener('drop', function (e) { loadFile(e.dataTransfer && e.dataTransfer.files[0]); });

  // ---- transport ---------------------------------------------------------------------------
  const ICON_PAUSE = '<svg viewBox="0 0 14 14" aria-hidden="true"><rect x="3" y="2" width="2.6" height="10" rx=".6" fill="currentColor"/><rect x="8.4" y="2" width="2.6" height="10" rx=".6" fill="currentColor"/></svg>';
  const ICON_PLAY = '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M4 2.2v9.6a.6.6 0 0 0 .9.5l7.4-4.8a.6.6 0 0 0 0-1L4.9 1.7a.6.6 0 0 0-.9.5z" fill="currentColor"/></svg>';
  function setPlaying(on) {
    ui.playing = on;
    app.classList.toggle('held', !on);
    $('play').innerHTML = on ? ICON_PAUSE : ICON_PLAY;
    $('play').setAttribute('aria-label', on ? 'Pause' : 'Play');
    const m = E.media;
    if (m && m.tagName === 'VIDEO') { if (on) m.play().catch(function () {}); else m.pause(); }
    sync();
  }
  $('play').innerHTML = ICON_PAUSE;
  $('play').addEventListener('click', function () { setPlaying(!ui.playing); });
  // a tap or click on the picture freezes it; another lets it run
  canvas.addEventListener('click', function () { if (place.moved) { place.moved = false; return; } if (!ui.busy) setPlaying(!ui.playing); });

  // ---- placing your file: drag to move, wheel to size, shift + wheel to turn, two fingers to pinch and turn ----
  const place = { pts: new Map(), moved: false, start: null };
  function placing() { return (E.p.source === 'image' || E.p.source === 'video') && E.media && !ui.busy; }
  function clampPlace(patch) {
    if ('mscale' in patch) patch.mscale = Math.min(3, Math.max(0.3, patch.mscale));
    if ('mrot' in patch) { let r = patch.mrot % 360; if (r > 180) r -= 360; if (r < -180) r += 360; patch.mrot = r; }
    if ('mx' in patch) patch.mx = Math.min(1, Math.max(-1, patch.mx));
    if ('my' in patch) patch.my = Math.min(1, Math.max(-1, patch.my));
    return patch;
  }
  function setPlace(patch) { E.set(clampPlace(patch)); sync(); }
  // how far one screen pixel moves the picture, as a share of the hidden picture's width and height
  function perPx() {
    const r = canvas.getBoundingClientRect(), k = canvas.width / (r.width || 1), hk = E.hdScale ? E.hdScale() : 1;
    const pw = E.p.format === 'reel' ? E.W * hk : canvas.width, ph = E.p.format === 'reel' ? E.H * hk : canvas.height;
    return [k / pw, k / ph];
  }
  function twoFinger() {
    const a = Array.from(place.pts.values()); if (a.length < 2) return null;
    const dx = a[1].x - a[0].x, dy = a[1].y - a[0].y;
    return { d: Math.hypot(dx, dy) || 1, ang: Math.atan2(dy, dx) * 180 / Math.PI, cx: (a[0].x + a[1].x) / 2, cy: (a[0].y + a[1].y) / 2 };
  }
  function grab() {
    const f = twoFinger(), a = Array.from(place.pts.values())[0];
    place.start = { p: { mscale: E.p.mscale, mrot: E.p.mrot, mx: E.p.mx, my: E.p.my }, f: f, x: f ? f.cx : a.x, y: f ? f.cy : a.y };
  }
  canvas.addEventListener('pointerdown', function (e) {
    if (!placing() || e.button > 0) return;
    place.pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); place.moved = false;
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* fine without */ }
    grab();
  });
  canvas.addEventListener('pointermove', function (e) {
    if (!place.pts.has(e.pointerId) || !place.start) return;
    place.pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const s = place.start, f = twoFinger(), cx = f ? f.cx : e.clientX, cy = f ? f.cy : e.clientY;
    if (!place.moved && Math.hypot(cx - s.x, cy - s.y) < 6 && !(f && s.f && Math.abs(f.d - s.f.d) > 6)) return;
    place.moved = true;
    const u = perPx(), patch = { mx: s.p.mx + (cx - s.x) * u[0], my: s.p.my + (cy - s.y) * u[1] };
    if (f && s.f) { patch.mscale = s.p.mscale * f.d / s.f.d; patch.mrot = s.p.mrot + (f.ang - s.f.ang); }
    setPlace(patch);
  });
  function lift(e) {
    if (!place.pts.has(e.pointerId)) return;
    place.pts.delete(e.pointerId);
    if (place.pts.size) grab(); else place.start = null;
    // a touch that moved the picture must not also freeze it (the click comes after pointerup)
    if (place.moved) setTimeout(function () { place.moved = false; }, 400);
  }
  canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift);
  canvas.addEventListener('wheel', function (e) {
    if (!placing()) return;
    e.preventDefault();
    const d = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
    if (e.shiftKey) setPlace({ mrot: E.p.mrot + (d || e.deltaX) * 0.15 });
    else setPlace({ mscale: E.p.mscale * Math.exp(-d * 0.0015) });
  }, { passive: false });
  $('placekeys').addEventListener('click', function (e) {
    const b = e.target.closest('button'); if (!b) return;
    const a = b.dataset.a;
    if (a === 'left') setPlace({ mrot: Math.round((E.p.mrot - 90) / 90) * 90 });
    else if (a === 'right') setPlace({ mrot: Math.round((E.p.mrot + 90) / 90) * 90 });
    else if (a === 'centre') setPlace({ mx: 0, my: 0 });
    else setPlace({ mscale: 1, mrot: 0, mx: 0, my: 0 });
  });
  document.addEventListener('keydown', function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey || (e.target.closest && e.target.closest('.jb-menu-wrap, dialog'))) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    const k = e.key.toLowerCase();
    if (e.code === 'Space') { if (e.target.tagName === 'BUTTON') return; e.preventDefault(); setPlaying(!ui.playing); }
    else if (k === 'o') $('file').click();
    else if (k === 'r') $('record').click();
    else if (k === 'm') { const b = $('mode').querySelector('button[aria-pressed="false"]'); if (b) b.click(); }
    else if (k === 'g') openGuide();
  });

  function tick(now) {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (!ui.busy) {
      if (ui.playing) t += dt;
      E.render(t * 30);
      const s = Math.floor(t); $('clock').textContent = String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
    }
    requestAnimationFrame(tick);
  }

  // ---- takes -------------------------------------------------------------------------------
  const downloads = window.claude && window.claude.use ? window.claude.use('downloads').catch(function () { return null; }) : null;

  function loadMuxer() {
    if (window.Mp4Muxer) return Promise.resolve(true);
    return new Promise(function (res) {
      const s = document.createElement('script');
      s.src = window.HIDE_MUXER_URL || 'https://cdn.jsdelivr.net/npm/mp4-muxer@5.2.2/build/mp4-muxer.js';
      s.onload = function () { res(!!window.Mp4Muxer); }; s.onerror = function () { res(false); };
      document.head.appendChild(s);
      setTimeout(function () { res(!!window.Mp4Muxer); }, 8000);
    });
  }
  async function pickCodec(W, H) {
    if (!('VideoEncoder' in window) || !('VideoFrame' in window)) return null;
    const tries = [['avc1.640028', 'avc'], ['avc1.4d0028', 'avc'], ['avc1.42001f', 'avc'], ['vp09.00.40.08', 'vp9']];
    for (const c of tries) {
      const cfg = { codec: c[0], width: W, height: H, bitrate: (E.p.mode === 'stereo' ? 24e6 : 16e6), framerate: 30 };
      try { const r = await window.VideoEncoder.isConfigSupported(cfg); if (r && r.supported) return { cfg: cfg, mux: c[1] }; } catch (e) { /* next */ }
    }
    return null;
  }
  function seek(v, time) {
    return new Promise(function (res) {
      let done = false; const fin = function () { if (!done) { done = true; v.removeEventListener('seeked', fin); res(); } };
      v.addEventListener('seeked', fin); v.currentTime = time; setTimeout(fin, 1500);
    });
  }
  const nextPaint = function () { return new Promise(function (r) { requestAnimationFrame(function () { r(); }); }); };

  // Frame-exact render: every frame is drawn and encoded in turn, so a slow machine still gets a clean 30 fps file.
  async function encodeTake(codec, frames) {
    const W = canvas.width, H = canvas.height, M = window.Mp4Muxer;
    const muxer = new M.Muxer({ target: new M.ArrayBufferTarget(), video: { codec: codec.mux, width: W, height: H, frameRate: 30 }, fastStart: 'in-memory' });
    let failure = null;
    const enc = new window.VideoEncoder({ output: function (chunk, meta) { muxer.addVideoChunk(chunk, meta); }, error: function (e) { failure = e; } });
    enc.configure(codec.cfg);
    const vid = E.p.source === 'video' && E.media ? E.media : null, f0 = 0;   // every take starts at the first frame of the loop, so loops line up with music
    if (vid) vid.pause();
    for (let f = 0; f < frames && !failure && !ui.cancel; f++) {
      if (vid && vid.duration) await seek(vid, (f / 30) % vid.duration);
      E.render(f0 + f);
      const vf = new window.VideoFrame(canvas, { timestamp: Math.round(f * 1e6 / 30), duration: Math.round(1e6 / 30) });
      enc.encode(vf, { keyFrame: f % 60 === 0 }); vf.close();
      if (f % 6 === 0 || enc.encodeQueueSize > 6) {
        $('record').textContent = 'stop · ' + Math.round(100 * f / frames) + '%';
        await nextPaint();
        while (enc.encodeQueueSize > 6 && !failure) await new Promise(function (r) { setTimeout(r, 4); });
      }
    }
    if (failure) { try { enc.close(); } catch (e) { /* closed */ } throw failure; }
    await enc.flush(); enc.close(); muxer.finalize();
    t = (f0 + frames) / 30;
    if (vid && ui.playing) vid.play().catch(function () {});
    return ui.cancel ? null : { blob: new Blob([muxer.target.buffer], { type: 'video/mp4' }), ext: 'mp4' };
  }

  // Fallback for browsers without WebCodecs: record the live canvas in real time.
  function recordLive(seconds) {
    return new Promise(function (res, rej) {
      if (!canvas.captureStream || !('MediaRecorder' in window)) { rej(new Error('no recorder')); return; }
      const types = ['video/mp4;codecs=avc1.640028', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'];
      const type = types.filter(function (x) { return window.MediaRecorder.isTypeSupported(x); })[0];
      if (!type) { rej(new Error('no recorder')); return; }
      const rec = new window.MediaRecorder(canvas.captureStream(30), { mimeType: type, videoBitsPerSecond: (E.p.mode === 'stereo' ? 24e6 : 16e6) }), parts = [];
      rec.ondataavailable = function (e) { if (e.data.size) parts.push(e.data); };
      rec.onerror = function () { rej(new Error('recorder failed')); };
      rec.onstop = function () { res(ui.cancel ? null : { blob: new Blob(parts, { type: type }), ext: type.indexOf('mp4') >= 0 ? 'mp4' : 'webm' }); };
      setPlaying(true); rec.start();
      const started = performance.now();
      const iv = setInterval(function () {
        const el = (performance.now() - started) / 1000;
        $('record').textContent = 'stop · ' + Math.min(99, Math.round(100 * el / seconds)) + '%';
        if (el >= seconds || ui.cancel) { clearInterval(iv); rec.stop(); }
      }, 100);
    });
  }

  function afterExport() { if (typeof window.jbAfterExport === 'function') window.jbAfterExport(); }   // the family's "tag @jas___black" note
  async function saveTake() {
    if (!take) return;
    const mb = (take.blob.size / 1048576).toFixed(1);
    const dl = downloads ? await downloads : null;
    if (dl) {
      try { await dl.save({ filename: take.name, data: take.blob }); say('Saved ' + take.name + ' (' + mb + ' MB).'); $('take').hidden = true; afterExport(); }
      catch (e) {
        const code = e && e.code;
        if (code === 'declined') say('Not saved. The take is still here if you want it.');
        else if (code === 'rate_limited') say('A save is already waiting for you. Answer it, then try again.', true);
        else if (code === 'too_large') say('That take is too large to save here. Try a shorter length.', true);
        else if (code === 'host_unavailable') say('This app cannot save files. Open the page in a browser to save the take.', true);
        else { say('Saving is not available in this view.', true); $('savetake').hidden = true; }
      }
    } else if (!window.claude) {             // opened as a plain file, outside a viewer
      const a = document.createElement('a'); a.href = URL.createObjectURL(take.blob); a.download = take.name;
      document.body.appendChild(a); a.click(); a.remove(); say('Saved ' + take.name + ' (' + mb + ' MB).'); afterExport();
    } else { say('Saving is not available in this view.', true); $('savetake').hidden = true; }
  }
  $('savetake').addEventListener('click', saveTake);

  $('record').addEventListener('click', async function () {
    if (ui.recording) { ui.cancel = true; return; }
    ui.recording = true; ui.cancel = false; take = null; $('take').hidden = true; app.classList.add('recording');
    const btn = $('record'), frames = ui.dur * 30;
    say('Rendering ' + ui.dur + ' seconds, frame by frame.');
    let out = null, err = null;
    try {
      const codec = await pickCodec(canvas.width, canvas.height);
      if (!(await E.ready())) say('The 3D figure has not loaded, so the take shows plain noise.', true);
      if (codec && await loadMuxer()) { ui.busy = true; out = await encodeTake(codec, frames); }
      else { say('Recording live for ' + ui.dur + ' seconds. Keep this tab in front.'); out = await recordLive(ui.dur); }
    } catch (e) { err = e; }
    ui.busy = false; ui.recording = false; btn.textContent = 'record'; last = performance.now(); app.classList.remove('recording');
    if (err) { say('The take could not be encoded in this browser.', true); return; }
    if (!out) { say('Take stopped.'); return; }
    const what = E.p.source === 'figure' ? E.p.figure : (E.p.source === 'text' ? 'words' : 'file');
    take = { blob: out.blob, name: 'hide-' + ui.look + '-' + what + '-' + canvas.width + 'x' + canvas.height + '.' + out.ext };
    $('takeinfo').textContent = 'Take ready · ' + (out.blob.size / 1048576).toFixed(1) + ' MB · ' + out.ext;
    $('savetake').hidden = false; $('take').hidden = false;
    saveTake();
  });

  // ---- phone layout ------------------------------------------------------------------------
  // At phone width the stylesheet shows one console section at a time under a sticky monitor. This only picks the section.
  const phone = window.matchMedia ? window.matchMedia('(max-width: 600px)') : { matches: false };
  const bench = $('monitor').parentNode;   // the sticky block: monitor, readout, tabs
  function setTab(name) {
    app.dataset.tab = name;
    $('tabs').querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.tab === name)); });
    // start the new section at its top, just under the monitor
    if (!phone.matches) return;
    const con = Array.prototype.find.call(app.querySelectorAll('.console'), function (c) { return c.getBoundingClientRect().height > 0; });
    if (!con) return;
    const stick = con.getBoundingClientRect().top + window.scrollY - bench.getBoundingClientRect().bottom - 8;
    if (window.scrollY > stick) window.scrollTo(0, Math.max(0, stick));
  }
  $('tabs').addEventListener('click', function (ev) { const b = ev.target.closest('button'); if (b) setTab(b.dataset.tab); });
  // While a text field has the on-screen keyboard up, the monitor shrinks to a strip (stylesheet, .typing) so the field stays in view.
  // A page inside a viewer frame cannot see the keyboard itself, so this goes by focus on a touch screen.
  const touch = (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || navigator.maxTouchPoints > 0;
  const typed = function (el) { return touch && el && (el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && el.type === 'text')); };
  document.addEventListener('focusin', function (e) {
    if (!typed(e.target)) return;
    app.classList.add('typing');
    setTimeout(function () {
      if (!phone.matches || document.activeElement !== e.target || getComputedStyle(bench).position !== 'sticky') return;
      const gap = e.target.getBoundingClientRect().top - bench.getBoundingClientRect().bottom - 30;
      if (gap < 0) window.scrollBy(0, gap);
    }, 350);
  });
  document.addEventListener('focusout', function (e) { if (typed(e.target)) app.classList.remove('typing'); });

  // ---- top bar: light / dark, full screen, the guide card ----------------------------------------
  const UIKEY = 'hide.v1.ui';
  try { if (localStorage.getItem(UIKEY) === 'light') document.body.dataset.ui = 'light'; } catch (e) { /* storage blocked: stay dark */ }
  $('theme').addEventListener('click', function () {
    const light = document.body.dataset.ui !== 'light';
    if (light) document.body.dataset.ui = 'light'; else delete document.body.dataset.ui;
    try { localStorage.setItem(UIKEY, light ? 'light' : 'dark'); } catch (e) { /* not kept */ }
  });
  // (the monitor is "mon", from the drop handlers above)
  if (!document.fullscreenEnabled || !mon.requestFullscreen) $('fs').hidden = true;
  $('fs').addEventListener('click', function () {
    if (document.fullscreenElement) document.exitFullscreen(); else mon.requestFullscreen().catch(function () { say('Full screen is not allowed in this view.', true); });
  });
  const guide = $('guide');
  function openGuide() { if (!guide.open) { guide.showModal(); guide.scrollTop = 0; } }
  $('guidebtn').addEventListener('click', openGuide);
  $('gClose').addEventListener('click', function () { guide.close(); });
  guide.addEventListener('click', function (e) { if (e.target === guide) guide.close(); });
  // an iPhone viewing this inside a viewer frame: the no-zoom script cannot reach the outer page, so typed fields stay at 16px
  const iOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  try { if (iOS && window.top !== window) document.documentElement.classList.add('nozoomfix'); } catch (e) { document.documentElement.classList.add('nozoomfix'); }


  // ---- boot --------------------------------------------------------------------------------
  E.set({ source: 'figure', figure: FIGS.jaseye ? 'jaseye' : 'eye', levels: 3, text: 'JAS' });
  E.set({ title: "There’s *something* in this\nPause it and it’s gone" });
  applyLook('ghost');
  loadFont('inter');
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    setPlaying(false); say('Held, because your system asks for reduced motion. Press play to see the hidden picture.');
  }
  if (document.fonts && document.fonts.load) document.fonts.load('900 40px Archivo').catch(function () {});
  requestAnimationFrame(tick);
  window.__ghost = { E: E, ui: ui, applyLook: applyLook, setFigure: setFigure, loadArt: loadArt, loadFont: loadFont, sync: sync, setPlaying: setPlaying, getTake: function () { return take; } };
})();
