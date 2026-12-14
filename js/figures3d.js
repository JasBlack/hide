/* 3D figures: animated animals and a runner, hidden in motion noise.
   The noise is fixed to the body: every point of the skin keeps the same patch of the look's texture all the way
   through the animation, so each leg carries its own noise. The ground is the same texture pinned to the screen.
   A paused frame is one even field; the animal shows only while it moves.
   three.js (vendored, about 150 KB gzipped) and the model load the first time a 3D figure is picked.
   In magic eye mode the figure gives its real depth: nearer parts rise further out of the page. */
(function (Engine) {
  'use strict';
  const F = Engine.FIGURES;
  const LIB = 'js/vendor/three-hide.js?v=d0e431b2';
  const DIR = 'models/';
  const BASE_T = 1280;
  let FOLLOW = 0.45;                 // ground pace in follow mode, as a share of the gait's
  Engine.set3DFollow = function (v) { FOLLOW = v; };               // texture tile, in frame pixels (one tile covers a whole frame)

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

  // ---- the look as a texture ----------------------------------------------------------------------------------
  // The same particles the noise mode draws (carrier, size, density, colours, ground), scattered over one seamless
  // tile: a particle near an edge is drawn again on the far side.
  function mulberry32(a) { return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function tile(E, hk) {
    const p = E.p, car = Engine.CARRIERS[p.carrier] || Engine.CARRIERS.sticks;
    const key = [p.carrier, p.size, p.density, p.palette.join(), p.ground, p.seed, p.glyphs, hk].join('|');
    const S = E._3d || (E._3d = {});
    if (S.tileKey === key) return S.tile;
    const T = BASE_T, px = Math.round(T * hk);
    const cv = S.tile || document.createElement('canvas'); cv.width = cv.height = px;
    const c = cv.getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = p.ground; c.fillRect(0, 0, px, px);
    c.setTransform(hk, 0, 0, hk, 0, 0);
    const s = p.size, n = Math.min(160000, Math.round(1.05 * p.density * T * T / (car.foot * s * s)));
    const pal = p.palette, nc = pal.length, reach = (car.reach + 2) * s, rnd = mulberry32(p.seed * 7919 + 13);
    const xs = new Float32Array(n), ys = new Float32Array(n), as = new Float32Array(n), fs = new Float32Array(n), cs = new Uint8Array(n), gs = new Uint8Array(n);
    const ng = Math.max(1, Array.from(p.glyphs || 'X').length);
    for (let i = 0; i < n; i++) { xs[i] = rnd() * T; ys[i] = rnd() * T; as[i] = rnd() * Math.PI; fs[i] = rnd(); cs[i] = (rnd() * 28 | 0) % nc; gs[i] = rnd() * ng | 0; }
    c.lineCap = car.cap || 'butt'; c.lineJoin = car.join || 'miter'; if (car.kind === 'stroke') c.lineWidth = car.lw * s;
    const sp = E.sprites;
    const each = function (i, fn) {
      const x = xs[i], y = ys[i];
      const ox = x < reach ? [0, T] : x > T - reach ? [0, -T] : [0], oy = y < reach ? [0, T] : y > T - reach ? [0, -T] : [0];
      for (let a = 0; a < ox.length; a++) for (let b = 0; b < oy.length; b++) fn(x + ox[a], y + oy[b]);
    };
    for (let k = 0; k < nc; k++) {
      c.strokeStyle = c.fillStyle = pal[k];
      if (car.kind !== 'sprite') c.beginPath();
      for (let i = 0; i < n; i++) {
        if (cs[i] !== k) continue;
        if (car.kind === 'sprite' && sp) {
          const cell = sp.cell, col = (gs[i] % sp.count) * Engine.ROT + ((as[i] * 2.5464) | 0);
          each(i, function (x, y) { c.drawImage(sp.cv, col * cell, k * cell, cell, cell, x - cell / 2, y - cell / 2, cell, cell); });
        } else each(i, function (x, y) { Engine.shape(c, p.carrier, x, y, as[i], fs[i], s); });
      }
      if (car.kind === 'stroke') c.stroke(); else if (car.kind === 'fill') c.fill();
    }
    c.setTransform(1, 0, 0, 1, 0, 0);
    S.tile = cv; S.tileKey = key; S.tileRev = (S.tileRev | 0) + 1;
    return cv;
  }

  // ---- the scene ------------------------------------------------------------------------------------------------
  const VERT_HEAD = '#include <common>\nattribute vec3 refPos; attribute vec3 refNrm; varying vec3 vRest; varying vec3 vRN;';
  const FRAG_HEAD = '#include <common>\nvarying vec3 vRest; varying vec3 vRN; uniform float K; uniform float TX; uniform vec2 OFF; uniform float ALX;\n' +
    'float warp(mat2 J) { float a = dot(J[0], J[0]), b = dot(J[1], J[1]), d = determinant(J), tr = a + b, r = sqrt(max(0.0, tr * tr - 4.0 * d * d));' +
    ' float l1 = max(1e-8, 0.5 * (tr + r)), l2 = max(1e-8, 0.5 * (tr - r)); return abs(0.5 * log(l1)) + abs(0.5 * log(l2)); }';
  // Which flat projection of the body's rest shape to read the texture through: the side plane (the one the camera
  // sees), unless another plane spreads the texture more evenly on this surface. The choice is made per pixel from
  // how far one screen pixel reaches across the texture in each direction, so no surface shows streaks.
  const FRAG_MAP = [
    'vec3 an = abs(normalize(vRN));',
    'vec2 q1 = ALX > 0.5 ? vRest.xy : vRest.zy;',
    'vec2 q2 = ALX > 0.5 ? (an.y >= an.x ? vRest.xz + 0.29 : vRest.zy + 0.53) : (an.y >= an.z ? vRest.zx + 0.29 : vRest.xy + 0.53);',
    'mat2 J1 = mat2(dFdx(q1), dFdy(q1)) * K * TX, J2 = mat2(dFdx(q2), dFdy(q2)) * K * TX;',
    'bool one = warp(J1) <= warp(J2) + 0.15;',
    'diffuseColor *= texture2D(map, (one ? q1 : q2) * K + OFF);'
  ].join('\n');
  function nearestTex(T, img) {
    const t = new T.CanvasTexture(img); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = t.minFilter = T.NearestFilter;
    t.generateMipmaps = false; t.colorSpace = T.NoColorSpace; t.flipY = false; return t;
  }
  function gl(E, L) {
    const S = E._3d || (E._3d = {}), T = L.THREE;
    if (S.r) return S;
    const cv = document.createElement('canvas');
    const r = new T.WebGLRenderer({ canvas: cv, antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    r.setPixelRatio(1); r.outputColorSpace = T.LinearSRGBColorSpace; r.autoClear = false;
    S.r = r; S.cv = cv;
    S.tex = nearestTex(T, document.createElement('canvas'));
    // the ground: the texture pinned to the screen, one texel per pixel, drifting only if asked
    S.bgU = { tex: { value: S.tex }, TX: { value: 1 }, OFS: { value: new T.Vector2(0, 0) } };
    S.bg = new T.Scene(); S.bgCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    S.bg.add(new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
      uniforms: S.bgU, depthTest: false, depthWrite: false,
      vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: 'uniform sampler2D tex; uniform float TX; uniform vec2 OFS; void main(){ gl_FragColor = texture2D(tex, (gl_FragCoord.xy + OFS) / TX); }'
    })));
    S.U = { K: { value: 1 }, TX: { value: 1 }, OFF: { value: new T.Vector2(0.37, 0.61) }, ALX: { value: 0 } };
    S.mat = new T.MeshBasicMaterial({ map: S.tex, side: T.DoubleSide, toneMapped: false });
    S.mat.onBeforeCompile = function (sh) {
      Object.assign(sh.uniforms, S.U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', VERT_HEAD).replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = refPos; vRN = refNrm;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', FRAG_HEAD).replace('#include <map_fragment>', FRAG_MAP);
    };
    S.depthMat = new T.MeshDepthMaterial({ depthPacking: T.BasicDepthPacking, side: T.DoubleSide });
    return S;
  }

  // Put the model's chosen action on, work out the shape the texture is fixed to, and measure how much room the
  // whole action needs.
  function setup(E, L, f, gltf) {
    const S = E._3d, T = L.THREE, p = E.p, acts = f.three.acts;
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
    // The shape the texture is fixed to: each skin point's average place through the action. Measured from the
    // middle like this, no pose ever stretches the texture more than half way, so a still frame keeps an even grain.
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
    meshes.forEach(function (o, mi) {
      const g = o.geometry;
      const tg = new T.BufferGeometry(); tg.setAttribute('position', new T.BufferAttribute(refs[mi], 3)); if (g.index) tg.setIndex(g.index);
      tg.computeVertexNormals();
      g.setAttribute('refPos', tg.attributes.position); g.setAttribute('refNrm', tg.attributes.normal);
      if (!g.attributes.normal) g.computeVertexNormals();
      if (g.morphAttributes) g.morphAttributes = {};
      o.material = S.mat; o.frustumCulled = false;
    });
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
    S.cur = { root: root, clip: clip, mixer: mixer, box: box, ctr: ctr, size: size, fwd: fwd, along: along, act: act, swim: f.three.swim };
    return S.cur;
  }

  // the camera: side on, the head to the right, turned by `a3turn`; an orthographic view so the texture's grain
  // on the body matches the ground
  function frameCamera(S, L, cur, W, H, p) {
    // side on only for now: a turned body can still show in a paused frame, so p.a3turn is ignored (its slider is hidden)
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

  function setTex(S) {
    if (S.texRev === S.tileRev) return;
    S.tex.image = S.tile; S.tex.needsUpdate = true; S.texRev = S.tileRev;
  }

  Engine.render3D = function (E, frame) {
    const f = fig3(E); if (!f) return false;
    const p = E.p, ctx = E.ctx, W = E.W, H = E.H, hk = E.hdScale();
    if (p.format === 'reel' && E.inner.width !== Math.round(W * hk)) { E.inner.width = Math.round(W * hk); E.inner.height = Math.round(H * hk); }
    const PW = Math.round(W * hk), PH = Math.round(H * hk), cv = tile(E, hk);
    const L = window.HIDE3D, m = model(f.three.file);
    if (!Engine.supports3D()) failed = true;
    if (!L || !m.gltf || failed) {
      // until it has loaded (or where there is no WebGL): the ground alone, so the frame is never empty
      if (!L && !failed) lib().catch(function () {});
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = ctx.createPattern(cv, 'repeat'); ctx.fillRect(0, 0, PW, PH);
      return true;
    }
    let S;
    try { S = gl(E, L); } catch (e) { failed = true; return Engine.render3D(E, frame); }
    const cur = setup(E, L, f, m.gltf);
    if (S.cv.width !== PW || S.cv.height !== PH) S.r.setSize(PW, PH, false);
    setTex(S);
    const view = frameCamera(S, L, cur, W, H, p);
    const t = frame / 30 * (+p.tscale > 0 ? +p.tscale : 1);
    pose(S, cur, view, p, t);
    const ppw = PH / (2 * view.halfH);                          // screen pixels per world unit
    S.U.K.value = ppw / cv.width; S.U.TX.value = cv.width; S.U.ALX.value = cur.along === 'x' ? 1 : 0;
    S.bgU.TX.value = cv.width;
    // follow: the ground slides past against the way the animal faces, as if the camera keeps pace with it. Its
    // still body then stands out from the moving ground, and the legs still carry their own noise.
    let ox = 0, oy = 0;
    if (p.a3path === 'follow') {
      // at about half the pace of the gait, so a planted foot (which moves back at full pace) never matches it
      const face = view.right.dot(cur.fwd), v = FOLLOW * PW / (2.6 * 30) * Math.max(0.05, +p.a3speed || 1) * (+p.tscale > 0 ? +p.tscale : 1);
      ox += (face >= 0 ? 1 : -1) * Math.max(0.35, Math.abs(face)) * v * frame;
    }
    if (p.a3drift) { const v = E.velocities()[0]; ox -= v[0] * frame * hk; oy += v[1] * frame * hk; }
    S.bgU.OFS.value.set(ox, oy);
    S.scene.overrideMaterial = null;
    S.r.clear(); S.r.render(S.bg, S.bgCam); S.r.render(S.scene, S.cam);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(S.cv, 0, 0, PW, PH);
    ctx.imageSmoothingEnabled = true;
    if (p.reveal > 0) {
      // "show the source": the body's depth (nearest white) laid over the noise, as the flat figures show their tones
      const sz = cur.size, hd = 0.5 * (Math.abs(view.f.x) * sz.x + Math.abs(view.f.z) * sz.z) + 1e-3, dz = cur.root.position.dot(view.f), cam = S.cam;
      cam.near = Math.max(0.01, view.D + dz - hd * 1.1); cam.far = view.D + dz + hd * 1.1; cam.updateProjectionMatrix();
      S.scene.overrideMaterial = S.depthMat; S.r.clear(); S.r.render(S.scene, cam); S.scene.overrideMaterial = null;
      ctx.globalAlpha = p.reveal; ctx.globalCompositeOperation = 'screen';
      ctx.drawImage(S.cv, 0, 0, PW, PH);
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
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
