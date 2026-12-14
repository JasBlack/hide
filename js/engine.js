/* Motion-only engine.
   Every tone level of a source picture owns a full-density field of particles that drifts at its own
   velocity. A particle is drawn only while its centre sits on its own tone level. Any single frame is
   therefore one statistically uniform field; the picture exists only in how the field moves. */
(function () {
  'use strict';

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  // integer hash -> [0,1): where a particle respawns in each of its lifetimes
  function hash2(i, ep, salt) {
    let n = Math.imul(i + 1, 374761393) ^ Math.imul(ep + salt, 668265263);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }

  const FORMATS = { '9:16': [720, 1280], '1:1': [720, 720], '16:9': [1280, 720], 'reel': [632, 760] };
  // 'reel' is a 9:16 frame laid out for Instagram: the picture sits in a panel with a title box above it and a
  // footer below (hide.jas.black and the eye), all inside the area the app's own buttons and captions leave clear.
  const REEL = { W: 720, H: 1280, x: 44, y: 290 };
  const BATCHES = 28;         // draw-order buckets, so colours interleave instead of stacking
  const MAP_SCALE = 2;        // tone map is sampled at half resolution
  const HOLD = 3;   // frames per stereogram picture: 10 pictures a second at 30 fps
  const TAU = Math.PI * 2;

  /* Carriers: what one particle looks like. foot = area it covers at size 1 (sets how many are needed),
     reach = how far it extends from its centre, kind = how a batch is painted. */
  const CARRIERS = {
    sticks: { kind: 'stroke', lw: 3.2, foot: 13 * 3.2, reach: 8 },
    hair:   { kind: 'stroke', lw: 1.5, foot: 46 * 1.5, reach: 24 },
    plus:   { kind: 'stroke', lw: 2.8, foot: 2 * 11 * 2.8 - 2.8 * 2.8, reach: 7 },
    rings:  { kind: 'stroke', lw: 2.1, foot: TAU * 5 * 2.1, reach: 7 },
    worms:  { kind: 'stroke', lw: 2.9, foot: 7.5 * 2.7 * 2.9, reach: 10, cap: 'round' },
    grain:  { kind: 'fill', foot: 5.2 * 5.2, reach: 4 },
    dots:   { kind: 'fill', foot: Math.PI * 3.4 * 3.4, reach: 4 },
    shards: { kind: 'fill', foot: 0.5 * 9 * 11, reach: 8 },
    bars:   { kind: 'fill', foot: 5 * 17, reach: 14 },
    hearts: { kind: 'fill', foot: 2.4 * 4.4 * 4.4, reach: 7 },
    stars:  { kind: 'fill', foot: 52, reach: 7 },
    bolts:  { kind: 'fill', foot: 1.5 * 5.2 * 5.2, reach: 8 },
    moons:  { kind: 'fill', foot: 54, reach: 7 },
    tris:   { kind: 'stroke', lw: 2.3, foot: 31 * 2.3, reach: 7, join: 'round' },
    boxes:  { kind: 'stroke', lw: 2.3, foot: 34 * 2.3, reach: 7, join: 'round' },
    kisses: { kind: 'stroke', lw: 3, foot: 2 * 12.7 * 3 - 9, reach: 7, cap: 'round' },
    zigzag: { kind: 'stroke', lw: 2.8, foot: 25 * 2.8, reach: 9, cap: 'round', join: 'round' },
    glyphs: { kind: 'sprite', foot: 11 * 11 * 0.42, reach: 9 },
    eyes:   { kind: 'sprite', foot: 15 * 8 * 0.7, reach: 9 },
    smileys: { kind: 'sprite', foot: 100, reach: 8 },
    flowers: { kind: 'sprite', foot: 80, reach: 8 },
    pills:  { kind: 'stroke', lw: 5.4, foot: 9 * 5.4 + 23, reach: 8, cap: 'round' }
  };

  // outlines in unit coordinates for the picture shapes: M move, L line, C curve, Z close
  const HEART = ['M', 0, 0.95, 'C', -1.6, -0.2, -0.8, -1.35, 0, -0.45, 'C', 0.8, -1.35, 1.6, -0.2, 0, 0.95, 'Z'];
  const STAR = (function () { const d = []; for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.42 : 1, t = -Math.PI / 2 + i * Math.PI / 5; d.push(i ? 'L' : 'M', Math.cos(t) * r, Math.sin(t) * r); } d.push('Z'); return d; })();
  const BOLT = ['M', 0.3, -1.5, 'L', -0.7, 0.15, 'L', -0.05, 0.15, 'L', -0.35, 1.5, 'L', 0.7, -0.25, 'L', 0.05, -0.25, 'Z'];
  const TRI = ['M', 0, -1, 'L', 0.866, 0.5, 'L', -0.866, 0.5, 'Z'];
  const BOX = ['M', -1, -1, 'L', 1, -1, 'L', 1, 1, 'L', -1, 1, 'Z'];
  const KISS = ['M', -1, -1, 'L', 1, 1, 'M', 1, -1, 'L', -1, 1];
  const ZIG = ['M', -1.5, 0.5, 'L', -0.75, -0.5, 'L', 0, 0.5, 'L', 0.75, -0.5, 'L', 1.5, 0.5];
  function trace(ctx, x, y, th, r, d) {
    const c = Math.cos(th) * r, s = Math.sin(th) * r; let i = 0;
    while (i < d.length) {
      const k = d[i++];
      if (k === 'M') { ctx.moveTo(x + d[i] * c - d[i + 1] * s, y + d[i] * s + d[i + 1] * c); i += 2; }
      else if (k === 'L') { ctx.lineTo(x + d[i] * c - d[i + 1] * s, y + d[i] * s + d[i + 1] * c); i += 2; }
      else if (k === 'C') { ctx.bezierCurveTo(x + d[i] * c - d[i + 1] * s, y + d[i] * s + d[i + 1] * c, x + d[i + 2] * c - d[i + 3] * s, y + d[i + 2] * s + d[i + 3] * c, x + d[i + 4] * c - d[i + 5] * s, y + d[i + 4] * s + d[i + 5] * c); i += 6; }
      else ctx.closePath();
    }
  }

  // Add one particle's outline to the current path. a = angle 0..pi, f = a second random 0..1, s = size.
  function shape(ctx, carrier, x, y, a, f, s) {
    switch (carrier) {
      case 'sticks': { const cx = Math.cos(a) * 6.5 * s, cy = Math.sin(a) * 6.5 * s; ctx.moveTo(x - cx, y - cy); ctx.lineTo(x + cx, y + cy); break; }
      case 'hair': { const cx = Math.cos(a) * 23 * s, cy = Math.sin(a) * 23 * s; ctx.moveTo(x - cx, y - cy); ctx.lineTo(x + cx, y + cy); break; }
      case 'plus': { const arm = 5.5 * s; ctx.moveTo(x - arm, y); ctx.lineTo(x + arm, y); ctx.moveTo(x, y - arm); ctx.lineTo(x, y + arm); break; }
      case 'rings': ctx.moveTo(x + 5 * s, y); ctx.arc(x, y, 5 * s, 0, TAU); break;
      case 'worms': { const R = 7.5 * s, a2 = a * 2, ox = Math.cos(a2 + 1.35) * R, oy = Math.sin(a2 + 1.35) * R;
        ctx.moveTo(x - ox + Math.cos(a2) * R, y - oy + Math.sin(a2) * R); ctx.arc(x - ox, y - oy, R, a2, a2 + 2.7); break; }
      case 'grain': { const g = 5.2 * s; ctx.rect(x - g / 2, y - g / 2, g, g); break; }
      case 'dots': ctx.moveTo(x + 3.4 * s, y); ctx.arc(x, y, 3.4 * s, 0, TAU); break;
      case 'bars': { const bw = 5 * s, bh = (8 + 18 * f) * s; ctx.rect(x - bw / 2, y - bh / 2, bw, bh); break; }
      case 'pills': { const cx = Math.cos(a) * 4.5 * s, cy = Math.sin(a) * 4.5 * s; ctx.moveTo(x - cx, y - cy); ctx.lineTo(x + cx, y + cy); break; }
      case 'hearts': trace(ctx, x, y, (a / Math.PI - 0.5) * 1.1, 4.4 * s, HEART); break;
      case 'stars': trace(ctx, x, y, a * 2, 6.5 * s, STAR); break;
      case 'bolts': trace(ctx, x, y, (a / Math.PI - 0.5) * 1.4, 5.2 * s, BOLT); break;
      case 'tris': trace(ctx, x, y, a * 2, 6 * s, TRI); break;
      case 'boxes': trace(ctx, x, y, a, 4.3 * s, BOX); break;
      case 'kisses': trace(ctx, x, y, (a / Math.PI - 0.5) * 0.9, 4.5 * s, KISS); break;
      case 'zigzag': trace(ctx, x, y, a, 5.2 * s, ZIG); break;
      case 'moons': { const R = 6.2 * s, ph = a * 2, dx = Math.cos(ph), dy = Math.sin(ph);
        ctx.moveTo(x + Math.cos(ph + 1) * R, y + Math.sin(ph + 1) * R); ctx.arc(x, y, R, ph + 1, ph + TAU - 1);
        ctx.arc(x + 0.55 * R * dx, y + 0.55 * R * dy, 0.84 * R, ph - 1.582, ph + 1.582, true); ctx.closePath(); break; }
      case 'shards': { const R = 6.2 * s, a2 = a * 2;
        ctx.moveTo(x + Math.cos(a2) * R * 1.25, y + Math.sin(a2) * R * 1.25);
        ctx.lineTo(x + Math.cos(a2 + 2.5) * R, y + Math.sin(a2 + 2.5) * R);
        ctx.lineTo(x + Math.cos(a2 - 2.5) * R, y + Math.sin(a2 - 2.5) * R); ctx.closePath(); break; }
    }
  }

  function Engine(canvas) {
    this.canvas = canvas;
    this.octx = this.ctx = canvas.getContext('2d', { alpha: false });
    this.inner = null;
    this.map = document.createElement('canvas');
    this.mctx = this.map.getContext('2d', { willReadFrequently: true });
    this.decoy = document.createElement('canvas');
    this.dctx = this.decoy.getContext('2d', { willReadFrequently: true });
    this.p = {
      format: '9:16', levels: 2, density: 1, size: 1, speed: 9, motion: 'drift', angle: 180,
      carrier: 'sticks', glyphs: 'JAS', palette: ['#39ff88', '#8b6cff', '#e4e4e1', '#7fd7e9'],
      ground: '#000000', balance: 0.5, invert: false, seed: 7, reveal: 0, hd: false, clean: 0.5,
      source: 'figure', figure: 'eye', text: 'JAS', decoyText: '', sway: 1, life: 0,
      mode: 'motion', repeat: 104, relief: 0.17, pattern: 'contour', pdrift: 0, guides: true, fresh: true, fat: 4, soft: 4, puff: 0.5, wordtime: 0, title: '', tscale: 1, textsize: 1, font: 'archivo', titlesize: 1, titlefont: 'inter', titlestyle: 'plain', accent: '#39ff88', outline: true, flash: true,
      mscale: 1, mrot: 0, mx: 0, my: 0, cutout: false, cuttol: 0.15,
      a3act: 'run', a3speed: 1, a3turn: 0, a3size: 1, a3path: 'follow', a3drift: false
    };
    this.media = null;          // HTMLImageElement | HTMLVideoElement for image/video sources
    this.frame = 0;
    this.levelMap = null;
    this.decoyMap = null;
    this.sprites = null;
    this.rebuild();
  }

  Engine.FORMATS = FORMATS;
  Engine.CARRIERS = CARRIERS;
  Engine.shape = shape;          // used by the 3D figures to draw the look's particles into a texture
  Engine.FIGURES = {};          // id -> { label, loop, draw(c, w, h, t) }, filled in by the figure files

  Engine.prototype.set = function (patch) {
    const structural = ['format', 'levels', 'density', 'size', 'carrier', 'glyphs', 'palette', 'seed'];
    let needs = false;
    for (const k in patch) {
      if (structural.indexOf(k) >= 0 && JSON.stringify(patch[k]) !== JSON.stringify(this.p[k])) needs = true;
      this.p[k] = patch[k];
    }
    if (!CARRIERS[this.p.carrier]) this.p.carrier = 'sticks';
    if (needs) this.rebuild();
    else if ('decoyText' in patch) this.buildDecoy();
  };

  // HD: the reel frame at 1.5 times the pixels (1080 x 1920). Text, outline and motion noise are drawn sharper, not enlarged.
  Engine.prototype.hdScale = function () { const k = this.p.hd === true ? 1.5 : +this.p.hd; return this.p.format === 'reel' && k > 1 ? Math.min(3, k) : 1; };
  Engine.prototype.rebuild = function () {
    const p = this.p, dim = FORMATS[p.format] || FORMATS['9:16'], car = CARRIERS[p.carrier];
    const W = this.W = dim[0], H = this.H = dim[1];
    if (p.format === 'reel') {
      const hk = this.hdScale(); if (this.canvas.width !== REEL.W * hk || this.canvas.height !== REEL.H * hk) { this.canvas.width = REEL.W * hk; this.canvas.height = REEL.H * hk; }
      if (!this.inner) { this.inner = document.createElement('canvas'); this.ictx = this.inner.getContext('2d', { alpha: false }); }
      if (this.inner.width !== W || this.inner.height !== H) { this.inner.width = W; this.inner.height = H; }
      this.ctx = this.ictx;
    } else {
      if (this.canvas.width !== W || this.canvas.height !== H) { this.canvas.width = W; this.canvas.height = H; }
      this.ctx = this.octx;
    }
    this.mw = Math.round(W / MAP_SCALE); this.mh = Math.round(H / MAP_SCALE);
    this.map.width = this.mw; this.map.height = this.mh;
    this.decoy.width = this.mw; this.decoy.height = this.mh;
    this.levelMap = new Uint8Array(this.mw * this.mh);
    this.lum = new Uint8Array(this.mw * this.mh);
    this._pat = null; this._img = null; this._skey = null;

    const s = p.size, target = 1.05 * p.density;          // about 65% coverage at density 1
    const pad = this.pad = Math.ceil((car.reach + 2) * s);
    const FW = this.FW = W + 2 * pad, FH = this.FH = H + 2 * pad;
    const n = this.n = Math.min(60000, Math.round(target * FW * FH / (car.foot * s * s)));
    const K = p.levels, total = n * K;

    const rnd = mulberry32(p.seed * 7919 + K * 31 + n);
    const x = this.x0 = new Float32Array(total), y = this.y0 = new Float32Array(total);
    const a = this.ang = new Float32Array(total), b = this.batch = new Uint8Array(total);
    const g = this.gly = new Uint8Array(total), ph = this.phase = new Float32Array(total);
    const nc = p.palette.length, ng = Math.max(1, Array.from(p.glyphs || 'X').length);
    for (let i = 0; i < total; i++) {
      x[i] = rnd() * FW; y[i] = rnd() * FH; a[i] = rnd() * Math.PI;
      b[i] = Math.floor(rnd() * BATCHES); g[i] = Math.floor(rnd() * ng); ph[i] = rnd();
    }
    // bucket particle indices by batch so each frame draws batch by batch
    const order = this.order = new Uint32Array(total), counts = new Uint32Array(BATCHES + 1);
    for (let i = 0; i < total; i++) counts[b[i] + 1]++;
    for (let i = 0; i < BATCHES; i++) counts[i + 1] += counts[i];
    this.batchStart = counts.slice();
    const fill = counts.slice(0, BATCHES);
    for (let i = 0; i < total; i++) order[fill[b[i]]++] = i;
    this.nc = nc;

    this.buildSprites();
    this.buildDecoy();
  };

  // Sprite carriers (letters, little eyes) are drawn once per colour and per rotation into an atlas, then stamped.
  const ROT = 8;
  Engine.ROT = ROT;
  Engine.prototype.buildSprites = function () {
    const p = this.p;
    this.sprites = null;
    if (CARRIERS[p.carrier].kind !== 'sprite') return;
    const eyes = p.carrier !== 'glyphs', kind = p.carrier;
    const chars = eyes ? ['a', 'b'] : Array.from(p.glyphs || 'X').slice(0, 24), cell = Math.ceil(20 * p.size), fs = Math.round(13 * p.size);
    const variants = p.palette.length + 1;      // one row per colour, plus white for decoy-lit particles
    const cv = document.createElement('canvas');
    cv.width = cell * chars.length * ROT; cv.height = cell * variants;
    const c = cv.getContext('2d');
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '900 ' + fs + 'px Archivo, "Arial Black", Impact, "IBM Plex Mono", sans-serif';
    for (let v = 0; v < variants; v++) {
      const col = v < p.palette.length ? p.palette[v] : '#ffffff';
      for (let i = 0; i < chars.length; i++) for (let r = 0; r < ROT; r++) {
        // letters turn all the way round; eyes only tilt
        const ang = eyes ? (r / (ROT - 1) - 0.5) * 1.5 : r / ROT * TAU;
        c.setTransform(Math.cos(ang), Math.sin(ang), -Math.sin(ang), Math.cos(ang), (i * ROT + r) * cell + cell / 2, v * cell + cell / 2);
        if (!eyes) { c.fillStyle = col; c.fillText(chars[i], 0, 1); continue; }
        if (kind === 'smileys') {                                      // a round face: smiling, or with its mouth open
          const z = p.size; c.fillStyle = col; c.beginPath(); c.arc(0, 0, 6 * z, 0, TAU); c.fill();
          c.fillStyle = c.strokeStyle = '#000'; c.beginPath(); c.arc(-2.2 * z, -1.7 * z, 1.1 * z, 0, TAU); c.arc(2.2 * z, -1.7 * z, 1.1 * z, 0, TAU); c.fill();
          c.beginPath(); if (i === 0) { c.lineWidth = 1.4 * z; c.lineCap = 'round'; c.arc(0, 0.4 * z, 3.3 * z, 0.16 * Math.PI, 0.84 * Math.PI); c.stroke(); } else { c.arc(0, 2.4 * z, 1.7 * z, 0, TAU); c.fill(); }
          continue;
        }
        if (kind === 'flowers') {                                      // a daisy: five or six petals round a dark centre
          const z = p.size, n = i === 0 ? 5 : 6; c.fillStyle = col; c.beginPath();
          for (let q = 0; q < n; q++) { const t = q / n * TAU, px = Math.cos(t) * 3.5 * z, py = Math.sin(t) * 3.5 * z; c.moveTo(px + 2.7 * z, py); c.arc(px, py, 2.7 * z, 0, TAU); }
          c.fill(); c.fillStyle = '#000'; c.beginPath(); c.arc(0, 0, 1.8 * z, 0, TAU); c.fill();
          continue;
        }
        const hw = 7.5 * p.size, hh = (i === 0 ? 7.6 : 5.2) * p.size;   // two lid openings, wide and narrow
        c.fillStyle = col; c.beginPath();
        c.moveTo(-hw, 0); c.quadraticCurveTo(0, -hh, hw, 0); c.quadraticCurveTo(0, hh, -hw, 0); c.fill();
        c.fillStyle = '#000'; c.beginPath(); c.arc(0, 0, 1.9 * p.size, 0, TAU); c.fill();
      }
    }
    c.setTransform(1, 0, 0, 1, 0, 0);
    this.sprites = { cv: cv, cell: cell, count: chars.length };
  };

  // --- tone map -----------------------------------------------------------------------------

  function fitText(c, lines, w, h, family, weight) {
    let fs = h;
    for (let i = 0; i < 12; i++) {
      c.font = weight + ' ' + fs + 'px ' + family;
      let widest = 1;
      for (const l of lines) widest = Math.max(widest, c.measureText(l).width);
      const sc = Math.min(w / widest, h / (lines.length * fs * 1.02));
      if (sc > 0.98 && sc < 1.02) break;
      fs *= sc;
    }
    return fs;
  }
  const DISPLAY = 'Archivo, "Arial Black", Impact, "Helvetica Neue", sans-serif';
  Engine.DISPLAY = DISPLAY;
  // heavy display faces for the hidden words and the title; w = the weight that face really has, tw = its title weight
  const FONTS = {
    inter: { label: 'Inter Display', family: 'Inter, "Helvetica Neue", Arial, sans-serif', w: '800', tw: '800', load: 'Inter' },
    archivo: { label: 'Bold (Archivo)', family: DISPLAY, w: '900', tw: '800', load: 'Archivo' },
    anton: { label: 'Tall (Anton)', family: 'Anton, Impact, "Arial Narrow", sans-serif', w: '400', tw: '400', load: 'Anton' },
    bowlby: { label: 'Fat (Bowlby One)', family: '"Bowlby One", "Arial Black", Impact, sans-serif', w: '400', tw: '400', load: 'Bowlby One' },
    fredoka: { label: 'Round (Fredoka)', family: 'Fredoka, "Arial Rounded MT Bold", "Arial Black", sans-serif', w: '700', tw: '700', load: 'Fredoka' },
    slab: { label: 'Slab (Alfa Slab One)', family: '"Alfa Slab One", Rockwell, Georgia, serif', w: '400', tw: '400', load: 'Alfa Slab One' },
    blocks: { label: 'Blocks (Rubik Mono One)', family: '"Rubik Mono One", "Arial Black", Impact, sans-serif', w: '400', tw: '400', load: 'Rubik Mono One' }
  };
  Engine.FONTS = FONTS;
  function fontOf(k) { return FONTS[k] || FONTS.archivo; }
  Engine.fitText = fitText;

  Engine.prototype.drawSource = function (t) {
    const p = this.p, c = this.mctx, w = this.mw, h = this.mh;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    c.fillStyle = '#000'; c.fillRect(0, 0, w, h);
    const sway = p.sway;
    // In a stereogram a shape needs flat ground on both sides (half a repeat or more) for its edges to pair up, so
    // figures and words are drawn a little smaller there.
    const stereo = p.mode === 'stereo';
    if (stereo && p.source !== 'image' && p.source !== 'video' && p.source !== 'text') { c.translate(w / 2, h / 2); c.scale(0.84, 0.84); c.translate(-w / 2, -h / 2); }
    if (p.source === 'text') {
      // Words hidden in depth must be big, still and held long enough for the eyes to lock on: one word per line,
      // no sway, and each page stays for a couple of seconds. In motion mode they can flash and drift.
      const hold = +p.wordtime > 0 ? +p.wordtime : (stereo ? 2.5 : 0.9);
      const pages = (p.text || ' ').split('|'), page = (pages[Math.floor(t / hold) % pages.length] || ' ').trim();
      let lines = page.split('\n');
      if (stereo && lines.length === 1) lines = page.split(/\s+/);
      lines = lines.slice(0, 12);
      const sw = stereo ? 0 : sway, F = fontOf(p.font), ts = Math.max(0.3, Math.min(2, +p.textsize || 1));
      // the automatic size, times the size slider, but never bigger than the safe box: in depth mode the outer
      // strips of the picture are seen by one eye only, so letters must stay clear of the left and right edge
      const fit = stereo ? fitText(c, lines, w * 0.7, h * 0.72, F.family, F.w) : fitText(c, lines, w * 0.8, h * 0.6, F.family, F.w);
      const cap = stereo ? fitText(c, lines, w * 0.74, h * 0.9, F.family, F.w) : fitText(c, lines, w * 0.95, h * 0.93, F.family, F.w);
      const fs = Math.max(8, Math.min(fit * ts, cap));
      c.font = F.w + ' ' + fs + 'px ' + F.family;
      let tw = 1; for (const l of lines) tw = Math.max(tw, c.measureText(l).width);
      const th = lines.length * fs * 1.02, rot = sw * 0.06, grow = 1 + sw * 0.06;
      // sway only as far as there is room, so no letter ever leaves the picture
      const hw = (tw / 2 * Math.cos(rot) + th / 2 * Math.sin(rot)) * grow, hh = (th / 2 * Math.cos(rot) + tw / 2 * Math.sin(rot)) * grow;
      const shr = Math.min(1, w * 0.485 / hw, h * 0.485 / hh);
      const ax = Math.min(sw * w * 0.07, Math.max(0, w * 0.485 - hw * shr)), ay = Math.min(sw * h * 0.06, Math.max(0, h * 0.485 - hh * shr));
      c.save();
      c.translate(w / 2 + ax * Math.sin(t * 0.9), h / 2 + ay * Math.sin(t * 1.37 + 1));
      c.rotate(rot * Math.sin(t * 0.7 + 2));
      const sc = shr * (1 + sw * 0.06 * Math.sin(t * 1.9));
      c.scale(sc, sc);
      c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = F.w + ' ' + fs + 'px ' + F.family;
      lines.forEach(function (l, i) { c.fillText(l, 0, (i - (lines.length - 1) / 2) * fs * 1.02); });
      c.restore();
    } else if ((p.source === 'image' || p.source === 'video') && this.media) {
      const m = this.media, sw = m.videoWidth || m.naturalWidth || 1, sh = m.videoHeight || m.naturalHeight || 1;
      // placement set by the user: size, turn (degrees) and offset (a share of the frame). At size 1 a whole picture,
      // turned or not, still covers the frame; smaller leaves room around it.
      const rot = (+p.mrot || 0) * Math.PI / 180, cs = Math.abs(Math.cos(rot)), sn = Math.abs(Math.sin(rot));
      const bw = sw * cs + sh * sn, bh = sw * sn + sh * cs;
      // a cut-out object fits inside the frame at size 1, with room for the sway; a whole picture fills it
      const k = (p.cutout ? 0.82 * Math.min(w / bw, h / bh) : Math.max(w / bw, h / bh)) * Math.max(0.05, +p.mscale || 1) * (p.source === 'image' ? 1 + 0.08 * sway : 1);
      const ox = p.source === 'image' ? sway * w * 0.03 * Math.sin(t * 0.8) : 0;
      const oy = p.source === 'image' ? sway * h * 0.03 * Math.sin(t * 1.1 + 1) : 0;
      const bg = this.mediaBg(t);
      const place = function (x) { x.save(); x.translate(w / 2 + ox + (+p.mx || 0) * w, h / 2 + oy + (+p.my || 0) * h); if (rot) x.rotate(rot); try { x.drawImage(m, -sw * k / 2, -sh * k / 2, sw * k, sh * k); } catch (e) { /* frame not ready */ } x.restore(); };
      if (!p.cutout) {
        // the room around a smaller or turned picture takes the picture's own edge colour, so no box shows
        c.fillStyle = bg.clear ? '#000' : 'rgb(' + bg.r + ',' + bg.g + ',' + bg.b + ')'; c.fillRect(0, 0, w, h);
        place(c);
      } else {
        // cut out: whatever is close to the edge colour (or see-through) becomes ground; the object keeps its tones,
        // flipped when it is mostly dark so it never sinks into the black ground
        if (!this.cut || this.cut.width !== w || this.cut.height !== h) { this.cut = document.createElement('canvas'); this.cut.width = w; this.cut.height = h; this.cutx = this.cut.getContext('2d', { willReadFrequently: true }); }
        const x = this.cutx; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h); place(x);
        const d = x.getImageData(0, 0, w, h).data, out = c.createImageData(w, h), o = out.data;
        const tol = Math.max(0.01, +p.cuttol || 0.15) * 441, soft = 0.06 * 441, flip = bg.dark !== !!p.invert, br = bg.r, bgc = bg.g, bb = bg.b, clear = bg.clear;
        for (let j = 0; j < d.length; j += 4) {
          let keep = d[j + 3] / 255;
          if (keep > 0 && !clear) {
            const dr = d[j] - br, dg = d[j + 1] - bgc, db = d[j + 2] - bb, u = (Math.sqrt(dr * dr + dg * dg + db * db) - tol) / soft;
            keep *= u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u);
          }
          const L = (d[j] * 54 + d[j + 1] * 183 + d[j + 2] * 19) >> 8, v = keep * (flip ? 255 - L : L);
          o[j] = o[j + 1] = o[j + 2] = v; o[j + 3] = 255;
        }
        c.putImageData(out, 0, 0);
      }
    } else {
      const fig = Engine.FIGURES[p.figure] || Engine.FIGURES.eye;
      c.save();
      try { fig.draw(c, w, h, t * (+p.tscale > 0 ? +p.tscale : 1), sway); } catch (e) { /* a broken figure must not stop the frame */ }
      c.restore();
    }
    const data = c.getImageData(0, 0, w, h).data, lm = this.levelMap, K = p.levels;
    const inv = this._inv = !!p.invert && !((p.source === 'image' || p.source === 'video') && this.media && p.cutout);
    const gamma = Math.log(0.5) / Math.log(Math.min(0.98, Math.max(0.02, p.balance)));
    const lut = this._lut || (this._lut = new Uint8Array(256)), lutC = this._lutC || (this._lutC = new Uint8Array(256));
    if (this._lutKey !== K + '|' + p.balance + '|' + inv) {
      for (let v = 0; v < 256; v++) {
        let l = Math.pow(v / 255, gamma); if (inv) l = 1 - l;
        lut[v] = Math.min(K - 1, Math.floor(l * K)); lutC[v] = Math.round(l * 255);
      }
      this._lutKey = K + '|' + p.balance + '|' + inv;
    }
    if ((p.source === 'image' || p.source === 'video') && this.media && +p.clean > 0) { this.cleanSource(data, t); return; }
    const lumC = this.lum;
    for (let i = 0, j = 0; i < lm.length; i++, j += 4) {
      const v = (data[j] * 54 + data[j + 1] * 183 + data[j + 2] * 19) >> 8;
      lm[i] = lut[v]; lumC[i] = lutC[v];
    }
  };

  // The colour round the edges of your file: the most common border colour (per-channel median of a small copy),
  // whether the border is see-through, whether it is one plain colour, and whether the rest is mostly dark.
  // Images are measured once; video twice a second.
  Engine.prototype.mediaBg = function (t) {
    const m = this.media; if (!m) return { r: 0, g: 0, b: 0, clear: true, flat: false, dark: false };
    const key = (m.currentSrc || m.src) + '|' + (m.tagName === 'VIDEO' ? Math.floor(m.currentTime * 2) : 0);
    if (this._bgKey === key && this._bg) return this._bg;
    const N = 96, cv = this._bgc || (this._bgc = document.createElement('canvas')); cv.width = cv.height = N;
    const x = cv.getContext('2d', { willReadFrequently: true }); x.clearRect(0, 0, N, N);
    try { x.drawImage(m, 0, 0, N, N); } catch (e) { return this._bg || { r: 0, g: 0, b: 0, clear: true, flat: false, dark: false }; }
    const d = x.getImageData(0, 0, N, N).data, R = [], G = [], B = [], A = [];
    for (let y = 0; y < N; y++) for (let xx = 0; xx < N; xx++) {
      if (y > 1 && y < N - 2 && xx > 1 && xx < N - 2) continue;
      const j = (y * N + xx) * 4; A.push(d[j + 3]); if (d[j + 3] >= 128) { R.push(d[j]); G.push(d[j + 1]); B.push(d[j + 2]); }
    }
    const med = function (a) { if (!a.length) return 0; a.sort(function (u, v) { return u - v; }); return a[a.length >> 1]; };
    const clear = med(A.slice()) < 128, r = med(R), g = med(G), b = med(B);
    let near = 0, objL = 0, objN = 0;
    for (let i = 0; i < R.length; i++) if (Math.hypot(R[i] - r, G[i] - g, B[i] - b) < 0.12 * 441) near++;
    for (let j = 0; j < d.length; j += 4) {
      const obj = clear ? d[j + 3] >= 128 : Math.hypot(d[j] - r, d[j + 1] - g, d[j + 2] - b) > 0.25 * 441;
      if (obj) { objL += (d[j] * 54 + d[j + 1] * 183 + d[j + 2] * 19) >> 8; objN++; }
    }
    const flat = clear || (R.length > 0 && near / R.length > 0.85);
    this._bgKey = key; this._bg = { r: r, g: g, b: b, clear: clear, flat: flat, dark: objN > 0 && objL / objN < 90 };
    return this._bg;
  };

  // Box blur for the clean-up: the same result as boxBlur (edges repeat), written to run every frame. Rows slide a
  // running sum; columns are summed a whole row at a time, so memory is read in order.
  function boxBlurFast(src, dst, tmp, w, h, R) {
    const inv = 1 / (2 * R + 1), cs = boxBlurFast.cs && boxBlurFast.cs.length >= w ? boxBlurFast.cs : (boxBlurFast.cs = new Float64Array(w));
    for (let y = 0; y < h; y++) {
      const row = y * w, last = row + w - 1; let acc = src[row] * (R + 1);
      for (let x = 1; x <= R; x++) acc += src[x < w ? row + x : last];
      for (let x = 0; x < w; x++) {
        tmp[row + x] = acc * inv;
        const ai = x + R + 1, ri = x - R;
        acc += src[ai < w ? row + ai : last] - src[ri > 0 ? row + ri : row];
      }
    }
    for (let x = 0; x < w; x++) cs[x] = tmp[x] * (R + 1);
    for (let k = 1; k <= R; k++) { const r = (k < h ? k : h - 1) * w; for (let x = 0; x < w; x++) cs[x] += tmp[r + x]; }
    for (let y = 0; y < h; y++) {
      const row = y * w, ar = (y + R + 1 < h ? y + R + 1 : h - 1) * w, rr = (y - R > 0 ? y - R : 0) * w;
      for (let x = 0; x < w; x++) { dst[row + x] = cs[x] * inv; cs[x] += tmp[ar + x] - tmp[rr + x]; }
    }
  }

  // Clean-up for the user's own picture or video. Real footage carries grain, fine texture and pixels that hop
  // between tones from one frame to the next. Moving noise can only carry big calm areas and depth needs clean
  // edges, so before the tones are cut the picture is smoothed (keeping its edges), stretched to full contrast,
  // cut in the quiet gaps between its own tones, steadied over time and tidied of specks. All of that runs at half
  // the tone map's size (the result is smooth anyway); only the final edges are drawn at full size.
  // p.clean (0 to 1) sets how hard; 0 keeps the raw picture exactly as before.
  Engine.prototype.cleanSource = function (data, t) {
    const p = this.p, w = this.mw, h = this.mh, K = p.levels, cl = Math.min(1, Math.max(0, +p.clean));
    const lw = (w + 1) >> 1, lh = (h + 1) >> 1, n = lw * lh;
    let S = this._cs;
    if (!S || S.w !== w || S.h !== h || S.K !== K) {
      const F = function () { return new Float32Array(n); }, sc = [];
      for (let k = 0; k < K - 1; k++) sc.push(F());
      S = this._cs = { w: w, h: h, K: K, y: F(), a: F(), b: F(), c: F(), d: F(), ema: F(), q: F(), band: new Uint8Array(n), prev: new Uint8Array(n), sc: sc,
        hist: new Float64Array(256), hz: new Float64Array(256), thr: new Float64Array(K), lutQ: new Float32Array(1025),
        x0: new Int32Array(w), fx: new Float32Array(w), fresh: true };
      for (let x = 0; x < w; x++) { const u = Math.max(0, (x + 0.5) / 2 - 0.5), i0 = Math.min(lw - 2, u | 0); S.x0[x] = Math.max(0, i0); S.fx[x] = lw > 1 ? Math.min(1, u - S.x0[x]) : 0; }
    }
    // a new file, a cut (the video looped or was seeked) or a jump in time starts the steadying afresh
    const m = this.media, now = m.tagName === 'VIDEO' ? m.currentTime : t, src = m.currentSrc || m.src;
    if (S.src !== src || !(now >= S.t) || now - S.t > 0.5) S.fresh = true;
    S.src = src; S.t = now;
    const fresh = S.fresh, y = S.y, a = S.a, b = S.b, c = S.c, d = S.d, ema = S.ema, q = S.q, band = S.band, prev = S.prev;
    // luma at half size (each cell is the mean of 2 x 2 tone-map pixels)
    for (let v = 0; v < lh; v++) {
      const r0 = 2 * v * w, r1 = Math.min(h - 1, 2 * v + 1) * w;
      for (let u = 0; u < lw; u++) {
        const j0 = (r0 + 2 * u) * 4, j1 = (r0 + Math.min(w - 1, 2 * u + 1)) * 4, j2 = (r1 + 2 * u) * 4, j3 = (r1 + Math.min(w - 1, 2 * u + 1)) * 4;
        y[v * lw + u] = ((data[j0] + data[j1] + data[j2] + data[j3]) * 54 + (data[j0 + 1] + data[j1 + 1] + data[j2 + 1] + data[j3 + 1]) * 183 +
          (data[j0 + 2] + data[j1 + 2] + data[j2 + 2] + data[j3 + 2]) * 19) / 1024;
      }
    }

    // 1. smooth away grain and fine texture but keep real edges: a guided filter (the picture guides itself).
    //    Where the local spread is small next to eps it flattens; across a strong edge it leaves the picture alone.
    const sc = Math.min(w, h) / 360, rg = Math.max(1, Math.round((0.75 + 2.25 * cl) * sc)), eps = Math.pow(8 + 30 * cl, 2);
    boxBlurFast(y, a, b, lw, lh, rg);                                 // a = local mean
    for (let i = 0; i < n; i++) c[i] = y[i] * y[i];
    boxBlurFast(c, d, b, lw, lh, rg);                                 // d = local mean of squares
    for (let i = 0; i < n; i++) { const v = d[i] - a[i] * a[i], k = v / (v + eps); c[i] = k; d[i] = a[i] - k * a[i]; }
    boxBlurFast(c, a, b, lw, lh, rg); boxBlurFast(d, c, b, lw, lh, rg);
    // 2. steady it over time, so the still parts of a video stay still
    const keep = fresh ? 0 : 0.6 * cl;
    for (let i = 0; i < n; i++) { const v = a[i] * y[i] + c[i]; ema[i] = keep > 0 ? ema[i] * keep + v * (1 - keep) : v; }
    // 3. stretch the 2nd to 98th percentile to full contrast; the stretch itself eases, so a video does not pump
    const hist = S.hist; hist.fill(0);
    for (let i = 0; i < n; i++) { const v = ema[i]; hist[v <= 0 ? 0 : v >= 255 ? 255 : v | 0]++; }
    let lo = 0, hi = 255, acc = 0;
    for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc >= n * 0.02) { lo = v; break; } }
    acc = 0; for (let v = 255; v >= 0; v--) { acc += hist[v]; if (acc >= n * 0.02) { hi = v + 1; break; } }
    if (hi - lo < 16) { const mid = (hi + lo) / 2; lo = mid - 8; hi = mid + 8; }      // a flat picture is not blown up into noise
    if (fresh) { S.lo = lo; S.hi = hi; } else { S.lo += (lo - S.lo) * 0.2; S.hi += (hi - S.hi) * 0.2; }
    const L0 = S.lo, span = 255 / (S.hi - S.lo);
    // 4. where to cut: start from equal shares (each tone gets about the same area), then slide each cut into the
    //    nearest quiet gap of the histogram, so a wide flat wall stays one tone and few pixels sit on a cut
    const hz = S.hz; hz.fill(0);
    for (let v = 0; v < 256; v++) if (hist[v]) hz[Math.min(255, Math.max(0, Math.round((v + 0.5 - L0) * span)))] += hist[v];
    const thr = S.thr, W = 28, near = function (x) { let s = 0; for (let u = -4; u <= 4; u++) s += hz[Math.min(255, Math.max(0, x + u))]; return s; };
    let k = 0; acc = 0;
    for (let v = 0; v < 256 && k < K - 1; v++) {
      acc += hz[v];
      while (k < K - 1 && acc >= n * (k + 1) / K) {
        const s0 = near(v); let bestV = v, bestC = Infinity;
        for (let x = Math.max(1, v - W); x <= Math.min(254, v + W); x++) { const cost = near(x) + 0.5 * s0 * Math.abs(x - v) / W; if (cost < bestC) { bestC = cost; bestV = x; } }
        thr[k] = fresh ? bestV / 255 : thr[k] + (bestV / 255 - thr[k]) * 0.25;
        k++;
      }
    }
    for (; k < K - 1; k++) thr[k] = (k + 1) / K;
    for (let j = 1; j < K - 1; j++) if (thr[j] < thr[j - 1] + 0.02) thr[j] = thr[j - 1] + 0.02;
    // stretched value -> tone position 0..K: the cuts land on the band edges, then balance and swap work as before
    const gamma = Math.log(0.5) / Math.log(Math.min(0.98, Math.max(0.02, p.balance))), LN = 1024, lutQ = S.lutQ;
    for (let i = 0; i <= LN; i++) {
      const z = i / LN; let j = 0; while (j < K - 1 && z > thr[j]) j++;
      const z0 = j === 0 ? 0 : thr[j - 1], z1 = j === K - 1 ? 1 : thr[j];
      let l = Math.pow(Math.min(1, (j + (z1 > z0 ? (z - z0) / (z1 - z0) : 0.5)) / K), gamma); if (this._inv) l = 1 - l;
      lutQ[i] = l * K;
    }
    // 5. cut into tones, with hysteresis: a pixel keeps its tone until the picture has clearly left it
    const Hy = 0.5 + 0.3 * cl, zs = span * LN / 255;
    for (let i = 0; i < n; i++) {
      const z = (ema[i] - L0) * zs, qi = lutQ[z <= 0 ? 0 : z >= LN ? LN : z | 0]; q[i] = qi;
      let kk = qi >= K ? K - 1 : qi | 0;
      if (!fresh && kk !== prev[i] && Math.abs(qi - prev[i] - 0.5) < Hy) kk = prev[i];
      band[i] = kk;
    }
    // 6. tidy: each cell takes the tone most of its neighbours have, which drops specks and fills pinholes.
    //    The shares are kept, and spread back to full size below, so the final edges are smooth.
    const r2 = Math.max(1, Math.round((0.25 + 1.25 * cl) * sc)), shares = S.sc;
    for (let kk = 0; kk < K - 1; kk++) {
      for (let i = 0; i < n; i++) a[i] = band[i] === kk ? 1 : 0;
      boxBlurFast(a, shares[kk], b, lw, lh, r2);
    }
    for (let i = 0; i < n; i++) {
      let best = 0, bs = shares[0][i], rest = 1 - bs;
      for (let kk = 1; kk < K - 1; kk++) { const s = shares[kk][i]; rest -= s; if (s > bs) { bs = s; best = kk; } }
      prev[i] = rest > bs + 1e-6 ? K - 1 : best;
    }
    S.fresh = false;

    // 7. back to full size. Inside a calm area all four cells agree and the tone is copied; along an edge the
    //    shares are blended between cells, so the edge falls between them instead of in 2-pixel steps.
    //    Depth (stereo) is the smoothed picture drawn part way towards the tidy tones: flat layers with clean edges,
    //    keeping some of the picture's own shading so a face or a body still has a little roundness.
    const lm = this.levelMap, lum = this.lum, X0 = S.x0, FX = S.fx, al = 0.6 * cl, f1 = 255 / Math.max(1, K - 1), fq = (1 - al) * 255 / K;
    for (let yy = 0; yy < h; yy++) {
      const vv = Math.max(0, (yy + 0.5) / 2 - 0.5), j0 = Math.max(0, Math.min(lh - 2, vv | 0)), fy = lh > 1 ? Math.min(1, vv - j0) : 0;
      const R0 = j0 * lw, R1 = Math.min(lh - 1, j0 + 1) * lw, row = yy * w;
      for (let x = 0; x < w; x++) {
        const fx = FX[x], i00 = R0 + X0[x], i01 = Math.min(i00 + 1, R0 + lw - 1), i10 = R1 + X0[x], i11 = Math.min(i10 + 1, R1 + lw - 1);
        let kk = prev[i00];
        if (prev[i01] !== kk || prev[i10] !== kk || prev[i11] !== kk) {
          const w00 = (1 - fx) * (1 - fy), w01 = fx * (1 - fy), w10 = (1 - fx) * fy, w11 = fx * fy;
          let bs = -1, rest = 1; kk = 0;
          for (let j = 0; j < K - 1; j++) {
            const s = shares[j], v = s[i00] * w00 + s[i01] * w01 + s[i10] * w10 + s[i11] * w11; rest -= v;
            if (v > bs) { bs = v; kk = j; }
          }
          if (rest > bs + 1e-6) kk = K - 1;
        }
        lm[row + x] = kk;
        const ni = fx < 0.5 ? (fy < 0.5 ? i00 : i10) : (fy < 0.5 ? i01 : i11);
        const v = q[ni] * fq + al * f1 * kk;
        lum[row + x] = v <= 0 ? 0 : v >= 255 ? 255 : v + 0.5;
      }
    }
    if (p.reveal > 0) {           // "show the source" then shows the cleaned tones, which is what gets hidden
      const im = this.mctx.createImageData(w, h), px = im.data;
      for (let i = 0, j = 0; i < lm.length; i++, j += 4) { px[j] = px[j + 1] = px[j + 2] = lm[i] * f1; px[j + 3] = 255; }
      this.mctx.putImageData(im, 0, 0);
    }
  };

  // Built-in figure: an eye that looks around and blinks. Tones: black ground, grey white-of-eye,
  // white iris, black pupil, so it reads at 2 levels and gains depth at 3 or more.
  Engine.FIGURES.eye = {
    label: 'eye', loop: 0,
    draw: function (c, w, h, t, sway) {
      if (sway === undefined) sway = 1;
      const cx = w / 2 + sway * w * 0.05 * Math.sin(t * 0.6), cy = h / 2 + sway * h * 0.03 * Math.sin(t * 0.83 + 0.5);
      const R = Math.min(w * 0.42, h * 0.42);
      const cyc = t % 4.2, blink = cyc > 3.9 ? Math.abs(Math.sin((cyc - 3.9) / 0.3 * Math.PI)) : 0;
      const open = R * 0.52 * (1 - 0.94 * blink);
      c.beginPath();
      c.moveTo(cx - R, cy);
      c.quadraticCurveTo(cx, cy - open * 2, cx + R, cy);
      c.quadraticCurveTo(cx, cy + open * 2, cx - R, cy);
      c.closePath();
      c.fillStyle = '#8a8a8a'; c.fill();
      c.clip();
      const lx = cx + R * 0.36 * Math.sin(t * 1.15) * (0.6 + 0.4 * Math.sin(t * 0.31));
      const ly = cy + R * 0.12 * Math.sin(t * 0.9 + 1.3);
      c.fillStyle = '#fff'; c.beginPath(); c.arc(lx, ly, R * 0.4, 0, TAU); c.fill();
      c.fillStyle = '#000'; c.beginPath(); c.arc(lx, ly, R * 0.17, 0, TAU); c.fill();
    }
  };

  Engine.prototype.buildDecoy = function () {
    const txt = (this.p.decoyText || '').trim();
    if (!txt) { this.decoyMap = null; return; }
    const c = this.dctx, w = this.mw, h = this.mh;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = '#000'; c.fillRect(0, 0, w, h);
    const lines = txt.split('\n').slice(0, 12), DF = fontOf(this.p.font);
    const fs = fitText(c, lines, w * 0.86, h * 0.7, DF.family, DF.w);
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = DF.w + ' ' + fs + 'px ' + DF.family;
    lines.forEach(function (l, i) { c.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * fs * 1.02); });
    const d = c.getImageData(0, 0, w, h).data, m = this.decoyMap = new Uint8Array(w * h);
    for (let i = 0; i < m.length; i++) m[i] = d[i * 4] > 127 ? 1 : 0;
  };

  // --- velocities ---------------------------------------------------------------------------

  Engine.prototype.velocities = function () {
    const p = this.p, K = p.levels, out = [], s = p.speed, th = p.angle * Math.PI / 180;
    const dx = Math.cos(th), dy = -Math.sin(th);
    for (let k = 0; k < K; k++) {
      const u = K === 1 ? 0 : k / (K - 1);
      if (p.motion === 'drift') out.push([dx * s * (1 - u), dy * s * (1 - u)]);            // darkest fastest, brightest still
      else if (p.motion === 'shear') out.push([dx * s * (1 - 2 * u), dy * s * (1 - 2 * u)]); // tones pull apart in opposite directions
      else { const a = th + TAU * k / K; out.push([Math.cos(a) * s, -Math.sin(a) * s]); }   // compass: same speed, one heading per tone
    }
    return out;
  };

  // --- frame --------------------------------------------------------------------------------

  Engine.prototype.render = function (frame) {
    const p = this.p, ctx = this.ctx, W = this.W, H = this.H, K = p.levels, n = this.n;
    const FW = this.FW, FH = this.FH, pad = this.pad, mw = this.mw, mh = this.mh;
    this.frame = frame;
    if (p.mode === 'stereo') {
      // a stereogram is a run of separate pictures: each is held for HOLD frames, and (with `fresh`) each gets a new pattern
      const pic = Math.floor(frame / HOLD), key = [pic, p.fresh ? 0 : Math.floor(frame), this.artRev | 0, this.media ? this.media.src : '', JSON.stringify(p)].join('|');
      if (this._skey === key && !(this.media && this.media.tagName === 'VIDEO')) return;
      this._skey = key;
      this.drawSource(pic * HOLD / 30);
      this.renderStereo(pic * HOLD, p.fresh ? pic : 0);
      if (p.format === 'reel') this.compose();
      return;
    }
    this.renderMotion(frame);
    if (p.format === 'reel') this.compose();
  };

  // wrap words into at most `max` lines no wider than `wmax`
  function wrapLines(c, text, wmax, max) {
    const out = []; String(text || '').split('\n').forEach(function (para) {
      let line = ''; para.trim().split(/\s+/).forEach(function (wd) {
        const tryl = line ? line + ' ' + wd : wd;
        if (line && c.measureText(tryl).width > wmax) { out.push(line); line = wd; } else line = tryl;
      }); if (line) out.push(line);
    }); return out.slice(0, max);
  }
  const TITLEFONT = 'Archivo, Inter, "Helvetica Neue", Arial, sans-serif';
  // reel footer: the address and the JAS.BLACK eye in black and white, right under the picture
  const REEL_URL = 'hide.jas.black';
  const REEL_EYE = (function () {
    const arm = '<path d="M32 17 C30 11.5 32.5 7 36.5 7.5 C39.5 8 39.5 11.5 37 12" stroke="#fff" stroke-width="3.4" stroke-linecap="round" fill="none"/>';
    let arms = ''; [30, 90, 150, 210, 270, 330].forEach(function (a) { arms += '<g transform="rotate(' + a + ' 32 32)">' + arm + '</g>'; });
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192" viewBox="0 0 64 64"><defs><clipPath id="a"><path d="M20 32 Q32 20 44 32 Q32 44 20 32Z"/></clipPath></defs>' + arms +
      '<circle cx="32" cy="32" r="14.5" fill="none" stroke="#fff" stroke-opacity=".4"/><path d="M20 32 Q32 20 44 32 Q32 44 20 32Z" fill="#fff"/>' +
      '<g clip-path="url(#a)"><circle cx="32" cy="32" r="5.8" fill="#8c8c8c"/><circle cx="32" cy="32" r="2.6" fill="#050506"/><circle cx="34.3" cy="29.8" r="1.1" fill="#fff"/></g>' +
      '<path d="M20 32 Q32 20 44 32 Q32 44 20 32Z" fill="none" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>';
    if (typeof Image === 'undefined') return null;
    const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); return im;
  })();
  const FOOT_Y = 34, EYE_Y = 82, EYE_S = 44;   // below the picture: address, eye centre, eye size
  Engine.prototype.compose = function () {
    const p = this.p, o = this.octx, W = this.W, H = this.H, x0 = REEL.x, y0 = REEL.y;
    const hk = this.hdScale();
    if (this.canvas.width !== REEL.W * hk || this.canvas.height !== REEL.H * hk) { this.canvas.width = REEL.W * hk; this.canvas.height = REEL.H * hk; }
    o.setTransform(hk, 0, 0, hk, 0, 0); o.globalAlpha = 1; o.globalCompositeOperation = 'source-over'; o.imageSmoothingEnabled = true; o.imageSmoothingQuality = 'high';
    const plain = p.titlestyle !== 'box';
    o.fillStyle = plain ? '#0b0b0b' : '#000'; o.fillRect(0, 0, REEL.W, REEL.H);
    if (plain) { o.save(); o.beginPath(); o.roundRect(x0, y0, W, H, 10); o.clip(); o.drawImage(this.inner, x0, y0, W, H); o.restore(); }
    else o.drawImage(this.inner, x0, y0, W, H);
    o.textAlign = 'center'; o.textBaseline = 'middle';
    if (plain && p.title && p.title.trim()) {
      // white headline straight on the near-black frame; words wrapped in *stars* take the accent colour
      const TF = fontOf(p.titlefont), tz = Math.max(0.5, Math.min(1.8, +p.titlesize || 1)), maxW = REEL.W - 56;
      let acc = false; const paras = String(p.title).split('\n').map(function (par) {
        const ws = []; par.trim().split(/\s+/).forEach(function (w) {
          let on = acc, txt = ''; for (const ch of w) { if (ch === '*') { acc = !acc; if (acc) on = true; } else txt += ch; }
          if (txt) ws.push({ t: txt, a: on });
        }); return ws; });
      let fs = Math.round(52 * tz), lines, sp; const fmin = Math.round(30 * Math.min(1, tz));
      for (;;) {
        o.font = TF.tw + ' ' + fs + 'px ' + TF.family; sp = o.measureText(' ').width; lines = [];
        paras.forEach(function (ws) { let cur = [], cw = 0; ws.forEach(function (w) { w.w = o.measureText(w.t).width;
          if (cur.length && cw + sp + w.w > maxW) { lines.push({ ws: cur, w: cw }); cur = [w]; cw = w.w; } else { cw += (cur.length ? sp : 0) + w.w; cur.push(w); } });
          if (cur.length) lines.push({ ws: cur, w: cw }); });
        const lh0 = Math.round(fs * 1.15), wide = lines.reduce(function (m, l) { return Math.max(m, l.w); }, 0);
        if ((lines.length <= 2 && wide <= maxW && lines.length * lh0 <= y0 - 150) || fs <= fmin) break; fs -= 2;
      }
      lines = lines.slice(0, 3);
      const lh = Math.round(fs * 1.15), bottom = y0 - 20; o.textAlign = 'left';
      lines.forEach(function (l, i) {
        let x = REEL.W / 2 - l.w / 2; const y = bottom - (lines.length - i - 0.5) * lh;
        l.ws.forEach(function (w) { o.fillStyle = w.a ? (p.accent || '#39ff88') : '#fff'; o.fillText(w.t, x, y); x += w.w + sp; });
      });
      o.textAlign = 'center';
    }
    if (!plain && p.title && p.title.trim()) {
      const TF = fontOf(p.titlefont), tz = Math.max(0.5, Math.min(1.8, +p.titlesize || 1)), tfam = p.titlefont && p.titlefont !== 'archivo' ? TF.family : TITLEFONT;
      let fs = Math.round(38 * tz), lines; const bw = W - 8, fmin = Math.round(24 * Math.min(1, tz));
      for (;;) { o.font = TF.tw + ' ' + fs + 'px ' + tfam; lines = wrapLines(o, p.title.replace(/\*/g, ''), bw - 36, 9); if (lines.length <= 2 || fs <= fmin) break; fs -= 2; }
      lines = lines.slice(0, 3);
      for (;;) { const need = lines.length * Math.round(fs * 1.22) + 22; let wd = 0; lines.forEach(function (l) { wd = Math.max(wd, o.measureText(l).width); }); if ((need <= y0 - 20 && wd <= bw - 36) || fs <= 14) break; fs -= 2; o.font = TF.tw + ' ' + fs + 'px ' + tfam; }
      const lh = Math.round(fs * 1.22), bh = lines.length * lh + 22, by = y0 - 12 - bh;
      let widest = 0; lines.forEach(function (l) { widest = Math.max(widest, o.measureText(l).width); });
      const w = Math.min(bw, widest + 44), bx = REEL.W / 2 - w / 2, r = 12;
      o.fillStyle = '#fff'; o.beginPath();
      o.moveTo(bx + r, by); o.arcTo(bx + w, by, bx + w, by + bh, r); o.arcTo(bx + w, by + bh, bx, by + bh, r); o.arcTo(bx, by + bh, bx, by, r); o.arcTo(bx, by, bx + w, by, r); o.closePath(); o.fill();
      o.fillStyle = '#000';
      lines.forEach(function (l, i) { o.fillText(l, REEL.W / 2, by + 11 + lh * (i + 0.5) + 1); });
    }
    o.save();
    o.font = '500 21px "IBM Plex Mono", ui-monospace, monospace'; o.fillStyle = 'rgba(255,255,255,0.72)';
    if ('letterSpacing' in o) o.letterSpacing = '1.3px';
    o.fillText(REEL_URL, REEL.W / 2, y0 + H + FOOT_Y);
    o.restore();
    if (REEL_EYE && REEL_EYE.complete && REEL_EYE.naturalWidth) o.drawImage(REEL_EYE, REEL.W / 2 - EYE_S / 2, y0 + H + EYE_Y - EYE_S / 2, EYE_S, EYE_S);
  };

  // A take waits for anything that loads late (the 3D figures load their model the first time they are picked).
  Engine.prototype.ready = function () { return Engine.ready3D ? Engine.ready3D(this) : Promise.resolve(true); };

  Engine.prototype.renderMotion = function (frame) {
    // 3D figures draw themselves: the noise is fixed to the body, so it rides along with every limb
    if (Engine.render3D && Engine.render3D(this, frame)) return;
    const p = this.p, ctx = this.ctx, W = this.W, H = this.H, K = p.levels, n = this.n;
    const FW = this.FW, FH = this.FH, pad = this.pad, mw = this.mw, mh = this.mh;
    this.drawSource(frame / 30);
    const lm = this.levelMap, dm = this.decoyMap, vel = this.velocities();
    const x0 = this.x0, y0 = this.y0, ang = this.ang, order = this.order, bs = this.batchStart;
    const pal = p.palette, nc = pal.length, carrier = p.carrier, car = CARRIERS[carrier], inv = 1 / MAP_SCALE;
    const sp = this.sprites, life = p.life, phase = this.phase, s = p.size, kind = car.kind;
    const offx = new Float64Array(K), offy = new Float64Array(K);
    for (let k = 0; k < K; k++) { offx[k] = vel[k][0] * frame; offy[k] = vel[k][1] * frame; }

    const hk = this.hdScale();
    if (p.format === 'reel' && this.inner.width !== Math.round(W * hk)) { this.inner.width = Math.round(W * hk); this.inner.height = Math.round(H * hk); }
    ctx.setTransform(hk, 0, 0, hk, 0, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = p.ground; ctx.fillRect(0, 0, W, H);
    ctx.lineCap = car.cap || 'butt'; ctx.lineJoin = car.join || 'miter';
    if (kind === 'stroke') ctx.lineWidth = car.lw * s;

    for (let b = 0; b < BATCHES; b++) {
      const base = pal[b % nc];
      // two passes when a decoy is set: ordinary particles, then the ones lit by the decoy
      for (let pass = 0; pass < (dm ? 2 : 1); pass++) {
        const lit = pass === 1;
        ctx.strokeStyle = ctx.fillStyle = lit ? '#ffffff' : base;
        ctx.globalAlpha = dm && !lit ? 0.5 : 1;
        if (kind !== 'sprite') ctx.beginPath();
        for (let o = bs[b]; o < bs[b + 1]; o++) {
          const i = order[o], k = (i / n) | 0;
          let x = x0[i] + offx[k], y = y0[i] + offy[k];
          if (life > 0) {                       // limited lifetime: the particle dies and respawns elsewhere
            const ep = Math.floor(frame / life + phase[i]);
            x += hash2(i, ep, 11) * FW; y += hash2(i, ep, 97) * FH;
          }
          x %= FW; if (x < 0) x += FW;
          y %= FH; if (y < 0) y += FH;
          x -= pad; y -= pad;
          let mx = (x * inv) | 0, my = (y * inv) | 0;
          if (mx < 0) mx = 0; else if (mx >= mw) mx = mw - 1;
          if (my < 0) my = 0; else if (my >= mh) my = mh - 1;
          const at = my * mw + mx;
          if (lm[at] !== k) continue;
          if (dm && (dm[at] === 1) !== lit) continue;
          if (kind !== 'sprite') shape(ctx, carrier, x, y, ang[i], phase[i], s);
          else {
            const cell = sp.cell, row = lit ? nc : b % nc, col = (this.gly[i] % sp.count) * ROT + ((ang[i] * 2.5464) | 0);
            ctx.drawImage(sp.cv, col * cell, row * cell, cell, cell, (x - cell / 2) | 0, (y - cell / 2) | 0, cell, cell);
          }
        }
        if (kind === 'stroke') ctx.stroke(); else if (kind === 'fill') ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    if (p.reveal > 0) {            // composing aid: ghost the tone map over the field
      ctx.globalAlpha = p.reveal; ctx.globalCompositeOperation = 'screen';
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(this.map, 0, 0, W, H);
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    }
    const ofig = p.source === 'figure' ? Engine.FIGURES[p.figure] : null;
    if (ofig && ofig.overlay && p.outline !== false) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); try { ofig.overlay(ctx, Math.round(W * hk), Math.round(H * hk), frame / 30 * (+p.tscale > 0 ? +p.tscale : 1), false, p.flash === false); } catch (e) {} ctx.restore(); }
  };

  // --- depth mode: autostereogram -------------------------------------------------------------
  /* A strip of pattern repeats across the frame. Where the source is bright the repeat distance is
     shortened by a few pixels. Viewed with the eyes relaxed so neighbouring repeats fuse, a shorter
     repeat reads as a nearer surface, and the source rises out of the page as a relief. */

  function hexRGB(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }

  // The repeating strip, P wide and PH tall, as packed pixels.
  // ---- relief patterns: fields that tile across the strip --------------------------------------------------
  // box blur with wrap-around on both axes, run three times: close to a Gaussian, and seamless across the strip
  function blurWrap(a, t, w, h, r) {
    const win = 2 * r + 1;
    for (let it = 0; it < 3; it++) {
      for (let y = 0; y < h; y++) {
        const row = y * w; let acc = 0;
        for (let k = -r; k <= r; k++) acc += a[row + ((k % w) + w) % w];
        for (let x = 0; x < w; x++) { t[row + x] = acc / win; acc += a[row + (x + r + 1) % w] - a[row + ((x - r) % w + w) % w]; }
      }
      for (let x = 0; x < w; x++) {
        let acc = 0;
        for (let k = -r; k <= r; k++) acc += t[(((k % h) + h) % h) * w + x];
        for (let y = 0; y < h; y++) { a[y * w + x] = acc / win; acc += t[((y + r + 1) % h) * w + x] - t[(((y - r) % h + h) % h) * w + x]; }
      }
    }
  }
  // band-passed noise: random blobs and worms of one typical width (about 2*r1 px), mean 0, deviation 1
  function wormField(rnd, w, h, r1, r2) {
    const n = w * h, a = new Float32Array(n), b = new Float32Array(n), t = new Float32Array(n);
    for (let i = 0; i < n; i++) a[i] = b[i] = rnd() - 0.5;
    blurWrap(a, t, w, h, r1); blurWrap(b, t, w, h, r2);
    let sum = 0; for (let i = 0; i < n; i++) { a[i] -= b[i]; sum += a[i] * a[i]; }
    const k = 1 / Math.sqrt(sum / n + 1e-9); for (let i = 0; i < n; i++) a[i] *= k;
    return a;
  }
  function sstep(a, b, x) { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }

  Engine.prototype.buildPattern = function (P, PH, pic) {
    const p = this.p, key = [P, PH, p.pattern, p.carrier, p.size, p.density, p.glyphs, p.seed, p.palette.join(), this.artRev | 0, pic | 0].join('|');
    if (this._pat && this._pat.key === key) return this._pat;
    const cv = document.createElement('canvas'); cv.width = P; cv.height = PH;
    const c = cv.getContext('2d', { willReadFrequently: true }), rnd = mulberry32(p.seed * 131 + P + (pic | 0) * 7919);
    if (p.pattern === 'contour') {
      // banded smooth noise, tileable across the strip: reads like wood grain or a contour map
      const nx = 3, cs = P / nx, ny = Math.ceil(PH / cs) + 2, g1 = new Float32Array(nx * ny), g2 = new Float32Array(nx * 2 * ny * 2);
      for (let i = 0; i < g1.length; i++) g1[i] = rnd();
      for (let i = 0; i < g2.length; i++) g2[i] = rnd();
      const noise = function (g, gx, gyN, x, y) {
        const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
        const xa = ((x0 % gx) + gx) % gx, xb = (xa + 1) % gx, ya = y0 % gyN, yb = (y0 + 1) % gyN;
        const a = g[ya * gx + xa], b = g[ya * gx + xb], cc = g[yb * gx + xa], d = g[yb * gx + xb];
        return a + (b - a) * ux + (cc - a) * uy + (a - b - cc + d) * ux * uy;
      };
      const stops = [[0, 0, 0]].concat(p.palette.map(hexRGB));
      stops[0] = stops[1].map(function (v) { return v * 0.22; });
      const img = c.createImageData(P, PH), d = img.data;
      for (let y = 0; y < PH; y++) for (let x = 0; x < P; x++) {
        const v = 0.68 * noise(g1, nx, ny, x / cs, y / cs) + 0.32 * noise(g2, nx * 2, ny * 2, x / cs * 2, y / cs * 2);
        const band = (v * 7) % 1, tri = 1 - Math.abs(band * 2 - 1), line = band < 0.07 || band > 0.93 ? 0.35 : 1;
        const q = tri * (stops.length - 1), i0 = Math.min(stops.length - 2, Math.floor(q)), f = q - i0, o = (y * P + x) * 4;
        for (let k = 0; k < 3; k++) d[o + k] = (stops[i0][k] + (stops[i0 + 1][k] - stops[i0][k]) * f) * line;
        d[o + 3] = 255;
      }
      c.putImageData(img, 0, 0);
    } else if (p.pattern === 'crt') {
      // a dead tube: bold banded noise in the palette on near-black, cut into chunky 3 px tube cells with a dark
      // line under each, plus bright glitch blocks. Shapes are as tall as they are wide, with hard vertical edges,
      // because depth is read from sideways offsets and a streaky pattern gives the eyes nothing to measure.
      const pal = p.palette.map(hexRGB), CELL = 3, cw = Math.ceil(P / CELL), ch = Math.ceil(PH / CELL);
      const nx = 3, cs = P / nx, ny = Math.ceil(PH / cs) + 2, g1 = new Float32Array(nx * ny), g2 = new Float32Array(nx * 2 * ny * 2);
      for (let i = 0; i < g1.length; i++) g1[i] = rnd();
      for (let i = 0; i < g2.length; i++) g2[i] = rnd();
      const noise = function (g, gx, gyN, x, y) {
        const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
        const xa = ((x0 % gx) + gx) % gx, xb = (xa + 1) % gx, ya = y0 % gyN, yb = (y0 + 1) % gyN;
        const a = g[ya * gx + xa], b = g[ya * gx + xb], cc = g[yb * gx + xa], d = g[yb * gx + xb];
        return a + (b - a) * ux + (cc - a) * uy + (a - b - cc + d) * ux * uy;
      };
      const dark = pal[0].map(function (v) { return v * 0.07 + 5; }), hot = pal[2 % pal.length], pale = pal[pal.length - 1];
      const stops = [dark, dark, pal[0], pal[1 % pal.length], pale];
      const img = c.createImageData(P, PH), d = img.data;
      for (let cy = 0; cy < ch; cy++) for (let cx = 0; cx < cw; cx++) {
        const x = (cx + 0.5) * CELL, y = (cy + 0.5) * CELL;
        const v = 0.7 * noise(g1, nx, ny, x / cs, y / cs) + 0.3 * noise(g2, nx * 2, ny * 2, x / cs * 2, y / cs * 2);
        const band = (v * 6) % 1, tri = 1 - Math.abs(band * 2 - 1), q = tri * (stops.length - 1);
        const i0 = Math.min(stops.length - 2, Math.floor(q)), f = q - i0, edge = band < 0.09 || band > 0.91, gr = 0.8 + 0.4 * rnd();
        const spark = rnd() < 0.03;
        for (let py = 0; py < CELL; py++) for (let pxx = 0; pxx < CELL; pxx++) {
          const X = cx * CELL + pxx, Y = cy * CELL + py; if (X >= P || Y >= PH) continue;
          const o = (Y * P + X) * 4, scan = py === CELL - 1 ? 0.5 : 1;
          for (let k = 0; k < 3; k++) {
            let val = (stops[i0][k] + (stops[i0 + 1][k] - stops[i0][k]) * f) * gr;
            if (edge) val = hot[k] * 0.9; if (spark) val = pale[k];
            d[o + k] = val * scan;
          }
          d[o + 3] = 255;
        }
      }
      c.putImageData(img, 0, 0);
      const blocks = Math.round(P * PH / 5200 * p.density);
      for (let i = 0; i < blocks; i++) {
        const w = CELL * (2 + Math.floor(rnd() * 5)), h = CELL * (1 + Math.floor(rnd() * 4)), x = CELL * Math.floor(rnd() * cw), y = CELL * Math.floor(rnd() * ch);
        const col = rnd() < 0.5 ? pale : hot;
        for (let wx = -P; wx <= P; wx += P) {
          c.fillStyle = 'rgb(255,40,120)'; c.fillRect(x + wx - CELL, y, CELL, h);
          c.fillStyle = 'rgb(40,220,255)'; c.fillRect(x + wx + w, y, CELL, h);
          c.fillStyle = 'rgb(' + col.join() + ')'; c.fillRect(x + wx, y, w, h);
        }
      }
    } else if (p.pattern === 'relief' || p.pattern === 'slick' || p.pattern === 'gummy') {
      // Puffy relief. A worm field is inflated into rounded ridges, lit from the upper left, given a cast shadow and
      // a red/blue colour fringe at every edge. relief: palette = [ridge, ridge glow, ground, highlight].
      // slick: the palette cycles across the height like an oil film. gummy: pale blobs with eye holes over a
      // spotted ground, palette = [blob, blob shade, ground, spots].
      const kind = p.pattern, pal = p.palette.map(hexRGB), sc = Math.max(0.6, p.size);
      const r1 = Math.max(2, Math.round((kind === 'gummy' ? 5 : 4) * sc)), r2 = Math.round(r1 * 2.3);
      const f = wormField(rnd, P, PH, r1, r2), g = kind === 'relief' ? null : (kind === 'slick' ? wormField(rnd, P, PH, r1 * 3, r1 * 6) : wormField(rnd, P, PH, Math.max(1, r1 >> 1), r1 + 1));
      const n = P * PH, m = new Float32Array(n);
      for (let i = 0; i < n; i++) m[i] = sstep(-0.2, 0.5, f[i]);
      const img = c.createImageData(P, PH), d = img.data;
      const A = pal[0], B = pal[1 % pal.length], G = pal[2 % pal.length], Hc = pal[3 % pal.length];
      const gl = 0.299 * G[0] + 0.587 * G[1] + 0.114 * G[2], grain = kind === 'gummy' ? 6 : (gl < 40 ? 34 : 12);
      const wrap = function (x) { return ((x % P) + P) % P; };
      for (let y = 0; y < PH; y++) {
        const yu = Math.max(0, y - 1), yd = Math.min(PH - 1, y + 1), ys = Math.max(0, y - 3);
        for (let x = 0; x < P; x++) {
          const i = y * P + x, o = i * 4;
          const light = (m[yu * P + wrap(x - 1)] - m[yd * P + wrap(x + 1)]) * 2.2;       // + on upper-left slopes
          const shadow = m[ys * P + wrap(x - 3)];                                         // what stands up-left of here
          const nz = (rnd() - 0.5) * grain;
          for (let k = 0; k < 3; k++) {
            const mm = m[y * P + wrap(x + (k - 1) * 2)];                                  // R, G, B sampled 2 px apart
            let top, ground;
            if (kind === 'slick') {      // an oil film: the palette cycles slowly across the surface and with the height
              const q = ((g[i] * 0.42 + f[i] * 0.16 + light * 0.1 + y / PH * 1.5) % 1 + 1) % 1 * pal.length, i0 = Math.floor(q) % pal.length, fr = q - Math.floor(q);
              top = pal[i0][k] + (pal[(i0 + 1) % pal.length][k] - pal[i0][k]) * fr;
              ground = top * 0.1 + 4;
            } else if (kind === 'gummy') {
              top = A[k] + (B[k] - A[k]) * sstep(0.3, 1.6, f[i]) ;
              ground = g[i] > 0.15 ? Hc[k] : G[k];
            } else {
              top = A[k] + (B[k] - A[k]) * sstep(0.4, 1.8, f[i]);
              ground = G[k];
            }
            let v = ground * (1 - 0.5 * shadow * (1 - mm)) * (1 - mm) + top * mm;
            v *= 0.82 + 0.55 * light; if (light > 0.3) v += (255 - v) * Math.min(1, (light - 0.3) * 1.6) * (kind === 'relief' ? 0.75 : 0.9);
            d[o + k] = v + nz;
          }
          d[o + 3] = 255;
        }
      }
      c.putImageData(img, 0, 0);
      if (kind === 'gummy') {       // eye holes: one at the crown of each blob
        const R = 6;
        for (let y = R; y < PH - R; y += 2) for (let x = 0; x < P; x += 2) {
          const v = f[y * P + x]; if (v < 1.25) continue; let top = true;
          for (let dy = -R; dy <= R && top; dy += 2) for (let dx = -R; dx <= R; dx += 2) if (f[(y + dy) * P + wrap(x + dx)] > v) { top = false; break; }
          if (!top) continue;
          for (let wx = -P; wx <= P; wx += P) {
            c.fillStyle = 'rgba(' + B.map(function (q) { return Math.round(q * 0.72); }).join() + ',1)'; c.beginPath(); c.arc(x + wx, y, 5.2 * sc, 0, TAU); c.fill();
            c.fillStyle = 'rgb(' + Hc.join() + ')'; c.beginPath(); c.arc(x + wx + 0.6, y + 0.6, 3 * sc, 0, TAU); c.fill();
          }
        }
      }
    } else if (p.pattern === 'lattice') {
      // a cell lattice with fat raised walls and loose pills in every cell. palette = [wall, wall shine, floor, pills]
      const pal = p.palette.map(hexRGB), Wc = pal[0], Sh = pal[1 % pal.length], Fl = pal[2 % pal.length], Pc = pal[3 % pal.length];
      const nx = Math.max(2, Math.round(P / (30 * Math.max(0.6, p.size)))), cs = P / nx, ny = Math.ceil(PH / cs) + 1;
      const sx = new Float32Array(nx * ny), sy = new Float32Array(nx * ny);
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { sx[j * nx + i] = (i + 0.15 + 0.7 * rnd()) * cs; sy[j * nx + i] = (j + 0.15 + 0.7 * rnd()) * cs; }
      const hgt = new Float32Array(P * PH), wall = cs * 0.2;
      for (let y = 0; y < PH; y++) for (let x = 0; x < P; x++) {
        const ci = Math.floor(x / cs), cj = Math.floor(y / cs); let d1 = 1e9, d2 = 1e9;
        for (let dj = -1; dj <= 1; dj++) { const j = cj + dj; if (j < 0 || j >= ny) continue;
          for (let di = -1; di <= 1; di++) { const ii = ci + di, iw = ((ii % nx) + nx) % nx, px0 = sx[j * nx + iw] + (ii - iw) * cs, dx = x - px0, dy = y - sy[j * nx + iw], dd = Math.sqrt(dx * dx + dy * dy);
            if (dd < d1) { d2 = d1; d1 = dd; } else if (dd < d2) d2 = dd; } }
        hgt[y * P + x] = 1 - sstep(0, wall, d2 - d1);
      }
      const img = c.createImageData(P, PH), d = img.data, wrap = function (x) { return ((x % P) + P) % P; };
      for (let y = 0; y < PH; y++) { const yu = Math.max(0, y - 1), yd = Math.min(PH - 1, y + 1), ys = Math.max(0, y - 3);
        for (let x = 0; x < P; x++) {
          const i = y * P + x, o = i * 4, mm = hgt[i], light = (hgt[yu * P + wrap(x - 1)] - hgt[yd * P + wrap(x + 1)]) * 2.4, shadow = hgt[ys * P + wrap(x - 3)], nz = (rnd() - 0.5) * 10;
          for (let k = 0; k < 3; k++) {
            let v = Fl[k] * (1 - 0.5 * shadow * (1 - mm)) * (1 - mm) + Wc[k] * mm;
            v *= 0.8 + 0.6 * light; if (light > 0.25) v += (Sh[k] - v) * Math.min(1, (light - 0.25) * 2);
            d[o + k] = v + nz;
          }
          d[o + 3] = 255;
        } }
      c.putImageData(img, 0, 0);
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const cnt = 2 + Math.floor(rnd() * 3);
        for (let q = 0; q < cnt; q++) {
          const ang = rnd() * TAU, rr = rnd() * cs * 0.2, x = sx[j * nx + i] + Math.cos(ang) * rr, y = sy[j * nx + i] + Math.sin(ang) * rr, rot = rnd() * Math.PI, len = cs * (0.1 + 0.07 * rnd()), wid = cs * 0.065;
          for (let wx = -P; wx <= P; wx += P) {
            c.fillStyle = 'rgba(40,20,0,0.45)'; c.beginPath(); c.ellipse(x + wx + 1.5, y + 1.5, len, wid, rot, 0, TAU); c.fill();
            c.fillStyle = 'rgb(' + Pc.join() + ')'; c.beginPath(); c.ellipse(x + wx, y, len, wid, rot, 0, TAU); c.fill();
          }
        }
      }
    } else if (p.pattern === 'enamel') {
      // glossy enamel on speckled black: fat scalloped caterpillars, ringed dots and star speckle, in the palette
      const pal = p.palette, sc = Math.max(0.6, p.size);
      c.fillStyle = '#06060a'; c.fillRect(0, 0, P, PH);
      const stars = Math.round(P * PH / 60);
      for (let i = 0; i < stars; i++) { const r = rnd() < 0.85 ? 1 : 2; c.fillStyle = rnd() < 0.8 ? '#f4f4ff' : pal[Math.floor(rnd() * pal.length)]; c.fillRect(Math.floor(rnd() * P), Math.floor(rnd() * PH), r, r); }
      const each = function (x, y, fn) { for (let wx = -P; wx <= P; wx += P) fn(x + wx, y); };
      const chains = Math.round(P * PH / 620 * p.density);
      for (let i = 0; i < chains; i++) {
        const col = pal[Math.floor(rnd() * pal.length)], r = (5 + rnd() * 5) * sc, len = 2 + Math.floor(rnd() * 4), x0 = rnd() * P, y0 = rnd() * PH; let ang = rnd() * TAU; const bend = (rnd() - 0.5) * 0.9;
        const pts = []; let x = x0, y = y0;
        for (let k = 0; k < len; k++) { pts.push([x, y]); x += Math.cos(ang) * r * 1.35; y += Math.sin(ang) * r * 1.35; ang += bend; }
        if (rnd() < 0.3) { pts.length = 1; }                                             // a lone dot with a ring
        pts.forEach(function (q) { each(q[0], q[1], function (X, Y) { c.fillStyle = '#000'; c.beginPath(); c.arc(X, Y, r + 2.2, 0, TAU); c.fill(); }); });
        pts.forEach(function (q) { each(q[0], q[1], function (X, Y) { c.fillStyle = col; c.beginPath(); c.arc(X, Y, r, 0, TAU); c.fill(); }); });
        pts.forEach(function (q) { each(q[0], q[1], function (X, Y) {
          c.fillStyle = 'rgba(0,0,0,0.28)'; c.beginPath(); c.arc(X + r * 0.22, Y + r * 0.26, r * 0.72, 0, TAU); c.fill();
          c.fillStyle = col; c.beginPath(); c.arc(X - r * 0.08, Y - r * 0.1, r * 0.72, 0, TAU); c.fill();
          c.fillStyle = 'rgba(255,255,255,0.85)'; c.beginPath(); c.ellipse(X - r * 0.38, Y - r * 0.42, r * 0.26, r * 0.15, -0.7, 0, TAU); c.fill();
        }); });
        if (pts.length === 1) each(x0, y0, function (X, Y) { c.fillStyle = '#000'; c.beginPath(); c.arc(X, Y, r * 0.42, 0, TAU); c.fill(); c.fillStyle = pal[Math.floor(rnd() * pal.length)]; c.beginPath(); c.arc(X, Y, r * 0.22, 0, TAU); c.fill(); });
      }
    } else if (Engine.PATTERNS[p.pattern]) {
      // plug-in pattern (see patterns_x.js): draws the whole strip into c. It must tile left to right.
      Engine.PATTERNS[p.pattern]({ c: c, P: P, PH: PH, rnd: rnd, p: p, pal: p.palette.map(hexRGB), hex: p.palette, size: Math.max(0.5, p.size), density: p.density, pic: pic | 0,
        wormField: wormField, blurWrap: blurWrap, sstep: sstep });
    } else if (p.pattern === 'art' && this.art) {
      // the user's own picture as the strip: scaled to the repeat width, stacked down the frame (every other
      // copy flipped so rows join), with the right edge cross-faded into the left so the strip tiles
      const im = this.art, iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, ov = Math.round(P * 0.14);
      const tw = P + ov, th = Math.max(8, Math.round(tw * ih / iw));
      const tile = document.createElement('canvas'); tile.width = tw; tile.height = PH; const tc = tile.getContext('2d');
      for (let y = 0, k = 0; y < PH; y += th, k++) {
        tc.save(); if (k & 1) { tc.translate(0, y * 2 + th); tc.scale(1, -1); }
        tc.drawImage(im, 0, y, tw, th); tc.restore();
      }
      c.drawImage(tile, 0, 0);
      const fade = document.createElement('canvas'); fade.width = ov; fade.height = PH; const fc = fade.getContext('2d');
      fc.drawImage(tile, P, 0, ov, PH, 0, 0, ov, PH);
      fc.globalCompositeOperation = 'destination-in';
      const g = fc.createLinearGradient(0, 0, ov, 0); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      fc.fillStyle = g; fc.fillRect(0, 0, ov, PH);
      c.drawImage(fade, 0, 0);
    } else {
      // the current carrier, scattered densely and wrapped across the strip edges
      const car = CARRIERS[p.carrier], s = p.size, pal = p.palette, sp = this.sprites;
      c.fillStyle = p.ground; c.fillRect(0, 0, P, PH);
      const n = Math.round(1.5 * p.density * P * PH / (car.foot * s * s)), per = Math.ceil(n / BATCHES);
      c.lineCap = car.cap || 'butt'; c.lineJoin = car.join || 'miter'; if (car.kind === 'stroke') c.lineWidth = car.lw * s;
      for (let b = 0; b < BATCHES; b++) {
        c.strokeStyle = c.fillStyle = pal[b % pal.length];
        if (car.kind !== 'sprite') c.beginPath();
        for (let i = 0; i < per; i++) {
          const x = rnd() * P, y = rnd() * PH, a = rnd() * Math.PI, f = rnd(), gi = Math.floor(rnd() * 97);
          for (let wx = -P; wx <= P; wx += P) for (let wy = -PH; wy <= PH; wy += PH) {
            if (car.kind !== 'sprite') shape(c, p.carrier, x + wx, y + wy, a, f, s);
            else if (sp) {
              const col = (gi % sp.count) * ROT + ((a * 2.5464) | 0);
              c.drawImage(sp.cv, col * sp.cell, (b % pal.length) * sp.cell, sp.cell, sp.cell, (x + wx - sp.cell / 2) | 0, (y + wy - sp.cell / 2) | 0, sp.cell, sp.cell);
            }
          }
        }
        if (car.kind === 'stroke') c.stroke(); else if (car.kind === 'fill') c.fill();
      }
    }
    this._pat = { key: key, P: P, PH: PH, px: new Uint32Array(c.getImageData(0, 0, P, PH).data.buffer) };
    return this._pat;
  };

  // separable helpers on the half-size depth map
  function boxBlur(src, dst, tmp, w, h, R) {
    const win = 2 * R + 1;
    for (let y = 0; y < h; y++) {
      let acc = 0; const row = y * w;
      for (let x = -R; x <= R; x++) acc += src[row + Math.min(w - 1, Math.max(0, x))];
      for (let x = 0; x < w; x++) { tmp[row + x] = acc / win; acc += src[row + Math.min(w - 1, x + R + 1)] - src[row + Math.max(0, x - R)]; }
    }
    for (let x = 0; x < w; x++) {
      let acc = 0;
      for (let y = -R; y <= R; y++) acc += tmp[Math.min(h - 1, Math.max(0, y)) * w + x];
      for (let y = 0; y < h; y++) { dst[y * w + x] = acc / win; acc += tmp[Math.min(h - 1, y + R + 1) * w + x] - tmp[Math.max(0, y - R) * w + x]; }
    }
  }
  function dilate(src, dst, tmp, w, h, R) {
    for (let y = 0; y < h; y++) { const row = y * w;
      for (let x = 0; x < w; x++) { let m = 0; const a = Math.max(0, x - R), b = Math.min(w - 1, x + R); for (let k = a; k <= b; k++) if (src[row + k] > m) m = src[row + k]; tmp[row + x] = m; } }
    for (let y = 0; y < h; y++) { const a = Math.max(0, y - R), b = Math.min(h - 1, y + R);
      for (let x = 0; x < w; x++) { let m = 0; for (let k = a; k <= b; k++) if (tmp[k * w + x] > m) m = tmp[k * w + x]; dst[y * w + x] = m; } }
  }

  Engine.prototype.renderStereo = function (frame, pic) {
    const p = this.p, ctx = this.ctx, W = this.W, H = this.H, mw = this.mw, mh = this.mh, lum = this.lum;
    const P = Math.max(40, Math.round(p.repeat)) & ~1, maxShift = Math.max(1, Math.round(P * p.relief)), half = P >> 1;
    const pat = this.buildPattern(P, H, pic), px = pat.px;

    // depth from the source brightness. Thin parts are fattened first (a line narrower than the depth step cannot be
    // fused), then every edge is eased into a slope about 24 px wide, so the pattern stretches instead of tearing.
    const n = mw * mh;
    if (!this._d0 || this._d0.length !== n) { this._d0 = new Float32Array(n); this._d1 = new Float32Array(n); this._d2 = new Float32Array(n); this._sh = new Uint8Array(n); }
    const d0 = this._d0, d1 = this._d1, d2 = this._d2, sh = this._sh, F = p.source === 'text' ? 1 : Math.max(0, Math.round(p.fat));   // letters keep their counters
    for (let i = 0; i < n; i++) d0[i] = lum[i];
    if (F > 0) dilate(d0, d1, d2, mw, mh, F); else d1.set(d0);
    // puff: swell the shape like an inflated cushion. Wide parts rise to full height, thin parts and rims stay lower.
    const isText = p.source === 'text';   // letters stay flat and crisp: puffing and wide slopes melt the strokes together
    const puff = isText ? 0 : Math.min(1, Math.max(0, +p.puff || 0));
    if (puff > 0) {
      if (!this._d3 || this._d3.length !== n) this._d3 = new Float32Array(n);
      const big = this._d3; boxBlur(d1, d0, d2, mw, mh, 9); boxBlur(d0, big, d2, mw, mh, 9);
      for (let i = 0; i < n; i++) d1[i] *= 1 - puff + puff * Math.min(1, big[i] / 255 * 1.2);
    }
    const R = isText ? Math.min(+p.textsoft >= 0 ? +p.textsoft : 4, Math.max(0, Math.round(p.soft))) : Math.max(0, Math.round(p.soft));
    if (R > 0) { boxBlur(d1, d0, d2, mw, mh, R); boxBlur(d0, d1, d2, mw, mh, R); }
    const k = maxShift / 255;
    for (let i = 0; i < n; i++) sh[i] = d1[i] * k + 0.5;

    if (!this._img || this._img.width !== W || this._img.height !== H) this._img = ctx.createImageData(W, H);
    const out = new Uint32Array(this._img.data.buffer), c0 = (W - P) >> 1;
    let odd = 0;   // odd screen rows sit between two map rows: use their mean, so slopes step half as coarsely
    const at = function (mrow, x) { const i = mrow + Math.min(mw - 1, Math.max(0, x >> 1)); return odd ? (sh[i] + sh[i + odd] + 1) >> 1 : sh[i]; };
    for (let y = 0; y < H; y++) {
      const row = y * W, mrow = (y >> 1) * mw, prow = y * P;
      odd = (y & 1) && (y >> 1) < mh - 1 ? mw : 0;
      for (let x = 0; x < P; x++) out[row + c0 + x] = px[prow + x];          // seed strip in the middle
      // Two pixels that show the same point sit (P - shift) apart, centred on that point. Look the depth up at the
      // centre of the pair: first guess the flat-background centre, then correct it once with the depth found there.
      for (let x = c0 + P - maxShift; x < c0 + P; x++) {                     // pairs that lie wholly inside the seed
        let d = at(mrow, x - half); d = at(mrow, x - ((P - d) >> 1)); if (d > 0 && x - P + d >= c0) out[row + x] = out[row + x - P + d];
      }
      for (let x = c0 + P; x < W; x++) { let d = at(mrow, x - half); d = at(mrow, x - ((P - d) >> 1)); out[row + x] = out[row + x - P + d]; }   // grow right
      for (let x = c0 - 1; x >= 0; x--) { let d = at(mrow, x + half); d = at(mrow, x + ((P - d) >> 1)); out[row + x] = out[row + x + P - d]; }   // grow left
    }
    if (p.format === 'reel' && this.inner.width !== W) { this.inner.width = W; this.inner.height = H; }   // depth is built pixel by pixel, so it stays at 632 wide and the frame enlarges it
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
    ctx.putImageData(this._img, 0, 0);
    if (p.guides) {               // fuse these two dots into three and the picture locks in
      for (let i = -1; i <= 1; i += 2) {
        ctx.beginPath(); ctx.arc(W / 2 + i * P / 2, 40, 11, 0, TAU);
        ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#000'; ctx.stroke();
      }
    }
    if (p.reveal > 0) {
      ctx.globalAlpha = p.reveal; ctx.imageSmoothingEnabled = true; ctx.drawImage(this.map, 0, 0, W, H); ctx.globalAlpha = 1;
    }
  };

  window.MotionOnly = Engine;
  Engine.PATTERNS = Engine.PATTERNS || {};
})();

