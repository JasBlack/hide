/* 3D figures: animated animals and a runner, hidden in motion noise.
   The look's own particles cover the ground, and more of the same are fixed to the body's skin, so each leg carries
   its own noise. Every particle is drawn whole and the body keeps just as many on screen as the ground has, so a
   paused frame is one even field at any turn; the animal shows only while it moves.
   three.js (vendored, about 150 KB gzipped) and the model load the first time a 3D figure is picked.
   In magic eye mode the figure gives its real depth: nearer parts rise further out of the page. */
(function (Engine) {
  'use strict';
  const F = Engine.FIGURES;
  const LIB = 'js/vendor/three-hide.js?v=d0e431b2';
  const DIR = 'models/';
  let FOLLOW = 0.45;                 // ground pace in follow mode, as a share of the gait's
  Engine.set3DFollow = function (v) { FOLLOW = v; };

  /* id, label, along = the axis the body runs along in the file, head = +1 or -1 (the end of that axis the head is
     on; 0 = find the head bone), acts = actions in the file, credit = shown under the figure for CC BY models */
  const ANIMALS = [
    ['horse', 'horse', 'z', 0, ['run', 'walk', 'jump', 'kick', 'headbutt', 'eat', 'idle']],
    ['deer', 'deer', 'z', 0, ['run', 'walk', 'jump', 'kick', 'headbutt', 'eat', 'idle']],
    ['stag', 'stag', 'z', 0, ['run', 'walk', 'jump', 'kick', 'headbutt', 'eat', 'idle']],
    ['wolf', 'wolf', 'z', 0, ['run', 'walk', 'jump', 'attack', 'eat', 'idle']],
    ['husky', 'husky', 'z', 0, ['run', 'walk', 'jump', 'attack', 'eat', 'idle']],
    ['shiba', 'shiba inu', 'z', 0, ['run', 'walk', 'jump', 'attack', 'eat', 'idle']],
    ['fox', 'fox', 'z', 0, ['run', 'walk', 'jump', 'attack', 'eat', 'idle']],
    ['tiger', 'tiger', 'z', 0, ['run'], '"Running Tiger" by Amil, CC BY 4.0'],
    ['panther', 'panther', 'x', 0, ['run', 'walk', 'sneak', 'jump', 'sit', 'idle'], '"Panther - red - animated" by nolanfa, CC BY 4.0'],
    ['leopard', 'leopard', 'x', 0, ['run'], '"Leopard Animation Run" by GremorySaiyan, CC BY 4.0'],
    ['rabbit', 'rabbit', 'z', 0, ['run'], '"Rabbit Rigged" by FourthGreen, CC BY 4.0'],
    ['trex', 'T. rex', 'z', 0, ['run', 'walk', 'jump', 'attack', 'idle']],
    ['raptor', 'raptor', 'z', 0, ['run', 'walk', 'jump', 'attack', 'idle']],
    ['parasaur', 'duck-billed dinosaur', 'z', 0, ['run', 'walk', 'jump', 'attack', 'idle']],
    ['shark', 'shark', 'z', 1, ['run']],
    ['dolphin', 'dolphin', 'z', 1, ['run']],
    ['fish', 'fish', 'z', 1, ['run']],
    ['seagull', 'seagull', 'x', 1, ['run'], '"Low-Poly Seagull Animated" by Jamie McFarlane, CC BY 4.0'],
    ['runner', 'runner', 'z', 1, ['run', 'jog', 'walk', 'crouch', 'dance', 'punch', 'roll', 'swim', 'idle']]
  ];
  const ACT_NAMES = { run: 'run', walk: 'walk', jog: 'jog', dance: 'dance', swim: 'swim', jump: 'jump', kick: 'kick', headbutt: 'headbutt',
    attack: 'attack', eat: 'eat', idle: 'stand still', sneak: 'sneak', sit: 'sit', crouch: 'crouch walk', punch: 'punch', roll: 'roll' };
  // swimmers and fliers sway and rise and fall a little as they go, so even a stiff body never sits still
  const SWIMMERS = { shark: 1, dolphin: 1, fish: 1, seagull: 1 };
  ANIMALS.forEach(function (a) {
    const id = 'a3_' + a[0];
    F[id] = {
      label: a[1] + ' (3D)', group: '3D: the noise rides on the body',
      three: { file: DIR + a[0] + '.glb', along: a[2], head: a[3], acts: a[4], credit: a[5] || '', swim: !!SWIMMERS[a[0]] },
      // magic eye: the figure's depth, nearest white. Plain noise until the model has loaded.
      draw: function (c, w, h, t) { depthInto(this, c, w, h, t); }
    };
  });
  Engine.FIGURE_ACTS = ACT_NAMES;

  // ---- loading ----------------------------------------------------------------------------------------------
  let libP = null, failed = false;
  function lib() {
    if (window.HIDE3D) return Promise.resolve(window.HIDE3D);
    if (libP) return libP;
    libP = new Promise(function (res, rej) {
      const s = document.createElement('script'); s.src = LIB;
      s.onload = function () { window.HIDE3D ? res(window.HIDE3D) : rej(new Error('3D library')); };
      s.onerror = function () { libP = null; rej(new Error('3D library')); };
      document.head.appendChild(s);
    });
    return libP;
  }
  const FLAT = new WeakSet();     // actions already pinned to the spot
  const models = {};               // file -> { p: promise, gltf }
  function model(file) {
    let m = models[file];
    if (!m) {
      m = models[file] = { gltf: null };
      m.p = lib().then(function (L) { return new L.GLTFLoader().loadAsync(file); })
        .then(function (g) { m.gltf = g; return g; }, function (e) { delete models[file]; throw e; });
    }
    return m;
  }
  function fig3(E) { const p = E.p, f = p.source === 'figure' && F[p.figure]; return f && f.three ? f : null; }
  Engine.ready3D = function (E) {
    const f = fig3(E); if (!f) return Promise.resolve(true);
    return model(f.three.file).p.then(function () { return true; }, function () { return false; });
  };
  Engine.supports3D = function () {
    if (Engine._gl3 !== undefined) return Engine._gl3;
    try { const c = document.createElement('canvas'); Engine._gl3 = !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { Engine._gl3 = false; }
    return Engine._gl3;
  };

  // ---- whole dots -----------------------------------------------------------------------------------------------
  // The ground is the engine's own particles for the look (its first layer), drawn whole and sliding with the path.
  // The body carries its own particles of the same kind, scattered evenly over its skin and fixed to it. In every
  // frame the body keeps just enough of them that the dots on screen are as dense on the body as on the ground:
  // a patch of skin seen edge on keeps few, one seen face on keeps many. Ground dots behind the body are left out.
  // Every dot is drawn whole and the two sets are drawn together, colour batch by colour batch, so a paused frame
  // has no outline, seam or stretched dot anywhere: only the movement shows the animal.
  function mulberry32(a) { return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const CS = 3;              // the body's cover and depth are worked out on a grid of CS x CS frame pixels
  const MARGIN = 1.6;        // skin dots laid down per dot needed face on at the closest framing, so stretched skin still has enough
  const NMAX = 150000;
  const NBX = [1, -1, 0, 0, 1, -1, 1, -1], NBY = [0, 0, 1, -1, 1, 1, -1, -1];
  const TOL0 = 0.75, TOLK = 0.5;   // depth slack, frame pixels: a fixed part and a part for slanted surfaces

  // The mesh as flat arrays: rest positions, skin weights, triangles and each triangle's area in the average pose.
  function geometry(T, meshes, refs) {
    let nv = 0, nt = 0;
    const parts = meshes.map(function (o) {
      const g = o.geometry, P = g.attributes.position, ix = g.index, n = ix ? ix.count / 3 : P.count / 3;
      const part = { o: o, v0: nv, nv: P.count, t0: nt, nt: n }; nv += P.count; nt += n; return part;
    });
    const pos = new Float32Array(nv * 3), sk = new Uint16Array(nv * 4), sw = new Float32Array(nv * 4);
    const tri = new Uint32Array(nt * 3), aref = new Float32Array(nt), weld = new Uint32Array(nv), seen = new Map();
    parts.forEach(function (q, mi) {
      const g = q.o.geometry, P = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, ix = g.index, ref = refs[mi];
      for (let i = 0; i < q.nv; i++) {
        const j = q.v0 + i;
        pos[j * 3] = P.getX(i); pos[j * 3 + 1] = P.getY(i); pos[j * 3 + 2] = P.getZ(i);
        // vertices split for seams count as one, so triangles that touch on the skin know they are neighbours
        const wk = mi + ':' + Math.round(ref[i * 3] * 1e4) + ',' + Math.round(ref[i * 3 + 1] * 1e4) + ',' + Math.round(ref[i * 3 + 2] * 1e4);
        let w = seen.get(wk); if (w === undefined) { w = j; seen.set(wk, w); } weld[j] = w;
        if (q.o.isSkinnedMesh && SI && SW) {
          let s = 0;
          for (let k = 0; k < 4; k++) { sk[j * 4 + k] = SI.getComponent(i, k); sw[j * 4 + k] = SW.getComponent(i, k); s += sw[j * 4 + k]; }
          if (s > 0) for (let k = 0; k < 4; k++) sw[j * 4 + k] /= s;
        } else { sk[j * 4] = 0; sw[j * 4] = 1; }
      }
      for (let t = 0; t < q.nt; t++) {
        const a = ix ? ix.getX(t * 3) : t * 3, b = ix ? ix.getX(t * 3 + 1) : t * 3 + 1, c = ix ? ix.getX(t * 3 + 2) : t * 3 + 2, k = q.t0 + t;
        tri[k * 3] = q.v0 + a; tri[k * 3 + 1] = q.v0 + b; tri[k * 3 + 2] = q.v0 + c;
        const ux = ref[b * 3] - ref[a * 3], uy = ref[b * 3 + 1] - ref[a * 3 + 1], uz = ref[b * 3 + 2] - ref[a * 3 + 2];
        const vx = ref[c * 3] - ref[a * 3], vy = ref[c * 3 + 1] - ref[a * 3 + 1], vz = ref[c * 3 + 2] - ref[a * 3 + 2];
        const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
        aref[k] = 0.5 * Math.sqrt(cx * cx + cy * cy + cz * cz);
      }
    });
    const nb = parts.map(function (q) { return q.o.isSkinnedMesh ? q.o.skeleton.bones.length : 1; });
    return {
      parts: parts, nv: nv, nt: nt, pos: pos, sk: sk, sw: sw, tri: tri, aref: aref, weld: weld,
      mats: parts.map(function (q, mi) { return new Float32Array(nb[mi] * 12); }),
      sx: new Float32Array(nv), sy: new Float32Array(nv), sd: new Float32Array(nv),
      thr: new Float32Array(nt), gr: new Float32Array(nt), pa: new Float32Array(nt), pb: new Float32Array(nt), pc: new Float32Array(nt), fac: new Uint8Array(nt),
      m1: new T.Matrix4(), m2: new T.Matrix4()
    };
  }

  // The skin's dots: spread evenly by area over the average pose, each with its own triangle, place in it, keep
  // threshold, angle, glyph and colour batch, all drawn from the same spreads as the ground's.
  function skinDots(E, S, cur, ppwMax) {
    const p = E.p, G = cur.geo, nb = E.batchStart.length - 1;
    const rho = E.n / (E.FW * E.FH);                                   // the ground's dots per frame pixel
    const key = [S.key, p.carrier, p.size, p.density, p.seed, p.levels, p.palette.length, p.glyphs, E.n, ppwMax.toFixed(2)].join('|');
    if (S.dotsKey === key) return S.dots;
    let A = 0; const cum = new Float64Array(G.nt);
    for (let t = 0; t < G.nt; t++) { A += G.aref[t]; cum[t] = A; }
    const N = Math.max(1, Math.min(NMAX, Math.ceil(rho * ppwMax * ppwMax * A * MARGIN)));
    const D = S.dots && S.dots.cap >= N ? S.dots : {
      cap: N, tri: new Uint32Array(N), b1: new Float32Array(N), b2: new Float32Array(N), u: new Float32Array(N),
      ang: new Float32Array(N), ph: new Float32Array(N), gly: new Uint8Array(N), bat: new Uint8Array(N),
      order: new Uint32Array(N), x: new Float32Array(N), y: new Float32Array(N), vis: new Uint8Array(N), start: new Uint32Array(nb + 1)
    };
    const rnd = mulberry32(p.seed * 7919 + 4243), ng = Math.max(1, Array.from(p.glyphs || 'X').length);
    for (let i = 0; i < N; i++) {
      const r = rnd() * A; let lo = 0, hi = G.nt - 1;
      while (lo < hi) { const mid = (lo + hi) >> 1; if (cum[mid] < r) lo = mid + 1; else hi = mid; }
      const r1 = Math.sqrt(rnd()), r2 = rnd();
      D.tri[i] = lo; D.b1[i] = r1 * (1 - r2); D.b2[i] = r1 * r2; D.u[i] = rnd();
      D.ang[i] = rnd() * Math.PI; D.ph[i] = rnd(); D.gly[i] = rnd() * ng | 0; D.bat[i] = rnd() * nb | 0;
    }
    const st = D.start; st.fill(0);
    for (let i = 0; i < N; i++) st[D.bat[i] + 1]++;
    for (let b = 0; b < nb; b++) st[b + 1] += st[b];
    const fill = st.slice(0, nb);
    for (let i = 0; i < N; i++) D.order[fill[D.bat[i]]++] = i;
    D.n = N; D.rho = rho; D.rhoW = N / A;
    S.dots = D; S.dotsKey = key;
    return D;
  }

  // One frame of the body: skin and project every vertex, lay the body's cover and nearest depth on the grid, then
  // keep the skin dots that are on the visible surface and pass their thinning test.
  function bodyFrame(E, S, cur, view, ppw) {
    const G = cur.geo, D = S.dots, W = E.W, H = E.H;
    const gw = Math.ceil(W / CS), gh = Math.ceil(H / CS);
    if (S.gw !== gw || S.gh !== gh) { S.gw = gw; S.gh = gh; S.cs = CS; S.zb = new Float32Array(gw * gh); S.zt = new Int32Array(gw * gh); S.cover = new Uint8Array(gw * gh); }
    const zb = S.zb, zt = S.zt, cover = S.cover; zb.fill(Infinity); cover.fill(0);
    const ctr = cur.ctr, rt = view.right, f = view.f, rx = rt.x * ppw, rz = rt.z * ppw, fx = f.x * ppw, fz = f.z * ppw;
    const ox = W / 2 - (ctr.x * rx + ctr.z * rz), oy = H / 2 + ctr.y * ppw, od = -(ctr.x * fx + ctr.z * fz);
    const pos = G.pos, sk = G.sk, sw = G.sw, sx = G.sx, sy = G.sy, sd = G.sd;
    // skinning, as the GPU does it: world = matrixWorld * bindMatrixInverse * sum(w * bone * boneInverse) * bindMatrix * rest
    G.parts.forEach(function (q, mi) {
      const o = q.o, M = G.mats[mi];
      if (o.isSkinnedMesh) {
        const bones = o.skeleton.bones, inv = o.skeleton.boneInverses;
        for (let j = 0; j < bones.length; j++) {
          G.m1.multiplyMatrices(o.matrixWorld, o.bindMatrixInverse).multiply(bones[j].matrixWorld).multiply(inv[j]).multiply(o.bindMatrix);
          const e = G.m1.elements; for (let k = 0; k < 12; k++) M[j * 12 + k] = e[k + ((k / 3) | 0)];
        }
      } else {
        const e = o.matrixWorld.elements; for (let k = 0; k < 12; k++) M[k] = e[k + ((k / 3) | 0)];
      }
      for (let v = q.v0, ve = q.v0 + q.nv; v < ve; v++) {
        const px = pos[v * 3], py = pos[v * 3 + 1], pz = pos[v * 3 + 2];
        let X = 0, Y = 0, Z = 0;
        for (let k = 0; k < 4; k++) {
          const w = sw[v * 4 + k]; if (w === 0) continue;
          const m = sk[v * 4 + k] * 12;
          X += w * (M[m] * px + M[m + 3] * py + M[m + 6] * pz + M[m + 9]);
          Y += w * (M[m + 1] * px + M[m + 4] * py + M[m + 7] * pz + M[m + 10]);
          Z += w * (M[m + 2] * px + M[m + 5] * py + M[m + 8] * pz + M[m + 11]);
        }
        sx[v] = ox + X * rx + Z * rz; sy[v] = oy - Y * ppw; sd[v] = od + X * fx + Z * fz;
      }
    });
    // the cover and nearest depth, sampled at the middle of each grid cell; each cell also keeps which way its
    // nearest triangle faces, so a dot counts only on the layer that is actually seen (this also copes with open
    // meshes and flipped triangles)
    const tri = G.tri, weld = G.weld, thr = G.thr, gr = G.gr, pa = G.pa, pb = G.pb, pc = G.pc, fac = G.fac, aref = G.aref, k0 = D.rho / D.rhoW;
    for (let t = 0; t < G.nt; t++) {
      const a = tri[t * 3], b = tri[t * 3 + 1], c = tri[t * 3 + 2];
      const x0 = sx[a], y0 = sy[a], x1 = sx[b], y1 = sy[b], x2 = sx[c], y2 = sy[c];
      const cr = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0), ar = cr < 0 ? -cr : cr;
      // keep share: the triangle's area on screen over the area it was given dots for
      thr[t] = aref[t] > 0 ? 0.5 * ar * k0 / aref[t] : 0;
      fac[t] = cr > 0 ? 1 : 2;
      if (ar < 1e-6) { gr[t] = 0; continue; }
      const d0 = sd[a], d1 = sd[b], d2 = sd[c];
      const ga = ((d1 - d0) * (y2 - y0) - (d2 - d0) * (y1 - y0)) / cr, gb = ((x1 - x0) * (d2 - d0) - (x2 - x0) * (d1 - d0)) / cr;
      // the triangle's depth plane, so a dot can be checked against the nearest surface exactly where it sits
      pa[t] = ga; pb[t] = gb; pc[t] = d0 - ga * x0 - gb * y0; gr[t] = Math.min(6, Math.sqrt(ga * ga + gb * gb));
      let cx0 = Math.ceil(Math.min(x0, x1, x2) / CS - 0.5), cx1 = Math.floor(Math.max(x0, x1, x2) / CS - 0.5);
      let cy0 = Math.ceil(Math.min(y0, y1, y2) / CS - 0.5), cy1 = Math.floor(Math.max(y0, y1, y2) / CS - 0.5);
      if (cx0 < 0) cx0 = 0; if (cy0 < 0) cy0 = 0; if (cx1 > gw - 1) cx1 = gw - 1; if (cy1 > gh - 1) cy1 = gh - 1;
      const ic = 1 / cr, fc = fac[t];
      for (let cy = cy0; cy <= cy1; cy++) {
        const py = (cy + 0.5) * CS;
        for (let cx = cx0; cx <= cx1; cx++) {
          const px = (cx + 0.5) * CS;
          const w0 = ((x2 - x1) * (py - y1) - (y2 - y1) * (px - x1)) * ic, w1 = ((x0 - x2) * (py - y2) - (y0 - y2) * (px - x2)) * ic, w2 = 1 - w0 - w1;
          if (w0 < 0 || w1 < 0 || w2 < 0) continue;
          const z = w0 * d0 + w1 * d1 + w2 * d2, at = cy * gw + cx;
          if (z < zb[at]) { zb[at] = z; zt[at] = t; cover[at] = fc; }
        }
      }
    }
    // the skin dots
    const n = D.n, dt = D.tri, b1 = D.b1, b2 = D.b2, u = D.u, X = D.x, Y = D.y, vis = D.vis;
    let kept = 0, cov = 0;
    for (let i = 0, e = gw * gh; i < e; i++) if (cover[i]) cov++;
    S.covered = cov;
    for (let i = 0; i < n; i++) {
      const t = dt[i]; vis[i] = 0;
      if (u[i] >= thr[t]) continue;
      const a = tri[t * 3], b = tri[t * 3 + 1], c = tri[t * 3 + 2], w1 = b1[i], w2 = b2[i], w0 = 1 - w1 - w2;
      const x = w0 * sx[a] + w1 * sx[b] + w2 * sx[c], y = w0 * sy[a] + w1 * sy[b] + w2 * sy[c];
      const cx = Math.floor(x / CS), cy = Math.floor(y / CS);
      if (cx < 0 || cy < 0 || cx >= gw || cy >= gh) continue;
      let at = cy * gw + cx;
      if (!cover[at]) {
        // the outline runs through this cell but missed its middle: the dot still counts, checked against a
        // neighbouring cell's surface. Ground dots are dropped by the middle of each cell, so over the outline as a
        // whole what one side gains the other loses and the edge keeps the ground's density.
        let nb = -1;
        for (let k = 0; k < 8 && nb < 0; k++) {
          const ux = cx + NBX[k], uy = cy + NBY[k];
          if (ux >= 0 && uy >= 0 && ux < gw && uy < gh && cover[uy * gw + ux]) nb = uy * gw + ux;
        }
        if (nb < 0) continue;
        at = nb;
      }
      if (cover[at] !== fac[t]) continue;
      // nearer than the cell's nearest surface (its plane, carried to the dot) plus a little slack for the bend
      // between neighbouring triangles: tight enough that a layer just under the skin is not counted twice
      const q = zt[at], dz = w0 * sd[a] + w1 * sd[b] + w2 * sd[c] - (pa[q] * x + pb[q] * y + pc[q]);
      if (dz > 0 && q !== t) {
        // a dot behind the nearest plane counts only if its triangle touches that one (the same skin, bending);
        // where two parts of the body meet or cross, only the nearer one shows
        if (dz > TOL0 + TOLK * CS * (gr[t] + gr[q])) continue;
        const wa = weld[a], wb = weld[b], wc = weld[c], qa = weld[tri[q * 3]], qb = weld[tri[q * 3 + 1]], qc = weld[tri[q * 3 + 2]];
        if (dz > TOL0 && wa !== qa && wa !== qb && wa !== qc && wb !== qa && wb !== qb && wb !== qc && wc !== qa && wc !== qb && wc !== qc) continue;
      }
      vis[i] = 1; X[i] = x; Y[i] = y; kept++;
    }
    return kept;
  }

  // Ground and body dots, drawn together colour batch by colour batch, each one whole.
  function drawDots(E, ctx, gx, gy, body) {
    const p = E.p, car = Engine.CARRIERS[p.carrier] || Engine.CARRIERS.sticks, kind = car.kind, carrier = p.carrier, s = p.size;
    const W = E.W, H = E.H, hk = E.hdScale(), pal = p.palette, nc = pal.length, sp = E.sprites, ROT = Engine.ROT;
    const x0 = E.x0, y0 = E.y0, ang = E.ang, ph = E.phase, gly = E.gly, order = E.order, bs = E.batchStart, n = E.n;
    const FW = E.FW, FH = E.FH, pad = E.pad, nb = bs.length - 1;
    const S = E._3d, cover = body ? S.cover : null, gw = S.gw, gh = S.gh, D = body ? S.dots : null;
    let ox = gx % FW, oy = gy % FH; if (ox < 0) ox += FW; if (oy < 0) oy += FH;
    ctx.setTransform(hk, 0, 0, hk, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = p.ground; ctx.fillRect(0, 0, W, H);
    ctx.lineCap = car.cap || 'butt'; ctx.lineJoin = car.join || 'miter';
    if (kind === 'stroke') ctx.lineWidth = car.lw * s;
    let ng = 0;
    for (let b = 0; b < nb; b++) {
      const row = b % nc;
      ctx.strokeStyle = ctx.fillStyle = pal[row];
      if (kind !== 'sprite') ctx.beginPath();
      for (let o = bs[b]; o < bs[b + 1]; o++) {
        const i = order[o]; if (i >= n) continue;          // the first layer only
        let x = x0[i] + ox, y = y0[i] + oy;
        if (x >= FW) x -= FW; if (y >= FH) y -= FH;
        x -= pad; y -= pad;
        if (cover) {
          const cx = Math.floor(x / CS), cy = Math.floor(y / CS);
          if (cx >= 0 && cy >= 0 && cx < gw && cy < gh && cover[cy * gw + cx]) continue;
        }
        ng++;
        if (kind !== 'sprite') Engine.shape(ctx, carrier, x, y, ang[i], ph[i], s);
        else if (sp) {
          const cell = sp.cell, col = (gly[i] % sp.count) * ROT + ((ang[i] * 2.5464) | 0);
          ctx.drawImage(sp.cv, col * cell, row * cell, cell, cell, (x - cell / 2) | 0, (y - cell / 2) | 0, cell, cell);
        }
      }
      if (D) {
        const dor = D.order, vis = D.vis, X = D.x, Y = D.y, da = D.ang, dp = D.ph, dg = D.gly;
        for (let o = D.start[b], oe = D.start[b + 1]; o < oe; o++) {
          const i = dor[o]; if (!vis[i]) continue;
          if (kind !== 'sprite') Engine.shape(ctx, carrier, X[i], Y[i], da[i], dp[i], s);
          else if (sp) {
            const cell = sp.cell, col = (dg[i] % sp.count) * ROT + ((da[i] * 2.5464) | 0);
            ctx.drawImage(sp.cv, col * cell, row * cell, cell, cell, (X[i] - cell / 2) | 0, (Y[i] - cell / 2) | 0, cell, cell);
          }
        }
      }
      if (kind === 'stroke') ctx.stroke(); else if (kind === 'fill') ctx.fill();
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    return ng;
  }

  // ---- the scene (WebGL is only needed for "show the source" and magic eye) ---------------------------------------
  function gl(E, L) {
    const S = E._3d || (E._3d = {}), T = L.THREE;
    if (S.r) return S;
    const cv = document.createElement('canvas');
    const r = new T.WebGLRenderer({ canvas: cv, antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    r.setPixelRatio(1); r.outputColorSpace = T.LinearSRGBColorSpace; r.autoClear = false;
    S.r = r; S.cv = cv;
    S.depthMat = new T.MeshDepthMaterial({ depthPacking: T.BasicDepthPacking, side: T.DoubleSide });
    return S;
  }

  // Put the model's chosen action on, work out its average pose (the skin dots are spread over that), and measure
  // how much room the whole action needs.
  function setup(E, L, f, gltf) {
    const S = E._3d || (E._3d = {}), T = L.THREE, p = E.p, acts = f.three.acts;
    const act = acts.indexOf(p.a3act) >= 0 ? p.a3act : acts[0];
    const key = f.three.file + '|' + act;
    if (S.key === key) return S.cur;
    // the last action lets go of the bones (three puts them back to rest) before the next one starts
    if (S.cur) { S.cur.mixer.stopAllAction(); S.cur.mixer.uncacheRoot(S.cur.root); S.scene.remove(S.cur.root); }
    const root = gltf.scene, clip = gltf.animations.find(function (a) { return a.name === act; }) || gltf.animations[0];
    if (!S.scene) S.scene = new T.Scene();
    S.scene.add(root); root.position.set(0, 0, 0); root.updateMatrixWorld(true);
    // keep it on the spot: the top bone's travel along the ground is taken out of the action
    const depth = function (n) { let d = 0, o = root.getObjectByName(n); while (o && o !== root) { d++; o = o.parent; } return o ? d : 1e9; };
    const pos = clip.tracks.filter(function (t) { return /\.position$/.test(t.name); })
      .sort(function (a, b) { return depth(a.name.replace(/\.position$/, '')) - depth(b.name.replace(/\.position$/, '')); });
    if (pos.length && !FLAT.has(clip)) {
      const v = pos[0].values, n = v.length / 3; for (let i = 0; i < n; i++) { v[i * 3] = v[0]; v[i * 3 + 2] = v[2]; }
      FLAT.add(clip);
    }
    const mixer = new T.AnimationMixer(root), action = mixer.clipAction(clip); action.play();
    const meshes = []; root.traverse(function (o) { if (o.isMesh) meshes.push(o); });
    // each skin point's average place through the action: dots spread evenly over this shape stay close to even in
    // every pose, and the thinning in each frame takes up what stretch there is
    const NS = 12, v = new T.Vector3(), refs = meshes.map(function (o) { return new Float32Array(o.geometry.attributes.position.count * 3); });
    for (let k = 0; k < NS; k++) {
      mixer.setTime(clip.duration * k / NS); root.updateMatrixWorld(true);
      meshes.forEach(function (o, mi) {
        if (o.isSkinnedMesh) o.skeleton.update();
        const P = o.geometry.attributes.position, ref = refs[mi];
        for (let i = 0; i < P.count; i++) {
          v.fromBufferAttribute(P, i);
          if (o.isSkinnedMesh) o.applyBoneTransform(i, v);
          v.applyMatrix4(o.matrixWorld); ref[i * 3] += v.x / NS; ref[i * 3 + 1] += v.y / NS; ref[i * 3 + 2] += v.z / NS;
        }
      });
    }
    if (!S.mat) S.mat = new T.MeshBasicMaterial({ color: 0xffffff, side: T.DoubleSide });
    meshes.forEach(function (o) {
      const g = o.geometry;
      if (g.morphAttributes) g.morphAttributes = {};
      o.material = S.mat; o.frustumCulled = false;
    });
    const geo = geometry(T, meshes, refs);
    // room the whole action takes, sampled through one loop
    const box = new T.Box3(), tb = new T.Box3();
    for (let i = 0; i < 16; i++) {
      mixer.setTime(clip.duration * i / 16); root.updateMatrixWorld(true);
      meshes.forEach(function (o) {
        if (o.isSkinnedMesh) { o.computeBoundingBox(); tb.copy(o.boundingBox).applyMatrix4(o.matrixWorld); }
        else { o.geometry.computeBoundingBox(); tb.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld); }
        box.union(tb);
      });
    }
    // which way it faces: the head bone, or the table
    let head = f.three.head;
    const along = f.three.along === 'x' ? 'x' : 'z', ctr = box.getCenter(new T.Vector3()), size = box.getSize(new T.Vector3());
    if (!head) {
      let hb = null; root.traverse(function (o) { if (!hb && o.isBone && /head/i.test(o.name)) hb = o; });
      head = 1;
      if (hb) { mixer.setTime(0); root.updateMatrixWorld(true); const hp = hb.getWorldPosition(new T.Vector3()); head = hp[along] >= ctr[along] ? 1 : -1; }
    }
    const fwd = new T.Vector3(along === 'x' ? head : 0, 0, along === 'z' ? head : 0);
    S.key = key;
    S.cur = { root: root, clip: clip, mixer: mixer, box: box, ctr: ctr, size: size, fwd: fwd, along: along, act: act, swim: f.three.swim, geo: geo };
    return S.cur;
  }

  // the camera: side on, the head to the right, turned by `a3turn`; an orthographic view, so a dot's size on the
  // body matches the ground
  function frameCamera(S, L, cur, W, H, p) {
    // side on only for now: p.a3turn is ignored and its slider hidden. The whole-dots render is pause-proof at any
    // turn, so reading p.a3turn here again (and showing the slider) brings turning back.
    const T = L.THREE, turn = 0, aspect = W / H;
    // looking along f with the head to the right: right = f x up = fwd, so f = up x fwd
    const f0 = new T.Vector3(0, 1, 0).cross(cur.fwd).normalize();
    const f = f0.clone().applyAxisAngle(new T.Vector3(0, 1, 0), turn);
    const right = f.clone().cross(new T.Vector3(0, 1, 0)).normalize();
    const sz = cur.size, hw = 0.5 * (Math.abs(right.x) * sz.x + Math.abs(right.z) * sz.z), hh = 0.5 * sz.y;
    const k = 1 / Math.max(0.2, +p.a3size || 1);
    const halfH = Math.max(hw / (aspect * 0.86), hh / 0.8) * k;
    const halfW = halfH * aspect;
    const cam = S.cam || (S.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 10));
    const D = Math.max(sz.x, sz.y, sz.z) * 4 + 1;
    cam.left = -halfW; cam.right = halfW; cam.top = halfH; cam.bottom = -halfH; cam.near = 0.01; cam.far = D * 2; cam.updateProjectionMatrix();
    cam.position.copy(cur.ctr).addScaledVector(f, -D); cam.up.set(0, 1, 0); cam.lookAt(cur.ctr);
    cam.updateMatrixWorld(true);
    return { halfW: halfW, halfH: halfH, right: right, f: f, hw: hw, D: D };
  }

  // pose at time t and place it: on the spot (also when the ground follows), or running across the frame and round again
  function pose(S, cur, view, p, t) {
    const sp = Math.max(0.05, +p.a3speed || 1), tt = t * sp, dur = cur.clip.duration;
    cur.mixer.setTime(tt % dur);
    cur.root.position.set(0, 0, 0); cur.root.rotation.set(0, 0, 0);
    if (cur.swim) {
      // a slow sway from side to side and a rise and fall, in step with the loop so takes still loop cleanly
      const ph = 2 * Math.PI * tt / (dur * Math.max(1, Math.round(1.6 / dur)));
      cur.root.rotation.y = 0.16 * Math.sin(ph);
      cur.root.position.y = 0.06 * cur.size.y * Math.sin(ph + 1.2);
      cur.root.rotation.x = 0;
    }
    if (p.a3path === 'across') {
      const c = Math.max(0.25, Math.abs(view.right.dot(cur.fwd))), span = 2 * (view.halfW + view.hw * 1.1) / c;
      const v = (2 * view.halfW) / 2.6 / c * sp;          // about 2.6 s to cross the frame at speed 1
      // it starts a little left of centre, so the first frame of a take already has it in view
      const d = ((tt / sp * v + span / 2 - 0.35 * view.halfW / c) % span) - span / 2;
      cur.root.position.copy(cur.fwd).multiplyScalar(d);
    }
    cur.root.updateMatrixWorld(true);
  }

  Engine.render3D = function (E, frame) {
    const f = fig3(E); if (!f) return false;
    const p = E.p, ctx = E.ctx, W = E.W, H = E.H, hk = E.hdScale();
    if (p.format === 'reel' && E.inner.width !== Math.round(W * hk)) { E.inner.width = Math.round(W * hk); E.inner.height = Math.round(H * hk); }
    const S = E._3d || (E._3d = {});
    // the ground's place: follow slides it past against the way the animal faces, as if the camera keeps pace with
    // it, at about half the pace of the gait so a planted foot (which moves back at full pace) never matches it
    const tsc = +p.tscale > 0 ? +p.tscale : 1;
    let gx = 0, gy = 0;
    if (p.a3drift) { const v = E.velocities()[0]; gx += v[0] * frame; gy += v[1] * frame; }
    const L = window.HIDE3D, m = model(f.three.file);
    if (!L || !m.gltf) {
      // until it has loaded: the ground alone, so the frame is never empty
      if (!L) lib().catch(function () {});
      S.stats = null; drawDots(E, ctx, gx, gy, false);
      return true;
    }
    const cur = setup(E, L, f, m.gltf);
    const view = frameCamera(S, L, cur, W, H, p);
    const t = frame / 30 * tsc;
    pose(S, cur, view, p, t);
    if (p.a3path === 'follow') {
      const face = view.right.dot(cur.fwd), v = FOLLOW * W / (2.6 * 30) * Math.max(0.05, +p.a3speed || 1) * tsc;
      gx -= (face >= 0 ? 1 : -1) * Math.max(0.35, Math.abs(face)) * v * frame;
    }
    const ppw = H / (2 * view.halfH);                          // frame pixels per world unit
    // enough skin dots for the closest framing at any turn, so turning never has to lay them again
    const sz = cur.size, k = 1 / Math.max(0.2, +p.a3size || 1);
    const ppwMax = H / (2 * Math.max(0.5 * Math.min(sz.x, sz.z) / (W / H * 0.86), 0.5 * sz.y / 0.8) * k);
    skinDots(E, S, cur, Math.max(ppw, ppwMax));
    const kept = bodyFrame(E, S, cur, view, ppw);
    const ng = drawDots(E, ctx, gx, gy, true);
    S.stats = { body: kept, ground: ng, skin: S.dots.n, want: Math.round(S.dots.rho * S.covered * CS * CS) };
    if (p.reveal > 0) {
      // "show the source": the body's depth (nearest white) laid over the noise, as the flat figures show their tones
      let G = null; try { G = gl(E, L); } catch (e) { G = null; }
      if (G) {
        const PW = Math.round(W * hk), PH = Math.round(H * hk);
        if (G.cv.width !== PW || G.cv.height !== PH) G.r.setSize(PW, PH, false);
        const hd = 0.5 * (Math.abs(view.f.x) * sz.x + Math.abs(view.f.z) * sz.z) + 1e-3, dz = cur.root.position.dot(view.f), cam = S.cam;
        cam.near = Math.max(0.01, view.D + dz - hd * 1.1); cam.far = view.D + dz + hd * 1.1; cam.updateProjectionMatrix();
        S.scene.overrideMaterial = G.depthMat; G.r.clear(); G.r.render(S.scene, cam); S.scene.overrideMaterial = null;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalAlpha = p.reveal; ctx.globalCompositeOperation = 'screen';
        ctx.drawImage(G.cv, 0, 0, PW, PH);
        ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      }
    }
    return true;
  };

  // magic eye: the body's depth (nearest white) on black, drawn into the tone map
  function depthInto(fig, c, w, h, t) {
    const L = window.HIDE3D, m = model(fig.three.file), E = depthInto.E;
    if (!L || !m.gltf || !E || failed || !Engine.supports3D()) { if (!L) lib().catch(function () {}); return; }
    const S = gl(E, L), T = L.THREE, p = E.p, cur = setup(E, L, fig, m.gltf);
    if (!S.dr) { S.dcv = document.createElement('canvas'); S.dr = new T.WebGLRenderer({ canvas: S.dcv, antialias: true, alpha: true, preserveDrawingBuffer: true }); S.dr.setPixelRatio(1); S.dr.setClearColor(0x000000, 1); }
    if (S.dcv.width !== w || S.dcv.height !== h) S.dr.setSize(w, h, false);
    const view = frameCamera(S, L, cur, w, h, p);
    pose(S, cur, view, p, t);
    // depth runs across the body only: near and far planes hug it
    const sz = cur.size, hd = 0.5 * (Math.abs(view.f.x) * sz.x + Math.abs(view.f.z) * sz.z) + 1e-3;
    const cam = S.cam; cam.near = view.D - hd * 1.1; cam.far = view.D + hd * 1.1; cam.updateProjectionMatrix();
    S.scene.overrideMaterial = S.depthMat;
    S.dr.clear(); S.dr.render(S.scene, cam);
    S.scene.overrideMaterial = null;
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(S.dcv, 0, 0); c.restore();
  }
  // the figure's draw gets no engine, so the engine passes itself in before drawing the tone map
  const drawSource = Engine.prototype.drawSource;
  Engine.prototype.drawSource = function (t) { depthInto.E = this; return drawSource.call(this, t); };
})(window.MotionOnly);