/* patterns_x.js: plug-in strip patterns for the stereogram mode (see Engine.prototype.buildPattern).
   Each PAT.name(o) fills o.c, a canvas P wide and PH tall, with a strip that tiles left to right.
   o = { c, P, PH, rnd, p, pal ([r,g,b] arrays), hex, size, density, pic, wormField, blurWrap, sstep }.
   Depth is read from sideways offsets, so every pattern here is built from bold shapes about 15 to 40 px
   across with hard, high-contrast edges in every row. Light comes from the upper left. */
(function (PAT) {
  'use strict';
  const TAU = Math.PI * 2, WHITE = [255, 255, 255], BLACK = [0, 0, 0];
  const RAINBOW = [[255, 48, 64], [255, 150, 20], [255, 232, 40], [60, 220, 90], [40, 190, 255], [170, 90, 255]];

  function rgb(c) { return 'rgb(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ')'; }
  function rgba(c, a) { return 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + a + ')'; }
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function lumOf(c) { return 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]; }
  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  // run fn at x and at the wrapped copies that reach back into the strip
  function eachX(P, x, r, fn) { fn(x); if (x - r < 0) fn(x + P); if (x + r > P) fn(x - P); }
  function disc(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function hash3(a, b, s) { let h = (Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(s, 1274126177)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }

  // a worm field made on a coarse lw x lh grid and stretched to the strip: smooth, cheap, still tiles in x.
  // r1 and r2 are in coarse cells.
  function softField(o, lw, lh, r1, r2) {
    const P = o.P, PH = o.PH; lw = Math.max(4, lw | 0); lh = Math.max(4, lh | 0);
    const a = o.wormField(o.rnd, lw, lh, Math.max(1, Math.round(r1)), Math.max(2, Math.round(r2)));
    const out = new Float32Array(P * PH), kx = lw / P, ky = (lh - 1) / PH;
    const X0 = new Int32Array(P), X1 = new Int32Array(P), TX = new Float32Array(P);
    for (let x = 0; x < P; x++) { const fx = x * kx, x0 = Math.floor(fx); X0[x] = x0 % lw; X1[x] = (x0 + 1) % lw; TX[x] = fx - x0; }
    for (let y = 0; y < PH; y++) {
      const fy = y * ky, y0 = Math.floor(fy), ty = fy - y0, ra = y0 * lw, rb = Math.min(lh - 1, y0 + 1) * lw, row = y * P;
      for (let x = 0; x < P; x++) {
        const tx = TX[x], p = a[ra + X0[x]], q = a[ra + X1[x]], r = a[rb + X0[x]], s = a[rb + X1[x]];
        const u = p + (q - p) * tx, v = r + (s - r) * tx; out[row + x] = u + (v - u) * ty;
      }
    }
    return out;
  }

  // a glossy ball lit from the upper left, with a soft bounce light low on the right
  function ball(c, x, y, r, col) {
    if (r < 3) {
      c.fillStyle = rgb(col); disc(c, x, y, r);
      c.fillStyle = '#fff'; c.fillRect(Math.round(x - r * 0.55), Math.round(y - r * 0.6), 1, 1); return;
    }
    const g = c.createRadialGradient(x - r * 0.36, y - r * 0.4, r * 0.05, x - r * 0.1, y - r * 0.12, r * 1.12);
    g.addColorStop(0, rgb(mix(col, WHITE, 0.62))); g.addColorStop(0.34, rgb(col)); g.addColorStop(0.82, rgb(mix(col, BLACK, 0.42))); g.addColorStop(1, rgb(mix(col, BLACK, 0.62)));
    c.fillStyle = g; disc(c, x, y, r);
    c.strokeStyle = rgba(mix(col, WHITE, 0.45), 0.55); c.lineWidth = Math.max(1, r * 0.13);
    c.beginPath(); c.arc(x, y, r * 0.8, 0.12 * Math.PI, 0.52 * Math.PI); c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.92)'; c.beginPath(); c.ellipse(x - r * 0.38, y - r * 0.42, r * 0.25, r * 0.15, -0.7, 0, TAU); c.fill();
  }

  // dart throwing: circles of the given radius classes that do not overlap (x wraps). Returns [x, y, r, class].
  function pack(o, radii, tries, gap) {
    const P = o.P, PH = o.PH, rnd = o.rnd, B = 40, rows = Math.ceil(PH / B) + 1, bins = [], out = [];
    for (let i = 0; i < rows; i++) bins.push([]);
    for (let k = 0; k < radii.length; k++) {
      const r = radii[k], nTry = Math.round(tries[k]);
      for (let t = 0; t < nTry; t++) {
        const x = rnd() * P, y = rnd() * PH, j = Math.floor(y / B); let ok = true;
        for (let dj = -1; dj <= 1 && ok; dj++) {
          const b = bins[j + dj]; if (!b) continue;
          for (let q = 0; q < b.length; q++) {
            const e = b[q]; let dx = Math.abs(x - e[0]); if (dx > P / 2) dx = P - dx; const dy = y - e[1], rr = r + e[2] + gap;
            if (dx * dx + dy * dy < rr * rr) { ok = false; break; }
          }
        }
        if (ok) { const e = [x, y, r, k]; bins[j].push(e); out.push(e); }
      }
    }
    return out;
  }

  /* 1. zebra: op-art stripes that follow the contours of a smooth noise field. The field is stretched down the
     strip and rides on two full turns of phase across it, so the stripes swirl but never settle into horizontals.
     palette = [light, dark, accents...]: an occasional stripe is replaced by a sliver of the accents. */
  PAT.zebra = function (o) {
    const c = o.c, P = o.P, PH = o.PH, rnd = o.rnd, pal = o.pal, sc = o.size, sstep = o.sstep;
    const L = pal[0], D = pal[1 % pal.length], acc = pal.length > 2 ? pal.slice(2) : RAINBOW;
    const r1 = Math.max(3, Math.round(8 * sc));
    const f = softField(o, P >> 1, Math.ceil(PH / 2.7) + 2, r1, r1 * 2.2);
    const q = softField(o, P >> 2, Math.ceil(PH / 4) + 1, 3 * sc, 7 * sc);            // where the slivers go
    const K = 7.6, nc = rnd() < 0.5 ? 2 : -2, kx = TAU * nc / P, p0 = rnd() * TAU, cut = 1.25 - 0.3 * (o.density - 1);
    const img = c.createImageData(P, PH), d = img.data, nA = acc.length, sub = Math.min(3, nA), a0 = Math.floor(rnd() * nA);
    for (let y = 0; y < PH; y++) {
      const row = y * P, ru = (y > 0 ? y - 1 : y) * P, rd = (y < PH - 1 ? y + 1 : y) * P;
      for (let x = 0; x < P; x++) {
        const i = row + x, xl = x > 0 ? x - 1 : P - 1, xr = x < P - 1 ? x + 1 : 0;
        const gx = K * (f[row + xr] - f[row + xl]) * 0.5 + kx, gy = K * (f[rd + x] - f[ru + x]) * 0.5;
        const v = K * f[i] + kx * x + p0, g = Math.sqrt(gx * gx + gy * gy) + 1e-3;
        const t = clamp01(0.5 + Math.sin(v) / (g * 1.3));               // 1 on a light stripe, with a 1 px soft edge
        let top = L;
        if (q[i] > cut) {                                                // a lens-shaped sliver of colour down the middle of a light stripe
          const fr = v / TAU - Math.floor(v / TAU), wS = 0.5 * sstep(cut, cut + 0.7, q[i]), u = (fr - 0.25 + wS * 0.5) / wS;
          if (u > 0 && u < 1) top = acc[(a0 + Math.floor(u * sub)) % nA];
        }
        const o4 = i * 4;
        d[o4] = D[0] + (top[0] - D[0]) * t; d[o4 + 1] = D[1] + (top[1] - D[1]) * t; d[o4 + 2] = D[2] + (top[2] - D[2]) * t; d[o4 + 3] = 255;
      }
    }
    c.putImageData(img, 0, 0);
  };

  /* 2. cosmos: a black starfield packed with glossy balls, spotted white planets, rings and crosses.
     Objects sit on a jittered grid so that no part of the strip is left empty. palette = ball colours. */
  PAT.cosmos = function (o) {
    const c = o.c, P = o.P, PH = o.PH, rnd = o.rnd, pal = o.pal, sc = o.size;
    c.fillStyle = '#04040a'; c.fillRect(0, 0, P, PH);
    const stars = Math.round(P * PH / 38);
    for (let i = 0; i < stars; i++) {
      const b = 150 + Math.floor(rnd() * 105), big = rnd() < 0.1 ? 2 : 1;
      c.fillStyle = 'rgb(' + b + ',' + b + ',' + Math.min(255, b + 20) + ')'; c.fillRect(Math.floor(rnd() * P), Math.floor(rnd() * PH), big, big);
    }
    const nx = Math.max(2, Math.round(P / (21 * sc) * Math.sqrt(o.density))), cw = P / nx, ny = Math.ceil(PH / cw) + 1;
    const col = function () { return pal[Math.floor(rnd() * pal.length)]; };
    const list = [];
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) list.push([(i + 0.5 + (rnd() - 0.5) * 0.7) * cw, (j + 0.5 + (rnd() - 0.5) * 0.7) * cw, rnd()]);
    for (let k = list.length - 1; k > 0; k--) { const q = Math.floor(rnd() * (k + 1)), t = list[k]; list[k] = list[q]; list[q] = t; }
    list.forEach(function (it) {
      const x = it[0], y = it[1], kind = it[2];
      if (kind < 0.5) {                      // glossy ball
        const r = cw * (0.24 + 0.3 * rnd() * rnd() + (rnd() < 0.12 ? 0.18 : 0)), cc = col();
        eachX(P, x, r + 2, function (X) { c.fillStyle = '#000'; disc(c, X, y, r + 1.4); ball(c, X, y, r, cc); });
      } else if (kind < 0.64) {              // white planet with coloured polka dots
        const r = cw * (0.42 + 0.2 * rnd()), cc = col(), n = 5 + Math.floor(rnd() * 4), dots = [];
        for (let q = 0; q < n; q++) { const a = rnd() * TAU, rr = Math.sqrt(rnd()) * r * 0.95; dots.push([Math.cos(a) * rr, Math.sin(a) * rr, r * (0.16 + 0.12 * rnd())]); }
        eachX(P, x, r + 2, function (X) {
          c.fillStyle = '#000'; disc(c, X, y, r + 1.4);
          c.save(); c.beginPath(); c.arc(X, y, r, 0, TAU); c.clip();
          const g = c.createRadialGradient(X - r * 0.35, y - r * 0.4, r * 0.1, X, y, r * 1.1);
          g.addColorStop(0, '#ffffff'); g.addColorStop(0.55, '#f1efe6'); g.addColorStop(1, '#8f8ca0');
          c.fillStyle = g; c.fillRect(X - r, y - r, 2 * r, 2 * r);
          c.fillStyle = rgb(cc); dots.forEach(function (dd) { disc(c, X + dd[0], y + dd[1], dd[2]); });
          c.fillStyle = 'rgba(0,0,20,0.28)'; c.beginPath(); c.arc(X + r * 0.3, y + r * 0.35, r * 1.02, 0, TAU); c.arc(X - r * 0.12, y - r * 0.15, r * 0.98, 0, TAU, true); c.fill();
          c.restore();
        });
      } else if (kind < 0.8) {               // ring
        const r = cw * (0.2 + 0.14 * rnd()), cc = col(), lw = Math.max(2.4, cw * 0.13);
        eachX(P, x, r + 4, function (X) {
          c.lineWidth = lw + 2.6; c.strokeStyle = '#000'; c.beginPath(); c.arc(X, y, r, 0, TAU); c.stroke();
          c.lineWidth = lw; c.strokeStyle = rgb(cc); c.beginPath(); c.arc(X, y, r, 0, TAU); c.stroke();
          c.lineWidth = 1; c.strokeStyle = 'rgba(255,255,255,0.85)'; c.beginPath(); c.arc(X, y, r + lw * 0.2, 1.05 * Math.PI, 1.45 * Math.PI); c.stroke();
        });
      } else if (kind < 0.92) {              // cross
        const a = cw * (0.2 + 0.1 * rnd()), cc = rnd() < 0.4 ? WHITE : col(), rot = rnd() < 0.5 ? 0 : Math.PI / 4, lw = Math.max(2.6, cw * 0.14);
        eachX(P, x, a + 4, function (X) {
          for (let pass = 0; pass < 2; pass++) {
            c.lineCap = 'round'; c.lineWidth = pass ? lw : lw + 2.6; c.strokeStyle = pass ? rgb(cc) : '#000';
            c.beginPath();
            for (let q = 0; q < 2; q++) { const an = rot + q * Math.PI / 2, dx = Math.cos(an) * a, dy = Math.sin(an) * a; c.moveTo(X - dx, y - dy); c.lineTo(X + dx, y + dy); }
            c.stroke();
          }
          c.lineCap = 'butt';
        });
      } else {                               // a pinch of small balls
        const n = 2 + Math.floor(rnd() * 3);
        for (let q = 0; q < n; q++) {
          const a = rnd() * TAU, rr = cw * 0.3 * rnd(), r = cw * (0.1 + 0.1 * rnd()), cc = col(), xx = x + Math.cos(a) * rr, yy = y + Math.sin(a) * rr;
          eachX(P, xx, r + 2, function (X) { c.fillStyle = '#000'; disc(c, X, yy, r + 1); ball(c, X, yy, r, cc); });
        }
      }
    });
  };

  /* 3. chrome: liquid metal. A smooth height field is shaded by looking its slope up in a fake sky: hot white where
     it faces the light, sky colour above, a white horizon with a hard dark line under it, warm metal below.
     palette = [dark, metal mid, highlight, sky reflection]. */
  PAT.chrome = function (o) {
    const c = o.c, P = o.P, PH = o.PH, rnd = o.rnd, pal = o.pal, sc = o.size, sstep = o.sstep;
    const Dk = pal[0], Mid = pal[1 % pal.length], Hi = pal[2 % pal.length], Sky = pal[3 % pal.length];
    const r1 = Math.max(3, Math.round(6 * sc));
    const a = o.wormField(rnd, P, PH, r1, Math.round(r1 * 2.3)), b = softField(o, P >> 2, Math.ceil(PH / 4) + 1, 3 * sc, 7 * sc);
    const n = P * PH, h = a; for (let i = 0; i < n; i++) h[i] = a[i] + 0.9 * b[i];
    // the sky, indexed by slope along the light axis: 0 = facing away (down-right), 255 = facing the light
    const stops = [[0, Dk], [0.1, mix(Dk, Mid, 0.6)], [0.22, mix(Mid, Hi, 0.7)], [0.34, Mid], [0.44, mix(Dk, Mid, 0.25)], [0.475, Dk], [0.49, Hi], [0.54, mix(Sky, Hi, 0.55)], [0.67, Sky], [0.83, mix(Sky, Dk, 0.55)], [0.9, mix(Sky, Dk, 0.3)], [0.95, Hi], [1, WHITE]];
    const lut = new Float32Array(256 * 3);
    for (let i = 0, s = 0; i < 256; i++) {
      const t = i / 255; while (s < stops.length - 2 && t > stops[s + 1][0]) s++;
      const u = clamp01((t - stops[s][0]) / (stops[s + 1][0] - stops[s][0])), cc = mix(stops[s][1], stops[s + 1][1], u);
      lut[i * 3] = cc[0]; lut[i * 3 + 1] = cc[1]; lut[i * 3 + 2] = cc[2];
    }
    const img = c.createImageData(P, PH), d = img.data, gain = 3.1 * r1 / 6;
    for (let y = 0; y < PH; y++) {
      const row = y * P, ru = (y > 1 ? y - 2 : 0) * P, rd = (y < PH - 2 ? y + 2 : PH - 1) * P;
      for (let x = 0; x < P; x++) {
        const i = row + x, xl = x > 1 ? x - 2 : x - 2 + P, xr = x < P - 2 ? x + 2 : x + 2 - P;
        const gx = (h[row + xr] - h[row + xl]) * gain, gy = (h[rd + x] - h[ru + x]) * gain;
        const s = 0.95 * gx + 0.5 * gy, cr = 0.5 * gx - 0.95 * gy, t = s / Math.sqrt(1 + s * s);   // +1 faces the light, left and a little above
        const li = Math.max(0, Math.min(255, Math.round((t * 0.5 + 0.54 + cr * 0.02) * 255))) * 3;
        const cav = 0.42 + 0.58 * sstep(-1.9, -0.4, h[i]);                              // crevices fall dark
        const sp = Math.exp(-((t - 0.62) * (t - 0.62) * 22 + cr * cr * 2.2)) * 0.9;     // a hot glint on each crown
        const o4 = i * 4;
        d[o4] = lut[li] * cav + (255 - lut[li] * cav) * sp; d[o4 + 1] = lut[li + 1] * cav + (255 - lut[li + 1] * cav) * sp; d[o4 + 2] = lut[li + 2] * cav + (255 - lut[li + 2] * cav) * sp; d[o4 + 3] = 255;
      }
    }
    c.putImageData(img, 0, 0);
  };

  /* 4. bubbles: a puffy coloured skin crowded with domes, blisters and droplets. Each dome has a dark underside,
     a rim of glow along its lower edge and a small white glint. palette = [skin, shade, rim glow, highlight]. */
  PAT.bubbles = function (o) {
    const c = o.c, P = o.P, PH = o.PH, rnd = o.rnd, pal = o.pal, sc = o.size, sstep = o.sstep;
    const Skin = pal[0], Shade = pal[1 % pal.length], Rim = pal[2 % pal.length], Hi = pal[3 % pal.length];
    // the skin between the domes: low swells, lit from the upper left
    const f = softField(o, P >> 1, Math.ceil(PH / 2) + 1, 3 * sc, 7 * sc), n = P * PH;
    const img = c.createImageData(P, PH), d = img.data, deep = mix(Shade, BLACK, 0.55), up = mix(Skin, Shade, 0.78);
    for (let y = 0; y < PH; y++) {
      const row = y * P, ru = (y > 0 ? y - 1 : 0) * P, rd = (y < PH - 1 ? y + 1 : y) * P;
      for (let x = 0; x < P; x++) {
        const i = row + x, xl = x > 0 ? x - 1 : P - 1, xr = x < P - 1 ? x + 1 : 0;
        const light = (f[rd + xr] - f[ru + xl]) * 2.6, m = sstep(-1.2, 1.2, f[i]), k = 0.78 + 0.5 * light, o4 = i * 4;
        d[o4] = (deep[0] + (up[0] - deep[0]) * m) * k; d[o4 + 1] = (deep[1] + (up[1] - deep[1]) * m) * k; d[o4 + 2] = (deep[2] + (up[2] - deep[2]) * m) * k; d[o4 + 3] = 255;
      }
    }
    c.putImageData(img, 0, 0);
    const radii = [16, 12.5, 9.5, 7.2, 5.4, 4, 2.8].map(function (r) { return r * sc; }), area = P * PH * o.density;
    const tries = radii.map(function (r, k) { return area / (r * r) * [0.14, 0.2, 0.28, 0.3, 0.3, 0.26, 0.14][k]; });
    const list = pack(o, radii, tries, 0.6);
    const light = rgb(mix(Skin, Hi, 0.85)), pale = rgb(mix(Skin, Hi, 0.42)), skin = rgb(Skin), shade = rgb(Shade), rim = rgb(Rim), cast = rgba(mix(Shade, BLACK, 0.8), 0.85);
    list.forEach(function (e) {
      const y = e[1], r = e[2];
      eachX(P, e[0], r * 1.3 + 2, function (x) {
        c.fillStyle = cast; disc(c, x + r * 0.2, y + r * 0.26, r * 1.08);
        c.fillStyle = rim; disc(c, x, y, r);
        const bx = x - r * 0.1, by = y - r * 0.12, br = r * 0.85;
        if (r < 3.4 * sc) c.fillStyle = skin;
        else {
          const g = c.createRadialGradient(x - r * 0.34, y - r * 0.38, r * 0.04, bx, by, br);
          g.addColorStop(0, light); g.addColorStop(0.3, pale); g.addColorStop(0.62, skin); g.addColorStop(1, shade); c.fillStyle = g;
        }
        disc(c, bx, by, br);
        c.fillStyle = rgba(Hi, 0.95);
        if (r < 4.5) c.fillRect(Math.round(x - r * 0.5), Math.round(y - r * 0.55), 1.5, 1.5);
        else { c.beginPath(); c.ellipse(x - r * 0.4, y - r * 0.44, r * 0.26, r * 0.16, -0.7, 0, TAU); c.fill(); }
      });
    });
  };

  /* 5. maze: flat neon cut-outs. The strip is cut into zones; each zone is a flat ground with a fat marker line in
     another colour, either a wandering worm or a rounded maze, both with a black outline. No shading.
     palette = the colours; grounds and lines are paired for contrast. */
  PAT.maze = function (o) {
    const c = o.c, P = o.P, PH = o.PH, rnd = o.rnd, pal = o.pal, sc = o.size, n = P * PH;
    const r1 = Math.max(3, Math.round(4.6 * sc)), f = o.wormField(rnd, P, PH, r1, Math.round(r1 * 2.3));
    const g1 = softField(o, P >> 2, Math.ceil(PH / 4) + 1, 5 * sc, 11 * sc), g2 = softField(o, P >> 2, Math.ceil(PH / 4) + 1, 5 * sc, 11 * sc);
    const nx = Math.max(2, Math.round(P / (17 * sc))), cs = P / nx, ny = Math.ceil(PH / cs) + 1, half = cs / 2, lw = cs * 0.17;
    const orient = new Uint8Array(nx * ny); for (let i = 0; i < orient.length; i++) orient[i] = rnd() < 0.5 ? 1 : 0;
    // colours: every zone takes a ground, then the line colour that stands furthest from it in brightness
    const np = pal.length, off = Math.floor(rnd() * np), ground = [], line = [];
    for (let z = 0; z < 4; z++) {
      const G = pal[(z + off) % np], gl = lumOf(G);
      const rest = pal.filter(function (q) { return q !== G; }).sort(function (a, b) { return Math.abs(lumOf(b) - gl) - Math.abs(lumOf(a) - gl); });
      let Ln = rest.length ? rest[Math.min(rest.length - 1, z % 2)] : (gl > 128 ? BLACK : WHITE);
      if (rest.length && Math.abs(lumOf(Ln) - gl) < 45) Ln = rest[0];
      ground.push(G); line.push(Ln);
    }
    const kindOf = [0, 1, 1, 0], flip = rnd() < 0.5 ? 1 : 0;
    const img = c.createImageData(P, PH), d = img.data, cls = new Uint8Array(n);
    for (let y = 0; y < PH; y++) {
      const row = y * P, ru = (y > 0 ? y - 1 : 0) * P, rd = (y < PH - 1 ? y + 1 : y) * P, cj = Math.floor(y / cs), ly0 = y - cj * cs;
      for (let x = 0; x < P; x++) {
        const i = row + x, xl = x > 0 ? x - 1 : P - 1, xr = x < P - 1 ? x + 1 : 0;
        const a = g1[i], b = g2[i], z = (a > 0 ? 1 : 0) | (b > 0 ? 2 : 0);
        // distance to the nearest zone border, in px
        let ax = (g1[row + xr] - g1[row + xl]) * 0.5, ay = (g1[rd + x] - g1[ru + x]) * 0.5; const da = Math.abs(a) / (Math.sqrt(ax * ax + ay * ay) + 1e-4);
        ax = (g2[row + xr] - g2[row + xl]) * 0.5; ay = (g2[rd + x] - g2[ru + x]) * 0.5; const db = Math.abs(b) / (Math.sqrt(ax * ax + ay * ay) + 1e-4);
        const dz = da < db ? da : db;
        let dl;                                                      // signed distance to the edge of the marker line, + inside
        if (kindOf[z] ^ flip) {
          const fx = (f[row + xr] - f[row + xl]) * 0.5, fy = (f[rd + x] - f[ru + x]) * 0.5;
          dl = (f[i] - 0.05) / (Math.sqrt(fx * fx + fy * fy) + 1e-4) - 0.8;
        } else {
          const ci = Math.floor(x / cs); let lx = x - ci * cs; if (orient[cj * nx + ci]) lx = cs - lx;
          const d1 = Math.abs(Math.sqrt(lx * lx + ly0 * ly0) - half), d2 = Math.abs(Math.sqrt((cs - lx) * (cs - lx) + (cs - ly0) * (cs - ly0)) - half);
          dl = lw - (d1 < d2 ? d1 : d2);
        }
        const inL = clamp01(dl + 0.5), outL = 1 - clamp01(dl + 2.4), k = clamp01(dz - 1.3), G = ground[z], Ln = line[z], o4 = i * 4;
        d[o4] = (G[0] * outL + Ln[0] * inL) * k; d[o4 + 1] = (G[1] * outL + Ln[1] * inL) * k; d[o4 + 2] = (G[2] * outL + Ln[2] * inL) * k; d[o4 + 3] = 255;
        cls[i] = dz > 5 ? (dl < -6 ? 1 : dl > 4.2 ? 2 : 0) : 0;
      }
    }
    c.putImageData(img, 0, 0);
    // a few dots: black ones out on the open ground, and on the widest part of a line
    const pitch = 7 * sc, gx = Math.max(2, Math.round(P / pitch)), gw = P / gx, gy = Math.ceil(PH / gw);
    c.fillStyle = '#000';
    for (let j = 0; j < gy; j++) for (let i = 0; i < gx; i++) {
      const x = (i + 0.2 + 0.6 * rnd()) * gw, y = (j + 0.2 + 0.6 * rnd()) * gw, keep = rnd();
      if (y >= PH - 1) continue;
      const k = cls[Math.floor(y) * P + (Math.floor(x) % P)];
      if (k === 1 && keep < 0.75) eachX(P, x, 3, function (X) { disc(c, X, y, 1.9 * sc); });
      else if (k === 2 && keep < 0.6) eachX(P, x, 3, function (X) { disc(c, X, y, 1.5 * sc); });
    }
  };

  /* 6. pearls: soft cream bands and blobs on a starry black, with graduated strings of pearls winding through.
     palette = [cream, cream shade, pearl, star and accent]. */
  PAT.pearls = function (o) {
    const c = o.c, P = o.P, PH = o.PH, rnd = o.rnd, pal = o.pal, sc = o.size, sstep = o.sstep, n = P * PH;
    const Cr = pal[0], Sh = pal[1 % pal.length], Pe = pal[2 % pal.length], St = pal[3 % pal.length];
    const r1 = Math.max(3, Math.round(6 * sc)), f = o.wormField(rnd, P, PH, r1, Math.round(r1 * 2.2));
    const m = new Float32Array(n); for (let i = 0; i < n; i++) m[i] = sstep(0.0, 0.42, f[i]);
    const img = c.createImageData(P, PH), d = img.data;
    for (let y = 0; y < PH; y++) {
      const row = y * P, ru = (y > 1 ? y - 2 : 0) * P, rd = (y < PH - 2 ? y + 2 : PH - 1) * P;
      for (let x = 0; x < P; x++) {
        const i = row + x, xl = x > 1 ? x - 2 : x - 2 + P, xr = x < P - 2 ? x + 2 : x + 2 - P, mm = m[i], o4 = i * 4;
        if (mm < 0.004) {                                            // black, with star speckle
          const s = rnd(); let v0 = 3, v1 = 3, v2 = 7;
          if (s < 0.03) { const b = 120 + rnd() * 135; if (s < 0.006) { v0 = St[0]; v1 = St[1]; v2 = St[2]; } else { v0 = v1 = b; v2 = Math.min(255, b + 20); } }
          d[o4] = v0; d[o4 + 1] = v1; d[o4 + 2] = v2; d[o4 + 3] = 255; continue;
        }
        const light = (m[rd + xr] - m[ru + xl]) * 0.9 + (f[rd + xr] - f[ru + xl]) * 0.35;      // + on slopes that face the upper left
        const body = sstep(0.1, 1.5, f[i]), k = (0.8 + 0.42 * light) * mm, hi = light > 0.35 ? Math.min(1, (light - 0.35) * 1.5) * 0.7 * mm : 0;
        for (let q = 0; q < 3; q++) { const v = (Sh[q] + (Cr[q] - Sh[q]) * (0.35 + 0.65 * body)) * k; d[o4 + q] = v + (255 - v) * hi; }
        d[o4 + 3] = 255;
      }
    }
    c.putImageData(img, 0, 0);
    // pearl strings: smooth wandering paths, pearls swelling toward the middle of each string
    const strings = Math.round(P * PH / 5200 * o.density);
    for (let s = 0; s < strings; s++) {
      const cnt = 9 + Math.floor(rnd() * 12), r0 = (4.6 + 1.6 * rnd()) * sc; let x = rnd() * P, y = (s + rnd()) / strings * PH, ang = rnd() * TAU, turn = (rnd() - 0.5) * 0.5;
      const pts = [];
      for (let k = 0; k < cnt; k++) {
        const r = r0 * (0.62 + 0.38 * Math.sin(Math.PI * (k + 0.5) / cnt));
        pts.push([x, y, r]);
        const rn = r0 * (0.62 + 0.38 * Math.sin(Math.PI * (k + 1.5) / cnt));
        x += Math.cos(ang) * (r + rn) * 0.97; y += Math.sin(ang) * (r + rn) * 0.97; ang += turn; turn += (rnd() - 0.5) * 0.3; turn *= 0.92;
      }
      c.fillStyle = '#000';
      pts.forEach(function (q) { eachX(P, ((q[0] % P) + P) % P, q[2] + 2, function (X) { disc(c, X, q[1], q[2] + 1.3); }); });
      pts.forEach(function (q) { eachX(P, ((q[0] % P) + P) % P, q[2] + 2, function (X) { ball(c, X, q[1], q[2], Pe); }); });
    }
  };

  /* 7. holes: melted skin in a hot gradient down the strip, punched with dark holes of mixed sizes. Every hole
     keeps a shadowed upper lip and a lit lower rim; small raised ring craters sit between them.
     palette = [top, middle, bottom, hole, rim light]. */
  PAT.holes = function (o) {
    const c = o.c, P = o.P, PH = o.PH, rnd = o.rnd, pal = o.pal, sc = o.size, sstep = o.sstep, n = P * PH;
    const C0 = pal[0], C1 = pal[1 % pal.length], C2 = pal[2 % pal.length], Hole = pal.length > 3 ? pal[3] : mix(pal[0], BLACK, 0.9);
    const Hi = pal.length > 4 ? pal[4] : mix(C2, WHITE, 0.7);
    const w = softField(o, P >> 1, Math.ceil(PH / 2) + 1, 2 * sc, 5 * sc);
    const dep = new Float32Array(n), rim = new Float32Array(n);
    const radii = [13, 10, 7.6, 5.6, 5.2, 4.2, 3].map(function (r) { return r * sc; }), area = P * PH * o.density;
    const tries = radii.map(function (r, k) { return area / (r * r) * [0.07, 0.1, 0.16, 0.2, 0.12, 0.3, 0.3][k]; });
    const list = pack(o, radii, tries, 3.2);
    for (let q = 0; q < list.length; q++) {
      const e = list[q], cx = e[0], cy = e[1], r = e[2], crater = e[3] === 4, wob = r > 5 ? 1.7 : 0.8, R = r + 3 + wob * 2.6;
      const ya = Math.max(0, Math.floor(cy - R)), yb = Math.min(PH - 1, Math.ceil(cy + R)), xa = Math.floor(cx - R), xb = Math.ceil(cx + R);
      for (let y = ya; y <= yb; y++) for (let xx = xa; xx <= xb; xx++) {
        const x = xx < 0 ? xx + P : xx >= P ? xx - P : xx, i = y * P + x, dx = xx - cx, dy = y - cy, dd = Math.sqrt(dx * dx + dy * dy) + wob * w[i];
        if (crater) {
          const rr = r - 1.6, u = (dd - rr) / 1.9, b = Math.exp(-u * u); if (b > rim[i]) rim[i] = b;
          const v = (1 - sstep(rr - 3.4, rr - 1.2, dd)) * 0.95; if (v > dep[i]) dep[i] = v;
        } else { const v = 1 - sstep(r - 1.8, r + 1.2, dd); if (v > dep[i]) dep[i] = v; }
      }
    }
    const h = new Float32Array(n); for (let i = 0; i < n; i++) h[i] = 1 - dep[i] + 0.9 * rim[i] + 0.07 * w[i];
    const img = c.createImageData(P, PH), d = img.data, skin = [0, 0, 0];
    for (let y = 0; y < PH; y++) {
      const row = y * P, ru = (y > 0 ? y - 1 : 0) * P, rd = (y < PH - 1 ? y + 1 : y) * P, ru3 = (y > 2 ? y - 3 : 0) * P;
      for (let x = 0; x < P; x++) {
        const i = row + x, xl = x > 0 ? x - 1 : P - 1, xr = x < P - 1 ? x + 1 : 0, xl3 = x > 2 ? x - 3 : x - 3 + P;
        const light = (h[rd + xr] - h[ru + xl]) * 1.5, dp = dep[i], rm = rim[i], sh = rim[ru3 + xl3] * (1 - rm) * 0.4;
        const t = clamp01(y / PH + 0.03 * w[i]) * 2, A = t < 1 ? C0 : C1, B = t < 1 ? C1 : C2, u = t < 1 ? t : t - 1;
        const k = (0.84 + 0.5 * light) * (1 - sh), hi = light > 0.22 ? Math.min(1, (light - 0.22) * 1.7) : 0, o4 = i * 4;
        for (let q = 0; q < 3; q++) {
          let v = A[q] + (B[q] - A[q]) * u; v += (Hi[q] - v) * rm * 0.35;
          v = (v + (Hole[q] - v) * dp) * k; d[o4 + q] = v + (Hi[q] - v) * hi;
        }
        d[o4 + 3] = 255;
      }
    }
    c.putImageData(img, 0, 0);
  };

  /* 8. collage: everything at once. Warped cells cut the strip into patches with black outlines, and every patch
     gets a different filling: zebra stripes, flat neon with dots, starfield, checker, puffy worms.
     palette = the neon colours (black and white are added). */
  PAT.collage = function (o) {
    const c = o.c, P = o.P, PH = o.PH, rnd = o.rnd, pal = o.pal, sc = o.size, sstep = o.sstep, n = P * PH, np = pal.length;
    const f = o.wormField(rnd, P, PH, Math.max(3, Math.round(4 * sc)), Math.round(9.5 * sc));
    const wv = softField(o, P >> 1, Math.ceil(PH / 2) + 1, 4 * sc, 9 * sc);
    const m = new Float32Array(n); for (let i = 0; i < n; i++) m[i] = sstep(-0.2, 0.5, f[i]);
    const nx = Math.max(2, Math.round(P / (46 * sc))), cw = P / nx, chh = cw * 0.9, ny = Math.ceil(PH / chh) + 3, N = nx * ny;
    const sx = new Float32Array(N), sy = new Float32Array(N), typ = new Uint8Array(N), ca = new Uint8Array(N), cb = new Uint8Array(N), cosA = new Float32Array(N), sinA = new Float32Array(N), salt = new Int32Array(N);
    const t0 = Math.floor(rnd() * 5), order = [0, 1, 2, 3, 4];
    for (let k = 4; k > 0; k--) { const q = Math.floor(rnd() * (k + 1)), t = order[k]; order[k] = order[q]; order[q] = t; }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i, an = rnd() * Math.PI;
      sx[k] = (i + 0.18 + 0.64 * rnd()) * cw; sy[k] = (j - 1 + 0.18 + 0.64 * rnd()) * chh;
      typ[k] = order[(i + 2 * j + t0) % 5];
      ca[k] = Math.floor(rnd() * np); cb[k] = (ca[k] + 1 + Math.floor(rnd() * Math.max(1, np - 1))) % np;
      cosA[k] = Math.cos(an); sinA[k] = Math.sin(an); salt[k] = Math.floor(rnd() * 1e6);
    }
    const EW = nx + 2, EX = new Float32Array(EW * ny), EY = new Float32Array(EW * ny), EK = new Int32Array(EW * ny);   // each row with a wrapped copy at both ends
    for (let j = 0; j < ny; j++) for (let e = 0; e < EW; e++) { const i = e - 1, iw = ((i % nx) + nx) % nx; EX[j * EW + e] = sx[j * nx + iw] + (i - iw) * cw; EY[j * EW + e] = sy[j * nx + iw]; EK[j * EW + e] = j * nx + iw; }
    const img = c.createImageData(P, PH), d = img.data, amp = 5 * sc, col = [0, 0, 0];
    const pitchD = 9.5 * sc, pitchS = 11 * sc, pitchC = 9 * sc, kz = TAU / (15 * sc);
    for (let y = 0; y < PH; y++) {
      const row = y * P, ru = (y > 0 ? y - 1 : 0) * P, rd = (y < PH - 1 ? y + 1 : y) * P, row2 = Math.min(PH - 1, y + 53) * P;
      for (let x = 0; x < P; x++) {
        const i = row + x, w1 = wv[i], w2 = wv[row2 + (x + 37) % P];
        let px = x + amp * w1; const py = y + amp * w2, cj = Math.floor(py / chh) + 1;
        if (px < 0) px += P; else if (px >= P) px -= P;                                  // the strip wraps, so fold back into it
        const ci = Math.floor(px / cw);
        let d1 = 1e9, d2 = 1e9, k1 = 0, x1 = 0, y1 = 0, x2 = 0, y2 = 0;
        for (let j = cj > 0 ? cj - 1 : 0, je = cj < ny - 1 ? cj + 1 : ny - 1; j <= je; j++) {
          for (let e = j * EW + ci, ee = e + 3; e < ee; e++) {
            const qx = EX[e], qy = EY[e], ex = px - qx, ey = py - qy, dd = ex * ex + ey * ey;
            if (dd < d1) { d2 = d1; x2 = x1; y2 = y1; d1 = dd; k1 = EK[e]; x1 = qx; y1 = qy; } else if (dd < d2) { d2 = dd; x2 = qx; y2 = qy; }
          }
        }
        const sep = Math.sqrt((x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1)) + 1e-3, edge = (d2 - d1) / (2 * sep);     // px to the patch border
        const o4 = i * 4; d[o4 + 3] = 255;
        if (edge < 1.4) { d[o4] = d[o4 + 1] = d[o4 + 2] = 0; continue; }
        const lx = px - x1 - amp * 0.75 * w1, ly = py - y1 - amp * 0.75 * w2, u = lx * cosA[k1] + ly * sinA[k1], v = ly * cosA[k1] - lx * sinA[k1];
        const A = pal[ca[k1]], B = pal[cb[k1]], kind = typ[k1];
        if (kind === 0) {                       // zebra
          const t = clamp01(0.5 + Math.sin(u * kz + 1.7 * w2) * 1.5);
          col[0] = col[1] = 12 + 236 * t; col[2] = 12 + 228 * t;
        } else if (kind === 1) {                // flat neon with dots
          const gv = v / pitchD, r0 = Math.floor(gv), gu = u / pitchD + (r0 & 1) * 0.5, du = (gu - Math.floor(gu) - 0.5) * pitchD, dv = (gv - r0 - 0.5) * pitchD;
          const t = clamp01(pitchD * 0.3 - Math.sqrt(du * du + dv * dv) + 0.5), Dt = lumOf(A) > 140 ? BLACK : B;
          col[0] = A[0] + (Dt[0] - A[0]) * t; col[1] = A[1] + (Dt[1] - A[1]) * t; col[2] = A[2] + (Dt[2] - A[2]) * t;
        } else if (kind === 2) {                // starfield with bold stars
          const gi = Math.floor(lx / pitchS), gj = Math.floor(ly / pitchS), s = salt[k1];
          const qx = (gi + 0.25 + 0.5 * hash3(gi, gj, s)) * pitchS, qy = (gj + 0.25 + 0.5 * hash3(gi, gj, s + 1)) * pitchS, hr = hash3(gi, gj, s + 2);
          const rr = pitchS * (0.14 + 0.2 * hr), t = hr < 0.12 ? 0 : clamp01(rr - Math.sqrt((lx - qx) * (lx - qx) + (ly - qy) * (ly - qy)) + 0.5);
          const S = hr > 0.6 ? WHITE : pal[Math.floor(hr * 97) % np], sp = rnd() < 0.035 ? 150 + rnd() * 100 : 5;
          col[0] = sp + (S[0] - sp) * t; col[1] = sp + (S[1] - sp) * t; col[2] = sp + 4 + (S[2] - sp - 4) * t;
        } else if (kind === 3) {                // checker
          const t = clamp01(0.5 + Math.sin(u * Math.PI / pitchC) * Math.sin(v * Math.PI / pitchC) * 5), Bk = lumOf(A) > 140 ? BLACK : WHITE;
          col[0] = A[0] + (Bk[0] - A[0]) * t; col[1] = A[1] + (Bk[1] - A[1]) * t; col[2] = A[2] + (Bk[2] - A[2]) * t;
        } else {                                // puffy worms
          const xl = x > 0 ? x - 1 : P - 1, xr = x < P - 1 ? x + 1 : 0, mm = m[i], light = (m[rd + xr] - m[ru + xl]) * 2.2;
          const k = 0.82 + 0.55 * light, hi = light > 0.3 ? Math.min(1, (light - 0.3) * 1.6) * 0.8 : 0;
          const gk = (Math.abs(lumOf(A) - lumOf(B)) > 55 ? 1 : 0.12) * (1 - 0.55 * m[(y > 2 ? y - 3 : 0) * P + (x > 2 ? x - 3 : x - 3 + P)] * (1 - mm));
          for (let q = 0; q < 3; q++) { const g = B[q] * gk, vv = (g + (A[q] - g) * mm) * k; col[q] = vv + (255 - vv) * hi; }
        }
        const k = clamp01(edge - 1.4);
        d[o4] = col[0] * k; d[o4 + 1] = col[1] * k; d[o4 + 2] = col[2] * k;
      }
    }
    c.putImageData(img, 0, 0);
  };
  /* ---- art set: shapes inflated into soft relief and lit like frosted glass, jelly or wax --------------------
     Based on two of the owner's pieces: a milk-glass relief on black, and pale gummy blobs with pin holes on lilac.
     A pattern makes a coverage mask m (0..1), optional height changes and holes, and sculpt() lights it.
     palette = [body light, body shade, ground, accent] unless a pattern says otherwise. */
  function layer(o) {
    const cv = document.createElement('canvas'); cv.width = o.P; cv.height = o.PH;
    const c = cv.getContext('2d', { willReadFrequently: true }); c.fillStyle = '#000'; c.fillRect(0, 0, o.P, o.PH); c.lineCap = c.lineJoin = 'round';
    return { c: c, rep: function (fn) { for (let dx = -o.P; dx <= o.P; dx += o.P) { c.save(); c.translate(dx, 0); fn(c); c.restore(); } },
      mask: function () { const d = c.getImageData(0, 0, o.P, o.PH).data, m = new Float32Array(o.P * o.PH); for (let i = 0; i < m.length; i++) m[i] = d[i * 4] / 255; return m; },
      rgba: function () { return c.getImageData(0, 0, o.P, o.PH).data; } };
  }
  function sculpt(o, m, q) {
    const c = o.c, P = o.P, PH = o.PH, rnd = o.rnd, n = P * PH, t = new Float32Array(n), sstep = o.sstep, pal = o.pal;
    const A0 = q.A || pal[0], B0 = q.B || pal[1 % pal.length], G = q.G || pal[2 % pal.length], H = q.H || pal[3 % pal.length];
    const r = Math.max(1, Math.round(q.r || 2)), b = Float32Array.from(m), b2 = Float32Array.from(m);
    o.blurWrap(b, t, P, PH, r); o.blurWrap(b2, t, P, PH, Math.max(r + 1, Math.round(r * (q.dome || 2.6))));
    const h = new Float32Array(n), ex = q.extra, dark = q.dark, col = q.col, mat = q.mat || 'frost', gain = q.gain || 3.2, grain = q.grain === undefined ? 7 : q.grain;
    for (let i = 0; i < n; i++) h[i] = 0.62 * b[i] + 0.5 * b2[i] + (ex ? ex[i] : 0);
    const img = c.createImageData(P, PH), d = img.data, fleck = q.fleck || 0, seed = (rnd() * 1e6) | 0, A = [0, 0, 0], B = [0, 0, 0];
    for (let y = 0; y < PH; y++) {
      const yu = y > 0 ? y - 1 : 0, yd = y < PH - 1 ? y + 1 : y, ys = y > 4 ? y - 4 : 0;
      for (let x = 0; x < P; x++) {
        const i = y * P + x, xl = x > 0 ? x - 1 : P - 1, xr = x < P - 1 ? x + 1 : 0, xs = (x - 3 + P) % P;
        let light = (h[yd * P + xr] - h[yu * P + xl]) * gain; light = light > 1 ? 1 : light < -1 ? -1 : light;
        const mm = m[i], thick = b2[i], dk = dark ? dark[i] : 0, o4 = i * 4, nz = (rnd() - 0.5) * grain;
        if (col) { for (let k = 0; k < 3; k++) { A[k] = col[o4 + k]; B[k] = A[k] * 0.55; } } else { for (let k = 0; k < 3; k++) { A[k] = A0[k]; B[k] = B0[k]; } }
        const sh = b[ys * P + xs], isF = fleck && hash3(x >> 1, y >> 1, seed) < fleck;
        for (let k = 0; k < 3; k++) {
          let body, ground;
          if (mat === 'frost') {            // milk glass: soft, bright at the thin edges, a glow spilling onto the ground
            body = B[k] + (A[k] - B[k]) * clamp01(0.6 + 0.8 * light);
            body += (255 - body) * mm * (1 - thick) * 0.6;
            ground = G[k] + (A[k] - G[k]) * 0.2 * thick * (1 - mm);
          } else if (mat === 'jelly') {     // translucent: deeper in the middle, a glint up-left, light leaking out down-right
            const tk = sstep(0.35, 0.95, thick);
            body = (A[k] + (B[k] - A[k]) * tk * 0.9) * (0.9 + 0.34 * light);
            body += (255 - body) * sstep(0.3, 0.62, light) * 0.85;
            body += (Math.min(255, A[k] * 1.1) - body) * sstep(0.1, 0.5, -light) * (1 - tk) * 0.55;
            ground = G[k] * (1 - 0.45 * sh);
          } else {                          // wax: opaque and glossy
            body = B[k] + (A[k] - B[k]) * clamp01(0.55 + 0.62 * light);
            body *= 1 - 0.22 * sstep(0.2, 0.7, -light);
            body += (255 - body) * sstep(0.42, 0.7, light) * 0.9;
            ground = G[k] * (1 - 0.5 * sh);
          }
          if (isF) ground = ground * 0.35 + H[k] * 0.65;
          if (dk) body = body * (1 - dk) + (G[k] * 0.55 + B[k] * 0.12) * dk;
          d[o4 + k] = ground * (1 - mm) + body * mm + nz;
        }
        d[o4 + 3] = 255;
      }
    }
    c.putImageData(img, 0, 0);
  }
  function fieldMask(o, f, lo, hi) { const m = new Float32Array(f.length); for (let i = 0; i < m.length; i++) m[i] = o.sstep(lo, hi, f[i]); return m; }
  function soften(o, a, r) { const t = new Float32Array(a.length); o.blurWrap(a, t, o.P, o.PH, r); return a; }

  /* milk glass: frosted blobs on black, each with an engraved line that follows its own outline */
  PAT.milkglass = function (o) {
    const sc = o.size, r1 = Math.max(3, Math.round(5 * sc)), f = o.wormField(o.rnd, o.P, o.PH, r1, Math.round(r1 * 2.3));
    const m = fieldMask(o, f, -0.15, 0.2), ex = new Float32Array(f.length);
    for (let i = 0; i < ex.length; i++) { const u = (f[i] - 0.85) / 0.13; ex[i] = -0.2 * Math.exp(-u * u); }
    sculpt(o, m, { mat: 'frost', r: 2, extra: ex, gain: 3.4 });
  };

  /* frost curls: thick spirals and studs, like the curls pressed into the chest of the relief */
  PAT.frostcurl = function (o) {
    const sc = o.size, L = layer(o), rnd = o.rnd, sh = pack(o, [17 * sc, 12 * sc, 6.5 * sc], [o.PH * 0.6, o.PH * 1.6, o.PH * 4], 1.5);
    sh.forEach(function (s) {
      const x = s[0], y = s[1], r = s[2], rot = rnd() * TAU, dir = rnd() < 0.5 ? 1 : -1;
      L.rep(function (c) {
        c.fillStyle = c.strokeStyle = '#fff';
        if (s[3] === 2) { disc(c, x, y, r * 0.92); return; }
        const lw = r * 0.44, turns = s[3] === 0 ? 2.9 : 2.3, R = r - lw / 2; c.lineWidth = lw; c.beginPath();
        for (let k = 0; k <= 40; k++) { const u = k / 40, th = rot + dir * u * turns * Math.PI, rr = R * Math.pow(u, 0.85); if (k) c.lineTo(x + Math.cos(th) * rr, y + Math.sin(th) * rr); else c.moveTo(x, y); }
        c.stroke();
      });
    });
    sculpt(o, L.mask(), { mat: 'frost', r: 2, gain: 3.4 });
  };

  /* goggle eyes: domes with a ring and a pupil, after the eyes of the horned figure */
  PAT.goggles = function (o) {
    const sc = o.size, L = layer(o), C = layer(o), sh = pack(o, [19 * sc, 13 * sc, 7 * sc], [o.PH * 0.5, o.PH * 1.5, o.PH * 4], 1.5);
    sh.forEach(function (s) {
      const x = s[0], y = s[1], r = s[2];
      L.rep(function (c) { c.fillStyle = '#fff'; disc(c, x, y, r * 0.96); });
      if (s[3] < 2) C.rep(function (c) { c.strokeStyle = c.fillStyle = '#fff'; c.lineWidth = Math.max(2, r * 0.13); c.beginPath(); c.arc(x, y, r * 0.6, 0, TAU); c.stroke(); disc(c, x, y, r * 0.2); });
    });
    const cut = soften(o, C.mask(), 1), ex = new Float32Array(cut.length); for (let i = 0; i < ex.length; i++) ex[i] = -0.34 * cut[i];
    sculpt(o, L.mask(), { mat: 'frost', r: 2, extra: ex, gain: 3.2 });
  };

  /* horns: crescents and studs */
  PAT.horns = function (o) {
    const sc = o.size, L = layer(o), rnd = o.rnd, sh = pack(o, [18 * sc, 13 * sc, 6 * sc], [o.PH * 0.6, o.PH * 1.6, o.PH * 4], 1.5);
    sh.forEach(function (s) {
      const x = s[0], y = s[1], r = s[2], a = rnd() * TAU;
      L.rep(function (c) {
        c.fillStyle = '#fff'; if (s[3] === 2) { disc(c, x, y, r * 0.9); return; }
        c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); c.fillRect(x - r, y - r, 2 * r, 2 * r);
        c.fillStyle = '#000'; disc(c, x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5, r * 0.8); c.restore();
      });
    });
    sculpt(o, L.mask(), { mat: 'frost', r: 2, gain: 3.4 });
  };

  /* gummy bones: a pile of pale jelly bones with pin holes, over a coloured ground */
  PAT.gummybones = function (o) {
    const sc = o.size, L = layer(o), Hh = layer(o), rnd = o.rnd, P = o.P, PH = o.PH, N = Math.round(P * PH / (520 * sc * sc));
    for (let k = 0; k < N; k++) {
      const x = rnd() * P, y = rnd() * PH, a = rnd() * TAU, len = (12 + rnd() * 16) * sc, w = (13 + rnd() * 4) * sc, bulb = rnd() < 0.6;
      const dx = Math.cos(a) * len / 2, dy = Math.sin(a) * len / 2, hole = rnd() < 0.5;
      const shape = function (c, grow) {
        c.lineWidth = w + grow * 2; c.beginPath(); c.moveTo(x - dx, y - dy); c.lineTo(x + dx, y + dy); c.stroke();
        if (bulb) { disc(c, x - dx, y - dy, w * 0.72 + grow); disc(c, x + dx, y + dy, w * 0.72 + grow); }
      };
      L.rep(function (c) { c.fillStyle = c.strokeStyle = '#000'; shape(c, 2.2); c.fillStyle = c.strokeStyle = '#fff'; shape(c, 0); });
      Hh.rep(function (c) { c.fillStyle = c.strokeStyle = '#000'; shape(c, 2.2); if (hole) { c.fillStyle = '#fff'; disc(c, x + dx * 0.9, y + dy * 0.9, 2.8 * sc); } });
    }
    sculpt(o, L.mask(), { mat: 'jelly', r: 2, dome: 2.2, dark: soften(o, Hh.mask(), 1), fleck: 0.1, gain: 3.6 });
  };

  /* cookie cutters: flat blobs with a raised rim and a few dimples */
  PAT.cutters = function (o) {
    const sc = o.size, r1 = Math.max(3, Math.round(5 * sc)), f = o.wormField(o.rnd, o.P, o.PH, r1, Math.round(r1 * 2.4)), n = f.length;
    const m = fieldMask(o, f, -0.05, 0.22), ex = new Float32Array(n), Hh = layer(o), rnd = o.rnd;
    for (let i = 0; i < n; i++) { const u = (f[i] - 0.42) / 0.16; ex[i] = 0.26 * Math.exp(-u * u) - 0.1 * o.sstep(0.6, 1, f[i]); }
    for (let k = 0; k < n / 260; k++) { const x = (rnd() * o.P) | 0, y = (rnd() * o.PH) | 0; if (f[y * o.P + x] > 0.95) Hh.rep(function (c) { c.fillStyle = '#fff'; disc(c, x, y, 2.4 * sc); }); }
    sculpt(o, m, { mat: 'jelly', r: 2, extra: ex, dark: soften(o, Hh.mask(), 1), fleck: 0.1, gain: 4 });
  };

  /* wax drips: long glossy runs down the strip */
  PAT.waxdrip = function (o) {
    const sc = o.size, f = softField(o, o.P >> 1, Math.ceil(o.PH / 5) + 1, 2 * sc, 5 * sc);
    sculpt(o, fieldMask(o, f, -0.12, 0.18), { mat: 'wax', r: 2, dome: 2.4, fleck: 0.2, gain: 3.4 });
  };

  /* sea glass: frosted pebbles in several colours. palette = [glass, glass, glass, ground, glass] */
  PAT.seaglass = function (o) {
    const sc = o.size, L = layer(o), C = layer(o), rnd = o.rnd, pal = o.pal, cols = [pal[0], pal[1 % pal.length], pal[2 % pal.length], pal[4 % pal.length]];
    const sh = pack(o, [16 * sc, 11 * sc, 7 * sc, 4 * sc], [o.PH * 0.5, o.PH * 1.4, o.PH * 3, o.PH * 6], 1.6);
    sh.forEach(function (s) {
      const x = s[0], y = s[1], r = s[2], a = rnd() * TAU, k = 0.72 + rnd() * 0.26, cc = rgb(cols[(rnd() * cols.length) | 0]);
      L.rep(function (c) { c.fillStyle = '#fff'; c.beginPath(); c.ellipse(x, y, r, r * k, a, 0, TAU); c.fill(); });
      C.rep(function (c) { c.fillStyle = cc; c.beginPath(); c.ellipse(x, y, r + 1.5, r * k + 1.5, a, 0, TAU); c.fill(); });
    });
    sculpt(o, L.mask(), { mat: 'frost', r: 2, col: C.rgba(), G: pal[3 % pal.length], A: pal[0], H: pal[4 % pal.length], fleck: 0.12, gain: 3.2 });
  };

  /* glass noodles: two layers of soft tubes, one lying over the other */
  PAT.noodles = function (o) {
    const sc = o.size, r1 = Math.max(3, Math.round(6 * sc)), n = o.P * o.PH, sstep = o.sstep;
    const f = o.wormField(o.rnd, o.P, o.PH, r1, Math.round(r1 * 2.3)), g = o.wormField(o.rnd, o.P, o.PH, r1, Math.round(r1 * 2.3)), m = new Float32Array(n);
    for (let i = 0; i < n; i++) { const a = Math.abs(f[i]), b = Math.abs(g[i]), top = 1 - sstep(0.36, 0.5, a), under = (1 - sstep(0.36, 0.5, b)) * sstep(0.6, 0.76, a); m[i] = Math.max(top, under); }
    sculpt(o, m, { mat: 'jelly', r: 2, dome: 2, fleck: 0.08, gain: 3.8 });
  };

  /* knuckles: little rows of fingers, after the hands of the relief */
  PAT.knuckles = function (o) {
    const sc = o.size, L = layer(o), rnd = o.rnd, sh = pack(o, [19 * sc, 14 * sc, 6.5 * sc], [o.PH * 0.5, o.PH * 1.5, o.PH * 4], 1.5);
    sh.forEach(function (s) {
      const x = s[0], y = s[1], r = s[2], a = rnd() * Math.PI, nf = s[3] === 0 ? 4 : 3, lens = []; for (let k = 0; k < nf; k++) lens.push(0.72 + rnd() * 0.28);
      L.rep(function (c) {
        c.fillStyle = c.strokeStyle = '#fff'; if (s[3] === 2) { disc(c, x, y, r * 0.9); return; }
        const pitch = 2 * r * 0.9 / nf, w = pitch * 0.8, ux = Math.cos(a), uy = Math.sin(a), vx = -uy, vy = ux; c.lineWidth = w;
        for (let k = 0; k < nf; k++) {
          const off = (k - (nf - 1) / 2) * pitch, half = Math.max(0.1, Math.sqrt(Math.max(0, r * r * 0.92 - off * off)) * lens[k] - w / 2);
          c.beginPath(); c.moveTo(x + vx * off - ux * half, y + vy * off - uy * half); c.lineTo(x + vx * off + ux * half, y + vy * off + uy * half); c.stroke();
        }
      });
    });
    sculpt(o, L.mask(), { mat: 'frost', r: 2, dome: 2, gain: 3.5 });
  };
})(window.MotionOnly.PATTERNS);
