// The jas.black mark: an eye inside a ring with six curled tentacles. Geometry follows the site's favicon
// (64-unit box: almond 24 wide, iris r 5.8, pupil r 2.6, ring r 14.5, tentacles rooted on the ring).
// Here the tentacles curl, uncurl and ripple, the mark sways, and the eye looks around and blinks.
(function (F) {
  var TAU = Math.PI * 2;
  F.jaseye = {
    label: 'jas.black eye', loop: 5,
    draw: function (c, w, h, t) {
      var S = Math.min(w, h), u = S * 0.8 / 60, ph = (t / this.loop) * TAU;
      var cx = w / 2 + Math.sin(ph) * S * 0.02, cy = h / 2 + Math.sin(ph * 2 + 1) * S * 0.015;
      c.translate(cx, cy);
      c.rotate(0.22 * Math.sin(ph));
      c.scale(u, u);

      // ring
      c.strokeStyle = '#8a8a8a'; c.lineWidth = 1.7; c.beginPath(); c.arc(0, 0, 15.2, 0, TAU); c.stroke();

      // tentacles: integrate a curvature profile outward from the ring. Curl tightens toward the tip,
      // breathes over the loop, and a wave runs down the length.
      c.strokeStyle = '#fff'; c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = 3.3;
      for (var i = 0; i < 6; i++) {
        var base = (i * 60 + 30) * Math.PI / 180 - Math.PI / 2, off = i * 1.047;
        var x = Math.cos(base) * 15.2, y = Math.sin(base) * 15.2, dir = base - 0.35;
        var curl = 0.62 + 0.3 * Math.sin(ph * 2 + off), L = 21 + 2.5 * Math.sin(ph + off * 2), steps = 22, ds = L / steps;
        c.beginPath(); c.moveTo(x, y);
        for (var k = 1; k <= steps; k++) {
          var q = k / steps;
          var kappa = curl * 0.34 * Math.pow(q, 1.6) * 2.2 + 0.11 * Math.sin(q * 5 - ph * 3 + off);
          dir += kappa * ds; x += Math.cos(dir) * ds; y += Math.sin(dir) * ds;
          c.lineTo(x, y);
        }
        c.stroke();
      }

      // eye: almond, iris, pupil. Blinks twice per loop.
      var bl = Math.pow(Math.max(0, Math.sin(ph * 2 - 0.6)), 40), open = 12.6 * (1 - 0.92 * bl);
      c.beginPath(); c.moveTo(-12.6, 0); c.quadraticCurveTo(0, -open, 12.6, 0); c.quadraticCurveTo(0, open, -12.6, 0); c.closePath();
      c.fillStyle = '#fff'; c.fill();
      c.save(); c.clip();
      var lx = 3.2 * Math.sin(ph * 2), ly = 1.1 * Math.sin(ph * 3 + 1);
      c.fillStyle = '#8a8a8a'; c.beginPath(); c.arc(lx, ly, 5.9, 0, TAU); c.fill();
      c.fillStyle = '#000'; c.beginPath(); c.arc(lx, ly, 2.9, 0, TAU); c.fill();
      c.restore();
    }
  };
})(window.MotionOnly.FIGURES);

// Walking animal pictograms: goat, elephant, giraffe, and a parade of all three.
// All shapes are authored in "animal units" (1 unit = roughly the animal's length), origin on the
// ground under the body, +x = facing direction, -y = up. White = figure, grey = far-side legs,
// black = separator gaps.
(function (F) {
  var PI = Math.PI, TAU = PI * 2, WHITE = '#fff', GREY = '#8a8a8a', BLACK = '#000';

  function fr(x) { return x - Math.floor(x); }

  // Foot offset for one leg at stride phase p: stance (on the ground, sliding back) then swing (lifted arc forward).
  function footPos(p, g) {
    p = fr(p);
    if (p < g.duty) return [g.L * (0.5 - p / g.duty), 0];
    var u = (p - g.duty) / (1 - g.duty), e = (1 - Math.cos(PI * u)) / 2;
    return [g.L * (e - 0.5), -g.lift * Math.sin(PI * u)];
  }

  // Two-bone leg from hip (hx, hy) to a foot on the ground line y = 0. m = minimum stroke width, grow = extra width (for black gap outlines).
  function leg(c, hx, hy, p, g, col, grow, m) {
    var f = footPos(p, g), wU = Math.max(g.wU, m), wL = Math.max(g.wL, m);
    var fx = hx + f[0], fy = f[1] - wL / 2;
    var dx = fx - hx, dy = fy - hy, d = Math.sqrt(dx * dx + dy * dy), mx = g.a + g.b - 1e-3;
    if (d > mx) { dx *= mx / d; dy *= mx / d; fx = hx + dx; fy = hy + dy; d = mx; }
    var k = (g.a * g.a - g.b * g.b + d * d) / (2 * d), hh = Math.sqrt(Math.max(0, g.a * g.a - k * k));
    var kx = hx + dx * k / d - g.bend * dy * hh / d, ky = hy + dy * k / d + g.bend * dx * hh / d;
    c.strokeStyle = col; c.fillStyle = col; c.lineJoin = 'round';
    if (g.butt) {
      // column leg with a flat-bottomed foot
      c.lineCap = 'round'; c.lineWidth = wL + grow;
      c.beginPath(); c.moveTo(hx, hy); c.lineTo(kx, ky); c.lineTo(fx, fy); c.stroke();
      c.fillRect(fx - (wL + grow) / 2 - g.toe / 2, fy, wL + grow + g.toe, wL / 2);
    } else {
      c.lineCap = 'round';
      c.lineWidth = wU + grow; c.beginPath(); c.moveTo(hx, hy); c.lineTo(kx, ky); c.stroke();
      c.lineWidth = wL + grow; c.beginPath(); c.moveTo(kx, ky); c.lineTo(fx, fy); c.stroke();
      if (g.knee) { c.beginPath(); c.arc(kx, ky, Math.max(g.knee, m * 0.62) + grow / 2, 0, TAU); c.fill(); }
      if (g.hoof) { c.lineWidth = wL + grow; c.beginPath(); c.moveTo(fx, fy); c.lineTo(fx + g.hoof, fy); c.stroke(); }
    }
  }

  // Tapered round-capped polyline through flat point list.
  function taper(c, pts, w0, w1, from) {
    var n = pts.length / 2 - 1;
    c.lineCap = 'round';
    for (var i = from || 0; i < n; i++) {
      c.lineWidth = w0 + (w1 - w0) * (n > 1 ? i / (n - 1) : 0);
      c.beginPath(); c.moveTo(pts[2 * i], pts[2 * i + 1]); c.lineTo(pts[2 * i + 2], pts[2 * i + 3]); c.stroke();
    }
  }
  function quadPts(x0, y0, cx, cy, x1, y1, n) {
    var o = [];
    for (var i = 0; i <= n; i++) { var u = i / n, v = 1 - u; o.push(v * v * x0 + 2 * v * u * cx + u * u * x1, v * v * y0 + 2 * v * u * cy + u * u * y1); }
    return o;
  }
  function ell(c, x, y, rx, ry, rot) { c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, TAU); c.fill(); }
  function poly(c, pts, round) {
    c.beginPath(); c.moveTo(pts[0], pts[1]);
    for (var i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    c.closePath(); c.fill();
    if (round) { c.lineJoin = 'round'; c.lineWidth = round; c.stroke(); }
  }

  // Four legs: far pair in grey, a black gap outline for the near pair. Call nearLegs() after the body is filled.
  function farLegs(c, A, p, bob, m) {
    var gap = Math.max(0.045, m) * 2;
    leg(c, A.hipR[0] + A.far, A.hipR[1] + bob, p - A.ph[2], A.rear, GREY, 0, m);
    leg(c, A.hipF[0] + A.far, A.hipF[1] + bob, p - A.ph[3], A.front, GREY, 0, m);
    leg(c, A.hipR[0], A.hipR[1] + bob, p - A.ph[0], A.rear, BLACK, gap, m);
    leg(c, A.hipF[0], A.hipF[1] + bob, p - A.ph[1], A.front, BLACK, gap, m);
  }
  function nearLegs(c, A, p, bob, m) {
    leg(c, A.hipR[0], A.hipR[1] + bob, p - A.ph[0], A.rear, WHITE, 0, m);
    leg(c, A.hipF[0], A.hipF[1] + bob, p - A.ph[1], A.front, WHITE, 0, m);
  }

  // ---------------------------------------------------------------- GOAT
  var GOAT = {
    x0: -0.53, x1: 0.56, top: 1.23, far: 0.03, ph: [0, 0.25, 0.5, 0.75],
    hipR: [-0.3, -0.42], hipF: [0.15, -0.42],
    rear: { a: 0.2, b: 0.215, bend: 1, duty: 0.6, L: 0.25, lift: 0.1, wU: 0.085, wL: 0.058, hoof: 0.014 },
    front: { a: 0.2, b: 0.215, bend: -1, duty: 0.6, L: 0.25, lift: 0.1, wU: 0.07, wL: 0.058, hoof: 0.014 }
  };
  function drawGoat(c, x, gy, W, dir, p, S) {
    var A = GOAT, m = 0.043 * S / W;
    function T(u) { return u > m ? u : m; }
    var s2 = Math.sin(TAU * 2 * p), c2 = Math.cos(TAU * 2 * p), s1 = Math.sin(TAU * p);
    var bob = 0.014 * s2, nod = 0.11 * Math.sin(TAU * 2 * p + 0.9);
    c.save(); c.translate(x, gy); c.scale(dir * W, W);
    farLegs(c, A, p, bob, m);
    c.fillStyle = WHITE; c.strokeStyle = WHITE;
    c.save(); c.translate(0, bob);
    // short upright tail, wagging
    var ta = -1.95 + 0.35 * s1 + 0.15 * c2;
    c.lineCap = 'round'; c.lineWidth = T(0.065);
    c.beginPath(); c.moveTo(-0.39, -0.6); c.lineTo(-0.39 + 0.19 * Math.cos(ta), -0.6 + 0.19 * Math.sin(ta)); c.stroke();
    // deep barrel body
    ell(c, -0.08, -0.5, 0.3, 0.165); ell(c, -0.06, -0.44, 0.24, 0.15);
    ell(c, 0.12, -0.52, 0.15, 0.155); ell(c, -0.28, -0.5, 0.145, 0.15);
    // neck + head group (nods)
    var nbx = 0.17, nby = -0.56, na = -0.95 + nod, nl = 0.28;
    var hx = nbx + nl * Math.cos(na), hy = nby + nl * Math.sin(na);
    c.lineWidth = 0.18; c.beginPath(); c.moveTo(nbx - 0.03, nby + 0.04); c.lineTo(hx, hy); c.stroke();
    c.translate(hx, hy); c.rotate(nod * 1.3);
    // head wedge
    poly(c, [-0.07, -0.02, -0.03, -0.085, 0.05, -0.085, 0.2, 0.035, 0.19, 0.095, 0.1, 0.11, -0.03, 0.08], 0.03);
    // beard
    c.save(); c.translate(0.11, 0.09); c.rotate(0.25 * Math.sin(TAU * 2 * p - 0.6));
    poly(c, [-0.055, 0, 0.05, 0.005, -0.02, 0.2], T(0.045) * 0.5); c.restore();
    // two backward-curving horns
    c.lineCap = 'round';
    taper(c, quadPts(-0.01, -0.07, -0.05, -0.3, -0.27, -0.24, 7), T(0.07), T(0.048));
    taper(c, quadPts(0.035, -0.075, 0.06, -0.37, -0.17, -0.39, 7), T(0.07), T(0.048));
    // ear, flicking
    var ea = PI + 0.12 + 0.3 * Math.sin(TAU * p + 1.3);
    c.lineWidth = T(0.06); c.beginPath(); c.moveTo(-0.05, -0.01); c.lineTo(-0.05 + 0.15 * Math.cos(ea), -0.01 - 0.15 * Math.sin(ea) * -1); c.stroke();
    c.restore();
    nearLegs(c, A, p, bob, m);
    c.restore();
  }

  // ---------------------------------------------------------------- ELEPHANT
  var ELEPHANT = {
    x0: -0.54, x1: 0.67, top: 0.9, far: 0.1, ph: [0, 0.25, 0.5, 0.75],
    hipR: [-0.31, -0.45], hipF: [0.07, -0.45],
    rear: { a: 0.2, b: 0.2, bend: -1, duty: 0.64, L: 0.27, lift: 0.05, wU: 0.145, wL: 0.145, butt: 1, toe: 0.02 },
    front: { a: 0.25, b: 0.15, bend: -1, duty: 0.64, L: 0.27, lift: 0.05, wU: 0.145, wL: 0.145, butt: 1, toe: 0.02 }
  };
  function drawElephant(c, x, gy, W, dir, p, S) {
    var A = ELEPHANT, m = 0.043 * S / W;
    function T(u) { return u > m ? u : m; }
    var s2 = Math.sin(TAU * 2 * p), s1 = Math.sin(TAU * p), i;
    var bob = 0.012 * s2, hb = 0.014 * Math.sin(TAU * 2 * p + 1.2);
    c.save(); c.translate(x, gy); c.scale(dir * W, W);
    farLegs(c, A, p, bob, m);
    c.fillStyle = WHITE; c.strokeStyle = WHITE;
    c.save(); c.translate(0, bob);
    // tail
    var ta = 1.75 + 0.26 * Math.sin(TAU * p + 0.5);
    c.lineCap = 'round'; c.lineWidth = T(0.05);
    c.beginPath(); c.moveTo(-0.4, -0.68); c.lineTo(-0.4 + 0.26 * Math.cos(ta), -0.68 + 0.26 * Math.sin(ta)); c.stroke();
    // body, chest, domed head
    ell(c, -0.12, -0.58, 0.31, 0.25);
    ell(c, 0.1, -0.56, 0.2, 0.2);
    ell(c, 0.24, -0.66 + hb, 0.19, 0.2);
    c.restore();
    nearLegs(c, A, p, bob, m);
    c.fillStyle = WHITE; c.strokeStyle = WHITE;
    c.translate(0, bob + hb);
    // trunk: chain that swings from the base and curls at the tip
    var n = 10, sl = 0.055, tx = 0.36, ty = -0.62, pts = [tx, ty], sw = 0.3 * s1, sw2 = 0.16 * Math.sin(TAU * 2 * p + 0.4);
    for (i = 0; i < n; i++) {
      var s = i / (n - 1), ang = 1.25 + 0.5 * s - 2.4 * s * s * s * s * s + sw * s + sw2 * s * s;
      tx += sl * Math.cos(ang); ty += sl * Math.sin(ang); pts.push(tx, ty);
    }
    var gap = Math.max(0.045, m) * 2;
    c.strokeStyle = BLACK; taper(c, pts, 0.2 + gap, T(0.08) + gap, 5);
    c.strokeStyle = WHITE; taper(c, pts, 0.2, T(0.08), 0);
    // tusk: crescent that juts forward past the trunk and curves up to a point
    c.beginPath(); c.moveTo(0.36, -0.54); c.quadraticCurveTo(0.45, -0.25, 0.65, -0.47);
    c.quadraticCurveTo(0.5, -0.42, 0.43, -0.58); c.closePath(); c.fill();
    // ear flap: black rim line along the back edge of the ear, flapping
    var fl = 0.035 * Math.sin(TAU * p + 2);
    c.save(); c.translate(-fl, 0);
    c.beginPath(); c.moveTo(0.1, -0.87); c.bezierCurveTo(0.0 - fl, -0.8, -0.04 - fl * 2, -0.66, 0.0 - fl, -0.55);
    c.bezierCurveTo(0.03, -0.47, 0.08, -0.41, 0.13, -0.41); c.quadraticCurveTo(0.18, -0.42, 0.2, -0.5);
    c.strokeStyle = BLACK; c.lineWidth = T(0.045); c.lineCap = 'round'; c.stroke();
    c.restore();
    c.restore();
    c.restore();
  }

  // ---------------------------------------------------------------- GIRAFFE
  var GIRAFFE = {
    x0: -0.5, x1: 0.68, top: 1.86, far: 0.03, ph: [0, 0.14, 0.5, 0.64],
    hipR: [-0.23, -0.7], hipF: [0.1, -0.76],
    rear: { a: 0.33, b: 0.36, bend: 1, duty: 0.6, L: 0.28, lift: 0.1, wU: 0.085, wL: 0.055, knee: 0.036, hoof: 0.014 },
    front: { a: 0.36, b: 0.39, bend: -1, duty: 0.6, L: 0.28, lift: 0.1, wU: 0.075, wL: 0.055, knee: 0.04, hoof: 0.014 }
  };
  function drawGiraffe(c, x, gy, W, dir, p, S) {
    var A = GIRAFFE, m = 0.043 * S / W;
    function T(u) { return u > m ? u : m; }
    var s2 = Math.sin(TAU * 2 * p), s1 = Math.sin(TAU * p);
    var bob = 0.012 * s2, sway = 0.07 * Math.sin(TAU * 2 * p + 0.8);
    c.save(); c.translate(x, gy); c.scale(dir * W, W);
    farLegs(c, A, p, bob, m);
    c.fillStyle = WHITE; c.strokeStyle = WHITE;
    c.save(); c.translate(0, bob);
    // tail with tuft
    var ta = 1.75 + 0.27 * Math.sin(TAU * p + 0.4), tl = 0.27;
    var tex = -0.33 + tl * Math.cos(ta), tey = -0.84 + tl * Math.sin(ta);
    c.lineCap = 'round'; c.lineWidth = T(0.048); c.beginPath(); c.moveTo(-0.33, -0.84); c.lineTo(tex, tey); c.stroke();
    ell(c, tex, tey, T(0.07) * 0.55, T(0.07) * 0.8, ta - PI / 2);
    // sloping body
    poly(c, [0.1, -1.0, -0.27, -0.86, -0.32, -0.76, -0.24, -0.65, 0.1, -0.67, 0.2, -0.8, 0.2, -0.93], 0.09);
    // neck (sways) + head
    var nbx = 0.13, nby = -0.9, na = -1.2 + sway, nl = 0.72;
    var ux = Math.cos(na), uy = Math.sin(na), hx = nbx + nl * ux, hy = nby + nl * uy, b = 0.115, tp = Math.max(0.06, m * 0.75);
    poly(c, [nbx + uy * b, nby - ux * b, hx + uy * tp, hy - ux * tp, hx - uy * tp, hy + ux * tp, nbx - uy * b, nby + ux * b], 0.03);
    c.translate(hx, hy); c.rotate(sway * 0.6 + 0.12);
    poly(c, [-0.06, -0.03, 0.0, -0.075, 0.07, -0.06, 0.21, 0.02, 0.21, 0.075, 0.06, 0.085, -0.04, 0.06], 0.035);
    // ossicones with knobs
    var ow = T(0.045), ok = ow * 0.72;
    c.lineCap = 'round'; c.lineWidth = ow;
    c.beginPath(); c.moveTo(-0.02, -0.06); c.lineTo(-0.075, -0.2); c.stroke(); ell(c, -0.075, -0.2, ok, ok);
    c.beginPath(); c.moveTo(0.045, -0.06); c.lineTo(0.065, -0.2); c.stroke(); ell(c, 0.065, -0.2, ok, ok);
    // ear
    var ea = PI - 0.25 + 0.3 * Math.sin(TAU * p + 1);
    c.lineWidth = T(0.055); c.beginPath(); c.moveTo(-0.05, 0.0); c.lineTo(-0.05 + 0.15 * Math.cos(ea), 0.15 * Math.sin(ea) * -1 * -1 - 0.0); c.stroke();
    c.restore();
    nearLegs(c, A, p, bob, m);
    c.restore();
  }

  // ---------------------------------------------------------------- layout
  function fit(w, h, A, fw) {
    var W = Math.min((fw || 0.9) * w / (A.x1 - A.x0), 0.9 * h / A.top);
    return { W: W, x: w / 2 - (A.x0 + A.x1) / 2 * W, gy: h / 2 + A.top * W / 2 };
  }
  function solo(A, fn, strides) {
    return function (c, w, h, t) {
      var L = fit(w, h, A), S = Math.min(w, h);
      fn(c, L.x, L.gy, L.W, 1, fr(t / this.loop) * strides, S);
    };
  }

  F.goat = { label: 'goat', loop: 2, draw: solo(GOAT, drawGoat, 2) };
  F.elephant = { label: 'elephant', loop: 2, draw: solo(ELEPHANT, drawElephant, 2) };
  F.giraffe = { label: 'giraffe', loop: 2, draw: solo(GIRAFFE, drawGiraffe, 2) };

  var PARADE = [[GOAT, drawGoat], [ELEPHANT, drawElephant], [GIRAFFE, drawGiraffe]];
  F.parade = {
    label: 'parade', loop: 10,
    draw: function (c, w, h, t) {
      var u = fr(t / this.loop) * 3, i = Math.floor(u) % 3, A = PARADE[i][0], S = Math.min(w, h);
      u -= Math.floor(u);
      // a little smaller than the solo figures so each animal is fully in frame for longer
      var L = fit(w, h, A, 0.76), pad = 0.02 * w;
      // slight linger in the middle of the crossing
      var e = u + 0.2 * Math.sin(TAU * u) / TAU;
      var xs = -A.x1 * L.W - pad, xe = w - A.x0 * L.W + pad, x = xs + (xe - xs) * e;
      // stride phase follows distance travelled (feet nearly planted), cadence kept in a sane range
      var n = (xe - xs) / (A.front.L * L.W / A.front.duty);
      n = n < 4 ? 4 : n > 6.5 ? 6.5 : n;
      var p = n * e;
      PARADE[i][1](c, x, L.gy, L.W, 1, p, S);
    }
  };
})(window.MotionOnly.FIGURES);

// Dancing people as bold cut-out silhouettes: dancer (solo routine), dancers (trio), conga (profile line).
(function (F) {
  var PI = Math.PI, TAU = PI * 2, DEG = PI / 180;
  function lerp(a, b, k) { return a + (b - a) * k; }
  function sstep(k) { k = k < 0 ? 0 : k > 1 ? 1 : k; return k * k * (3 - 2 * k); }
  function pos(x) { return x > 0 ? x : 0; }

  // Body proportions in units of body height (feet on ground, top of head = 1).
  var BASE = { sh: 0.135, hip: 0.062, ua: 0.17, fa: 0.16, th: 0.235, shin: 0.235, torso: 0.30, neck: 0.13,
    head: 0.085, armW: 0.058, legW: 0.076, hand: 0.037, foot: 0.07, flare: 0, skirt: 0, bun: 0 };
  function style(o) { var s = {}, k; for (k in BASE) s[k] = BASE[k]; for (k in o) s[k] = o[k]; return s; }

  // Two-bone IK in body units. bend: signed share of the bend that shows sideways (-1..1), rest is "towards camera".
  function knee(hx, hy, ax, ay, l1, l2, bend) {
    var vx = ax - hx, vy = ay - hy, d = Math.sqrt(vx * vx + vy * vy) || 1e-6, m = l1 + l2 - 0.002;
    if (d > m) { ax = hx + vx * m / d; ay = hy + vy * m / d; vx = ax - hx; vy = ay - hy; d = m; }
    var a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), hh = Math.sqrt(pos(l1 * l1 - a * a)) * bend;
    return [hx + vx * a / d - vy / d * hh, hy + vy * a / d + vx / d * hh, ax, ay];
  }

  function line(c, pts, wd) {
    c.lineWidth = wd; c.beginPath(); c.moveTo(pts[0], pts[1]);
    for (var i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    c.stroke();
  }
  function poly(c, pts, wd) {
    c.beginPath(); c.moveTo(pts[0], pts[1]);
    for (var i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    c.closePath(); c.fill(); if (wd) { c.lineWidth = wd; c.stroke(); }
  }
  function dot(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function ink(c) { c.fillStyle = '#fff'; c.strokeStyle = '#fff'; c.lineCap = 'round'; c.lineJoin = 'round'; }

  // Front-view body. X,Y = ground point under the body in px, H = body height in px, S = min(w,h).
  // Pose P: px,py pelvis; lean, hipTilt, shTilt, headTilt (rad); aR1,aR2,aL1,aL2 arm segment angles in degrees
  // measured from straight down, positive = outwards on that side; fRx,fRy,fLx,fLy ankles; kR,kL knee bend; tR,tL toes.
  function body(c, X, Y, H, S, P, st) {
    var aw = Math.max(st.armW * H, 0.047 * S), lw = Math.max(st.legW * H, 0.05 * S);
    Y -= pos(lw * 0.5 - 0.035 * H);
    function x(v) { return X + v * H; } function y(v) { return Y - v * H; }
    var ch = Math.cos(P.hipTilt), shh = Math.sin(P.hipTilt), cs = Math.cos(P.shTilt), ss = Math.sin(P.shTilt);
    var cx = P.px + st.torso * Math.sin(P.lean), cy = P.py + st.torso * Math.cos(P.lean);
    var hRx = P.px + st.hip * ch, hRy = P.py + st.hip * shh, hLx = P.px - st.hip * ch, hLy = P.py - st.hip * shh;
    var sRx = cx + st.sh * cs, sRy = cy + st.sh * ss, sLx = cx - st.sh * cs, sLy = cy - st.sh * ss;
    var ht = P.lean + P.headTilt, hx = cx + st.neck * Math.sin(ht), hy = cy + st.neck * Math.cos(ht);
    var kR = knee(hRx, hRy, P.fRx, P.fRy, st.th, st.shin, P.kR), kL = knee(hLx, hLy, P.fLx, P.fLy, st.th, st.shin, P.kL);
    var eRx = sRx + st.ua * Math.sin(P.aR1 * DEG), eRy = sRy - st.ua * Math.cos(P.aR1 * DEG);
    var wRx = eRx + st.fa * Math.sin(P.aR2 * DEG), wRy = eRy - st.fa * Math.cos(P.aR2 * DEG);
    var eLx = sLx - st.ua * Math.sin(P.aL1 * DEG), eLy = sLy - st.ua * Math.cos(P.aL1 * DEG);
    var wLx = eLx - st.fa * Math.sin(P.aL2 * DEG), wLy = eLy - st.fa * Math.cos(P.aL2 * DEG);
    ink(c);
    // legs + feet
    var legs = [[hRx, hRy, kR, P.tR], [hLx, hLy, kL, P.tL]], i, L, k;
    for (i = 0; i < 2; i++) {
      L = legs[i]; k = L[2];
      line(c, [x(L[0]), y(L[1]), x(k[0]), y(k[1]), x(k[2]), y(k[3])], lw);
      line(c, [x(k[2]), y(k[3]) + lw * 0.09, x(k[2] + L[3] * st.foot), y(k[3]) + lw * 0.09], lw * 0.82);
      if (st.flare) { // bell-bottom: shin widens towards the ankle
        var dx = k[2] - k[0], dy = k[3] - k[1], dl = Math.sqrt(dx * dx + dy * dy) || 1e-6, nx = -dy / dl, ny = dx / dl;
        var a = lw * 0.5 / H, b = a * st.flare;
        poly(c, [x(k[0] + nx * a), y(k[1] + ny * a), x(k[0] - nx * a), y(k[1] - ny * a),
          x(k[2] - nx * b), y(k[3] - ny * b), x(k[2] + nx * b), y(k[3] + ny * b)], lw * 0.2);
      }
    }
    // torso
    var r = 0.028, si = st.sh - r, hi = st.hip + lw * 0.5 / H - r;
    if (st.skirt) {
      var wx = lerp(P.px, cx, 0.45), wy = lerp(P.py, cy, 0.45), ww = 0.05;
      poly(c, [x(cx + si * cs), y(cy + si * ss), x(cx - si * cs), y(cy - si * ss), x(wx - ww), y(wy), x(wx + ww), y(wy)], r * 2 * H);
      var mx = P.px + (P.skirtX || 0), my = P.py - 0.2;
      poly(c, [x(wx + ww), y(wy), x(wx - ww), y(wy), x(mx - st.skirt), y(my + 0.012 * (P.skirtX || 0) * 20),
        x(mx + st.skirt), y(my - 0.012 * (P.skirtX || 0) * 20)], r * 2 * H);
    } else {
      poly(c, [x(cx + si * cs), y(cy + si * ss), x(cx - si * cs), y(cy - si * ss),
        x(P.px - hi * ch), y(P.py - hi * shh), x(P.px + hi * ch), y(P.py + hi * shh)], r * 2 * H);
      line(c, [x(hLx), y(hLy), x(hRx), y(hRy)], lw);
    }
    // neck, head
    line(c, [x(cx), y(cy), x(hx), y(hy)], Math.max(0.06 * H, 0.04 * S));
    var hr = Math.max(st.head * H, 0.034 * S); dot(c, x(hx), y(hy), hr);
    if (st.bun) dot(c, x(hx + (st.head + st.bun * 0.55) * Math.sin(ht)), y(hy + (st.head + st.bun * 0.55) * Math.cos(ht)), Math.max(st.bun * H, 0.02 * S));
    // arms + hands
    line(c, [x(sRx), y(sRy), x(eRx), y(eRy), x(wRx), y(wRy)], aw);
    line(c, [x(sLx), y(sLy), x(eLx), y(eLy), x(wLx), y(wLy)], aw);
    var hd = Math.max(st.hand * H, aw * 0.68);
    dot(c, x(wRx + 0.012 * Math.sin(P.aR2 * DEG)), y(wRy - 0.012 * Math.cos(P.aR2 * DEG)), hd);
    dot(c, x(wLx - 0.012 * Math.sin(P.aL2 * DEG)), y(wLy - 0.012 * Math.cos(P.aL2 * DEG)), hd);
  }

  var KEYS = ['px', 'py', 'lean', 'hipTilt', 'shTilt', 'headTilt', 'aR1', 'aR2', 'aL1', 'aL2', 'fRx', 'fRy', 'fLx', 'fLy', 'kR', 'kL', 'tR', 'tL', 'skirtX'];
  function pose(o) {
    var p = { px: 0, py: 0.478, lean: 0, hipTilt: 0, shTilt: 0, headTilt: 0, aR1: 30, aR2: 20, aL1: 30, aL2: 20,
      fRx: 0.115, fRy: 0.035, fLx: -0.115, fLy: 0.035, kR: 0.55, kL: -0.55, tR: 1, tL: -1, skirtX: 0 }, k;
    for (k in o) p[k] = o[k];
    return p;
  }
  function blend(list) { // [[pose, weight], ...]
    var out = {}, i, j, k, tw = 0;
    for (i = 0; i < list.length; i++) tw += list[i][1];
    for (j = 0; j < KEYS.length; j++) { k = KEYS[j]; out[k] = 0; for (i = 0; i < list.length; i++) out[k] += list[i][0][k] * list[i][1] / tw; }
    return out;
  }

  // ---------- solo routine ----------
  // A: disco point (one arm up diagonally, other hand on hip, hips popping), switching sides halfway.
  function discoPose(s) {
    var q = Math.tanh(3 * Math.sin(PI * s)) / Math.tanh(3);          // +1: screen-right arm points up
    var e = 0.5 + 0.5 * Math.cos(4 * PI * (s - 0.25));                 // 1: arm fully extended
    var k = (q + 1) / 2, up1 = lerp(108, 150, e), up2 = lerp(192, 150, e), hp1 = 50 + 8 * e, hp2 = 302;
    return pose({
      px: -0.05 * q * (0.4 + 0.6 * e), py: 0.482 - 0.035 * (1 - e), hipTilt: -0.13 * q * e, lean: 0.085 * q * e,
      shTilt: 0.14 * q * e, headTilt: 0.2 * q,
      aR1: lerp(hp1, up1, k), aR2: lerp(hp2, up2, k), aL1: lerp(up1, hp1, k), aL2: lerp(up2, hp2, k),
      fRy: 0.035 + 0.035 * pos(q) * e, fLy: 0.035 + 0.035 * pos(-q) * e
    });
  }
  // B: both arms overhead, waving side to side, bouncing.
  function wavePose(s) {
    var sw = Math.sin(TAU * s + 0.5), sw2 = Math.sin(TAU * s - 0.3), b = 0.5 - 0.5 * Math.cos(4 * PI * s);
    return pose({
      px: -0.035 * sw, py: 0.486 - 0.05 * b, hipTilt: -0.08 * sw, lean: 0.06 * sw, headTilt: 0.16 * sw2,
      aR1: 152 - 10 * sw, aR2: 176 - 27 * sw2, aL1: 152 + 10 * sw, aL2: 176 + 27 * sw2,
      fRx: 0.12, fLx: -0.12, fRy: 0.035 + 0.03 * pos(-sw), fLy: 0.035 + 0.03 * pos(sw)
    });
  }
  // C: side step with alternating arm swings (arm on the travel side sweeps up, the other sweeps down).
  function stepArm1(r) { return lerp(40, 160, r); }
  function stepArm2(r) { return 335 - 165 * (1 - Math.pow(1 - r, 2.2)); } // forearm folds up through the inside
  function stepPose(s) {
    var th = TAU * s / 1.5, u = Math.sin(th), r = 0.5 + 0.5 * u, cR = Math.cos(th + 0.55), cL = Math.cos(th - 0.55);
    return pose({
      px: 0.045 * u, py: 0.482 - 0.035 * (0.5 + 0.5 * Math.cos(2 * th)), lean: 0.07 * u, hipTilt: 0.06 * u, shTilt: 0.1 * u,
      headTilt: 0.18 * u, aR1: stepArm1(r), aR2: stepArm2(r), aL1: stepArm1(1 - r), aL2: stepArm2(1 - r),
      fRx: 0.065 + 0.075 * Math.sin(th + 0.55), fRy: 0.035 + 0.05 * cR * cR,
      fLx: -0.065 + 0.075 * Math.sin(th - 0.55), fLy: 0.035 + 0.05 * cL * cL
    });
  }
  var SEG = [[0, 2, discoPose], [2, 1.5, wavePose], [3.5, 1.5, stepPose]], FADE = 0.17;
  function routine(u) { // u in [0,5)
    var list = [], i, g, pad, s, wgt;
    for (i = 0; i < SEG.length; i++) {
      g = SEG[i]; pad = (5 - g[1]) / 2; s = ((u - g[0] + pad + 5) % 5) - pad;
      wgt = sstep((s + FADE) / (2 * FADE)) * (1 - sstep((s - g[1] + FADE) / (2 * FADE)));
      if (wgt > 0) list.push([g[2](s), wgt]);
    }
    return blend(list);
  }
  var SOLO = style({});
  F.dancer = {
    label: 'dancer', loop: 5,
    draw: function (c, w, h, t) {
      var S = Math.min(w, h), u = ((t % 5) + 5) % 5, H = Math.min(0.77 * h, 1.37 * w);
      body(c, w * 0.5, h * 0.5 + H * 0.6, H, S, routine(u), SOLO);
    }
  };

  // ---------- trio ----------
  var TWIST = style({ flare: 1.5, head: 0.098, sh: 0.125, hip: 0.07, legW: 0.086, foot: 0.055 });
  var DRESS = style({ skirt: 0.2, sh: 0.105, bun: 0.045, head: 0.08, legW: 0.058, armW: 0.05 });
  var STOCKY = style({ sh: 0.155, hip: 0.085, th: 0.22, shin: 0.22, torso: 0.31, head: 0.09, armW: 0.06, legW: 0.08 });
  function twistPose(u) { // knees and toes swivel together one way, forearms the other; sinks low and comes back up
    var th = TAU * 6 * u, sw = Math.sin(th), dp = 0.5 - 0.5 * Math.cos(TAU * 2 * u + 0.6);
    return pose({
      px: 0.03 * sw, py: 0.462 - 0.06 * dp, lean: -0.1 * sw, hipTilt: 0.08 * sw, shTilt: -0.14 * sw, headTilt: -0.1 * sw,
      aR1: 42 - 8 * sw, aR2: 95 - 55 * sw, aL1: 42 + 8 * sw, aL2: 95 + 55 * sw,
      fRx: 0.07, fLx: -0.07, kR: 0.75 * sw, kL: 0.75 * sw, tR: 0.2 + 0.8 * sw, tL: -0.2 + 0.8 * sw
    });
  }
  function dressPose(u) { // hip sway with skirt swinging, both arms waving overhead
    var th = TAU * 4 * u + 1.9, sw = Math.sin(th), sw2 = Math.sin(th - 0.7), b = 0.5 - 0.5 * Math.cos(2 * th);
    return pose({
      px: 0.05 * sw, py: 0.47 - 0.03 * b, lean: -0.12 * sw, hipTilt: 0.14 * sw, headTilt: 0.2 * sw2,
      aR1: 150 - 12 * sw2, aR2: 176 - 30 * sw2, aL1: 150 + 12 * sw2, aL2: 176 + 30 * sw2,
      fRx: 0.075, fLx: -0.075, fRy: 0.035 + 0.035 * pos(-sw), fLy: 0.035 + 0.035 * pos(sw), skirtX: 0.08 * Math.sin(th - 1.0)
    });
  }
  function squatPose(u) { // deep wide squat with goal-post arms, rising to a V with arms punched up
    var th = TAU * 3 * u + 3.6, d = 0.5 - 0.5 * Math.cos(th), sd = Math.sin(th);
    return pose({
      px: 0.02 * sd, py: 0.468 - 0.175 * d, headTilt: 0.14 * sd, lean: 0.04 * sd,
      aR1: lerp(160, 68, d), aR2: lerp(166, 186, d), aL1: lerp(160, 68, d), aL2: lerp(166, 186, d),
      fRx: 0.14, fLx: -0.14, kR: 1, kL: -1
    });
  }
  F.dancers = {
    label: 'dancers', loop: 5,
    draw: function (c, w, h, t) {
      var S = Math.min(w, h), u = (((t % 5) + 5) % 5) / 5, H, Hb, gb;
      if (w >= h * 1.4) { // row
        H = Math.min(0.68 * h, w / 3 / 0.87);
        var gy = h * 0.5 + H * 0.6;
        body(c, w * 0.15, gy, H, S, dressPose(u), DRESS);
        body(c, w * 0.47, gy, H, S, twistPose(u), TWIST);
        body(c, w * 0.83, gy, H, S, squatPose(u), STOCKY);
      } else { // triangle: two behind (upper left/right), one big in front lower-centre
        H = Math.min(0.505 * h, 0.92 * w); Hb = Math.min(0.335 * h, 0.6 * w); gb = h * 0.03 + 1.2 * Hb;
        body(c, w * 0.24, gb, Hb, S, dressPose(u), DRESS);
        body(c, w * 0.745, gb, Hb, S, squatPose(u), STOCKY);
        body(c, w * 0.5, h * 0.975, H, S, twistPose(u), TWIST);
      }
    }
  };

  // ---------- conga line (profile) ----------
  var CUA = 0.185, CFA = 0.175, CGAP = 0.34;
  function congaState(ph, i) { // pose of dancer i (0 = leader) in body units relative to own pelvis x
    var p = ph - i * 0.85, bob = 0.5 + 0.5 * Math.cos(2 * p), lean = 0.07 + 0.05 * Math.sin(p);
    var py = 0.452 + 0.03 * bob;
    return { p: p, py: py, cx: 0.3 * Math.sin(lean), cy: py + 0.3 * Math.cos(lean), lean: lean };
  }
  function congaLine(c, X0, Y, H, S, ph, n) {
    var lw = Math.max(0.07 * H, 0.05 * S), aw = Math.max(0.054 * H, 0.047 * S), i, j, st = [];
    for (i = 0; i < n; i++) st.push(congaState(ph, i));
    ink(c);
    for (i = 0; i < n; i++) {
      var s = st[i], X = X0 - i * CGAP * H;
      var x = function (v) { return X + v * H; }, y = function (v) { return Y - v * H; };
      for (j = 0; j < 2; j++) { // legs: exaggerated marching step
        var p = s.p + j * PI, fx = 0.1 * Math.cos(p), fy = 0.035 + 0.12 * pos(-Math.sin(p)) * pos(-Math.sin(p));
        var k = knee(0, s.py, fx, fy, 0.235, 0.235, 1);
        line(c, [x(0), y(s.py), x(k[0]), y(k[1]), x(k[2]), y(k[3])], lw);
        line(c, [x(k[2]), y(k[3]) + lw * 0.12, x(k[2] + 0.075), y(k[3]) + lw * 0.16], lw * 0.82);
      }
      line(c, [x(0), y(s.py), x(s.cx * 0.8), y(lerp(s.py, s.cy, 0.8))], Math.max(0.15 * H, 0.07 * S)); // torso
      var ht = s.lean + 0.1 + 0.12 * Math.sin(2 * s.p + 0.6), hx = s.cx + 0.125 * Math.sin(ht), hy = s.cy + 0.125 * Math.cos(ht);
      line(c, [x(s.cx), y(s.cy), x(hx), y(hy)], Math.max(0.06 * H, 0.04 * S));
      dot(c, x(hx), y(hy), Math.max(0.085 * H, 0.034 * S));
      var hd = Math.max(0.037 * H, aw * 0.68);
      if (i === 0) { // leader: one arm waving high, one pumping forward
        var a1 = (128 + 22 * Math.sin(2 * s.p)) * DEG, a2 = (165 + 35 * Math.sin(2 * s.p - 0.8)) * DEG;
        var ex = s.cx + CUA * Math.sin(a1), ey = s.cy - CUA * Math.cos(a1), wx = ex + CFA * Math.sin(a2), wy = ey - CFA * Math.cos(a2);
        line(c, [x(s.cx), y(s.cy), x(ex), y(ey), x(wx), y(wy)], aw); dot(c, x(wx), y(wy), hd);
        a1 = (55 + 18 * Math.sin(2 * s.p + PI)) * DEG; a2 = (105 + 30 * Math.sin(2 * s.p + PI - 0.8)) * DEG;
        ex = s.cx + CUA * Math.sin(a1); ey = s.cy - CUA * Math.cos(a1); wx = ex + CFA * Math.sin(a2); wy = ey - CFA * Math.cos(a2);
        line(c, [x(s.cx), y(s.cy), x(ex), y(ey), x(wx), y(wy)], aw); dot(c, x(wx), y(wy), hd);
      } else { // hands on the shoulders in front
        var f = st[i - 1], tx = CGAP + f.cx - 0.03, ty = f.cy + 0.005;
        var e = knee(s.cx, s.cy, tx, ty, CUA, CFA, -1);
        line(c, [x(s.cx), y(s.cy), x(e[0]), y(e[1]), x(e[2]), y(e[3])], aw); dot(c, x(e[2]), y(e[3]), hd);
      }
    }
  }
  F.conga = {
    label: 'conga line', loop: 5,
    draw: function (c, w, h, t) {
      var S = Math.min(w, h), u = (((t % 5) + 5) % 5) / 5, two = h > w * 1.4, n = w > h * 1.4 ? 5 : 4;
      var H = two ? Math.min(0.4 * h, 0.75 * w) : Math.min(0.72 * h, 0.8 * w), D = CGAP * H;
      var P = Math.max((n + 1.6) * D, w + 0.6 * D), cyc = Math.max(3, Math.min(5, Math.round(P / (0.5 * H)))), ph = TAU * cyc * u, k, x0;
      var rows = two ? [[h * 0.475, 0], [h * 0.975, 0.5]] : [[h * 0.5 + H * 0.58, 0]];
      for (var r = 0; r < rows.length; r++) {
        c.save();
        if (r === 1) { c.translate(w, 0); c.scale(-1, 1); }
        x0 = ((u + rows[r][1]) % 1) * P;
        for (k = -1; k <= 1; k++) congaLine(c, x0 + k * P + 0.2 * H, rows[r][0], H, S, ph + r * 1.3, n);
        c.restore();
      }
    }
  };
})(window.MotionOnly.FIGURES);

// Shock figures for the motion-only illusion: skull (jump scare), finger (rude gesture), ghost.
// White = figure, black = holes. All geometry is in "units" scaled from w and h.
(function (F) {
  var PI = Math.PI, TAU = PI * 2;
  function clamp01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function seg(p, a, b) { return clamp01((p - a) / (b - a)); }
  function smooth(x) { return x * x * (3 - 2 * x); }
  function outBack(x, s) { var y = x - 1; return 1 + (s + 1) * y * y * y + s * y * y; }
  function phase(t, loop) { var p = (t / loop) % 1; return p < 0 ? p + 1 : p; }

  // ------------------------------------------------------------------ skull
  function skullTop(c) {
    c.beginPath();
    c.moveTo(-0.47, 1.0);
    c.lineTo(-0.47, 0.8);
    c.quadraticCurveTo(-0.5, 0.66, -0.78, 0.62);
    c.quadraticCurveTo(-1.08, 0.56, -1.02, 0.28);
    c.lineTo(-0.954, 0.0);
    c.arc(0, -0.3, 1, PI - 0.3047, TAU + 0.3047, false);
    c.lineTo(1.02, 0.28);
    c.quadraticCurveTo(1.08, 0.56, 0.78, 0.62);
    c.quadraticCurveTo(0.5, 0.66, 0.47, 0.8);
    c.lineTo(0.47, 1.0);
    c.closePath();
  }
  F.skull = {
    label: 'skull', loop: 2.5,
    draw: function (c, w, h, t) {
      var p = phase(t, this.loop), a = p * TAU;
      var u0 = Math.min(w * 0.35, h * 0.235), u1 = Math.min(w * 0.475, h * 0.3);
      // lunge envelope: snap in with overshoot, hold, ease back
      var L = p < 0.6 ? outBack(seg(p, 0.42, 0.5), 1.7) : 1 - smooth(seg(p, 0.78, 0.97));
      var Lc = clamp01(L), calm = 1 - Lc;
      var wind = Math.sin(PI * seg(p, 0.3, 0.42));            // small pull-back before the lunge
      var u = u0 * (1 - 0.12 * wind) + (u1 - u0) * L;
      var chat = 0.5 - 0.5 * Math.cos(a * 10);
      var d = 0.17 + 0.17 * chat * calm + 0.58 * Lc + 0.05 * Math.sin(a * 12) * Lc;   // jaw drop
      var rot = 0.13 * Math.sin(a) * calm + 0.06 * Math.sin(a * 9) * Lc;
      var cx = w / 2 + u0 * 0.1 * Math.sin(a) * calm + u * 0.05 * Math.sin(a * 14) * Lc;
      var cy = h / 2 - (0.25 + 0.28 * Lc) * u + u0 * 0.12 * Math.sin(a * 2) * calm + u * 0.04 * Math.sin(a * 11 + 1) * Lc;
      var i, sx;
      c.save();
      c.translate(cx, cy); c.rotate(rot); c.scale(u, u);
      // lower jaw (drawn first, slides down behind the cheekbones)
      c.fillStyle = '#fff';
      c.beginPath();
      c.moveTo(-0.86, -0.5 + d); c.lineTo(-0.86, 0.85 + d);
      c.bezierCurveTo(-0.84, 1.32 + d, -0.62, 1.62 + d, -0.32, 1.62 + d);
      c.lineTo(0.32, 1.62 + d);
      c.bezierCurveTo(0.62, 1.62 + d, 0.84, 1.32 + d, 0.86, 0.85 + d);
      c.lineTo(0.86, -0.5 + d); c.closePath(); c.fill();
      // mouth cavity and lower tooth gaps
      c.fillStyle = '#000';
      c.fillRect(-0.62, -0.7 + d, 1.24, 1.7);
      for (i = -1; i <= 1; i++) { sx = i * 0.3525; c.fillRect(sx - 0.085, 0.99 + d, 0.17, 0.24); }
      // black halo so the cranium always separates from the jaw
      skullTop(c);
      c.lineJoin = 'round'; c.lineWidth = 0.34; c.strokeStyle = '#000'; c.stroke();
      c.fillStyle = '#fff'; c.fill();
      // eye sockets
      c.fillStyle = '#000';
      var tilt = 0.22 - 0.5 * Lc;
      c.beginPath(); c.ellipse(-0.43, -0.02, 0.33, 0.3, -tilt, 0, TAU); c.fill();
      c.beginPath(); c.ellipse(0.43, -0.02, 0.33, 0.3, tilt, 0, TAU); c.fill();
      // nose: upside-down heart
      c.beginPath();
      c.moveTo(0, 0.24);
      c.bezierCurveTo(0.1, 0.3, 0.27, 0.5, 0.2, 0.6);
      c.quadraticCurveTo(0.1, 0.69, 0, 0.56);
      c.quadraticCurveTo(-0.1, 0.69, -0.2, 0.6);
      c.bezierCurveTo(-0.27, 0.5, -0.1, 0.3, 0, 0.24);
      c.fill();
      // upper tooth gaps
      c.fillRect(-0.27, 0.8, 0.17, 0.22);
      c.fillRect(0.1, 0.8, 0.17, 0.22);
      c.restore();
    }
  };

  // ------------------------------------------------------------------ finger
  function stub(c, x0, x1, top, bottom) {
    var r = (x1 - x0) / 2;
    c.beginPath();
    c.moveTo(x0, bottom); c.lineTo(x0, top + r);
    c.arc(x0 + r, top + r, r, PI, TAU, false);
    c.lineTo(x1, bottom); c.closePath(); c.fill();
  }
  function slit(c, x0, x1, top, bottom) {
    var r = (x1 - x0) / 2;
    c.beginPath();
    c.moveTo(x0, top); c.lineTo(x1, top); c.lineTo(x1, bottom - r);
    c.arc(x0 + r, bottom - r, r, 0, PI, false);
    c.closePath(); c.fill();
  }
  F.finger = {
    label: 'middle finger', loop: 2.5,
    draw: function (c, w, h, t) {
      var p = phase(t, this.loop), a = p * TAU;
      var u = Math.min(w * 0.32, h * 0.215);
      var LF = 2.2, ST = 0.32;                 // full finger length / folded knuckle height (units)
      var topY = h * 0.07, yk = topY + LF * u; // knuckle line when fully raised
      var D1 = h - yk - 0.25 * u;              // lowest point: only the knuckles peek over the bottom edge
      var off, rot = 0, e, q, k, f, dip;
      if (p < 0.15) {                          // arm rises
        f = p / 0.15; off = D1 * (1 - outBack(f, 1.4)); rot = 0.12 * (1 - f);
      } else if (p < 0.26) {                   // finger extends
        off = 0; rot = 0.03 * Math.sin(PI * seg(p, 0.15, 0.26));
      } else if (p < 0.78) {                   // two pumps
        q = seg(p, 0.26, 0.78) * 2; k = q >= 1 ? 1 : 0; f = q - k;
        dip = f < 0.5 ? smooth(f / 0.5) : 1 - outBack(seg(f, 0.5, 0.86), 2.2);
        off = 0.8 * u * dip; rot = (k ? 0.11 : -0.11) * dip;
      } else {                                 // drops away, finger curling back in
        f = seg(p, 0.78, 1); off = D1 * f * f; rot = 0.12 * f;
      }
      e = p < 0.5 ? outBack(seg(p, 0.12, 0.26), 1.2) : 1 - smooth(seg(p, 0.82, 0.98));
      var len = ST + 0.05 + (LF - ST - 0.05) * e;
      var px = w / 2, py = h + u;              // elbow pivot below the frame
      c.save();
      c.translate(px, py); c.rotate(rot); c.translate(-px, -py);
      c.translate(w / 2 + 0.14 * u, yk + off); c.scale(u, u);
      c.fillStyle = '#fff';
      // forearm
      c.beginPath(); c.moveTo(-0.72, 1.2); c.lineTo(-0.86, 9); c.lineTo(0.86, 9); c.lineTo(0.72, 1.2); c.closePath(); c.fill();
      // fist body
      c.beginPath();
      c.moveTo(-1.135, -0.05); c.lineTo(1.135, -0.05); c.lineTo(1.135, 0.75);
      c.bezierCurveTo(1.135, 1.3, 0.76, 1.3, 0.72, 1.75);
      c.lineTo(-0.72, 1.75);
      c.bezierCurveTo(-0.76, 1.3, -1.135, 1.3, -1.135, 0.75);
      c.closePath(); c.fill();
      // thumb tucked along the side
      c.lineCap = 'round'; c.strokeStyle = '#fff'; c.lineWidth = 0.5;
      c.beginPath(); c.moveTo(-1.08, 1.2); c.lineTo(-1.17, 0.72); c.stroke();
      // folded knuckles and the finger
      stub(c, -1.135, -0.735, -ST, 0.4);
      stub(c, -0.545, 0.015, -len, 0.4);
      stub(c, 0.205, 0.605, -ST, 0.4);
      stub(c, 0.795, 1.135, -0.2, 0.4);
      // black gaps between the fingers, cut down into the fist
      c.fillStyle = '#000';
      slit(c, -0.735, -0.545, -0.2, 0.34);
      slit(c, 0.015, 0.205, -0.2, 0.34);
      slit(c, 0.605, 0.795, -0.2, 0.3);
      // crease between thumb and fist
      c.strokeStyle = '#000'; c.lineWidth = 0.19;
      c.beginPath(); c.moveTo(-0.93, 0.55); c.lineTo(-0.86, 0.95); c.stroke();
      c.restore();
    }
  };

  // ------------------------------------------------------------------ ghost
  F.ghost = {
    label: 'ghost', loop: 2.5,
    draw: function (c, w, h, t) {
      var p = phase(t, this.loop), a = p * TAU;
      var u0 = Math.min(w * 0.2, h * 0.2);
      var sw = Math.sin(PI * seg(p, 0.5, 1)); sw = sw * sw;       // swell toward the viewer
      var u = u0 * (1 + 0.36 * sw);
      var yb = 2.4 + clamp01((h / w - 1) * 1.3);                  // longer sheet in tall frames
      var quiet = 1 - 0.8 * sw;
      var cx = w / 2 + u0 * 0.3 * Math.sin(a + 1) * quiet;
      var cy = h / 2 - u * (yb - 0.65) / 2 + Math.min(h * 0.06, u0 * 0.6) * Math.sin(a) * quiet;
      var rot = 0.11 * Math.sin(a + 1.6) * quiet;
      var lag = 0.2 * Math.sin(a - 0.3);                          // hem trails behind the sway
      var N = 30, i, x, y, th, s;
      c.save();
      c.translate(cx, cy); c.rotate(rot); c.scale(u, u);
      c.fillStyle = '#fff';
      // arms (round-capped strokes), waving in antiphase
      c.lineCap = 'round'; c.strokeStyle = '#fff'; c.lineWidth = 0.54;
      for (s = -1; s <= 1; s += 2) {
        th = 0.95 + 0.28 * Math.sin(a * 2 + (s < 0 ? 0 : PI)) - 0.12 * sw;
        c.beginPath(); c.moveTo(s * 0.8, 1.0);
        c.lineTo(s * (0.8 + Math.sin(th)), 1.0 - Math.cos(th)); c.stroke();
      }
      // body with rippling scalloped hem
      c.beginPath();
      c.moveTo(-1, 0);
      c.arc(0, 0, 1, PI, TAU, false);
      c.bezierCurveTo(1.0, yb * 0.5, 1.12 + lag, yb * 0.6, 1.12 + lag, yb);
      for (i = 0; i <= N; i++) {
        x = 1.12 - 2.24 * i / N;
        y = yb + 0.36 * Math.abs(Math.sin(PI * 3 * i / N + a));
        c.lineTo(x + lag, y);
      }
      c.bezierCurveTo(-1.12 + lag, yb * 0.6, -1.0, yb * 0.5, -1, 0);
      c.closePath(); c.fill();
      // face
      c.fillStyle = '#000';
      c.beginPath(); c.ellipse(-0.38, -0.12, 0.2, 0.3, 0, 0, TAU); c.fill();
      c.beginPath(); c.ellipse(0.38, -0.12, 0.2, 0.3, 0, 0, TAU); c.fill();
      c.beginPath(); c.ellipse(0, 0.64, 0.23 + 0.05 * sw, 0.3 + 0.05 * Math.sin(a * 2) + 0.1 * sw, 0, 0, TAU); c.fill();
      c.restore();
    }
  };
})(window.MotionOnly.FIGURES);

// Sequences built from the other figures.
(function (F) {
  function seq(label, parts) {           // parts: [[figureId, seconds], ...]
    var total = parts.reduce(function (a, p) { return a + p[1]; }, 0);
    return { label: label, loop: total, draw: function (c, w, h, t) {
      var u = ((t % total) + total) % total;
      for (var i = 0; i < parts.length; i++) {
        if (u < parts[i][1] || i === parts.length - 1) { var f = F[parts[i][0]]; if (f) f.draw(c, w, h, u); return; }
        u -= parts[i][1];
      }
    } };
  }
  if (F.skull && F.finger) F.shocker = seq('skull, then the finger', [['skull', 2.5], ['finger', 2.5]]);
  if (F.skull && F.finger && F.ghost) F.haunt = seq('ghost, skull, finger', [['ghost', 2.5], ['skull', 2.5], ['finger', 2.5], ['ghost', 2.5]]);
})(window.MotionOnly.FIGURES);

// Fun figures, set A: ufo (cow abduction), cat (pushes the cup off the shelf), peek (shy tentacle
// creature), bounce (idle-screen eye that hits the corner).
// White = figure, #8a8a8a = one secondary element (the ufo beam), black = holes and separating halos.
// All shapes are authored in units of S = min(w, h) so the chunkiness rules hold at every aspect ratio.
(function (F) {
  var PI = Math.PI, TAU = PI * 2, WHITE = '#fff', GREY = '#8a8a8a', BLACK = '#000';
  function clamp01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function seg(p, a, b) { return clamp01((p - a) / (b - a)); }
  function smooth(x) { return x * x * (3 - 2 * x); }
  function ss(p, a, b) { return smooth(seg(p, a, b)); }
  function outBack(x, s) { var y = x - 1; return 1 + (s + 1) * y * y * y + s * y * y; }
  function phase(t, loop) { var p = (t / loop) % 1; return p < 0 ? p + 1 : p; }
  function tri(u) { u -= Math.floor(u); return u < 0.5 ? u * 2 : 2 - u * 2; }
  // smooth keyframes: k = [p0, v0, p1, v1, ...]
  function kf(p, k) {
    var i, n = k.length;
    if (p <= k[0]) return k[1];
    for (i = 2; i < n; i += 2) if (p < k[i]) return k[i - 1] + (k[i + 1] - k[i - 1]) * ss(p, k[i - 2], k[i]);
    return k[n - 1];
  }
  function rrect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.arc(x + w - r, y + r, r, -PI / 2, 0);
    c.lineTo(x + w, y + h - r); c.arc(x + w - r, y + h - r, r, 0, PI / 2);
    c.lineTo(x + r, y + h); c.arc(x + r, y + h - r, r, PI / 2, PI);
    c.lineTo(x, y + r); c.arc(x + r, y + r, r, PI, PI * 1.5);
    c.closePath();
  }
  function disc(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function line(c, x0, y0, x1, y1) { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }

  // -------------------------------------------------------------------- ufo
  // Cow in S units: origin on the ground under the body, facing right. g = outline growth (black halo pass).
  var LEGX = [-0.2725, -0.1175, 0.0375, 0.1925], COW = { leg: [0, 0, 0, 0], len: 0.2, head: 0, tail: 0 };
  function cow(c, col, g, P) {
    var i, x, th, tx, ty;
    c.fillStyle = col; c.strokeStyle = col; c.lineJoin = 'round';
    // four stubby legs
    c.lineCap = g ? 'round' : 'butt'; c.lineWidth = 0.068 + 2 * g;
    for (i = 0; i < 4; i++) {
      th = P.leg[i]; x = LEGX[i];
      line(c, x, -0.2, x + Math.sin(th) * P.len, -0.2 + Math.cos(th) * P.len);
    }
    // tail with tuft (angle from straight up, negative = away from the body)
    c.lineCap = 'round'; c.lineWidth = 0.062 + 2 * g;
    tx = -0.285 + Math.sin(P.tail) * 0.15; ty = -0.35 - Math.cos(P.tail) * 0.15;
    line(c, -0.285, -0.35, tx, ty);
    disc(c, tx, ty, 0.045 + g);
    // udder between the hind legs
    disc(c, -0.195, -0.135, 0.046 + g);
    // body
    rrect(c, -0.31, -0.39, 0.54, 0.25, 0.075); c.fill();
    if (g) { c.lineWidth = 2 * g; c.stroke(); }
    // head turned to the viewer: skull, wide muzzle, U of horns
    c.save(); c.translate(0.225, -0.26); c.rotate(P.head);
    rrect(c, -0.1, -0.1, 0.2, 0.17, 0.06); c.fill();
    if (g) { c.lineWidth = 2 * g; c.stroke(); }
    c.beginPath(); c.ellipse(0, 0.075, 0.12, 0.08, 0, 0, TAU); c.fill();
    if (g) c.stroke();
    c.lineWidth = 0.06 + 2 * g;
    c.beginPath(); c.arc(0, -0.17, 0.1, -0.1 * PI, 1.1 * PI); c.stroke();
    c.restore();
    // one big black patch on the flank
    if (!g) { c.fillStyle = BLACK; c.beginPath(); c.ellipse(-0.125, -0.265, 0.088, 0.053, -0.25, 0, TAU); c.fill(); }
  }
  function saucer(c) {
    c.beginPath(); c.arc(0, -0.03, 0.14, PI, TAU); c.fill();             // dome
    c.beginPath(); c.ellipse(0, 0, 0.37, 0.074, 0, 0, TAU); c.fill();    // disc
    c.beginPath(); c.ellipse(0, 0.05, 0.16, 0.045, 0, 0, TAU); c.fill();  // emitter
  }
  F.ufo = {
    label: 'ufo cow', loop: 6,
    draw: function (c, w, h, t) {
      var S = Math.min(w, h), p = phase(t, this.loop), a = p * TAU, cx = w / 2, i;
      var gy = h - 0.055 * S - 0.13 * (h - S);          // ground line
      var sy0 = 0.185 * S + 0.17 * (h - S);             // saucer hover height
      c.save();
      // --- saucer path: drift in, hover, gulp, wind up, zip away
      var e = 1 - Math.pow(1 - seg(p, 0.02, 0.2), 2.4);
      var q1 = ss(p, 0.67, 0.715), z = seg(p, 0.715, 0.775), zz = z * z * z;
      var sx = cx - (w / 2 + 0.5 * S) * (1 - e) - 0.07 * S * q1 * (1 - zz) + zz * (w / 2 + 0.75 * S);
      var sy = sy0 + 0.014 * S * Math.sin(a * 5) * (1 - z) + 0.035 * S * q1 * (1 - zz) - zz * (sy0 + 0.45 * S);
      var srot = 0.16 * (1 - e) * Math.sin(PI * seg(p, 0.02, 0.2)) + 0.03 * Math.sin(a * 7) * e * (1 - q1) + 0.13 * q1 * (1 - z) - 0.6 * z;
      var gq = seg(p, 0.565, 0.66), gulp = Math.sin(PI * gq) * (1 - gq) * 1.6;
      // --- beam
      var bo = Math.min(1.05, outBack(seg(p, 0.22, 0.26), 2.2)) * (1 - ss(p, 0.6, 0.625));
      if (bo > 0.01) {
        c.fillStyle = GREY;
        c.beginPath();
        c.moveTo(cx - 0.26 * S * bo, sy + 0.04 * S); c.lineTo(cx + 0.26 * S * bo, sy + 0.04 * S);
        var bh = Math.min(0.47 * w, 0.6 * S) * bo;     // wider pool of light when the frame has the room
        c.lineTo(cx + bh, gy + 0.01 * S); c.lineTo(cx - bh, gy + 0.01 * S);
        c.closePath(); c.fill();
        c.beginPath(); c.ellipse(cx, gy + 0.01 * S, bh, 0.04 * S, 0, 0, TAU); c.fill();
      }
      // --- cow
      var P = COW, lift = p < 0.7 ? ss(p, 0.275, 0.565) : 0, st = ss(p, 0.225, 0.25) * (p < 0.7 ? 1 : 0);
      var fq = seg(p, 0.83, 0.905), lq = seg(p, 0.905, 0.985);
      var sq = p >= 0.905 ? 0.3 * (1 - lq) * (1 - lq) * Math.cos(lq * PI * 2.5) : 0;
      var falling = p >= 0.83 && p < 0.905;
      if (p < 0.575 || p >= 0.83) {
        var cy = gy - lift * (gy - sy0 - 0.12 * S) - 0.035 * S * Math.sin(PI * seg(p, 0.225, 0.28));
        var sc = 1 - 0.5 * ss(lift, 0.3, 1), rot = p < 0.7 ? 0.2 * Math.sin(a * 4 + 1) * ss(p, 0.27, 0.34) : 0;
        var look = ss(p, 0.12, 0.19);
        if (falling) { cy = gy - (1 - fq * fq) * (gy + 0.65 * S); rot = TAU * smooth(fq); }
        for (i = 0; i < 4; i++) {
          P.leg[i] = st * ((i - 1.5) * 0.2 + 0.2 * Math.sin(a * 14 - i * 0.9)) + (falling ? (i - 1.5) * 0.25 : 0) + sq * (i - 1.5) * 0.6;
        }
        P.len = 0.2 + 0.035 * st;
        P.head = 0.06 * Math.sin(a * 9) * (1 - look) - 0.32 * look * (1 - 0.5 * ss(p, 0.3, 0.4)) + 0.3 * sq;
        P.tail = (-0.85 + 0.25 * Math.sin(a * 6)) * (1 - st) + st * 0.12 * Math.sin(a * 18) - 1.2 * sq;
        if (falling) { P.head = 0; P.tail = -0.2; P.len = 0.22; }
        c.save();
        if (lift > 0 && p < 0.7) { c.beginPath(); c.rect(0, sy + 0.02 * S, w, h); c.clip(); }
        c.translate(cx - 0.02 * S, cy);
        c.scale(1 + 0.7 * sq, 1 - sq);
        c.translate(0, -0.26 * S); c.rotate(rot); c.scale(sc * S, sc * S); c.translate(0, 0.26);
        if (bo > 0.01 && p < 0.7) cow(c, BLACK, 0.08 * Math.min(1, bo) / sc, P);
        cow(c, WHITE, 0, P);
        c.restore();
      }
      // --- saucer on top
      if (p > 0.02 && p < 0.775) {
        c.save();
        c.translate(sx, sy); c.rotate(srot);
        c.scale(S * (1 + 0.1 * gulp + 0.5 * z), S * (1 + 0.24 * gulp - 0.3 * z));
        c.fillStyle = WHITE; saucer(c);
        c.restore();
      }
      c.restore();
    }
  };

  // -------------------------------------------------------------------- cat
  function cup(c) {       // origin: centre of the base
    c.beginPath(); c.moveTo(-0.055, 0); c.lineTo(-0.072, -0.19); c.lineTo(0.072, -0.19); c.lineTo(0.055, 0); c.closePath(); c.fill();
  }
  F.cat = {
    label: 'cat and cup', loop: 5,
    draw: function (c, w, h, t) {
      var S = Math.min(w, h), p = phase(t, this.loop), a = p * TAU, i;
      var ox = w / 2 - 0.14 * S, oy = h - 0.24 * S - 0.6 * (h - S);   // cat's seat on the shelf top
      var XE = 0.42, CUP0 = 0.33, REACH = 0.225, PF = 0.5683;         // shelf end, cup rest x, paw x at first contact, tip-over phase
      // paw: slow reach, tap, tap, shove, hold, withdraw
      var tip = kf(p, [0.14, 0.08, 0.33, 0.2, 0.36, 0.2, 0.385, 0.265, 0.42, 0.215, 0.45, 0.215, 0.475, 0.305,
        0.51, 0.25, 0.55, 0.25, 0.585, 0.39, 0.66, 0.39, 0.76, 0.08]);
      var dx = p < 0.385 ? Math.max(0, tip - REACH) : p < 0.45 ? 0.04 : p < 0.475 ? Math.max(0.04, tip - REACH) : p < 0.55 ? 0.08 : Math.max(0.08, tip - REACH);
      // where the cat looks: at the cup, at you, down after the cup, at you (smug), at the new cup
      var lx = 1 - ss(p, 0.06, 0.11) + ss(p, 0.585, 0.62) - ss(p, 0.71, 0.76) + ss(p, 0.885, 0.91);
      var ly = ss(p, 0.6, 0.66) - ss(p, 0.71, 0.76) - 0.8 * Math.sin(PI * seg(p, 0.885, 0.94));
      var sm = ss(p, 0.78, 0.82) - ss(p, 0.875, 0.895);
      c.save(); c.translate(ox, oy); c.scale(S, S);
      c.fillStyle = WHITE; c.strokeStyle = WHITE; c.lineCap = 'round'; c.lineJoin = 'round';
      // shelf
      c.fillRect(-ox / S - 0.1, 0, ox / S + 0.1 + XE, 0.075);
      // tail hanging below the shelf, swishing, tip curled
      var L = Math.max(0.2, Math.min(0.38, (h - oy) / S - 0.05)), N = 14, x = -0.075, y = 0.03, s, th;
      c.lineWidth = 0.078;
      c.beginPath(); c.moveTo(x, y);
      for (i = 1; i <= N; i++) {
        s = i / N; th = (0.32 + 0.3 * sm) * Math.sin(a * 5 - s * 1.6) * s - 2.3 * s * s * s;
        x += Math.sin(th) * L / N; y += Math.cos(th) * L / N; c.lineTo(x, y);
      }
      c.stroke();
      // body (sitting pear)
      c.beginPath(); c.moveTo(-0.18, 0.02);
      c.bezierCurveTo(-0.215, -0.2, -0.12, -0.36, 0, -0.36);
      c.bezierCurveTo(0.12, -0.36, 0.215, -0.2, 0.18, 0.02);
      c.closePath(); c.fill();
      // arm
      c.lineWidth = 0.078; line(c, 0.06, -0.19, tip, -0.19);
      // head
      c.save();
      c.translate(0.03 * lx, -0.445 + 0.02 * ly - 0.015 * sm); c.rotate(0.13 * lx + 0.1 * lx * ly - 0.1 * sm);
      c.beginPath(); c.ellipse(0, 0, 0.21, 0.16, 0, 0, TAU); c.fill();
      c.lineWidth = 0.025;
      for (i = -1; i <= 1; i += 2) {
        c.beginPath(); c.moveTo(i * 0.195, -0.04); c.lineTo(i * 0.165, -0.27); c.lineTo(i * 0.03, -0.13); c.closePath(); c.fill(); c.stroke();
      }
      c.fillStyle = BLACK;
      for (i = -1; i <= 1; i += 2) {
        c.beginPath(); c.ellipse(i * 0.095 + 0.02 * lx, 0.005 + 0.02 * ly + 0.012 * sm, 0.056, 0.063 * (1 - 0.45 * sm), 0, 0, TAU); c.fill();
      }
      c.restore();
      // the cup: nudged, tipped over the edge, and a fresh one dropped in for the next round
      c.fillStyle = WHITE;
      if (p < 0.82) {
        var tau = Math.max(0, p - PF) * this.loop;
        c.save();
        c.translate(CUP0 + Math.min(dx, 0.1) + 0.1 * tau, 2.4 * tau * tau);
        c.translate(0, -0.095); c.rotate(2.6 * tau + 5 * tau * tau); c.translate(0, 0.095);
        cup(c); c.restore();
      }
      if (p > 0.875) {
        var nd = seg(p, 0.875, 0.935), nb = seg(p, 0.935, 0.99), bq = Math.sin(PI * nb) * (1 - nb);
        c.save();
        c.translate(CUP0, -(1 - nd * nd) * (oy / S + 0.3) - 0.05 * bq);
        var sqz = 0.22 * Math.sin(PI * seg(p, 0.935, 0.955)) * (p < 0.955 ? 1 : 0);
        c.scale(1 + sqz, 1 - sqz);
        cup(c); c.restore();
      }
      c.restore();
    }
  };

  // -------------------------------------------------------------------- peek
  F.peek = {
    label: 'tentacle peek', loop: 5,
    draw: function (c, w, h, t) {
      var S = Math.min(w, h), p = phase(t, this.loop), a = p * TAU, s, k;
      var hy = 0.28 * S + 0.42 * (h - S);                      // head height when fully up
      var yPeek = h - 0.2 * S - 0.25 * (h - S);                // head height while peeking
      var yHide = h + 0.3 * S;
      var DD = (yHide - hy) / S + 0.5;                         // drop distance (S units)
      var up1 = ss(p, 0.03, 0.14), up2 = seg(p, 0.4, 0.52), dropF = seg(p, 0.845, 0.895), D = DD * dropF * dropF;
      var tipF = seg(p, 0.95, 0.985), TD = DD * tipF * tipF;   // the waving tip lingers, then whips down
      var Y = yHide + (yPeek - yHide) * up1 + (hy - yPeek) * (up2 > 0 ? outBack(up2, 1.3) : 0);
      var e = -ss(p, 0.15, 0.18) + 2 * ss(p, 0.25, 0.29) - ss(p, 0.36, 0.39);     // look left, look right
      var wv = ss(p, 0.54, 0.59), alone = ss(p, 0.86, 0.9);
      var wave = Math.sin(((p - 0.56) / 0.085 + Math.max(0, p - 0.86) / 0.045) * TAU) * ss(p, 0.56, 0.6);
      var lean = -0.04 * wv;
      var blink = Math.sin(PI * seg(p, 0.53, 0.565)), wide = ss(p, 0.815, 0.835);
      var R = 0.215, ER = 0.135 + 0.012 * wide, TW = 0.08;
      c.save(); c.translate(w / 2, Y); c.scale(S, S);
      c.fillStyle = WHITE; c.strokeStyle = WHITE; c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = TW;
      // right outer tentacle: J curl at rest, raised to wave
      var wx = 0.325 - 0.055 * alone + (0.065 + 0.085 * alone) * wave;
      c.beginPath();
      c.moveTo(0.14 + lean + 0.1 * alone, 0.08 + D);
      c.bezierCurveTo(0.25 + 0.03 * wv + 0.24 * wave * alone, 0.4 + 0.02 * wv + Math.min(D, 0.25) + TD,
        0.39 - 0.01 * wv - 0.07 * alone - (0.055 + 0.145 * alone) * wave * wv + 0.015 * Math.sin(a * 3) * (1 - wv), 0.46 - (0.2 + 0.2 * alone) * wv + Math.max(D * 0.3, TD),
        0.36 + (wx - 0.36) * wv + 0.012 * Math.cos(a * 3) * (1 - wv), 0.25 - 0.39 * wv + TD);
      c.stroke();
      c.translate(lean, D);
      // left outer tentacle (J curl)
      c.beginPath(); c.moveTo(-0.14, 0.08);
      c.bezierCurveTo(-0.25, 0.4, -0.39 + 0.015 * Math.sin(a * 3 + 2), 0.46, -0.36 + 0.012 * Math.cos(a * 3 + 2), 0.25 + 0.015 * Math.sin(a * 2));
      c.stroke();
      // inner pair: long J curls hanging under the head, tips wriggling out of step
      for (k = -1; k <= 1; k += 2) {
        s = a * 2 + (k > 0 ? 0 : 2.2);
        c.beginPath(); c.moveTo(k * 0.09, 0.1);
        c.bezierCurveTo(k * 0.07 + 0.025 * Math.sin(s), 0.6, k * 0.3 + 0.03 * Math.sin(s - 1), 0.95,
          k * 0.31 + 0.02 * Math.sin(s - 2), 0.58 + 0.025 * Math.cos(s - 2));
        c.stroke();
      }
      // head, eye hole, pupil
      c.translate(0.045 * e, 0); c.rotate(0.16 * e + 0.05 * wave * wv);
      disc(c, 0, 0, R);
      c.fillStyle = BLACK;
      c.beginPath(); c.ellipse(0.025 * e, -0.005, ER, ER * (1 - 0.92 * blink), 0, 0, TAU); c.fill();
      if (blink < 0.5) { c.fillStyle = WHITE; disc(c, 0.075 * e, -0.005, 0.03); }
      c.restore();
    }
  };

  // -------------------------------------------------------------------- bounce
  function eyeEmblem(c, W, H, ix, px, py) {      // lens W wide, H tall, iris hole and pupil dot
    c.fillStyle = WHITE;
    c.beginPath(); c.moveTo(-W / 2, 0);
    c.bezierCurveTo(-W * 0.24, -H * 0.68, W * 0.24, -H * 0.68, W / 2, 0);
    c.bezierCurveTo(W * 0.24, H * 0.68, -W * 0.24, H * 0.68, -W / 2, 0);
    c.fill();
    c.fillStyle = BLACK; disc(c, ix, 0, 0.105);
    c.fillStyle = WHITE; disc(c, ix + px, py, 0.03);
  }
  F.bounce = {
    label: 'bouncing eye', loop: 8,
    draw: function (c, w, h, t) {
      var S = Math.min(w, h), p = phase(t, this.loop), W = 0.38, H = 0.3, P0 = 0.25, i;
      var xr = w / S - W, yr = h / S - H, r = yr / xr;
      // (A, B) = full left-right / up-down round trips per loop, picked so the travel stays near 45 degrees.
      // Integer counts close the path exactly. A closed bounce path through a corner always retraces itself,
      // so it meets two corners per loop (u = 0 and u = 0.5, four seconds apart); both get the celebration.
      var A = r > 1.5 ? 3 : r < 0.67 ? 1 : 3, B = r > 1.5 ? 1 : r < 0.67 ? 3 : 2;
      var u = p - P0, tx = tri(A * u), ty = tri(B * u);
      var x = W / 2 + xr * tx, y = H / 2 + yr * ty;
      // time since the latest corner hit (hits at p = P0 and p = P0 + 0.5)
      var d0 = p - P0; d0 -= Math.floor(d0);
      var second = d0 >= 0.5, tau = (second ? d0 - 0.5 : d0) * this.loop;
      var kx = second ? tri(A * 0.5) : 0, ky = second ? tri(B * 0.5) : 0;      // which corner (0/1 per axis)
      var cornX = kx * w / S, cornY = ky * h / S, dirX = kx ? -1 : 1, dirY = ky ? -1 : 1;
      var sc = 1;
      if (tau < 0.12) sc = 1 - 0.3 * Math.sin(PI * tau / 0.12);
      else if (tau < 0.5) sc = 1 + 0.32 * Math.sin(PI * (tau - 0.12) / 0.38) * (1 - 0.5 * seg(tau, 0.12, 0.5));
      // the eye looks where it is going
      var lookX = Math.max(-1, Math.min(1, 4 * Math.sin(TAU * A * u))), lookY = Math.max(-1, Math.min(1, 4 * Math.sin(TAU * B * u)));
      c.save(); c.scale(S, S);
      // celebration: four fat chunks burst out of the corner
      if (tau < 0.8) {
        var f = seg(tau, 0, 0.5), d = 0.16 + 0.56 * (1 - (1 - f) * (1 - f) * (1 - f)), cr = 0.05 * ss(tau, 0, 0.08) * (1 - ss(tau, 0.6, 0.8));
        c.fillStyle = WHITE;
        for (i = 0; i < 4; i++) {
          var ang = (6 + 26 * i) * PI / 180;
          disc(c, cornX + dirX * (W / 2 + d * Math.cos(ang)), cornY + dirY * (H / 2 + d * Math.sin(ang)), cr);
        }
      }
      c.translate(cornX, cornY); c.scale(sc, sc); c.translate(x - cornX, y - cornY);
      eyeEmblem(c, W, H, 0.022 * lookX, 0.008 * lookX, 0.008 * lookY);
      c.restore();
    }
  };
})(window.MotionOnly.FIGURES);

// Fun figures, set B: boo (ghost jump scare in depth), pong (hidden table tennis), heart (lub-dub, then it breaks),
// bum (cheeky dancer). White = nearest, greys = further back (v >= 150 still counts as figure), black = holes.
// Everything is chunky on purpose: parts >= 6% of S thick, gaps and holes >= 9% of S.
(function (F) {
  var PI = Math.PI, TAU = PI * 2;
  function clamp01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function seg(p, a, b) { return clamp01((p - a) / (b - a)); }
  function smooth(x) { return x * x * (3 - 2 * x); }
  function outBack(x, s) { var y = x - 1; return 1 + (s + 1) * y * y * y + s * y * y; }
  function phase(t, loop) { var p = (t / loop) % 1; return p < 0 ? p + 1 : p; }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function grey(v) { v = Math.round(v < 0 ? 0 : v > 255 ? 255 : v); return 'rgb(' + v + ',' + v + ',' + v + ')'; }
  function disc(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function limb(c, x0, y0, x1, y1, wd) {
    c.lineCap = 'round'; c.lineWidth = wd; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
  }

  // ------------------------------------------------------------------ boo
  // A small grey ghost bobs about in the distance, creeps closer, freezes... then lunges at the viewer.
  F.boo = {
    label: 'boo ghost', loop: 4,
    draw: function (c, w, h, t) {
      var p = phase(t, this.loop), a = p * TAU, S = Math.min(w, h);
      var u1 = Math.min(w * 0.25, h * 0.24);                     // head radius at full lunge
      // lunge envelope: snap in with overshoot, hold, snap back out
      var L = p < 0.8 ? 0 : p < 0.955 ? outBack(seg(p, 0.80, 0.85), 1.5) : 1 - smooth(seg(p, 0.955, 0.995));
      var Lc = clamp01(L);
      var q = 1 - smooth(seg(p, 0.69, 0.75));                    // innocent bobbing, frozen just before the scare
      var dr = smooth(seg(p, 0, 0.72)) * (1 - seg(p, 0.86, 0.95)); // slow drift toward the viewer
      var wind = Math.sin(PI * seg(p, 0.73, 0.80)); wind *= wind; // little crouch before the lunge
      var base = (0.5 + 0.1 * clamp01(w / h - 1) + 0.14 * dr) * (1 - 0.1 * wind);
      var u = u1 * (base + (1 - base) * L);
      var col = grey(lerp(150 + 55 * dr, 255, clamp01(L * 1.6)));
      var yb = 1.7;
      var cx = w / 2 + 0.07 * S * Math.sin(a * 2) * q + u * 0.05 * Math.sin(a * 46) * Lc;
      var cy = h / 2 - 0.6 * u + 0.05 * S * Math.sin(a * 4) * q + 0.04 * S * wind + u * 0.04 * Math.sin(a * 37) * Lc;
      var rot = 0.12 * Math.sin(a * 2) * q + 0.05 * Math.sin(a * 38) * Lc;
      var i, s, th, len, sx, sl;
      c.save();
      c.translate(cx, cy); c.rotate(rot); c.scale(u, u);
      c.fillStyle = col; c.strokeStyle = col;
      // arms: little stubs hanging at the sides, thrown up high in the lunge
      for (s = -1; s <= 1; s += 2) {
        th = lerp(2.2 + 0.25 * Math.sin(a * 4 + (s < 0 ? 0 : PI)) * q, 0.34 + 0.06 * Math.sin(a * 30 + s), Lc);
        len = lerp(0.75, 1.49, Lc);
        limb(c, s * 0.85, 0.8, s * (0.85 + len * Math.sin(th)), 0.8 - len * Math.cos(th), 0.48);
      }
      // dome and sheet
      c.beginPath();
      c.moveTo(-1, 0);
      c.arc(0, 0, 1, PI, TAU, false);
      c.bezierCurveTo(1, yb * 0.5, 1.13, yb * 0.6, 1.13, yb);
      c.lineTo(-1.13, yb);
      c.bezierCurveTo(-1.13, yb * 0.6, -1, yb * 0.5, -1, 0);
      c.closePath(); c.fill();
      // hem: three fat scallops that ripple
      for (i = -1; i <= 1; i++) {
        sx = i * 0.88; sl = 0.42 + 0.1 * Math.sin(a * 6 + i * 2.1);
        c.beginPath();
        c.moveTo(sx - 0.25, yb - 0.1); c.lineTo(sx + 0.25, yb - 0.1); c.lineTo(sx + 0.25, yb + sl - 0.25);
        c.arc(sx, yb + sl - 0.25, 0.25, 0, PI, false);
        c.closePath(); c.fill();
      }
      // face
      c.fillStyle = '#000';
      var er = lerp(0.4, 0.34, Lc), ex = lerp(0.48, 0.45, Lc), ey = lerp(-0.05, -0.32, Lc);
      var look = 0.05 * Math.sin(a * 3) * q;
      disc(c, -ex + look, ey, er); disc(c, ex + look, ey, er);
      if (Lc > 0.02) {
        c.beginPath();
        c.ellipse(0, 0.8, 0.42 * Math.min(1, Lc * 1.5), (0.5 + 0.05 * Math.sin(a * 26)) * Lc, 0, 0, TAU);
        c.fill();
      }
      c.restore();
    }
  };

  // ------------------------------------------------------------------ pong
  // Front view of a rally: five clean returns, then the left paddle dives the wrong way, sulks, and play resets.
  F.pong = {
    label: 'pong', loop: 6,
    draw: function (c, w, h, t) {
      var T = phase(t, this.loop) * this.loop, S = Math.min(w, h);
      var cx = w / 2, cy = h / 2;
      var pw = 0.09 * S, ph = 0.13 * S, r = 0.05 * S;            // paddle width, paddle half height, ball radius
      var xL = cx - 0.4 * w + pw / 2, xR = cx + 0.4 * w - pw / 2;
      var faceL = xL + pw / 2, faceR = xR - pw / 2;
      var XL = faceL + r, XR = faceR - r;                         // ball centre limits
      var FH = Math.min(0.35 * h, 0.55 * w);                      // half height of the playfield
      var H = FH - r, Pmax = FH - ph, wallT = 0.07 * S;
      function cl(y) { return y < -Pmax ? -Pmax : y > Pmax ? Pmax : y; }
      function mv(t0, t1) { return smooth(seg(T, t0, t1)); }
      // ball: constant speed, paddle hits every 0.8 s (first at 0.4), wall hits every 1.4 s (first at 0.7)
      function tri(z) { z -= Math.floor(z); return z < 0.25 ? 4 * z : z < 0.75 ? 2 - 4 * z : 4 * z - 4; }
      var bx, by, bs = 1, k, n, f;
      if (T < 0.4) bx = cx + (XR - cx) * (T / 0.4);
      else if (T < 3.6) { k = (T - 0.4) / 0.8; n = Math.floor(k); f = k - n; bx = n % 2 ? XL + (XR - XL) * f : XR + (XL - XR) * f; }
      else bx = XR + (XL - XR) * (T - 3.6) / 0.8;                 // last trip: runs on past the left paddle
      by = cy - H * tri(T / 2.8);
      if (T >= 5.3) { bx = cx; by = cy; bs = outBack(seg(T, 5.5, 5.8), 2.2); if (T < 5.5) bs = 0; }
      // right paddle (the winner): meets the ball at 0.4, 2.0, 3.6, then two victory hops
      var r1 = cl(0.571 * H - 0.3 * ph), r2 = cl(-0.857 * H), r3 = cl(0.857 * H);
      var yR = r1 * mv(0, 0.34) + (r2 - r1) * mv(1.2, 1.9) + (r3 - r2) * mv(2.8, 3.5) - r3 * mv(4.5, 5.5);
      yR += 0.55 * ph * Math.abs(Math.sin(TAU * seg(T, 4.55, 5.35)));
      // left paddle (the loser): meets the ball at 1.2 and 2.8, then goes up while the ball goes down
      var l1 = cl(0.286 * H + 0.35 * ph), l2 = -0.3 * ph, l3 = Pmax;
      var yL = l1 * mv(0.4, 1.1) + (l2 - l1) * mv(2.0, 2.7) + (l3 - l2) * mv(3.6, 4.25) - l3 * mv(4.95, 5.6);
      var shake = 0.035 * S * Math.sin((T - 4.5) * TAU * 7) * Math.sin(PI * seg(T, 4.5, 5.0));
      var droop = 0.6 * mv(5.0, 5.3) * (1 - mv(5.5, 5.85));
      function kick(th) { var d = (T - th) / 0.07; return 0.03 * S * Math.exp(-d * d); }
      var kR = kick(0.4) + kick(2.0) + kick(3.6), kL = kick(1.2) + kick(2.8);
      // walls (furthest back), only between the paddles so the corners stay open
      c.fillStyle = grey(160);
      var wx0 = faceL + 0.09 * S, wx1 = faceR - 0.09 * S;
      c.fillRect(wx0, cy - FH - wallT, wx1 - wx0, wallT);
      c.fillRect(wx0, cy + FH, wx1 - wx0, wallT);
      // paddles
      c.strokeStyle = grey(205);
      limb(c, xR - kR, cy - yR - ph + pw / 2, xR - kR, cy - yR + ph - pw / 2, pw);
      c.save();
      c.translate(xL + kL + shake, cy - yL + ph - pw / 2); c.rotate(droop);   // wilts over from its foot
      limb(c, 0, 0, 0, -(2 * ph - pw), pw);
      c.restore();
      // ball (nearest)
      if (bs > 0 && bx > -2 * r) { c.fillStyle = '#fff'; disc(c, bx, by, r * bs); }
    }
  };

  // ------------------------------------------------------------------ heart
  // Beat one: lub-dub. Beat two: lub... and it breaks in half, the halves jump apart and slam back together.
  var HC = 0.66, HR = 0.47, HY = -0.4, HTIP = 1.05, HN = -0.14;    // lobe centre x, lobe radius, lobe centre y, tip y, notch bottom y
  var HTH = (function () {                                       // angle of the outer tangent from the tip
    var d = Math.sqrt(HC * HC + (HTIP - HY) * (HTIP - HY));
    return Math.atan2(HTIP - HY, -HC) - Math.acos(HR / d);
  })();
  function heartPath(c) {
    c.beginPath();
    c.moveTo(0, HTIP);
    c.arc(HC, HY, HR, HTH, PI, true);
    c.lineTo(0, HN);                                             // wide open notch between the lobes
    c.arc(-HC, HY, HR, 0, PI - HTH, true);
    c.closePath();
  }
  function crackClip(c, side) {                                  // one side of a fat zigzag crack
    c.beginPath();
    c.moveTo(0, -3); c.lineTo(0, HN); c.lineTo(0.2, 0.02); c.lineTo(-0.2, 0.32); c.lineTo(0.14, 0.66); c.lineTo(0, HTIP); c.lineTo(0, 3);
    c.lineTo(side * 3, 3); c.lineTo(side * 3, -3);
    c.closePath(); c.clip();
  }
  function thump(T, t0, dur) {                                   // fast swell, slower release
    var f = seg(T, t0, t0 + dur);
    return f <= 0 || f >= 1 ? 0 : f < 0.3 ? smooth(f / 0.3) : 1 - smooth((f - 0.3) / 0.7);
  }
  F.heart = {
    label: 'breaking heart', loop: 3,
    draw: function (c, w, h, t) {
      var T = phase(t, this.loop) * this.loop;
      var u = Math.min(w * 0.235, h * 0.25);
      var sc = 1 + 0.2 * thump(T, 0.1, 0.28) + 0.13 * thump(T, 0.42, 0.36)
                 + 0.2 * thump(T, 1.6, 0.28) + 0.18 * thump(T, 2.53, 0.34);
      var sep = 0, s;
      if (T > 1.92 && T < 2.55) {
        s = seg(T, 2.44, 2.55);
        sep = T < 2.44 ? outBack(seg(T, 1.92, 2.08), 2.2) : 1 - s * s;
      }
      var hop = Math.sin(PI * seg(T, 1.92, 2.3));
      var rock = 0.05 * Math.sin(TAU * T / 3);
      c.save();
      c.translate(w / 2, h / 2 - 0.08 * u); c.rotate(rock); c.scale(u * sc, u * sc);
      c.fillStyle = '#fff';
      if (sep <= 0.001) { heartPath(c); c.fill(); }
      else {
        for (s = -1; s <= 1; s += 2) {
          c.save();
          c.translate(s * 0.5 * sep, -0.22 * hop * sep);
          c.translate(0, 0.3); c.rotate(s * (0.15 * sep + 0.05 * Math.sin(T * TAU * 6) * clamp01(sep))); c.translate(0, -0.3);
          crackClip(c, s);
          heartPath(c); c.fill();
          c.restore();
        }
      }
      c.restore();
    }
  };

  // ------------------------------------------------------------------ bum
  // Seen from behind: dances side to side, bends over and wiggles a huge two-cheeked bottom at you,
  // lets off a puff cloud, straightens up and laughs back over its shoulder.
  F.bum = {
    label: 'cheeky bum', loop: 4,
    draw: function (c, w, h, t) {
      var p = phase(t, this.loop), a = p * TAU;
      var U = Math.min(w * 0.185, h * 0.16);
      var tall = h > w * 1.25;
      var ox = w / 2, oy = h / 2 + (tall ? 0.6 : 0.15) * U;
      var B = smooth(seg(p, 0.30, 0.40)) * (1 - smooth(seg(p, 0.68, 0.78)));     // bent over
      var K = smooth(seg(p, 0.79, 0.84)) * (1 - smooth(seg(p, 0.93, 0.99)));     // looking back
      var sd = p < 0.30 ? Math.sin(TAU * 2 * p / 0.30) : 0;                      // dance sway
      var sw = Math.sin(TAU * 3 * seg(p, 0.40, 0.68));                           // bottom wiggle
      var pop = Math.sin(PI * seg(p, 0.49, 0.55));                               // the push
      var bodyY = -0.12 * Math.abs(sd) - 0.1 * Math.sin(PI * K) ;
      var hipX = 0.28 * sd + 0.26 * sw * B - 0.16 * K;
      var hipY = 0.05 + bodyY;
      var shX = lerp(-0.14 * sd + 0.06 * K, hipX, B), shY = lerp(-0.75 + bodyY, 0.8, B);
      var Rb = lerp(0.5, 1.15, B) * (1 + 0.1 * pop);
      var footX = lerp(0.55, 0.8, B), s, ang, len, lift;
      c.save();
      c.translate(ox, oy); c.scale(U, U);
      c.fillStyle = '#fff'; c.strokeStyle = '#fff';
      // legs (feet planted, the stepping foot lifts a little in the dance)
      for (s = -1; s <= 1; s += 2) {
        lift = 0.28 * Math.max(0, -s * sd);
        limb(c, hipX + s * 0.5, hipY + 0.4, s * footX, 2.2 - lift, 0.5);
      }
      // arms
      for (s = -1; s <= 1; s += 2) {
        ang = lerp(lerp(0.6 - s * 0.35 * sd, -1.4, B), -0.5 + 0.25 * Math.sin(TAU * 3 * seg(p, 0.83, 0.93)), K);
        len = 1 - 0.45 * B;
        limb(c, shX + s * 0.8, shY - 0.3, shX + s * (0.8 + len * Math.cos(ang)), shY - 0.3 - len * Math.sin(ang), 0.42);
      }
      // the bottom: two cheeks that swell toward the viewer, with a fat black cleft cut into them
      var bx = hipX, byy = 0.25 + bodyY * (1 - B);
      c.save();
      c.translate(bx, byy); c.rotate(0.13 * sw * B);
      disc(c, -0.6 * Rb, 0, Rb); disc(c, 0.6 * Rb, 0, Rb);
      var wB = seg(B, 0.25, 0.85);
      if (wB > 0) {
        c.fillStyle = '#000';
        c.beginPath();
        c.moveTo(-0.55 * wB, -Rb - 0.1); c.lineTo(0.55 * wB, -Rb - 0.1); c.lineTo(0, lerp(-Rb, 0.1 * Rb, wB));
        c.closePath(); c.fill();
        c.fillStyle = '#fff';
      }
      c.restore();
      // torso and head go on top: standing they cover the cleft, folded over they tuck away low behind the cheeks
      limb(c, shX, shY, hipX, lerp(hipY, 0.8, B), lerp(1.7, 0.7, B));
      // head: plain ball from behind; turned to profile it gets a nose and a laughing wedge mouth
      var hr = 0.6 * (1 + 0.18 * K) * (1 - 0.6 * B);
      var hx = shX - 0.06 * sd + 0.1 * K, hy = shY - (1.2 + 0.12 * K) * (1 - B);
      if (K > 0.02) {
        var m = K * (0.4 + 0.14 * Math.sin(TAU * 3 * seg(p, 0.83, 0.93))), md = 0.22;
        c.beginPath();
        c.moveTo(hx - 0.08, hy + 0.04);
        c.arc(hx, hy, hr, md + m, md - m + TAU, false);
        c.closePath(); c.fill();
        limb(c, hx, hy, hx + (hr + 0.14) * K * Math.cos(-0.62), hy + (hr + 0.14) * K * Math.sin(-0.62), 0.38);   // stubby nose
      } else disc(c, hx, hy, hr);
      // the puff: pops out of the cleft, rises, swells and pops
      var pEnd = tall ? 0.9 : 0.72;
      if (p > 0.5 && p < pEnd) {
        var f = seg(p, 0.5, pEnd), e = 1 - (1 - f) * (1 - f);
        var ps = outBack(seg(p, 0.5, 0.545), 2) * (1 - smooth(seg(p, pEnd - 0.035, pEnd))) * lerp(0.8, 1.12, e);
        var px = bx * (1 - e) + 0.3 * Math.sin(f * TAU * 1.25) * e, py = -1.42 - (tall ? 2.6 : 0.78) * e;
        c.fillStyle = '#fff';
        c.save();
        c.translate(px, py); c.scale(ps, ps);
        disc(c, -0.4, 0.08, 0.34); disc(c, 0.4, 0.08, 0.34); disc(c, 0, -0.12, 0.44);
        c.fillRect(-0.4, 0.05, 0.8, 0.37);
        c.restore();
      }
      c.restore();
    }
  };
})(window.MotionOnly.FIGURES);

// Fun figures, set C: cctv (camera that turns to stare at you), scroll (doomscroller whose head sinks onto
// the phone), robot (glitching robot head), flood (house going under), bear (polar bear on a shrinking floe),
// strings (marionette and the hand that works it).
// White = figure, #8a8a8a = one half-height element (water), black = holes and separating gaps.
// All shapes are authored in units of S = min(w, h), centred, so the chunkiness rules hold at every aspect.
(function (F) {
  var PI = Math.PI, TAU = PI * 2, WHITE = '#fff', GREY = '#8a8a8a', BLACK = '#000';
  function clamp01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function seg(p, a, b) { return clamp01((p - a) / (b - a)); }
  function smooth(x) { return x * x * (3 - 2 * x); }
  function ss(p, a, b) { return smooth(seg(p, a, b)); }
  function lerp(a, b, u) { return a + (b - a) * u; }
  function outBack(x, s) { var y = x - 1; return 1 + (s + 1) * y * y * y + s * y * y; }
  function phase(t, loop) { var p = (t / loop) % 1; return p < 0 ? p + 1 : p; }
  // smooth keyframes: k = [p0, v0, p1, v1, ...]
  function kf(p, k) {
    var i, n = k.length;
    if (p <= k[0]) return k[1];
    for (i = 2; i < n; i += 2) if (p < k[i]) return k[i - 1] + (k[i + 1] - k[i - 1]) * ss(p, k[i - 2], k[i]);
    return k[n - 1];
  }
  // a short decaying wobble: amp * sin, `cycles` swings between p = start and start + dur
  function wob(p, start, dur, amp, cycles) {
    var u = (p - start) / dur;
    return u <= 0 || u >= 1 ? 0 : amp * Math.sin(TAU * cycles * u) * Math.pow(1 - u, 1.5);
  }
  function rrect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.arc(x + w - r, y + r, r, -PI / 2, 0);
    c.lineTo(x + w, y + h - r); c.arc(x + w - r, y + h - r, r, 0, PI / 2);
    c.lineTo(x + r, y + h); c.arc(x + r, y + h - r, r, PI / 2, PI);
    c.lineTo(x, y + r); c.arc(x + r, y + r, r, PI, PI * 1.5);
    c.closePath();
  }
  function disc(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function line(c, x0, y0, x1, y1) { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }
  // grey water: wavy top at `lvl`, between x0 and x1, down past the bottom of the frame
  function water(c, x0, x1, lvl, amp, len, ph) {
    var x;
    c.fillStyle = GREY; c.beginPath(); c.moveTo(x0, 3);
    for (x = x0; x < x1; x += 0.02) c.lineTo(x, lvl + amp * Math.sin(x * TAU / len + ph));
    c.lineTo(x1, lvl + amp * Math.sin(x1 * TAU / len + ph)); c.lineTo(x1, 3); c.closePath(); c.fill();
  }

  // -------------------------------------------------------------------- cctv
  // Pan is faked in 2D: the box foreshortens as it turns, its nose (visor + barrel) flips sides.
  F.cctv = {
    label: 'security camera', loop: 8,
    draw: function (c, w, h, t) {
      var S = Math.min(w, h), p = phase(t, this.loop);
      // sweep left, right, left, then stop dead centre and stare
      var pan = 1.25 * kf(p, [0.04, -1, 0.19, 1, 0.27, 1, 0.42, -1, 0.49, -1, 0.565, 0, 0.92, 0, 1, -1]);
      var st = ss(p, 0.58, 0.645) - ss(p, 0.9, 0.95);                       // lens swings up to face the viewer
      var lit = (p > 0.705 && p < 0.775) || (p > 0.82 && p < 0.89);         // the little light
      var s = Math.sin(pan), a = Math.abs(s), cs = Math.cos(pan), PX = -0.05, PY = -0.14;
      c.save(); c.translate(w / 2, h / 2); c.scale(S, S);
      c.fillStyle = WHITE; c.strokeStyle = WHITE; c.lineJoin = 'round'; c.lineCap = 'round';
      // wall plate, L arm, pivot
      rrect(c, 0.3, -0.48, 0.1, 0.3, 0.03); c.fill();
      c.lineWidth = 0.085; c.beginPath(); c.moveTo(0.34, -0.34); c.lineTo(PX, -0.34); c.lineTo(PX, PY); c.stroke();
      disc(c, PX, PY, 0.075);
      // camera body hanging from the pivot, nose dipped towards the ground while it sweeps
      c.translate(PX, PY + 0.02 * st); c.rotate(0.33 * s * (1 - st)); c.scale(s < 0 ? -1 : 1, 1);
      var hw = 0.15 + 0.07 * st, H = 0.22 + 0.2 * st, top = 0.03;
      var x0 = -(0.2 * a + hw * cs), x1 = 0.22 * a + hw * cs;
      rrect(c, x0, top, x1 - x0, H, 0.045); c.fill();
      rrect(c, x0 - 0.025, top - 0.035, x1 - x0 + 0.05 + 0.08 * a, 0.085, 0.025); c.fill();     // visor
      if (a > 0.05) c.fillRect(x1 - 0.03, top + H * 0.32, 0.03 + 0.05 * a, H * 0.55);           // lens barrel
      if (st > 0.02) {
        c.fillStyle = BLACK; disc(c, 0, top + H / 2, 0.135 * st);
        if (lit) { c.fillStyle = WHITE; disc(c, 0, top + H / 2, 0.05); }
      }
      c.restore();
    }
  };

  // -------------------------------------------------------------------- scroll
  F.scroll = {
    label: 'doomscroll', loop: 7.5,
    draw: function (c, w, h, t) {
      var S = Math.min(w, h), p = phase(t, this.loop), i, q;
      var FL = [0.06, 0.22, 0.38, 0.54, 0.72];            // thumb flicks; the last one happens face down
      // k = how far the head has sunk (0 upright, 1 forehead on the phone); one notch per flick
      var k = kf(p, [0.085, 0, 0.14, 0.27, 0.245, 0.27, 0.3, 0.54, 0.405, 0.54, 0.46, 0.8, 0.565, 0.8]);
      if (p >= 0.565) { q = seg(p, 0.565, 0.6); k = 0.8 + 0.2 * q * q; }
      if (p >= 0.87) k = 1 - outBack(seg(p, 0.87, 0.96), 1.7);
      var fl = 0;
      for (i = 0; i < 5; i++) fl += ss(p, FL[i], FL[i] + 0.025) - ss(p, FL[i] + 0.045, FL[i] + 0.085);
      var bq = seg(p, 0.6, 0.69), dip = 0.04 * Math.sin(PI * bq) * (1 - bq);      // phone gives under the bonk
      c.save(); c.translate(w / 2, h / 2 + 0.3 * (h - S)); c.scale(S, S); c.translate(0.05, -0.1);
      c.fillStyle = WHITE; c.strokeStyle = WHITE; c.lineCap = 'round'; c.lineJoin = 'round';
      // torso: one fat column from below the frame, top leaning further forward as the neck gives up
      var tx = lerp(-0.17, -0.11, k), ty = lerp(0.18, 0.23, k);
      c.lineWidth = 0.3; c.beginPath(); c.moveTo(-0.2, 3); c.lineTo(-0.2, 1); c.quadraticCurveTo(-0.25, 0.5, tx, ty); c.stroke();
      // forearm, hand, phone (a chunky slab seen edge on, tilted towards the face)
      c.lineWidth = 0.09; line(c, -0.12, 0.47, 0.155, 0.5 + dip);
      disc(c, 0.155, 0.5 + dip, 0.07);
      c.save(); c.translate(0.196, 0.408 + dip); c.rotate(0.3); rrect(c, -0.0425, -0.1475, 0.085, 0.295, 0.035); c.fill(); c.restore();
      // thumb: cocked away from the screen, snaps flat on each flick
      var ta = -0.8 + 1.1 * fl;
      c.lineWidth = 0.07; line(c, 0.15, 0.47 + dip, 0.15 + 0.125 * Math.sin(ta), 0.47 + dip - 0.125 * Math.cos(ta));
      // neck and head
      var nx = tx + 0.03, ny = ty - 0.08, th = 0.22 + 1.2 * k + 1.2 * dip, ph = 0.3 + 1.9 * k;
      var hx = nx + 0.2 * Math.sin(th), hy = ny - 0.2 * Math.cos(th);
      c.lineWidth = 0.13; line(c, nx, ny, hx, hy);
      disc(c, hx, hy, 0.175);
      disc(c, hx + 0.15 * Math.cos(ph), hy + 0.15 * Math.sin(ph), 0.055);                       // nose
      c.fillStyle = BLACK; disc(c, hx + 0.06 * Math.cos(ph - 0.55), hy + 0.06 * Math.sin(ph - 0.55), 0.05);   // eye
      c.restore();
    }
  };

  // -------------------------------------------------------------------- robot
  F.robot = {
    label: 'glitchy robot', loop: 6.5,
    draw: function (c, w, h, t) {
      var S = Math.min(w, h), p = phase(t, this.loop);
      var tilt = 0.2 * (p < 0.5 ? ss(p, 0.14, 0.175) : 1 - outBack(seg(p, 0.8, 0.86), 2.2));
      var shut = 0;   // both eyes stay open: the wink read as an eye vanishing
      var u2 = (p - 0.42) / 0.27, hop = u2 > 0 && u2 < 1 ? 0.045 * Math.abs(Math.sin(TAU * 3 * u2)) * (1 - u2) : 0;
      var be = wob(p, 0.15, 0.11, 0.4, 1.5) + wob(p, 0.42, 0.27, 0.8, 3) + wob(p, 0.82, 0.14, -0.45, 2);
      c.save(); c.translate(w / 2, h / 2 + 0.2 * (h - S)); c.scale(S, S); c.translate(0, 0.015);
      c.fillStyle = WHITE; c.strokeStyle = WHITE; c.lineCap = 'round'; c.lineJoin = 'round';
      rrect(c, -0.38, 0.29, 0.76, 3, 0.1); c.fill();                // shoulders
      c.fillRect(-0.085, 0.1, 0.17, 0.3);                           // neck
      c.translate(0, 0.235); c.rotate(tilt); c.translate(0, -0.235);
      // antenna: springy stalk with a ball
      var ax = 0.15 * Math.sin(be), ay = -0.27 - (0.13 + hop) * Math.cos(be);
      c.lineWidth = 0.07; c.beginPath(); c.moveTo(0, -0.25); c.quadraticCurveTo(0, -0.34, ax, ay); c.stroke();
      disc(c, ax, ay, 0.065);
      rrect(c, -0.26, -0.27, 0.52, 0.45, 0.07); c.fill();           // head
      c.fillStyle = BLACK;
      if (shut < 0.97) { c.beginPath(); c.ellipse(-0.118, -0.115, 0.07, 0.07 * (1 - shut), 0, 0, TAU); c.fill(); }
      disc(c, 0.118, -0.115, 0.07);
      rrect(c, -0.13, 0.035, 0.26, 0.08, 0.04); c.fill();           // slot mouth
      c.restore();
    }
  };

  // -------------------------------------------------------------------- flood
  F.flood = {
    label: 'flooded house', loop: 8,
    draw: function (c, w, h, t) {
      var S = Math.min(w, h), p = phase(t, this.loop), X = 0.4 * w / S;
      var lvl = 0.41 - 0.4 * (ss(p, 0.08, 0.48) - ss(p, 0.7, 0.94));
      c.save(); c.translate(w / 2, h / 2 + 0.25 * (h - S)); c.scale(S, S);
      c.fillStyle = WHITE;
      c.fillRect(0.12, -0.37, 0.11, 0.4);                                                       // chimney
      c.beginPath(); c.moveTo(-0.34, 0.02); c.lineTo(0, -0.3); c.lineTo(0.34, 0.02); c.closePath(); c.fill();   // roof
      c.fillRect(-0.24, 0, 0.48, 0.46);                                                         // walls
      c.fillStyle = BLACK; c.fillRect(-0.1, 0.11, 0.2, 0.2);                                    // window
      water(c, -X, X, lvl, 0.02, 0.4, TAU * 3 * p);
      c.restore();
    }
  };

  // -------------------------------------------------------------------- bear
  var BD = [0.17, 0.125, 0.085, 0.045], BW = [0.34, 0.24, 0.16, 0.11], BP = [0.1, 0.28, 0.46], BA = [0.25, 0.3, 0.45];
  F.bear = {
    label: 'polar bear', loop: 8,
    draw: function (c, w, h, t) {
      var S = Math.min(w, h), p = phase(t, this.loop), i, k, u, X = 0.4 * w / S;
      // dh / df = how far each foot stands from the middle; lh / lf = foot lift while it shuffles
      var dh = BD[0], df = BD[0], lh = 0, lf = 0, arch = 0, fw = BW[0];
      for (i = 0; i < 3; i++) {
        u = BP[i] + 0.03;
        dh += (BD[i + 1] - BD[i]) * ss(p, u, u + 0.04); lh += Math.sin(PI * seg(p, u, u + 0.04));
        u = BP[i] + 0.075;
        df += (BD[i + 1] - BD[i]) * ss(p, u, u + 0.04); lf += Math.sin(PI * seg(p, u, u + 0.04));
        arch += BA[i] * ss(p, u, u + 0.04);
        if (p >= BP[i]) fw = BW[i + 1];
      }
      // the floe pops back, the bear steps out again
      if (p >= 0.885) fw = BW[3] + (BW[0] - BW[3]) * outBack(seg(p, 0.885, 0.94), 1.2);
      dh += (BD[0] - BD[3]) * ss(p, 0.905, 0.945); lh += Math.sin(PI * seg(p, 0.905, 0.945));
      df += (BD[0] - BD[3]) * ss(p, 0.945, 0.985); lf += Math.sin(PI * seg(p, 0.945, 0.985));
      arch *= 1 - ss(p, 0.93, 0.985);
      var uw = seg(p, 0.58, 0.88), wb = 0.11 * Math.sin(TAU * 2.5 * uw) * Math.min(1, 5 * uw, 5 * (1 - uw));
      c.save(); c.translate(w / 2, h / 2 + 0.15 * (h - S)); c.scale(S, S); c.translate(-0.045, 0.22);    // origin: floe top, between the feet
      c.fillStyle = WHITE; c.strokeStyle = WHITE; c.lineCap = 'round'; c.lineJoin = 'round';
      // broken-off ends tip over and sink
      for (i = 0; i < 3; i++) {
        u = (p - BP[i]) / 0.1;
        if (u > 0 && u < 1) for (k = -1; k <= 1; k += 2) {
          c.save(); c.translate(k * ((BW[i] + BW[i + 1]) / 2 + 0.04 * u), 0.06 + 0.3 * u * u); c.rotate(k * 0.6 * u);
          rrect(c, -(BW[i] - BW[i + 1]) / 2, -0.06, BW[i] - BW[i + 1], 0.12, 0.02); c.fill(); c.restore();
        }
      }
      water(c, -X + 0.045, X + 0.045, 0.065, 0.012, 0.5, TAU * 2 * p);
      c.fillStyle = WHITE;
      // floe
      c.save(); c.translate(0, 0.06); c.rotate(0.5 * wb); rrect(c, -fw, -0.06, 2 * fw, 0.12, 0.035); c.fill(); c.restore();
      // bear, side on, facing right
      c.rotate(wb);
      var hipY = -(0.25 + 0.05 * arch), bx = -0.02, hx = 0.15 - 0.045 * arch;
      var rx = 0.25 - 0.045 * arch, ry = 0.125 + 0.03 * arch, by = hipY - 0.035;
      c.lineWidth = 0.095;
      line(c, bx - hx, hipY, -dh, -0.047 - 0.035 * lh);
      line(c, bx + hx, hipY, df, -0.047 - 0.035 * lf);
      c.beginPath(); c.ellipse(bx, by, rx, ry, 0, 0, TAU); c.fill();
      disc(c, bx - rx + 0.01, by - 0.02, 0.045);                                   // tail
      var kx = bx + rx + 0.075, ky = by + 0.03 + 0.05 * arch - 0.25 * wb, sa = 0.35 + 0.5 * arch;
      c.lineWidth = 0.16; line(c, bx + rx - 0.1, by - 0.02, kx, ky);               // neck
      disc(c, kx, ky, 0.09);                                                       // head
      disc(c, kx - 0.03, ky - 0.085, 0.04);                                        // ear
      c.lineWidth = 0.085; line(c, kx, ky, kx + 0.085 * Math.cos(sa), ky + 0.085 * Math.sin(sa));   // snout
      c.restore();
    }
  };

  // -------------------------------------------------------------------- strings
  var ST = [0.06, 0.14, 0.22, 0.3, 0.38, 0.46, 0.945];        // dance beats: the pose flips on each
  F.strings = {
    label: 'marionette', loop: 8,
    draw: function (c, w, h, t) {
      var S = Math.min(w, h), p = phase(t, this.loop), i, k;
      // m = +1: left arm and right leg up; -1: the swap. sl = the hand tilts the bar and everything goes limp.
      var m = 1, bob = 0;
      for (i = 0; i < ST.length; i++) { m += (i % 2 ? 2 : -2) * ss(p, ST[i], ST[i] + 0.025); bob += Math.sin(PI * seg(p, ST[i], ST[i] + 0.045)); }
      m -= 2 * ss(p, 0.83, 0.87);
      var sl = ss(p, 0.545, 0.61) - ss(p, 0.82, 0.87), dn = 1 - sl;
      var ba = 0.07 * m * dn + 0.33 * sl, cb = Math.cos(ba), sb = Math.sin(ba), BY = -0.29;
      c.save(); c.translate(w / 2, h / 2); c.scale(S, S);
      c.fillStyle = WHITE; c.strokeStyle = WHITE; c.lineCap = 'round'; c.lineJoin = 'round';
      // the hand (palm runs off the top of the frame), three fingers hooked over the bar, thumb out
      c.save(); c.translate(0, BY); c.rotate(ba);
      rrect(c, -0.21, -3, 0.42, 2.85, 0.08); c.fill();
      c.lineWidth = 0.085;
      for (i = -1; i <= 1; i++) line(c, i * 0.16, -0.2, i * 0.16, 0.02);
      line(c, -0.18, -0.2, -0.33, -0.16);
      rrect(c, -0.39, -0.0375, 0.78, 0.075, 0.03); c.fill();
      c.restore();
      // puppet
      var sag = 0.05 * sl, hy = -0.03 + sag + 0.02 * bob * dn, hr = 0.55 * sl + 0.1 * m * dn, ch = Math.cos(hr), sh = Math.sin(hr);
      var tr = 0.14 * sl + 0.05 * m * dn, ct = Math.cos(tr), s2 = Math.sin(tr), ty = hy + 0.09;
      c.lineWidth = 0.07;
      c.strokeStyle = GREY;
      for (k = -1; k <= 1; k += 2) line(c, k * 0.085 * cb, BY + k * 0.085 * sb, k * 0.085 * ch + 0.05 * sh, hy + k * 0.085 * sh - 0.05 * ch);
      c.strokeStyle = WHITE;
      for (k = -1; k <= 1; k += 2) {
        var up = Math.max(0, k < 0 ? m : -m) * dn, kick = Math.max(0, k < 0 ? -m : m) * dn;
        // arm: shoulder, drooping elbow, hand on its string
        var sx = k * 0.09 * ct - 0.05 * s2, sy = ty + k * 0.09 * s2 + 0.05 * ct;
        var gx = lerp(k * 0.34, sx + k * 0.05, sl), gy = lerp(lerp(0.2, -0.06, up) + 0.02 * bob, sy + 0.22, sl);
        var ax = k * 0.34 * cb, ay = BY + k * 0.34 * sb;
        c.strokeStyle = GREY; c.lineWidth = 0.07; c.beginPath(); c.moveTo(ax, ay);
        c.quadraticCurveTo(lerp((ax + gx) / 2, ax, sl), lerp((ay + gy) / 2, gy + 0.05, sl), gx, gy); c.stroke(); c.strokeStyle = WHITE;
        c.lineWidth = 0.075; c.beginPath(); c.moveTo(sx, sy); c.lineTo((sx + gx) / 2, (sy + gy) / 2 + 0.05 * dn); c.lineTo(gx, gy); c.stroke();
        disc(c, gx, gy, 0.05);
        // leg: thigh kicks out sideways, shin dangles
        var px = k * 0.045 * ct - 0.2 * s2, py = ty + k * 0.045 * s2 + 0.2 * ct, la = 0.04 + 1.35 * kick;
        var qx = px + k * 0.095 * Math.sin(la), qy = py + 0.095 * Math.cos(la);
        c.lineWidth = 0.08; c.beginPath(); c.moveTo(px, py); c.lineTo(qx, qy); c.lineTo(qx + k * 0.015 * kick, qy + 0.095); c.stroke();
      }
      c.save(); c.translate(0, ty); c.rotate(tr); rrect(c, -0.09, 0, 0.18, 0.22, 0.05); c.fill(); c.restore();   // torso
      disc(c, 0, hy, 0.115);                                                                                   // head
      c.restore();
    }
  };
})(window.MotionOnly.FIGURES);

// Fun figures, set D: seeme (the one nobody stops for), vote (ballot into the box), fist (raised fists),
// censor (bars over mouth and eyes), spider (drops in and lunges), shark (fin, then jaws).
// White = figure, #8a8a8a = one half-height element (walkers, sea), black = holes and separating gaps.
// Everything is authored in units of S = min(w, h) around the frame centre and kept inside the central
// 80% of the width, so the chunkiness rules hold at every aspect ratio.
(function (F) {
  var PI = Math.PI, TAU = PI * 2, WHITE = '#fff', GREY = '#8a8a8a', BLACK = '#000';
  function clamp01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function seg(p, a, b) { return clamp01((p - a) / (b - a)); }
  function smooth(x) { return x * x * (3 - 2 * x); }
  function ss(p, a, b) { return smooth(seg(p, a, b)); }
  function outBack(x, s) { var y = x - 1; return 1 + (s + 1) * y * y * y + s * y * y; }
  function phase(t, loop) { var p = (t / loop) % 1; return p < 0 ? p + 1 : p; }
  // smooth keyframes: k = [t0, v0, t1, v1, ...]
  function kf(p, k) {
    var i, n = k.length;
    if (p <= k[0]) return k[1];
    for (i = 2; i < n; i += 2) if (p < k[i]) return k[i - 1] + (k[i + 1] - k[i - 1]) * ss(p, k[i - 2], k[i]);
    return k[n - 1];
  }
  function rrect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.arc(x + w - r, y + r, r, -PI / 2, 0);
    c.lineTo(x + w, y + h - r); c.arc(x + w - r, y + h - r, r, 0, PI / 2);
    c.lineTo(x + r, y + h); c.arc(x + r, y + h - r, r, PI / 2, PI);
    c.lineTo(x, y + r); c.arc(x + r, y + r, r, PI, PI * 1.5);
    c.closePath();
  }
  function disc(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function oval(c, x, y, rx, ry, rot) { c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, TAU); c.fill(); }
  function line(c, x0, y0, x1, y1) { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }
  // Centre the canvas on the frame in S units and clip to the central 80% of the width.
  // oy shifts the scene down by a share of the spare height (portrait frames). Returns the half extents.
  function stage(c, w, h, oy) {
    var S = Math.min(w, h), dy = (oy || 0) * (h - S), HW = w / (2 * S);
    c.translate(w / 2, h / 2 + dy); c.scale(S, S);
    c.lineCap = 'round'; c.lineJoin = 'round';
    var E = { HW: HW, top: -(h / 2 + dy) / S, bot: (h / 2 - dy) / S, X: 0.8 * HW };
    c.beginPath(); c.rect(-E.X, E.top - 1, 2 * E.X, E.bot - E.top + 2); c.clip();
    return E;
  }

  // -------------------------------------------------------------------- seeme
  // A grey passer-by: striding legs, swinging arms, torso. The head only appears when the frame is tall
  // enough to hold it; in a square frame the torso simply runs out of the top.
  function walker(c, x, gy, top, f, dir) {
    var hipY = gy - 0.5 + 0.015 * Math.cos(2 * f), shY = hipY - 0.44, i, th, bend, kx, ky, fx, fy;
    c.fillStyle = GREY; c.strokeStyle = GREY;
    c.lineWidth = 0.11;
    for (i = 0; i < 2; i++) {
      th = 0.46 * Math.sin(f + i * PI); bend = 0.75 * Math.max(0, Math.cos(f + i * PI));
      kx = x + dir * Math.sin(th) * 0.26; ky = hipY + Math.cos(th) * 0.26;
      fx = kx + dir * Math.sin(th - bend) * 0.26; fy = ky + Math.cos(th - bend) * 0.26;
      c.beginPath(); c.moveTo(x, hipY); c.lineTo(kx, ky); c.lineTo(fx, fy); c.lineTo(fx + dir * 0.07, fy + 0.012); c.stroke();
    }
    c.lineWidth = 0.085;
    for (i = 0; i < 2; i++) {
      th = 0.42 * Math.sin(f + (i + 1) * PI);
      kx = x + dir * Math.sin(th) * 0.22; ky = shY + 0.06 + Math.cos(th) * 0.22;
      c.beginPath(); c.moveTo(x, shY + 0.06); c.lineTo(kx, ky);
      c.lineTo(kx + dir * Math.sin(th + 0.4) * 0.2, ky + Math.cos(th + 0.4) * 0.2); c.stroke();
    }
    if (top < shY - 0.34) {            // room for a head
      rrect(c, x - 0.115, shY, 0.23, hipY + 0.05 - shY, 0.09); c.fill();
      c.lineWidth = 0.1; line(c, x, shY + 0.05, x + dir * 0.015, shY - 0.17);
      disc(c, x + dir * 0.015, shY - 0.19, 0.12);
    } else {
      rrect(c, x - 0.115, top - 0.3, 0.23, hipY + 0.05 - top + 0.3, 0.09); c.fill();
    }
  }
  // The sitter: origin on the ground under the hips, facing left, knees up, arms round the shins.
  // g = outline growth for the black halo pass; up = head lift 0..1; eye = eye opening 0..1.
  function sitter(c, col, g, up, eye) {
    var shx = -0.04 + 0.02 * up, shy = -0.27 - 0.02 * up;
    c.fillStyle = col; c.strokeStyle = col;
    c.lineWidth = 0.19 + 2 * g; line(c, 0.03, -0.1, shx, shy);                     // back
    c.lineWidth = 0.03 + 2 * g;                                                    // fill between back, knee and hip
    c.beginPath(); c.moveTo(0.03, -0.1); c.lineTo(shx, shy - 0.03); c.lineTo(-0.19, -0.25); c.closePath(); c.fill(); c.stroke();
    c.lineWidth = 0.105 + 2 * g; line(c, 0, -0.075, -0.19, -0.25);                 // thigh
    c.lineWidth = 0.09 + 2 * g;                                                    // shin and foot
    c.beginPath(); c.moveTo(-0.19, -0.25); c.lineTo(-0.26, -0.05); c.lineTo(-0.34, -0.045); c.stroke();
    c.lineWidth = 0.08 + 2 * g; line(c, shx - 0.01, shy - 0.01, -0.25, -0.17);     // arm round the shins
    var hx = -0.15 + 0.1 * up, hy = -0.355 - 0.095 * up;
    oval(c, hx, hy, 0.155 + g, 0.14 + g, -0.5 * (1 - up));
    if (!g && eye > 0.02) {
      c.fillStyle = BLACK;
      oval(c, hx - 0.07, hy + 0.012, 0.048, 0.052 * eye);
      oval(c, hx + 0.07, hy + 0.012, 0.048, 0.052 * eye);
    }
  }
  var WALK = [0.1, 1, 1.25, -1, 2.4, 1];      // start time (s), direction
  F.seeme = {
    label: 'see me', loop: 8,
    draw: function (c, w, h, t) {
      var T = phase(t, this.loop) * this.loop, i, u, X0, x, dir, D = 2.8;
      c.save();
      var E = stage(c, w, h, 0), gy = E.bot - 0.04;
      X0 = E.X + 0.3;
      for (i = 0; i < WALK.length; i += 2) {
        u = (T - WALK[i]) / D;
        if (u <= 0 || u >= 1) continue;
        dir = WALK[i + 1]; x = dir * (2 * u - 1) * X0;
        walker(c, x, gy, E.top, TAU * (2 * X0 * u) / 0.92 + i * 0.9, dir);
      }
      var up = ss(T, 5.35, 5.95) - ss(T, 7.2, 7.8), eye = ss(T, 5.85, 6.05) - ss(T, 7.1, 7.3);
      c.translate(0.25, gy);
      sitter(c, BLACK, 0.06, up, 0);
      sitter(c, WHITE, 0, up, eye);
      c.restore();
    }
  };

  // -------------------------------------------------------------------- vote
  F.vote = {
    label: 'ballot box', loop: 6,
    draw: function (c, w, h, t) {
      var T = phase(t, this.loop) * this.loop, SLOT = 0.19, PH = 0.2;
      c.save();
      var E = stage(c, w, h, 0.12);
      // --- the box, with a gulp when the paper lands inside
      var gq = seg(T, 3.05, 3.55), sq = 0.11 * Math.sin(TAU * gq) * (1 - gq);
      c.save();
      c.translate(0, 0.49); c.scale(1 + 0.6 * sq, 1 - sq); c.translate(0, -0.49);
      c.fillStyle = WHITE;
      c.beginPath(); c.moveTo(-0.24, 0.1); c.lineTo(0.24, 0.1); c.lineTo(0.3, 0.28); c.lineTo(0.3, 0.49);
      c.lineTo(-0.3, 0.49); c.lineTo(-0.3, 0.28); c.closePath(); c.fill();
      c.fillStyle = BLACK; rrect(c, -0.17, SLOT - 0.047, 0.34, 0.094, 0.045); c.fill();
      c.restore();
      // --- hand and paper. gy = height of the grip (top edge of the paper)
      var yPoise = 0.04 - PH, yIn = SLOT - PH * 0.42, yOut = E.top - 0.42;
      var gy = kf(T, [0.3, yOut, 1.5, yPoise, 2.2, yPoise, 2.75, yIn, 3.05, yIn, 3.75, yOut]);
      var gx = 0.1 * seg(gy, yPoise, yOut);
      var fall = seg(T, 2.8, 3.1), py = gy + (T > 2.8 ? 0.5 * fall * fall : 0), open = ss(T, 2.75, 2.9);
      if (T > 0.3 && T < 3.75) {
        c.fillStyle = WHITE; c.strokeStyle = WHITE;
        if (T < 3.1) {            // the paper, hidden below the slot
          c.save(); c.beginPath(); c.rect(-1, E.top - 1, 2, SLOT - E.top + 1); c.clip();
          rrect(c, gx - 0.12, py, 0.24, PH, 0.015); c.fill();
          c.restore();
        }
        c.save(); c.translate(gx, gy);
        c.lineWidth = 0.17; line(c, 0.08, -0.15, 0.08 + 0.57 * 1.6, -0.15 - 0.82 * 1.6);      // forearm
        disc(c, 0.065, -0.135, 0.115);                                                    // palm
        disc(c, 0.155, -0.075, 0.062);                                                    // curled fingers
        c.lineWidth = 0.08;
        line(c, 0.07, -0.1, 0.055 + 0.03 * open, 0.015 - 0.02 * open);                    // index
        line(c, -0.01, -0.15, -0.105 - 0.07 * open, 0.01 - 0.05 * open);                  // thumb
        c.restore();
      }
      // --- the tick
      var k = T < 5 ? outBack(seg(T, 3.6, 4.0), 2.6) : 1 - ss(T, 5.1, 5.5);
      if (T > 3.6 && k > 0.02) {
        c.save(); c.translate(0, -0.2 - 0.03 * Math.sin(PI * seg(T, 3.6, 4.1))); c.scale(k, k);
        c.strokeStyle = WHITE; c.lineWidth = 0.1; c.lineJoin = 'miter'; c.lineCap = 'butt';
        c.beginPath(); c.moveTo(-0.17, -0.015); c.lineTo(-0.05, 0.105); c.lineTo(0.18, -0.165); c.stroke();
        c.restore();
      }
      c.restore();
    }
  };

  // -------------------------------------------------------------------- fist
  // Raised fist: origin at the bottom centre of the fist block, forearm running down out of frame.
  function fist(c, groove) {
    var i;
    c.fillStyle = WHITE; c.strokeStyle = WHITE;
    c.fillRect(-0.105, -0.03, 0.21, 4);
    rrect(c, -0.2, -0.3, 0.4, 0.3, 0.075); c.fill();
    for (i = 0; i < 4; i++) { rrect(c, -0.2 + i * 0.1, -0.375 + (i === 0 || i === 3 ? 0.018 : 0), 0.1, 0.2, 0.05); c.fill(); }
    c.lineWidth = 0.1; line(c, 0.17, -0.08, 0.185, -0.17);            // thumb bulge
    if (groove) {
      c.strokeStyle = BLACK; c.lineWidth = 0.062;
      c.beginPath(); c.moveTo(-0.115, -0.185); c.lineTo(0.1, -0.185); c.stroke();
    }
  }
  F.fist = {
    label: 'raised fists', loop: 6,
    draw: function (c, w, h, t) {
      var T = phase(t, this.loop) * this.loop, i;
      c.save();
      var E = stage(c, w, h, 0), hide = E.bot + 0.45;
      var sink = ss(T, 4.9, 5.7);
      // main fist: rise, dip, punch (with overshoot), hold
      var y = kf(T, [0.25, hide, 1.05, 0.26, 1.25, 0.3]);
      if (T >= 1.25) y = 0.3 + (-0.07 - 0.3) * outBack(seg(T, 1.25, 1.6), 2.2);
      y += (hide - y) * sink;
      c.save(); c.translate(0, y); fist(c, true); c.restore();
      // the two that join in
      for (i = -1; i <= 1; i += 2) {
        var t0 = i < 0 ? 2.35 : 2.6, r = seg(T, t0, t0 + 0.55);
        var ys = hide + (0.3 - hide) * (r > 0 ? outBack(r, 1.6) : 0);
        ys += (hide - ys) * sink;
        c.save(); c.translate(i * 0.287, ys); c.scale(0.6 * i, 0.6); fist(c, false); c.restore();
      }
      c.restore();
    }
  };

  // -------------------------------------------------------------------- censor
  F.censor = {
    label: 'censored', loop: 7,
    draw: function (c, w, h, t) {
      var T = phase(t, this.loop) * this.loop, i;
      c.save();
      stage(c, w, h, 0);
      var EY = -0.135, MY = 0.15, BT = 0.2;
      // mouth: a string of slow talking shapes, shut once the bar is on
      var mrx = kf(T, [0, 0.12, 0.3, 0.13, 0.65, 0.1, 1.0, 0.15, 1.35, 0.09, 1.7, 0.14, 2.05, 0.13, 2.4, 0.12]);
      var mry = kf(T, [0, 0.03, 0.3, 0.1, 0.65, 0.04, 1.0, 0.085, 1.35, 0.092, 1.7, 0.04, 2.05, 0.1, 2.4, 0.06, 2.8, 0.03]);
      // eyes: widen once the mouth is gone, glance toward the second bar
      var wide = ss(T, 2.9, 3.1) - ss(T, 6.0, 6.5), look = -(ss(T, 3.35, 3.6) - ss(T, 4.4, 5.0));
      var er = 0.06 + 0.016 * wide;
      c.fillStyle = WHITE;
      oval(c, 0, -0.02, 0.33, 0.4);
      disc(c, -0.335, -0.04, 0.065); disc(c, 0.335, -0.04, 0.065);
      c.fillStyle = BLACK;
      for (i = -1; i <= 1; i += 2) disc(c, i * 0.13 + 0.03 * look, EY, er);
      oval(c, 0, MY, mrx, mry);
      // bars: one unit long, they slide in from opposite sides and carry on out the far side
      var b1 = 0.5 - ss(T, 2.2, 2.8) - ss(T, 5.9, 6.5);        // left end of the mouth bar
      var b2 = -0.5 + ss(T, 3.8, 4.3) + ss(T, 5.9, 6.5);       // right end of the eye bar
      c.fillRect(b1, MY - BT / 2, 1, BT);
      c.fillRect(b2 - 1, EY - BT / 2, 1, BT);
      c.restore();
    }
  };

  // -------------------------------------------------------------------- spider
  // L = lunge 0..1 (bigger body, legs splayed and longer), tuck = legs pulled in before the lunge.
  function spider(c, L, tuck, T, wig) {
    var s, i, base, a1, a2, r1, r2, Rb = 0.1 + 0.105 * L;
    c.fillStyle = WHITE; c.strokeStyle = WHITE;
    c.lineWidth = 0.066 + 0.03 * L;
    for (s = -1; s <= 1; s += 2) for (i = 0; i < 4; i++) {
      base = (-58 + 36 * i - (i < 2 ? 1 : -1) * 8 * L) * PI / 180 + wig * 0.15 * Math.sin(T * 3.3 + i * 1.7 + (s > 0 ? 0 : 2.1));
      a1 = base - (0.36 - 0.26 * L) - 0.25 * tuck; a2 = base + (0.3 - 0.3 * L) + 0.5 * tuck * (i < 2 ? -1 : 1) * 0.4;
      r1 = 0.15 + 0.1 * L - 0.01 * tuck; r2 = (0.225 + 0.165 * L) * (1 - 0.22 * tuck);
      if (L > 0 && (i === 0 || i === 3)) r2 *= 1 + 0.12 * L;       // the up and down legs can run longer
      c.beginPath(); c.moveTo(0, 0); c.lineTo(s * r1 * Math.cos(a1), r1 * Math.sin(a1)); c.lineTo(s * r2 * Math.cos(a2), r2 * Math.sin(a2)); c.stroke();
    }
    oval(c, 0, 0, Rb, Rb * 1.08);
    if (L > 0.15) {
      c.fillStyle = BLACK;
      var er = 0.056 * ss(L, 0.15, 0.9);
      disc(c, -0.085, 0.02, er); disc(c, 0.085, 0.02, er);
    }
  }
  F.spider = {
    label: 'spider', loop: 7,
    draw: function (c, w, h, t) {
      var T = phase(t, this.loop) * this.loop;
      c.save();
      var E = stage(c, w, h, 0), ay = E.top - 0.1, off = E.top - 0.45;
      var y = T < 3 ? off + (0.02 - off) * outBack(seg(T, 0.2, 1.3), 1.1) : 0.02 + (off - 0.02) * Math.pow(seg(T, 5.85, 6.8), 2);
      var env = ss(T, 1.0, 1.5) * (1 - ss(T, 2.9, 3.4)), th = 0.15 * Math.sin(TAU * (T - 1.1) / 1.7) * env;
      var tuck = ss(T, 3.3, 3.6) * (1 - ss(T, 3.62, 3.8));
      var L = T < 4.5 ? Math.max(0, outBack(seg(T, 3.62, 3.98), 1.8)) : 1 - ss(T, 5.2, 5.75);
      var len = y - ay, x = Math.sin(th) * len, yy = ay + Math.cos(th) * len;
      yy += (0 - yy) * Math.min(1, L) * 0.6;
      c.strokeStyle = WHITE; c.lineWidth = 0.07; c.lineCap = 'butt';
      line(c, 0, ay, x, yy);
      c.lineCap = 'round';
      c.translate(x, yy); c.rotate(-th * 0.8);
      spider(c, L, tuck, T, 1 - 0.75 * Math.min(1, L));
      c.restore();
    }
  };

  // -------------------------------------------------------------------- shark
  // Jaw in its own frame: hinge at the origin, jaw running up (-y), teeth pointing to +x * side.
  function jaw(c, side, len, wid, n) {
    var i, tb = (len - 0.1) / n, y;
    c.beginPath(); c.moveTo(0, 0.08);
    for (i = 0; i < n; i++) {
      y = -0.06 - tb * i;
      c.lineTo(0, y); c.lineTo(side * 0.085, y - tb * 0.5); c.lineTo(0, y - tb);
    }
    c.lineTo(-side * wid * 0.22, -len - 0.07);                       // snout tip
    c.quadraticCurveTo(-side * wid * 0.85, -len * 0.8, -side * wid, -len * 0.3);
    c.lineTo(-side * wid, 0.12);
    c.closePath(); c.fill();
  }
  F.shark = {
    label: 'shark', loop: 8,
    draw: function (c, w, h, t) {
      var p = phase(t, this.loop), T = p * this.loop, x, i;
      c.save();
      var E = stage(c, w, h, 0), wl = (E.bot - E.top) / 6;       // waterline: the sea fills the lower third
      // --- the fin: surfaces, cruises, dips
      var fs = 1 - ss(T, 0.3, 0.9) + ss(T, 2.9, 3.5), fx = -0.27 + 0.4 * seg(T, 0.3, 3.5);
      if (fs < 0.99) {
        c.save(); c.translate(fx, wl + 0.3 * fs + 0.012 * Math.sin(T * 2.2));
        c.fillStyle = WHITE;
        c.beginPath(); c.moveTo(0.115, 0.08); c.quadraticCurveTo(0.05, -0.12, -0.075, -0.2);
        c.quadraticCurveTo(-0.04, -0.06, -0.095, 0.08); c.closePath(); c.fill();
        c.restore();
      }
      // --- the shark
      var up = T < 5.5 ? outBack(seg(T, 4.4, 4.78), 1.5) : 1 - Math.pow(seg(T, 6.45, 7.3), 2);
      var g = T < 5.5 ? 0.3 + 0.7 * outBack(seg(T, 4.5, 4.9), 2) : 1 - 0.35 * ss(T, 6.5, 7.2);
      if (T > 4.4 && T < 7.3) {
        c.save(); c.translate(0, 0.78 * (1 - up));
        c.fillStyle = WHITE;
        rrect(c, -0.2, -0.03, 0.38, 2, 0.1); c.fill();                       // body
        disc(c, -0.01, 0.13, 0.2);
        c.beginPath(); c.moveTo(0.14, 0); c.lineTo(0.39, 0.13); c.lineTo(0.14, 0.2); c.closePath(); c.fill();        // pectoral fin
        c.beginPath(); c.moveTo(-0.16, 0.02); c.lineTo(-0.38, 0.17); c.lineTo(-0.16, 0.22); c.closePath(); c.fill();  // dorsal fin
        c.save(); c.translate(0.03, -0.06); c.rotate(-0.42 * g);
        jaw(c, 1, 0.4, 0.22, 3);
        c.fillStyle = BLACK; disc(c, -0.125, -0.07, 0.045);
        c.restore();
        c.fillStyle = WHITE;
        c.save(); c.translate(0.03, -0.06); c.rotate(0.72 * g);
        jaw(c, -1, 0.31, 0.16, 3);
        c.restore();
        c.restore();
      }
      // --- splash and sea (drawn last, so it hides whatever is under water)
      c.fillStyle = GREY;
      var sp = T > 4.4 ? Math.sin(PI * seg(T, 4.4, 5.3)) : 0;
      if (sp > 0.01) for (i = -1; i <= 1; i += 2) oval(c, i * 0.3, wl + 0.03 - 0.1 * sp, 0.075, 0.1);
      c.beginPath(); c.moveTo(-E.X, E.bot + 0.1);
      for (i = 0; i <= 48; i++) {
        x = -E.X + 2 * E.X * i / 48;
        c.lineTo(x, wl + 0.024 * Math.sin(TAU * (x / 0.4 - 2 * p)) + 0.01 * Math.sin(TAU * (x / 0.23 + 3 * p)));
      }
      c.lineTo(E.X, E.bot + 0.1); c.closePath(); c.fill();
      c.restore();
    }
  };
})(window.MotionOnly.FIGURES);

// Fun figures, set E (cheeky, emoji-level): peach (gets a slap and wobbles), aubergine (droops and boings back),
// kiss (lips blow a heart), pole (spin, invert, flip back), streaker (censor star, policeman in pursuit),
// pants (trousers drop, heart boxers).
// White = figure, #8a8a8a = one half-height element, black = holes. Authored in units of S = min(w, h), centred,
// everything inside |x| <= 0.4 S. Limbs >= 0.07 S, holes >= 0.09 S.
(function (F) {
  var PI = Math.PI, TAU = PI * 2, WHITE = '#fff', GREY = '#8a8a8a', BLACK = '#000', DEG = PI / 180;
  function clamp01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function seg(p, a, b) { return clamp01((p - a) / (b - a)); }
  function smooth(x) { return x * x * (3 - 2 * x); }
  function ss(p, a, b) { return smooth(seg(p, a, b)); }
  function outBack(x, s) { var y = x - 1; return 1 + (s + 1) * y * y * y + s * y * y; }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function time(t, loop) { var p = (t / loop) % 1; return (p < 0 ? p + 1 : p) * loop; }
  // smooth keyframes: k = [t0, v0, t1, v1, ...]
  function kf(p, k) {
    var i, n = k.length;
    if (p <= k[0]) return k[1];
    for (i = 2; i < n; i += 2) if (p < k[i]) return k[i - 1] + (k[i + 1] - k[i - 1]) * ss(p, k[i - 2], k[i]);
    return k[n - 1];
  }
  function disc(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function limb(c, x0, y0, x1, y1, wd) {
    c.lineCap = 'round'; c.lineWidth = wd; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
  }
  function limb2(c, x0, y0, x1, y1, x2, y2, wd) {
    c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = wd;
    c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.lineTo(x2, y2); c.stroke();
  }
  function rrect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.arc(x + w - r, y + r, r, -PI / 2, 0);
    c.lineTo(x + w, y + h - r); c.arc(x + w - r, y + h - r, r, 0, PI / 2);
    c.lineTo(x + r, y + h); c.arc(x + r, y + h - r, r, PI / 2, PI);
    c.lineTo(x, y + r); c.arc(x + r, y + r, r, PI, PI * 1.5);
    c.closePath();
  }
  // heart in unit coords: about 2.26 wide, from -0.87 (top) to 1.05 (tip)
  var HC = 0.66, HR = 0.47, HY = -0.4, HTIP = 1.05, HN = -0.14;
  var HTH = (function () {
    var d = Math.sqrt(HC * HC + (HTIP - HY) * (HTIP - HY));
    return Math.atan2(HTIP - HY, -HC) - Math.acos(HR / d);
  })();
  function heart(c, x, y, u, rot) {
    c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.scale(u, u);
    c.beginPath(); c.moveTo(0, HTIP);
    c.arc(HC, HY, HR, HTH, PI, true); c.lineTo(0, HN); c.arc(-HC, HY, HR, 0, PI - HTH, true);
    c.closePath(); c.fill(); c.restore();
  }
  function star(c, x, y, R, r, rot) {
    var i, a;
    c.beginPath();
    for (i = 0; i < 10; i++) {
      a = rot - PI / 2 + i * PI / 5;
      c.lineTo(x + Math.cos(a) * (i % 2 ? r : R), y + Math.sin(a) * (i % 2 ? r : R));
    }
    c.closePath(); c.fill();
  }

  // ------------------------------------------------------------------ peach
  // Two gentle hops, then a hand swings in from the right and slaps it. It wobbles like jelly, settles, hops again.
  function slapHand(c) {      // origin: palm centre, fingers toward -y, wrist toward +y
    var i, a;
    limb(c, 0, 0.04, 0, 0.13, 0.085);
    for (i = -1; i <= 1; i++) { a = i * 0.72; limb(c, 0, 0, Math.sin(a) * 0.17, -Math.cos(a) * 0.17, 0.064); }
    limb(c, 0, 0.01, 0.11, 0.0, 0.064);
    disc(c, 0, 0, 0.082);
  }
  F.peach = {
    label: 'peach slap', loop: 6,
    draw: function (c, w, h, t) {
      var T = time(t, this.loop), S = Math.min(w, h), TS = 2.85;
      var hopOn = T < 2 || T >= 5;
      var hop = hopOn ? Math.sin(PI * (T - Math.floor(T))) : 0;
      var env = 1 - ss(T, 2.0, 2.3) + ss(T, 4.85, 5.0);
      var sq = 0.07 * Math.cos(TAU * T) * env;                     // squash on landing, stretch at the top
      var tau = T - TS, k = 0, sx = 1 + sq, sy = 1 - sq, wob = 0, push = 0;
      if (tau > 0 && tau < 2.2) {
        var e = Math.exp(-1.25 * tau) * (1 - ss(tau, 1.5, 2.15)) * ss(tau, 0, 0.07), ph = TAU * 1.7 * tau;
        wob = e * Math.cos(ph);
        k = 0.34 * wob;
        sx -= 0.13 * e * Math.cos(ph * 1.5 + 0.3); sy += 0.11 * e * Math.cos(ph * 1.5 + 0.3);
        push = -0.035 * e * Math.cos(ph * 0.5);
      }
      c.save(); c.translate(w / 2, h / 2); c.scale(S, S);
      c.fillStyle = WHITE; c.strokeStyle = WHITE;
      // the peach, anchored at its base so it shears and squashes like jelly
      c.save();
      c.translate(-0.075 + push, 0.37 - 0.08 * hop);
      c.transform(1, 0, k, 1, 0, 0); c.scale(sx, sy);
      c.translate(0, -0.265);
      // leaf (leans away to the left, flops with the wobble)
      c.save(); c.translate(-0.05, -0.17); c.rotate(-0.7 - 0.5 * wob + 0.12 * Math.sin(TAU * T) * env);
      c.beginPath(); c.moveTo(0, 0.03); c.quadraticCurveTo(-0.14, -0.1, 0, -0.25); c.quadraticCurveTo(0.14, -0.1, 0, 0.03); c.fill();
      c.restore();
      disc(c, -0.12, -0.02, 0.185); disc(c, 0.12, -0.02, 0.185); disc(c, 0, 0.06, 0.205);
      // cleft: a fat curved wedge cut down from the top
      c.fillStyle = BLACK;
      c.beginPath(); c.moveTo(-0.055, -0.3); c.lineTo(0.06, -0.3);
      c.quadraticCurveTo(0.085, -0.04, 0.0, 0.14); c.quadraticCurveTo(-0.03, -0.05, -0.055, -0.3); c.fill();
      c.restore();
      // the hand
      if (T > 2.0 && T < 4.3) {
        var hx = kf(T, [2.0, 0.95, 2.5, 0.3, 2.72, 0.315, 2.85, 0.285, 3.05, 0.285, 3.4, 0.305, 3.75, 0.305, 4.3, 0.95]);
        var hy = kf(T, [2.0, -0.12, 2.5, -0.17, 2.72, -0.2, 2.85, 0.06, 3.05, 0.06, 3.4, -0.1, 3.75, -0.1, 4.3, -0.14]);
        var hr = kf(T, [2.0, 0.3, 2.5, 0.2, 2.72, 0.42, 2.85, -0.62, 3.05, -0.62, 3.4, -0.1, 3.75, -0.1, 4.3, 0.3]);
        c.fillStyle = WHITE;
        c.save(); c.translate(hx, hy); c.rotate(hr); slapHand(c); c.restore();
      }
      c.restore();
    }
  };

  // ------------------------------------------------------------------ aubergine
  // Stands tall, slowly droops over to the right, hangs limp, then boings back upright and wobbles to rest.
  F.aubergine = {
    label: 'aubergine droop', loop: 6,
    draw: function (c, w, h, t) {
      var T = time(t, this.loop), S = Math.min(w, h), B, tau = T - 4.1, st = 0;
      if (T < 4.1) {
        B = 2.55 * Math.pow(ss(T, 0.9, 3.0), 1.35);
        B += 0.07 * Math.sin(TAU * (T - 3.0) / 1.1) * ss(T, 3.0, 3.2);       // limp little swing
      } else {
        var e = Math.exp(-2.6 * tau) * (1 - ss(tau, 1.2, 1.8));
        B = 2.55 * e * Math.cos(TAU * 1.55 * tau);
        st = 0.1 * e * Math.sin(TAU * 1.55 * tau);                            // stretch on the way up
      }
      var N = 30, L = 0.5 * (1 + st), i, s, th = 0, r, x = -0.1 - 0.035 * clamp01(B / 2.55), y = 0.29;
      c.save(); c.translate(w / 2, h / 2); c.scale(S, S);
      c.fillStyle = WHITE;
      for (i = 0; i <= N; i++) {
        s = i / N; th = B * ss(s, 0.08, 0.85);
        r = 0.088 + 0.057 * (1 - ss(s, 0.12, 0.9));
        disc(c, x, y, r);
        if (i < N) { x += Math.sin(th) * L / N; y -= Math.cos(th) * L / N; }
      }
      // leafy cap and stem at the tip (half height): collar, three sepals pointing back down the body, stubby stem
      c.translate(x, y); c.rotate(th);
      c.fillStyle = GREY; c.strokeStyle = GREY;
      disc(c, 0, -0.005, 0.112);
      c.beginPath(); c.moveTo(-0.055, 0.03); c.lineTo(0, 0.2); c.lineTo(0.055, 0.03); c.fill();
      c.beginPath(); c.moveTo(-0.11, -0.03); c.lineTo(-0.165, 0.13); c.lineTo(-0.03, 0.08); c.fill();
      c.beginPath(); c.moveTo(0.11, -0.03); c.lineTo(0.165, 0.13); c.lineTo(0.03, 0.08); c.fill();
      c.lineCap = 'round'; c.lineWidth = 0.08;
      c.beginPath(); c.moveTo(0, -0.07); c.quadraticCurveTo(0, -0.15, 0.035 - 0.03 * clamp01(B), -0.2); c.stroke();
      c.restore();
    }
  };

  // ------------------------------------------------------------------ kiss
  // Lips pucker, blow a kiss: a heart pops out, floats up growing, bursts. Lips break into a big smile.
  function lips(c, W, tu, tl, sm, o, ins) {     // half width, upper/lower lip thickness, corner lift, half gap, mouth inset
    var cy = -sm, ex = ins * W, ey = cy * 0.85, m = sm * 0.45;
    c.fillStyle = WHITE;
    c.beginPath(); c.moveTo(-W, cy);
    c.bezierCurveTo(-0.8 * W, cy - 0.5 * tu, -0.6 * W, -tu, -0.34 * W, -tu);
    c.quadraticCurveTo(-0.12 * W, -tu, 0, -0.74 * tu);
    c.quadraticCurveTo(0.12 * W, -tu, 0.34 * W, -tu);
    c.bezierCurveTo(0.6 * W, -tu, 0.8 * W, cy - 0.5 * tu, W, cy);
    c.bezierCurveTo(0.72 * W, 1.3 * tl, -0.72 * W, 1.3 * tl, -W, cy);
    c.fill();
    c.fillStyle = BLACK;
    c.beginPath(); c.moveTo(-ex, ey);
    c.quadraticCurveTo(0, 2 * (m - o) - ey, ex, ey);
    c.quadraticCurveTo(0, 2 * (m + o) - ey, -ex, ey);
    c.fill();
  }
  F.kiss = {
    label: 'blown kiss', loop: 6,
    draw: function (c, w, h, t) {
      var T = time(t, this.loop), S = Math.min(w, h), ex = (h - S) / S, i;
      var P = ss(T, 0.7, 1.25) - ss(T, 2.45, 3.0);               // pucker
      var G = ss(T, 4.5, 4.9) - ss(T, 5.35, 5.9);                // big smile
      var mw = Math.sin(PI * seg(T, 1.95, 2.35));                // mwah: lips push out
      var ly = 0.215 + 0.15 * ex;
      var W = lerp(lerp(0.33, 0.37, G), 0.155, P), tu = lerp(0.115, 0.15, P), tl = lerp(lerp(0.17, 0.2, G), 0.2, P);
      var sm = lerp(lerp(0.035, 0.105, G), 0, P), o = lerp(lerp(0.036, 0.05, G), 0.055, P), ins = lerp(0.8, 0.52, P);
      c.save(); c.translate(w / 2, h / 2); c.scale(S, S);
      c.save(); c.translate(0, ly + 0.02 * P - 0.015 * G); c.scale(1 + 0.16 * mw, 1 + 0.16 * mw);
      lips(c, W, tu, tl, sm, o, ins);
      c.restore();
      // the heart
      c.fillStyle = WHITE;
      if (T > 2.02 && T < 4.42) {
        var f = seg(T, 2.02, 4.2), e = 1 - (1 - f) * (1 - f);
        var u = lerp(0.055, 0.185, smooth(f)) * outBack(seg(T, 2.02, 2.3), 1.8) * (1 + 0.28 * ss(T, 4.26, 4.42));
        var hx = 0.05 * Math.sin(f * TAU * 0.9) * f, hy = lerp(ly - 0.03, -0.215 - 0.45 * ex, e);
        heart(c, hx, hy, u, 0.12 * Math.sin(f * TAU * 0.9 + 1));
      } else if (T >= 4.42 && T < 4.95) {
        var b = seg(T, 4.42, 4.95), d = 0.13 + 0.2 * (1 - (1 - b) * (1 - b)), cr = 0.062 * (1 - smooth(b));
        for (i = 0; i < 6; i++) disc(c, d * Math.cos(i * TAU / 6 + 0.5), -0.2 - 0.45 * ex + d * Math.sin(i * TAU / 6 + 0.5), cr);
      }
      c.restore();
    }
  };

  // ------------------------------------------------------------------ pole
  // Pose = [hipX, hipY, torso angle, thigh1, shin1, thigh2, shin2, hand1 x, y, hand2 x, y]; angles in degrees,
  // 0 = right, 90 = down. Hands at x = 0 are on the pole.
  var PS = [0.2, 0.1, -86, 99, 99, 68, 68, 0, -0.25, 0, 0.0];            // standing, holding on
  var PA = [0.17, 0.06, -74, 150, 96, 50, 50, 0, -0.33, 0, -0.07];        // leaning out, one leg hooked, one kicked
  var PB = [0.055, -0.1, 80, 236, 236, -56, -56, 0, 0.36, 0.31, 0.13];    // upside down, legs in a V, arm out
  function mix(A, B, kh, ka) {
    var i, o = [];
    for (i = 0; i < 11; i++) o[i] = lerp(A[i], B[i], i < 2 ? kh : ka);
    return o;
  }
  function dancer(c, P) {
    var ta = P[2] * DEG, dx = Math.cos(ta), dy = Math.sin(ta), hx = P[0], hy = P[1];
    var nx = hx + 0.22 * dx, ny = hy + 0.22 * dy, sx = hx + 0.19 * dx, sy = hy + 0.19 * dy, i, a, b, kx, ky;
    limb(c, sx, sy, P[7], P[8], 0.072); limb(c, sx, sy, P[9], P[10], 0.072);
    for (i = 0; i < 2; i++) {
      a = P[3 + 2 * i] * DEG; b = P[4 + 2 * i] * DEG;
      kx = hx + 0.14 * Math.cos(a); ky = hy + 0.14 * Math.sin(a);
      limb2(c, hx, hy, kx, ky, kx + 0.14 * Math.cos(b), ky + 0.14 * Math.sin(b), 0.086);
    }
    limb(c, hx, hy, nx, ny, 0.14);
    disc(c, nx + 0.1 * dx, ny + 0.1 * dy, 0.08);
  }
  F.pole = {
    label: 'pole spin', loop: 7,
    draw: function (c, w, h, t) {
      var T = time(t, this.loop), S = Math.min(w, h), P, k, sx = 1, lift = 0;
      if (T < 1.3) P = mix(PS, PA, ss(T, 0.7, 1.3), ss(T, 0.7, 1.3));
      else if (T < 3.7) {
        P = PA; k = ss(T, 1.5, 3.5);
        sx = Math.cos(TAU * k); lift = -0.035 * Math.sin(PI * k);
      } else if (T < 5.5) {
        k = seg(T, 3.7, 4.5);
        P = mix(PA, PB, smooth(seg(k, 0, 0.6)), smooth(seg(k, 0.1, 1)));
        P[0] -= 0.05 * Math.sin(PI * k);
        // little scissor flourish in the hold
        var fl = 4 * Math.sin(TAU * seg(T, 4.6, 5.4));
        P[3] += fl; P[4] += fl; P[5] -= fl; P[6] -= fl;
      } else {
        k = seg(T, 5.5, 6.4);
        P = mix(PB, PS, smooth(seg(k, 0.4, 1)), smooth(seg(k, 0, 0.9)));
        P[0] -= 0.05 * Math.sin(PI * k);
      }
      c.save(); c.translate(w / 2, h / 2); c.scale(S, S);
      c.fillStyle = WHITE; c.strokeStyle = WHITE;
      c.fillRect(-0.0375, -h / S, 0.075, 2 * h / S);
      c.translate(0, lift + 0.02); c.scale(sx, 1);
      dancer(c, P);
      c.restore();
    }
  };

  // ------------------------------------------------------------------ streaker
  // Side view, running on the spot to the right. Origin of a runner = hip. ph = stride phase.
  var TH = 0.125, SH = 0.125, UA = 0.1, FA = 0.095, TL = 0.2;
  function runLeg(c, ph) {
    var al = 0.3 + 0.9 * Math.sin(ph), be = 0.2 + 1.3 * (0.5 + 0.5 * Math.cos(ph - 0.4));
    var kx = TH * Math.sin(al), ky = TH * Math.cos(al);
    limb2(c, 0, 0.02, kx, ky + 0.02, kx + SH * Math.sin(al - be), ky + 0.02 + SH * Math.cos(al - be), 0.082);
  }
  function runArm(c, sx, sy, ph, amp) {
    var g = -amp * Math.sin(ph), ex = sx + UA * Math.sin(g), ey = sy + UA * Math.cos(g);
    limb2(c, sx, sy, ex, ey, ex + FA * Math.sin(g + 1.45), ey + FA * Math.cos(g + 1.45), 0.07);
  }
  F.streaker = {
    label: 'streaker', loop: 6,
    draw: function (c, w, h, t) {
      var T = time(t, this.loop), S = Math.min(w, h), ph = TAU * T / 0.75;
      var slip = ss(T, 2.55, 2.85) - (T > 3.95 ? Math.min(1.25, outBack(seg(T, 3.95, 4.2), 2.2)) : 0);
      var grab = ss(T, 3.45, 3.8) - ss(T, 4.2, 4.5);
      var gain = ss(T, 2.4, 3.7) - ss(T, 4.3, 5.7);
      var jolt = Math.sin(PI * seg(T, 3.3, 3.65));
      var lean = 0.2, i, sx, sy, hx, hy;
      c.save(); c.translate(w / 2, h / 2 + 0.03 * S); c.scale(S, S);
      // --- policeman (half height), behind
      var cph = ph * 1 + 2.1, cx = -0.215 + 0.1 * gain + 0.012 * Math.sin(TAU * T / 3), cy = 0.135 + 0.014 * Math.cos(2 * cph);
      c.save(); c.translate(cx, cy);
      c.fillStyle = GREY; c.strokeStyle = GREY;
      sx = (TL - 0.03) * Math.sin(lean); sy = -(TL - 0.03) * Math.cos(lean);
      runLeg(c, cph + PI); runLeg(c, cph);
      runArm(c, sx, sy, cph + PI, 0.8);
      limb(c, 0, -0.01, TL * Math.sin(lean), -TL * Math.cos(lean), 0.16);
      disc(c, 0.03, -0.08, 0.095);
      hx = (TL + 0.1) * Math.sin(lean); hy = -(TL + 0.1) * Math.cos(lean);
      disc(c, hx, hy, 0.075);
      // tall helmet with a brim
      c.save(); c.translate(hx, hy); c.rotate(lean * 0.6);
      c.beginPath(); c.ellipse(0, -0.02, 0.083, 0.165, 0, PI, TAU); c.fill();
      c.beginPath(); c.ellipse(0.02, -0.03, 0.125, 0.038, 0, 0, TAU); c.fill();
      c.restore();
      // baton arm, shaken harder as he closes in
      var wv = (0.25 + 0.2 * gain) * Math.sin(2 * cph), ex = sx + UA * Math.sin(2.3), ey = sy + UA * Math.cos(2.3);
      var bx = ex + FA * Math.sin(2.95 + wv), by = ey + FA * Math.cos(2.95 + wv);
      limb2(c, sx, sy, ex, ey, bx, by, 0.07);
      limb(c, bx, by, bx + 0.19 * Math.sin(2.75 + 1.6 * wv), by + 0.19 * Math.cos(2.75 + 1.6 * wv), 0.072);
      c.restore();
      // --- the streaker
      var rx = 0.185 - 0.03 * gain, ry = 0.135 + 0.014 * Math.cos(2 * ph) - 0.04 * jolt;
      c.save(); c.translate(rx, ry);
      c.fillStyle = WHITE; c.strokeStyle = WHITE;
      sx = (TL - 0.03) * Math.sin(lean); sy = -(TL - 0.03) * Math.cos(lean);
      runLeg(c, ph + PI); runLeg(c, ph);
      runArm(c, sx, sy, ph + PI, 0.85 * (1 - 0.5 * grab));
      limb(c, 0, -0.02, TL * Math.sin(lean), -TL * Math.cos(lean), 0.16);
      disc(c, 0, 0, 0.115);
      disc(c, (TL + 0.105) * Math.sin(lean + 0.05), -(TL + 0.105) * Math.cos(lean + 0.05), 0.078);
      // near arm: pumps, or reaches down to grab the star
      var stx = -0.105 * slip, sty = 0.005 + 0.02 * Math.max(0, slip);
      var g = -0.85 * Math.sin(ph), e1x = sx + UA * Math.sin(g), e1y = sy + UA * Math.cos(g);
      var h1x = e1x + FA * Math.sin(g + 1.45), h1y = e1y + FA * Math.cos(g + 1.45);
      var e2x = sx - 0.11, e2y = sy + 0.07, h2x = stx - 0.02, h2y = sty - 0.05;
      limb2(c, sx, sy, lerp(e1x, e2x, grab), lerp(e1y, e2y, grab), lerp(h1x, h2x, grab), lerp(h1y, h2y, grab), 0.07);
      // the censor star
      c.fillStyle = BLACK;
      star(c, stx, sty, 0.1, 0.05, -0.55 * slip);
      c.restore();
      c.restore();
    }
  };

  // ------------------------------------------------------------------ pants
  // Front view, hands on hips. Trousers drop, heart boxers pop out, a jolt, hands cover up, crouch, haul them back.
  F.pants = {
    label: 'trousers down', loop: 6,
    draw: function (c, w, h, t) {
      var T = time(t, this.loop), S = Math.min(w, h), s, f;
      var d = 0;                                                  // 0 = trousers up, 1 = round the ankles
      if (T >= 1.0 && T < 4.35) { f = seg(T, 1.0, 1.28); d = f * f; }
      else if (T >= 4.35) d = 1 - outBack(seg(T, 4.35, 4.9), 1.6);
      var heap = 0.25 * Math.sin(PI * seg(T, 1.28, 1.55));       // the pile squashes as it lands
      var q = T < 4.3 ? Math.min(1.12, outBack(seg(T, 1.1, 1.5), 2.4)) : 1 - ss(T, 4.4, 4.7);   // boxers puff out
      var J = Math.sin(PI * seg(T, 2.4, 2.75));                  // the jolt
      var C = ss(T, 2.45, 2.72) - ss(T, 3.7, 4.0);               // covering up
      var R = ss(T, 3.7, 4.2) - ss(T, 4.35, 4.75);               // crouch
      var H = ss(T, 3.75, 4.2) - ss(T, 4.95, 5.45);              // hands on the waistband
      var dy = -0.055 * J + 0.13 * R, yW = 0.02 + dy;
      var dc = clamp01(d);
      var yT = lerp(yW - 0.01, 0.335 + 0.03 * heap, dc) + Math.min(0, d) * 0.3;      // trouser waist
      var yB = 0.415 + Math.min(0, d) * 0.3;                                           // trouser hems
      var hw = lerp(0.155, 0.215 + 0.03 * heap, dc), hwT = lerp(0.15, 0.2, dc);
      var yC = Math.min(yB - 0.03, lerp(yW + 0.14, yT + 0.05, dc));
      c.save(); c.translate(w / 2, h / 2); c.scale(S, S);
      c.fillStyle = WHITE; c.strokeStyle = WHITE;
      // shoes
      c.beginPath(); c.ellipse(-0.125, 0.45, 0.08, 0.04, 0, 0, TAU); c.fill();
      c.beginPath(); c.ellipse(0.125, 0.45, 0.08, 0.04, 0, 0, TAU); c.fill();
      // bare legs (knees knock when covering up, splay in the crouch)
      var kx = 0.085 - 0.04 * C + 0.1 * R, hem = yW + lerp(0.14, 0.19, clamp01(q));
      for (s = -1; s <= 1; s += 2) limb2(c, s * 0.095, yW + 0.1, s * kx, (hem + 0.43) / 2 + 0.02, s * 0.095, 0.43, 0.076);
      // torso and head
      rrect(c, -0.115, -0.28 + dy, 0.23, yW + 0.03 + 0.28 - dy, 0.07); c.fill();
      disc(c, 0, -0.375 + dy - 0.01 * J, 0.086);
      // boxer shorts with two heart holes
      var qq = clamp01(q), ww = lerp(0.14, 0.195, q), hh = lerp(0.15, 0.255, q);
      c.beginPath();
      c.moveTo(-ww, yW - 0.015); c.lineTo(ww, yW - 0.015); c.lineTo(hh, hem); c.lineTo(0.045, hem);
      c.lineTo(0, hem - 0.045 * qq); c.lineTo(-0.045, hem); c.lineTo(-hh, hem); c.closePath(); c.fill();
      if (qq > 0.05) {
        c.fillStyle = BLACK;
        heart(c, -0.105 * q, yW + 0.075, 0.053 * qq, 0); heart(c, 0.105 * q, yW + 0.075, 0.053 * qq, 0);
        c.fillStyle = WHITE;
      }
      // trousers: two tubes that concertina into a pile
      c.beginPath();
      c.moveTo(-hwT, yT); c.lineTo(hwT, yT); c.lineTo(hw, yB); c.lineTo(0.03, yB); c.lineTo(0.03, yC);
      c.lineTo(-0.03, yC); c.lineTo(-0.03, yB); c.lineTo(-hw, yB); c.closePath();
      c.lineJoin = 'round'; c.lineWidth = 0.02; c.fill(); c.stroke();
      // arms: akimbo -> covering -> on the waistband
      var shy = -0.215 + dy;
      var ex0 = 0.29, ey0 = -0.09 + dy, hx0 = 0.14, hy0 = 0.0 + dy;
      var ex1 = 0.2, ey1 = -0.04 + dy, hx1 = 0.04, hy1 = yW + 0.095;
      var ex2 = 0.275, ey2 = (shy + yT) / 2 + 0.03, hx2 = hwT + 0.005, hy2 = yT + 0.015;
      var ex = ex0 + (ex1 - ex0) * C + (ex2 - ex0) * H, ey = ey0 + (ey1 - ey0) * C + (ey2 - ey0) * H;
      var hx = hx0 + (hx1 - hx0) * C + (hx2 - hx0) * H, hy = hy0 + (hy1 - hy0) * C + (hy2 - hy0) * H;
      for (s = -1; s <= 1; s += 2) {
        limb2(c, s * 0.1, shy, s * ex, ey, s * hx, hy, 0.072);
        if (C > 0.3) disc(c, s * hx, hy, 0.05 * C);
      }
      c.restore();
    }
  };
})(window.MotionOnly.FIGURES);

// Fun figures, set F: flasher (trench coat, heart inside), devil (waggle, wink, tail), hand (high five, then
// thumbs-up), roach (bug on your screen), dino (stomp and roar), banana (peels itself, shimmies, zips up).
// White = figure, black = holes and separating gaps. No mid tone is used in this set.
// Everything is authored in units of S = min(w, h) around the frame centre, strongest in a near-square frame.
(function (F) {
  var PI = Math.PI, TAU = PI * 2, WHITE = '#fff', BLACK = '#000';
  function clamp01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function seg(p, a, b) { return clamp01((p - a) / (b - a)); }
  function smooth(x) { return x * x * (3 - 2 * x); }
  function ss(p, a, b) { return smooth(seg(p, a, b)); }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function outBack(x, s) { var y = x - 1; return 1 + (s + 1) * y * y * y + s * y * y; }
  function secs(t, loop) { var p = (t / loop) % 1; if (p < 0) p += 1; return p * loop; }
  // smooth keyframes: k = [t0, v0, t1, v1, ...]
  function kf(p, k) {
    var i, n = k.length;
    if (p <= k[0]) return k[1];
    for (i = 2; i < n; i += 2) if (p < k[i]) return k[i - 1] + (k[i + 1] - k[i - 1]) * ss(p, k[i - 2], k[i]);
    return k[n - 1];
  }
  function rrect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.arc(x + w - r, y + r, r, -PI / 2, 0);
    c.lineTo(x + w, y + h - r); c.arc(x + w - r, y + h - r, r, 0, PI / 2);
    c.lineTo(x + r, y + h); c.arc(x + r, y + h - r, r, PI / 2, PI);
    c.lineTo(x, y + r); c.arc(x + r, y + r, r, PI, PI * 1.5);
    c.closePath();
  }
  function disc(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function line(c, x0, y0, x1, y1) { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }
  // Tapered ribbon along a centreline. head(u) = heading at u in 0..1 (0 = up, positive = towards the right),
  // wd(u) = width. Returns the end point [x, y].
  function ribbon(c, x, y, len, n, head, wd, cap) {
    var i, th, hw, ds = len / n, lx = [], ly = [], rx = [], ry = [];
    for (i = 0; i <= n; i++) {
      th = head(i / n); hw = wd(i / n) / 2;
      lx.push(x - Math.cos(th) * hw); ly.push(y - Math.sin(th) * hw);
      rx.push(x + Math.cos(th) * hw); ry.push(y + Math.sin(th) * hw);
      if (i < n) { th = head((i + 0.5) / n); x += Math.sin(th) * ds; y -= Math.cos(th) * ds; }
    }
    c.beginPath(); c.moveTo(lx[0], ly[0]);
    for (i = 1; i <= n; i++) c.lineTo(lx[i], ly[i]);
    for (i = n; i >= 0; i--) c.lineTo(rx[i], ry[i]);
    c.closePath(); c.fill();
    if (cap) disc(c, x, y, wd(1) / 2);
    return [x, y];
  }

  // ---------------------------------------------------------------- flasher
  function heartPath(c, s) {     // unit heart, s wide, centred near its middle
    c.beginPath(); c.moveTo(0, 0.48 * s);
    c.bezierCurveTo(-0.2 * s, 0.3 * s, -0.5 * s, 0.08 * s, -0.5 * s, -0.15 * s);
    c.bezierCurveTo(-0.5 * s, -0.36 * s, -0.36 * s, -0.45 * s, -0.25 * s, -0.45 * s);
    c.bezierCurveTo(-0.12 * s, -0.45 * s, -0.03 * s, -0.37 * s, 0, -0.26 * s);
    c.bezierCurveTo(0.03 * s, -0.37 * s, 0.12 * s, -0.45 * s, 0.25 * s, -0.45 * s);
    c.bezierCurveTo(0.36 * s, -0.45 * s, 0.5 * s, -0.36 * s, 0.5 * s, -0.15 * s);
    c.bezierCurveTo(0.5 * s, 0.08 * s, 0.2 * s, 0.3 * s, 0, 0.48 * s);
    c.closePath();
  }
  F.flasher = {
    label: 'trench coat heart', loop: 6,
    draw: function (c, w, h, t) {
      var S = Math.min(w, h), tt = secs(t, this.loop), k;
      // shifty look left and right, crouch, fling open, hold (heart pulses once), snap shut
      var look = kf(tt, [0.15, 0, 0.4, -1, 0.85, -1, 1.1, 1, 1.5, 1, 1.7, 0]);
      var crouch = Math.sin(PI * seg(tt, 1.45, 1.95)) * (tt < 1.95 ? 1 : 0) + 0.8 * Math.sin(PI * seg(tt, 4.85, 5.3));
      var o = tt < 1.8 ? 0 : tt < 4.7 ? outBack(seg(tt, 1.8, 2.15), 1.5) : 1 - smooth(seg(tt, 4.7, 4.9));
      var oc = clamp01(o), pulse = Math.sin(PI * seg(tt, 3.05, 3.75));
      var hop = 0.03 * Math.sin(PI * seg(tt, 1.8, 2.4));
      c.save(); c.translate(w / 2, h / 2); c.scale(S, S);
      c.translate(0, 0.02 * crouch);
      c.fillStyle = WHITE; c.strokeStyle = WHITE; c.lineCap = 'round'; c.lineJoin = 'round';
      // legs and shoes (knees together when closed, planted wide when open)
      var lx = 0.078 + 0.05 * oc;
      c.lineCap = 'butt'; c.lineWidth = 0.085;
      for (k = -1; k <= 1; k += 2) {
        line(c, k * (0.078 + 0.02 * oc), 0.27, k * lx, 0.44 - 0.02 * crouch);
        c.beginPath(); c.ellipse(k * (lx + 0.03), 0.44 - 0.02 * crouch, 0.072, 0.036, 0, 0, TAU); c.fill();
      }
      // coat: a narrow column with elbow bumps when closed, a wide spread cape when open
      var hx = lerp(0.15, 0.335, o), hy = lerp(-0.165, -0.2, o);       // hand (top outer corner)
      var ex = lerp(0.245, 0.3, o), ey = lerp(0.04, 0.06, o);          // side control point
      var bx = lerp(0.19, 0.345, o), by = lerp(0.31, 0.3, o);          // hem corner
      c.beginPath(); c.moveTo(0, -0.21);
      c.lineTo(0.07, -0.2); c.lineTo(hx, hy); c.quadraticCurveTo(ex, ey, bx, by);
      c.lineTo(-bx, by); c.quadraticCurveTo(-ex, ey, -hx, hy); c.lineTo(-0.07, -0.2);
      c.closePath(); c.fill();
      if (oc > 0.05) for (k = -1; k <= 1; k += 2) disc(c, k * hx, hy, 0.055 * Math.min(1, oc * 2.5));
      // the heart: uncovered as the two front flaps part
      if (oc > 0.02) {
        c.save();
        c.beginPath(); c.rect(-0.3 * oc, -0.3, 0.6 * oc, 0.7); c.clip();
        c.translate(0, 0.07); c.fillStyle = BLACK; heartPath(c, 0.3 * (1 + 0.2 * pulse)); c.fill();
        c.restore();
      }
      // head and hat
      c.translate(0.022 * look, -hop * 0.5);
      disc(c, 0, -0.235, 0.092);
      c.translate(0.012 * look, -0.3 - hop * 0.5); c.rotate(0.09 * look);
      rrect(c, -0.19, -0.04, 0.38, 0.075, 0.037); c.fill();
      rrect(c, -0.105, -0.17, 0.21, 0.16, 0.035); c.fill();
      c.restore();
    }
  };

  // ---------------------------------------------------------------- devil
  F.devil = {
    label: 'devil wink', loop: 6,
    draw: function (c, w, h, t) {
      var S = Math.min(w, h), tt = secs(t, this.loop), k, B = h / (2 * S) + 0.12;
      // brows: up, down, up. tail flicks up and sways. one eye winks while the tail is up.
      var brow = kf(tt, [0.3, 0, 0.6, -1, 1.0, -1, 1.3, 1, 1.7, 1, 2.0, -1, 2.4, -1, 2.7, 0]);
      var up = tt < 4.5 ? outBack(seg(tt, 2.85, 3.25), 1.6) : 1 - ss(tt, 5.25, 5.7);
      var sway = Math.sin((tt - 3.25) * TAU / 1.0) * ss(tt, 3.25, 3.5) * (1 - ss(tt, 4.9, 5.25));
      var wink = ss(tt, 3.75, 3.95) - ss(tt, 4.65, 4.85);
      var tilt = 0.05 * brow * (tt < 2.8 ? 1 : 0) * 0 + 0.07 * wink;
      c.save(); c.translate(w / 2, h / 2); c.scale(S, S);
      c.fillStyle = WHITE; c.strokeStyle = WHITE; c.lineCap = 'round'; c.lineJoin = 'round';
      // tail: stem rises from the bottom edge beside the chin, arrowhead tip
      var p3x = lerp(0.3, 0.325 + 0.012 * sway, up), p3y = lerp(0.33, -0.15, up);
      var c1x = lerp(0.3, 0.4, up), c1y = lerp(B - 0.05, 0.4, up), c2x = lerp(0.33, 0.375 - 0.03 * sway, up), c2y = lerp(0.47, 0.1, up);
      c.lineWidth = 0.075;
      c.beginPath(); c.moveTo(0.14, B); c.bezierCurveTo(c1x, c1y, c2x, c2y, p3x, p3y); c.stroke();
      var ta = Math.atan2(p3y - c2y, p3x - c2x) - 0.25 * sway * up;
      c.save(); c.translate(p3x, p3y); c.rotate(ta);
      c.beginPath(); c.moveTo(0.165, 0); c.lineTo(-0.035, 0.072); c.lineTo(0, 0); c.lineTo(-0.035, -0.072); c.closePath();
      c.lineWidth = 0.012; c.fill(); c.stroke();
      c.restore();
      // head
      c.translate(-0.085, 0.015); c.rotate(-tilt);
      for (k = -1; k <= 1; k += 2) {
        // horn
        c.beginPath(); c.moveTo(k * 0.2, -0.08);
        c.bezierCurveTo(k * 0.335, -0.2, k * 0.31, -0.43, k * 0.13, -0.475);
        c.bezierCurveTo(k * 0.215, -0.37, k * 0.2, -0.27, k * 0.06, -0.18);
        c.closePath(); c.fill();
        // ear
        c.beginPath(); c.moveTo(k * 0.18, -0.09); c.lineTo(k * 0.305, -0.085); c.lineTo(k * 0.19, 0.07); c.closePath(); c.fill();
      }
      c.beginPath(); c.moveTo(0, -0.215);
      c.bezierCurveTo(0.14, -0.215, 0.225, -0.14, 0.225, -0.02);
      c.bezierCurveTo(0.225, 0.17, 0.13, 0.275, 0, 0.385);
      c.bezierCurveTo(-0.13, 0.275, -0.225, 0.17, -0.225, -0.02);
      c.bezierCurveTo(-0.225, -0.14, -0.14, -0.215, 0, -0.215);
      c.fill();
      // eyes: black ovals cut by a slanted brow ridge that waggles; the right one winks
      for (k = -1; k <= 1; k += 2) {
        var cl = k > 0 ? wink : 0, by = 0.022 * brow - 0.01 * wink * (k < 0 ? 1 : 0);
        c.fillStyle = BLACK;
        c.beginPath(); c.ellipse(k * 0.1, -0.035, 0.078, 0.078 * (1 - cl), 0, 0, TAU); c.fill();
        c.strokeStyle = WHITE; c.lineWidth = 0.07;
        line(c, k * 0.0, -0.075 + by + 0.012 * brow, k * 0.2, -0.165 + by - 0.012 * brow);
      }
      // grin with one square tooth
      var gw = 0.135 + 0.012 * wink, gd = 0.275 + 0.02 * wink - 0.01 * brow;
      c.fillStyle = BLACK;
      c.beginPath(); c.moveTo(-gw, 0.095); c.quadraticCurveTo(0, 0.15, gw, 0.095 - 0.02 * wink);
      c.bezierCurveTo(0.1, gd, -0.1, gd, -gw, 0.095); c.fill();
      c.fillStyle = WHITE; c.fillRect(-0.075, 0.1, 0.075, 0.068);
      c.restore();
    }
  };

  // ---------------------------------------------------------------- hand
  var FINX = [-0.1425, -0.0475, 0.0475, 0.1425], FINA = [-0.38, -0.125, 0.125, 0.38], FINL = [0.25, 0.3, 0.28, 0.22];
  // Right hand, palm to the viewer, fingers up. m = 0 open hand, m = 1 fist with the thumb at right angles.
  function hand(c, m, spread) {
    var i, L, a;
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.lineWidth = 0.088;
    for (i = 0; i < 4; i++) {
      L = lerp(FINL[i], 0.045, m); a = FINA[i] * spread * (1 - m);
      line(c, FINX[i], 0.03, FINX[i] + Math.sin(a) * L, 0.03 - Math.cos(a) * L);
    }
    rrect(c, -0.19, -0.02, 0.38, 0.33, 0.09); c.fill();
    c.fillRect(-0.115, 0.25, 0.23, 0.17);                                    // wrist
    a = lerp(-1.0 - 0.12 * (spread - 1), -PI / 2, m); L = lerp(0.22, 0.27, m);
    c.lineWidth = lerp(0.1, 0.115, m);
    line(c, -0.13, lerp(0.2, 0.12, m), -0.13 + Math.sin(a) * L, lerp(0.2, 0.12, m) - Math.cos(a) * L);
  }
  F.hand = {
    label: 'high five', loop: 7,
    draw: function (c, w, h, t) {
      var S = Math.min(w, h), tt = secs(t, this.loop);
      // small wave, wind back, rush at the viewer, press flat on the glass, back off, thumbs-up, reset
      var rush = seg(tt, 1.2, 1.6);
      var sc = kf(tt, [0.85, 0.6, 1.2, 0.5, 1.2001, 0.5]);
      if (tt >= 1.2) sc = 0.5 + 0.6 * rush * rush * rush;
      if (tt >= 2.4) sc = lerp(1.1, 0.7, ss(tt, 2.4, 3.1));
      var m = ss(tt, 3.45, 3.95) - ss(tt, 5.95, 6.55);
      if (tt >= 3.45) sc = 0.7 + 0.14 * (tt < 5 ? outBack(seg(tt, 3.45, 4.05), 2.2) : 1 - ss(tt, 5.95, 6.6)) - 0.1 * ss(tt, 5.95, 6.6);
      var press = tt < 1.6 ? 0 : tt < 2.4 ? 1 - 0.45 * ss(tt, 1.72, 1.95) : 0.55 * (1 - ss(tt, 2.4, 2.65));
      var wave = 0.14 * Math.sin(TAU * tt) * ((1 - ss(tt, 0.75, 1.0)) + ss(tt, 6.55, 6.8));
      var nod = 0.05 * Math.sin(PI * seg(tt, 4.5, 5.1));
      c.save(); c.translate(w / 2, h / 2); c.scale(S, S);
      c.fillStyle = WHITE; c.strokeStyle = WHITE;
      c.scale(sc * (1 + 0.11 * press), sc * (1 - 0.13 * press + nod));
      c.translate(lerp(0.06, 0.175, m), lerp(-0.045, 0.14, m));
      c.translate(0, 0.3); c.rotate(wave); c.translate(0, -0.3);
      c.rotate(m * PI / 2);
      hand(c, m, 1 + 0.3 * press);
      c.restore();
    }
  };

  // ---------------------------------------------------------------- roach
  var LEG = [[0.08, -0.1, 0.2, -0.17, 0.27, -0.28], [0.11, 0.03, 0.245, 0.03, 0.315, 0.13], [0.09, 0.15, 0.2, 0.23, 0.25, 0.38]];
  // Roach seen from above, head towards -y. g = gait phase, al / ar = antenna swing (left, right).
  function roach(c, g, amp, al, ar) {
    var i, k, d, a, L;
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.lineWidth = 0.09;
    for (i = 0; i < 3; i++) for (k = -1; k <= 1; k += 2) {
      L = LEG[i]; d = amp * Math.sin(g + ((i + (k > 0 ? 1 : 0)) % 2) * PI);
      c.beginPath(); c.moveTo(k * L[0], L[1]); c.lineTo(k * L[2], L[3] + d * 0.5); c.lineTo(k * L[4], L[5] + d); c.stroke();
    }
    c.lineWidth = 0.062;
    for (k = -1; k <= 1; k += 2) {
      a = k < 0 ? al : ar;
      c.beginPath(); c.moveTo(k * 0.04, -0.22);
      c.quadraticCurveTo(k * (0.07 + 0.05 * a), -0.4, k * (0.2 + 0.13 * a), -0.5 + 0.05 * Math.abs(a));
      c.stroke();
    }
    c.beginPath(); c.ellipse(0, 0.05, 0.135, 0.215, 0, 0, TAU); c.fill();
    disc(c, 0, -0.185, 0.08);
  }
  F.roach = {
    label: 'bug on screen', loop: 7,
    draw: function (c, w, h, t) {
      var S = Math.min(w, h), tt = secs(t, this.loop), K = 0.75;
      var D = h / (2 * S) + 0.4, A = 0.055 + 0.3 * Math.max(0, (w - S) / S - 0.05), kz = 8.5;
      // f = 0 off the bottom edge, f = 1 parked in the middle
      var fin = seg(tt, 0.05, 1.75), f = tt < 3 ? 1 - Math.pow(1 - fin, 1.7) : 1 - Math.pow(seg(tt, 5.0, 6.9), 1.7);
      var env = 1 - ss(f, 0.72, 1), s = D * (1 - f);
      var x = A * Math.sin(kz * s) * env, tang = Math.atan(-A * kz * Math.cos(kz * s) * env);
      var piv = ss(tt, 4.3, 5.0);
      var headg = tang + PI * piv;
      var moving = tt < 1.75 || tt > 5.0 ? 1 : 0;
      var g = s * 26 + piv * 9, amp = 0.055 * (moving ? 1 : Math.sin(PI * seg(tt, 4.3, 5.0)));
      // antennae: left flick, right flick, both together
      var al = Math.sin(PI * seg(tt, 2.1, 2.7)) - 0.8 * Math.sin(PI * seg(tt, 3.5, 4.1));
      var ar = Math.sin(PI * seg(tt, 2.8, 3.4)) - 0.8 * Math.sin(PI * seg(tt, 3.5, 4.1));
      var run = 0.25 * Math.sin(g * 0.5) * moving;
      c.save(); c.translate(w / 2, h / 2); c.scale(S, S);
      c.translate(x - 0.03 * Math.sin(PI * piv), s);
      c.rotate(headg); c.scale(K, K);
      c.fillStyle = WHITE; c.strokeStyle = WHITE;
      roach(c, g, amp, al + run, ar - run);
      c.restore();
    }
  };

  // ---------------------------------------------------------------- dino
  function dinoLeg(c, hx, hy, ax, ay, lift) {
    var kx = (hx + ax) / 2 + 0.075 + 0.03 * lift, ky = (hy + ay) / 2 - 0.01, d = 0.55 * lift;
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.lineWidth = 0.13; line(c, hx, hy, kx, ky);
    c.lineWidth = 0.088; line(c, kx, ky, ax, ay);
    c.lineWidth = 0.078; line(c, ax, ay, ax + 0.105 * Math.cos(d), ay + 0.105 * Math.sin(d));
  }
  F.dino = {
    label: 't-rex roar', loop: 6,
    draw: function (c, w, h, t) {
      var S = Math.min(w, h), tt = secs(t, this.loop), i, q, lift = [0, 0], dip = 0;
      // four stomps, then lean in and roar
      for (i = 0; i < 4; i++) {
        q = (tt - 0.2 - 0.62 * i) / 0.62;
        if (q >= 0 && q < 1) {
          lift[i % 2] = q < 0.55 ? smooth(q / 0.55) : 1 - Math.pow(seg(q, 0.55, 0.68), 2);
          dip = Math.sin(PI * seg(q, 0.68, 1)) * 0.022;
        }
      }
      var L = ss(tt, 2.75, 3.2) - ss(tt, 4.95, 5.45);
      var J = tt < 4.2 ? outBack(seg(tt, 2.95, 3.3), 1.3) : 1 - ss(tt, 4.75, 5.0);
      var sway = Math.sin(TAU * tt / 2), arm = Math.sin(TAU * tt / 1.2) * (1 - L);
      var G = 0.44;
      c.save(); c.translate(w / 2, h / 2); c.scale(S, S);
      c.fillStyle = WHITE; c.strokeStyle = WHITE; c.lineCap = 'round'; c.lineJoin = 'round';
      var Hx = -0.075, Hy = 0.1 + dip + 0.012 * L - 0.012 * (lift[0] + lift[1]);
      var be = 1.0 - 0.27 * L, ga = 1.3 - 0.32 * L;
      var Cx = Hx + 0.2 * Math.cos(be), Cy = Hy - 0.2 * Math.sin(be);
      var Nx = Cx + 0.16 * Math.cos(ga), Ny = Cy - 0.16 * Math.sin(ga);
      // tail: hangs down behind, tip curled up; lifts as a counterweight during the roar
      var t0 = lerp(-2.45, -1.75, L) + 0.1 * sway, t1 = lerp(1.25, 1.25, L) + 0.22 * sway;
      ribbon(c, Hx - 0.02, Hy - 0.01, 0.37, 14,
        function (u) { return t0 + t1 * Math.pow(u, 1.3); },
        function (u) { return 0.21 - 0.16 * u; }, true);
      // legs (far one first, both white: the gap between them stays black)
      dinoLeg(c, Hx - 0.05, Hy + 0.05, -0.215, G - 0.039 - 0.1 * lift[0], lift[0]);
      dinoLeg(c, Hx + 0.07, Hy + 0.05, 0.06, G - 0.039 - 0.1 * lift[1], lift[1]);
      // body, neck
      disc(c, Hx, Hy, 0.145);
      c.lineWidth = 0.27; line(c, Hx, Hy, Cx, Cy);
      c.lineWidth = 0.165; line(c, Cx, Cy, Nx, Ny);
      // tiny arms
      var sx = Cx + 0.105 * Math.sin(be), sy = Cy + 0.105 * Math.cos(be), a1 = lerp(0.15 + 0.4 * arm, -0.45, L), a2 = lerp(1.0 - 0.4 * arm, 1.25, L);
      c.lineWidth = 0.055;
      line(c, sx, sy, sx + 0.13 * Math.cos(a1), sy + 0.13 * Math.sin(a1));
      line(c, sx - 0.02, sy + 0.03, sx - 0.02 + 0.13 * Math.cos(a2), sy + 0.03 + 0.13 * Math.sin(a2));
      // head: skull with upper teeth, hinged lower jaw with lower teeth
      var ha = lerp(0.05 + 0.03 * sway, -0.42, L) - 0.1 * clamp01(J), ja = 0.85 * J;
      c.save(); c.translate(Nx, Ny); c.rotate(ha);
      c.save(); c.translate(-0.03, 0.005); c.rotate(ja);
      c.beginPath(); c.moveTo(-0.06, -0.03); c.lineTo(0.215, -0.02); c.lineTo(0.235, 0.015); c.lineTo(0.2, 0.06); c.lineTo(-0.04, 0.085); c.closePath();
      c.lineWidth = 0.02; c.fill(); c.stroke();
      c.beginPath();
      for (i = 0; i < 3; i++) { c.moveTo(0.055 + i * 0.058, -0.015); c.lineTo(0.084 + i * 0.058, -0.075); c.lineTo(0.113 + i * 0.058, -0.015); }
      c.fill();
      c.restore();
      c.beginPath(); c.moveTo(-0.09, 0.0);
      c.bezierCurveTo(-0.1, -0.1, -0.04, -0.14, 0.04, -0.135);
      c.bezierCurveTo(0.12, -0.13, 0.2, -0.11, 0.245, -0.07);
      c.bezierCurveTo(0.275, -0.04, 0.27, 0.02, 0.24, 0.02);
      c.lineTo(-0.05, 0.03); c.closePath(); c.fill();
      c.beginPath();
      for (i = 0; i < 3; i++) { c.moveTo(0.065 + i * 0.06, 0.015); c.lineTo(0.095 + i * 0.06, 0.078); c.lineTo(0.125 + i * 0.06, 0.015); }
      c.fill();
      c.restore();
      c.restore();
    }
  };

  // ---------------------------------------------------------------- banana
  F.banana = {
    label: 'banana peel', loop: 7,
    draw: function (c, w, h, t) {
      var S = Math.min(w, h), tt = secs(t, this.loop), i;
      var LEN = 0.8, UC = 0.5, UT = 0.92, FW = 0.185, PW = 0.26;
      // three flaps peel down one after another, shimmy, then everything zips back up
      var zip = 1 - ss(tt, 5.7, 6.05);
      var k = [ss(tt, 0.6, 1.15) * zip, ss(tt, 1.3, 1.85) * zip, ss(tt, 2.0, 2.55) * zip];
      var sh = 0.34 * Math.sin((tt - 3.2) * TAU / 0.9) * ss(tt, 3.2, 3.45) * (1 - ss(tt, 4.75, 5.0));
      var idle = 0.03 * Math.sin(TAU * tt / 3.5);
      var pop = 0.05 * Math.sin(PI * seg(tt, 5.95, 6.4));
      var bodyHead = function (u) { return -0.3 + 0.6 * u + idle + sh * Math.cos(PI * u); };
      c.save(); c.translate(w / 2, h / 2); c.scale(S, S);
      c.scale(1 - 0.5 * pop, 1 + pop);
      c.fillStyle = WHITE; c.strokeStyle = WHITE; c.lineJoin = 'round';
      // lower half: the peel still on
      var e = ribbon(c, 0.045, 0.46 / (1 + pop), LEN * UC, 14,
        function (u) { return bodyHead(u * UC); },
        function (u) { return u < 0.22 ? 0.085 + (PW - 0.085) * Math.sin(u / 0.22 * PI / 2) : PW; }, false);
      var cx = e[0], cy = e[1], ch = bodyHead(UC), nx = Math.cos(ch), ny = Math.sin(ch);
      // fruit
      ribbon(c, cx - Math.sin(ch) * 0.03, cy + Math.cos(ch) * 0.03, LEN * (UT - UC) + 0.03, 12,
        function (u) { return bodyHead(UC + u * (UT - UC)); },
        function () { return FW; }, true);
      // flaps: [side offset at the collar, length, world heading when hanging, base width]
      var FL = [[-0.075, 0.44, -2.5, 0.115], [0.075, 0.44, 2.45, 0.115], [0.02, 0.31, 1.3, 0.12]];
      for (i = 0; i < 3; i++) (function (f, kk, lag) {
        var len = f[1], u0 = 1 - kk, lean = -f[0] * 1.9;
        var hang = f[2] + lag;
        ribbon(c, cx + nx * f[0], cy + ny * f[0], len, 16,
          function (u) {
            var up = bodyHead(UC + u * len / LEN) + lean * (i < 2 ? ss(u, 0, 0.8) : 0);
            return lerp(up, hang, ss(u, u0, u0 + 0.28));
          },
          function (u) { return f[3] - (f[3] - 0.05) * Math.pow(u, 1.6); }, true);
      })(FL[i], k[i], -0.5 * sh * (i === 0 ? 1 : 1));
      c.restore();
    }
  };
})(window.MotionOnly.FIGURES);

// Pause games (motion mode): an object made only of moving noise crosses the frame, and a real, visible outline
// marks where to "pause it". A paused frame or a screenshot shows the outline and plain noise: the object is gone.
// Every game loops in exactly 3 seconds. draw() paints the object (white) for the noise; overlay() paints the outline.
(function (F) {
  var PI = Math.PI, TAU = PI * 2;
  function phase(t, loop) { var p = (t / loop) % 1; return p < 0 ? p + 1 : p; }
  function lerp(a, b, k) { return a + (b - a) * k; }

  // a shape is a list of parts in unit coordinates; d swells every part outwards by d (used to build the outline)
  function paint(c, parts, d) {
    c.lineJoin = 'round'; c.lineCap = 'round';
    for (var i = 0; i < parts.length; i++) {
      var q = parts[i], k;
      c.beginPath();
      if (q.t === 'circle') { c.arc(q.x, q.y, q.r + d, 0, TAU); c.fill(); }
      else if (q.t === 'ell') { c.ellipse(q.x, q.y, q.rx + d, q.ry + d, 0, 0, TAU); c.fill(); }
      else if (q.t === 'limb') { c.lineWidth = q.w + 2 * d; c.moveTo(q.x0, q.y0); c.lineTo(q.x1, q.y1); c.stroke(); }
      else {
        if (q.t === 'poly') { c.moveTo(q.pts[0], q.pts[1]); for (k = 2; k < q.pts.length; k += 2) c.lineTo(q.pts[k], q.pts[k + 1]); c.closePath(); }
        else q.fn(c);
        c.fill(); if (d > 0) { c.lineWidth = 2 * d; c.stroke(); }
      }
    }
  }
  function place(c, P, w, h) { var S = Math.min(w, h); c.translate(P.x * w, P.y * h); c.rotate(P.r); c.scale(P.s * S, P.s * S); }

  // the outline: a ring a few pixels outside the union of the parts, white with a dark edge. Built once per size.
  function ring(fig, W, H, plain) {
    var key = W + 'x' + H + (plain ? 'p' : 'r'); if (fig._ring && fig._ring.key === key) return fig._ring.cv;
    var P = fig.pose(fig.hit), S = Math.min(W, H), u = 1 / (P.s * S);          // u = one screen pixel in unit coordinates
    function layer(inner, outer, col) {
      var cv = document.createElement('canvas'); cv.width = W; cv.height = H; var c = cv.getContext('2d');
      c.save(); place(c, P, W, H); c.fillStyle = c.strokeStyle = col; paint(c, fig.parts, outer * u);
      c.globalCompositeOperation = 'destination-out'; c.fillStyle = c.strokeStyle = '#000'; paint(c, fig.parts, inner * u); c.restore();
      return cv;
    }
    var out = document.createElement('canvas'); out.width = W; out.height = H; var o = out.getContext('2d');
    var g = Math.max(5, S * 0.012), lw = Math.max(5, S * 0.011);
    o.drawImage(layer(g - 3, g + lw + 3, '#000000'), 0, 0);
    o.drawImage(layer(g, g + lw, plain ? '#ffffff' : '#ff1a1a'), 0, 0);
    fig._ring = { key: key, cv: out }; return out;
  }
  // three tiles, one frame each: the frame before the catch, the catch itself, the frame after
  var FLASH = { '-1': ['TOO SOON', 'One frame early', '#ffffff'], '0': ['YOU GOT IT!', 'So where did it go?', '#39ff88'], '1': ['ALMOST', 'One frame late', '#ffffff'] };
  // d = whole frames from the catch moment at time t (negative = before), wrapped round the loop
  function offset(t, hit, L) { var n = Math.round(L * 30), d = Math.round(t * 30 - hit * n) % n; if (d > n / 2) d -= n; if (d < -n / 2) d += n; return d; }
  // the flash: a dark pill with the message, in the same style as the reel text
  function flash(c, W, H, fy, d) {
    var T = FLASH[String(d || 0)]; if (!T) return;
    var k = W / 632, bw = 0.86 * W, bh = 176 * k, x = (W - bw) / 2, y = fy * H - bh / 2, F = 'Inter, "Helvetica Neue", Arial, sans-serif';
    c.fillStyle = '#222226'; c.strokeStyle = '#5a5a60'; c.lineWidth = 3 * k; c.beginPath(); c.roundRect(x, y, bw, bh, 20 * k); c.fill(); c.stroke();
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = T[2]; c.font = '800 ' + Math.round(56 * k) + 'px ' + F; c.fillText(T[0], W / 2, y + 50 * k);
    c.fillStyle = '#fff'; c.font = '800 ' + Math.round(29 * k) + 'px ' + F; c.fillText(T[1], W / 2, y + 102 * k); c.fillText('Follow @jas___black', W / 2, y + 141 * k);
  }
  window.MotionOnly.GAME = { flash: flash, phase: phase, offset: offset };
  function game(id, def) {
    def.loop = 3; def.game = true; def.hit = Math.round(def.hit * 90) / 90;   // the catch is one whole frame
    def.draw = function (c, w, h, t) { c.save(); place(c, this.pose(phase(t, 3)), w, h); c.fillStyle = c.strokeStyle = '#fff'; paint(c, this.parts, 0); c.restore(); };
    // plain = the answer sheet: a white outline and no flash. In the video: a red outline, and three one-frame tiles
    // (too soon, you got it, almost) that can only be read by someone who pauses on that frame.
    def.overlay = function (c, W, H, t, plain, nf) {
      c.drawImage(ring(this, W, H, plain), 0, 0);
      if (plain || nf) return; var d = offset(t, this.hit, 3);
      if (d >= -1 && d <= 1) flash(c, W, H, this.flashY || 0.8, d);
    };
    F[id] = def;
  }

  // ------------------------------------------------------------------ 1. flying car: one long jump, outline just past the top
  game('gcar', {
    label: 'pause game: flying car', hit: 0.56, patch: { mode: 'motion', motion: 'shear', angle: 180, speed: 10, levels: 2 },
    parts: [
      { t: 'path', fn: function (c) { c.roundRect(-0.5, -0.06, 1.0, 0.2, 0.07); } },
      { t: 'poly', pts: [-0.3, -0.05, -0.19, -0.23, 0.12, -0.23, 0.28, -0.05] },
      { t: 'circle', x: -0.28, y: 0.15, r: 0.105 }, { t: 'circle', x: 0.28, y: 0.15, r: 0.105 }
    ],
    pose: function (p) {
      var sl = -0.36 * PI * Math.cos(PI * p) / 1.7;
      return { x: lerp(-0.35, 1.35, p), y: 0.66 - 0.36 * Math.sin(PI * p), r: Math.atan(sl) * 0.9, s: 0.5 };
    }
  });

  // ------------------------------------------------------------------ 2. falling anvil: speeds up on the way down
  game('ganvil', {
    label: 'pause game: falling anvil', hit: 0.7, flashY: 0.2, patch: { mode: 'motion', motion: 'shear', angle: 90, speed: 10, levels: 2 },
    parts: [{ t: 'poly', pts: [-0.56, -0.15, -0.2, -0.22, 0.45, -0.22, 0.45, -0.06, 0.17, -0.01, 0.13, 0.1, 0.31, 0.16, 0.31, 0.27, -0.31, 0.27, -0.31, 0.16, -0.13, 0.1, -0.17, -0.01, -0.3, -0.04] }],
    pose: function (p) { return { x: 0.5 + 0.015 * Math.sin(TAU * p * 2), y: -0.22 + 1.5 * Math.pow(p, 1.5), r: 0.07 * Math.sin(TAU * p * 1.5), s: 0.46 }; }
  });

  // ------------------------------------------------------------------ 3. rocket: corner to corner, with a wobble
  game('grocket', {
    label: 'pause game: rocket', hit: 0.5, flashY: 0.85, patch: { mode: 'motion', motion: 'shear', angle: 230, speed: 10, levels: 2 },
    parts: [
      { t: 'path', fn: function (c) { c.moveTo(0, -0.52); c.quadraticCurveTo(0.24, -0.26, 0.17, 0.22); c.lineTo(-0.17, 0.22); c.quadraticCurveTo(-0.24, -0.26, 0, -0.52); c.closePath(); } },
      { t: 'poly', pts: [-0.15, -0.02, -0.4, 0.34, -0.15, 0.24] }, { t: 'poly', pts: [0.15, -0.02, 0.4, 0.34, 0.15, 0.24] },
      { t: 'poly', pts: [-0.1, 0.2, 0.1, 0.2, 0.13, 0.32, -0.13, 0.32] }
    ],
    pose: function (p) {
      var wob = 0.045 * Math.sin(TAU * p * 2);
      return { x: lerp(-0.12, 1.12, p) + wob, y: lerp(1.12, -0.12, p) + wob, r: 0.69 + 0.12 * Math.cos(TAU * p * 2), s: 0.44 };
    }
  });

  // ------------------------------------------------------------------ 4. bouncing ball: three hops, outline at the top of the second
  game('gball', {
    label: 'pause game: bouncing ball', hit: 0.5, patch: { mode: 'motion', motion: 'shear', angle: 180, speed: 9, levels: 2 },
    parts: [{ t: 'circle', x: 0, y: 0, r: 0.5 }],
    pose: function (p) {
      var i = Math.min(2, Math.floor(p * 3)), q = p * 3 - i, hop = [0.6, 0.5, 0.38][i];
      return { x: lerp(-0.2, 1.2, p), y: 0.84 - hop * 4 * q * (1 - q), r: 0, s: 0.3 };
    }
  });

  // ------------------------------------------------------------------ 5. tumbling cat: one full turn on the way down, upright in the outline
  game('gcat', {
    label: 'pause game: falling cat', hit: 0.5, flashY: 0.85, patch: { mode: 'motion', motion: 'shear', angle: 90, speed: 10, levels: 2 },
    parts: [
      { t: 'ell', x: -0.04, y: 0, rx: 0.3, ry: 0.19 },
      { t: 'circle', x: 0.3, y: -0.14, r: 0.17 },
      { t: 'poly', pts: [0.17, -0.22, 0.2, -0.45, 0.33, -0.28] }, { t: 'poly', pts: [0.31, -0.28, 0.45, -0.44, 0.46, -0.2] },
      { t: 'limb', x0: -0.24, y0: 0.08, x1: -0.38, y1: 0.4, w: 0.1 }, { t: 'limb', x0: -0.1, y0: 0.12, x1: -0.12, y1: 0.44, w: 0.1 },
      { t: 'limb', x0: 0.08, y0: 0.12, x1: 0.1, y1: 0.44, w: 0.1 }, { t: 'limb', x0: 0.2, y0: 0.06, x1: 0.36, y1: 0.38, w: 0.1 },
      { t: 'limb', x0: -0.3, y0: -0.06, x1: -0.5, y1: -0.32, w: 0.08 }
    ],
    pose: function (p) { return { x: 0.5 + 0.05 * Math.sin(TAU * p), y: lerp(-0.25, 1.25, p), r: TAU * (p - 0.5), s: 0.52 }; }
  });

  // ------------------------------------------------------------------ 6. flying saucer: comes straight at you, outline at one size only
  game('gsaucer', {
    label: 'pause game: saucer', hit: 0.62, patch: { mode: 'motion', motion: 'shear', angle: 90, speed: 8, levels: 2 },
    parts: [{ t: 'ell', x: 0, y: 0.03, rx: 0.5, ry: 0.15 }, { t: 'circle', x: 0, y: -0.07, r: 0.2 }],
    pose: function (p) {
      var k = 1 - p;
      return { x: 0.5 + 0.2 * Math.sin(TAU * p * 1.5) * k, y: 0.46 + 0.1 * Math.sin(TAU * p * 2 + 1) * k, r: 0.18 * Math.sin(TAU * p * 1.5) * k, s: 0.1 * Math.exp(Math.log(16) * p) };
    }
  });
})(window.MotionOnly.FIGURES);

// Simple set: one big bold shape each, no small parts, nothing appears or disappears. Every shape only bobs, tilts and
// breathes a little, on an exact 3 second loop, so the eye has time to lock on. White = near, black = holes.
(function (F) {
  var PI = Math.PI, TAU = PI * 2;
  function disc(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function ell(c, x, y, rx, ry, rot) { c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, TAU); c.fill(); }
  function poly(c, pts) { c.beginPath(); c.moveTo(pts[0], pts[1]); for (var i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); c.fill(); }
  function line(c, x0, y0, x1, y1, w) { c.lineCap = 'round'; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }
  // shape(c, a): unit coordinates, about -0.5..0.5, a = loop angle 0..TAU. size = share of the short side.
  function simple(id, label, size, shape, opt) {
    opt = opt || {}; (window.MotionOnly.SHAPES = window.MotionOnly.SHAPES || {})[id] = shape;
    F[id] = { label: 'simple: ' + label, loop: 3, simple: true, draw: function (c, w, h, t) {
      var a = ((t / 3) % 1) * TAU, S = Math.min(w, h);
      c.save(); c.translate(w / 2, h / 2 + 0.03 * S * Math.sin(a) + (opt.dy || 0) * S);
      c.rotate((opt.tilt === undefined ? 0.07 : opt.tilt) * Math.sin(a + 1.2));
      var k = size * S * (1 + (opt.pulse === undefined ? 0.03 : opt.pulse) * Math.sin(a * (opt.beats || 1)));
      c.scale(k, k); c.fillStyle = c.strokeStyle = '#fff'; c.lineJoin = 'round';
      shape(c, a); c.restore();
    } };
  }
  var K = '#000', Wt = '#fff';

  simple('s_heart', 'heart', 0.74, function (c) {
    c.beginPath(); c.moveTo(0, 0.46); c.bezierCurveTo(-0.62, 0.05, -0.56, -0.5, -0.24, -0.44); c.bezierCurveTo(-0.1, -0.42, 0, -0.3, 0, -0.2);
    c.bezierCurveTo(0, -0.3, 0.1, -0.42, 0.24, -0.44); c.bezierCurveTo(0.56, -0.5, 0.62, 0.05, 0, 0.46); c.closePath(); c.fill();
  }, { pulse: 0.07, beats: 2, tilt: 0.03 });

  simple('s_star', 'star', 0.8, function (c) {
    var p = [], i; for (i = 0; i < 10; i++) { var r = i % 2 ? 0.24 : 0.5, th = -PI / 2 + i * PI / 5; p.push(r * Math.cos(th), r * Math.sin(th)); }
    poly(c, p); c.lineWidth = 0.06; c.stroke();
  }, { tilt: 0.16 });

  simple('s_smiley', 'smiley', 0.78, function (c) {
    disc(c, 0, 0, 0.5); c.fillStyle = c.strokeStyle = K;
    disc(c, -0.18, -0.13, 0.085); disc(c, 0.18, -0.13, 0.085);
    c.lineCap = 'round'; c.lineWidth = 0.1; c.beginPath(); c.arc(0, 0.02, 0.27, 0.2 * PI, 0.8 * PI); c.stroke();
  });

  simple('s_cat', 'cat face', 0.76, function (c) {
    poly(c, [-0.46, -0.1, -0.42, -0.56, -0.1, -0.36]); poly(c, [0.46, -0.1, 0.42, -0.56, 0.1, -0.36]);
    ell(c, 0, 0.06, 0.5, 0.42); c.fillStyle = K;
    ell(c, -0.2, 0.0, 0.075, 0.11); ell(c, 0.2, 0.0, 0.075, 0.11); poly(c, [-0.07, 0.17, 0.07, 0.17, 0, 0.26]);
  });

  simple('s_mushroom', 'mushroom', 0.78, function (c) {
    c.beginPath(); c.moveTo(-0.5, 0.02); c.bezierCurveTo(-0.5, -0.66, 0.5, -0.66, 0.5, 0.02); c.quadraticCurveTo(0, 0.14, -0.5, 0.02); c.fill();
    c.beginPath(); c.roundRect(-0.17, 0.0, 0.34, 0.48, 0.12); c.fill();
    c.fillStyle = K; disc(c, -0.2, -0.22, 0.09); disc(c, 0.16, -0.3, 0.075); disc(c, 0.26, -0.1, 0.06);
  });

  simple('s_bolt', 'lightning bolt', 0.84, function (c) {
    poly(c, [0.14, -0.5, -0.36, 0.09, -0.05, 0.09, -0.18, 0.5, 0.36, -0.13, 0.05, -0.13, 0.28, -0.5]); c.lineWidth = 0.08; c.stroke();
  }, { tilt: 0.1 });

  simple('s_crown', 'crown', 0.8, function (c) {
    poly(c, [-0.5, 0.3, -0.5, -0.28, -0.25, 0.0, 0, -0.4, 0.25, 0.0, 0.5, -0.28, 0.5, 0.3]); c.lineWidth = 0.06; c.stroke();
    disc(c, -0.5, -0.3, 0.07); disc(c, 0, -0.42, 0.07); disc(c, 0.5, -0.3, 0.07);
  }, { dy: 0.02 });

  simple('s_alien', 'alien', 0.78, function (c) {
    c.beginPath(); c.moveTo(0, 0.5); c.bezierCurveTo(-0.3, 0.42, -0.5, 0.0, -0.44, -0.2); c.bezierCurveTo(-0.38, -0.6, 0.38, -0.6, 0.44, -0.2); c.bezierCurveTo(0.5, 0.0, 0.3, 0.42, 0, 0.5); c.fill();
    c.fillStyle = K; ell(c, -0.19, -0.02, 0.15, 0.085, 0.5); ell(c, 0.19, -0.02, 0.15, 0.085, -0.5);
  });

  simple('s_duck', 'rubber duck', 0.8, function (c) {
    ell(c, -0.04, 0.2, 0.46, 0.27); disc(c, 0.2, -0.2, 0.23);
    poly(c, [0.36, -0.24, 0.6, -0.16, 0.36, -0.08]); poly(c, [-0.42, 0.1, -0.56, -0.12, -0.26, 0.02]);
    c.fillStyle = K; disc(c, 0.24, -0.25, 0.055);
  }, { tilt: 0.1 });

  simple('s_fish', 'fish', 0.86, function (c, a) {
    ell(c, 0.08, 0, 0.4, 0.26); var wag = 0.1 * Math.sin(a * 2);
    poly(c, [-0.24, 0, -0.52, -0.26 + wag, -0.52, 0.26 + wag]); poly(c, [0.0, -0.22, 0.14, -0.42, 0.24, -0.2]);
    c.fillStyle = K; disc(c, 0.28, -0.05, 0.06);
  }, { tilt: 0.05 });

  simple('s_butterfly', 'butterfly', 0.84, function (c, a) {
    var f = 0.8 + 0.2 * Math.cos(a * 2), s;
    for (s = -1; s <= 1; s += 2) { c.save(); c.scale(s * f, 1); ell(c, 0.26, -0.16, 0.26, 0.3, 0.5); ell(c, 0.2, 0.24, 0.19, 0.2, -0.4); c.restore(); }
    ell(c, 0, 0.02, 0.07, 0.36);
  }, { tilt: 0.04, pulse: 0 });

  simple('s_flower', 'flower', 0.8, function (c) {
    for (var i = 0; i < 6; i++) disc(c, 0.3 * Math.cos(i * PI / 3), 0.3 * Math.sin(i * PI / 3), 0.21);
    disc(c, 0, 0, 0.3); c.fillStyle = K; disc(c, 0, 0, 0.13);
  }, { tilt: 0.3 });

  simple('s_moon', 'moon', 0.8, function (c) {
    c.beginPath(); c.arc(0, 0, 0.5, 0.32 * PI, 1.68 * PI); c.arc(0.3, 0, 0.42, 1.4 * PI, 0.6 * PI, true); c.closePath(); c.fill();
  }, { tilt: 0.12 });

  simple('s_key', 'key', 0.86, function (c) {
    disc(c, -0.28, 0, 0.24); c.fillRect(-0.1, -0.075, 0.62, 0.15); c.fillRect(0.3, 0, 0.1, 0.24); c.fillRect(0.44, 0, 0.08, 0.18);
    c.fillStyle = K; disc(c, -0.3, 0, 0.1);
  }, { tilt: 0.14 });

  simple('s_umbrella', 'umbrella', 0.8, function (c) {
    c.beginPath(); c.arc(0, -0.04, 0.5, PI, 0); c.closePath(); c.fill();
    c.lineCap = 'round'; c.lineWidth = 0.09; c.beginPath(); c.moveTo(0, -0.06); c.lineTo(0, 0.34); c.arc(-0.1, 0.34, 0.1, 0, PI); c.stroke();
    disc(c, 0, -0.55, 0.05);
  }, { tilt: 0.1 });

  simple('s_pac', 'chomper', 0.78, function (c, a) {
    var m = 0.1 + 0.42 * (0.5 + 0.5 * Math.sin(a * 3));
    c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 0.5, m, TAU - m); c.closePath(); c.fill();
    c.fillStyle = K; disc(c, 0.06, -0.26, 0.065);
  }, { tilt: 0, pulse: 0 });

  simple('s_house', 'house', 0.78, function (c) {
    poly(c, [-0.54, -0.06, 0, -0.5, 0.54, -0.06]); c.fillRect(-0.4, -0.08, 0.8, 0.56); c.fillRect(0.2, -0.44, 0.13, 0.26);
    c.fillStyle = K; c.beginPath(); c.roundRect(-0.11, 0.14, 0.22, 0.36, [0.1, 0.1, 0, 0]); c.fill();
  }, { tilt: 0.04 });

  simple('s_cloud', 'cloud', 0.86, function (c) {
    disc(c, -0.26, 0.06, 0.2); disc(c, 0.0, -0.1, 0.27); disc(c, 0.27, 0.04, 0.21); c.beginPath(); c.roundRect(-0.44, 0.02, 0.9, 0.24, 0.12); c.fill();
  }, { tilt: 0.03 });

  simple('s_apple', 'apple', 0.76, function (c) {
    ell(c, -0.14, 0.08, 0.3, 0.38); ell(c, 0.14, 0.08, 0.3, 0.38); ell(c, 0.14, -0.4, 0.15, 0.07, -0.6);
    line(c, 0, -0.26, 0.02, -0.44, 0.06);
  });

  simple('s_bone', 'bone', 0.88, function (c) {
    line(c, -0.3, 0, 0.3, 0, 0.16); disc(c, -0.36, -0.1, 0.13); disc(c, -0.36, 0.1, 0.13); disc(c, 0.36, -0.1, 0.13); disc(c, 0.36, 0.1, 0.13);
  }, { tilt: 0.5 });
})(window.MotionOnly.FIGURES);

// Topical set: seasonal, debate and cheeky shapes. Same rules as the simple set: one big bold shape, every part thick,
// nothing appears or disappears, a slow bob on an exact 3 second loop. White = near, grey = half way, black = holes.
(function (F) {
  var PI = Math.PI, TAU = PI * 2, K = '#000', Wt = '#fff';
  function disc(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function ell(c, x, y, rx, ry, rot) { c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, TAU); c.fill(); }
  function poly(c, pts) { c.beginPath(); c.moveTo(pts[0], pts[1]); for (var i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); c.fill(); }
  function line(c, x0, y0, x1, y1, w) { c.lineCap = 'round'; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }
  function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
  function ink(c, col) { c.fillStyle = c.strokeStyle = col; }
  function topical(id, label, size, shape, opt) {
    opt = opt || {}; (window.MotionOnly.SHAPES = window.MotionOnly.SHAPES || {})[id] = shape;
    F[id] = { label: 'topical: ' + label, loop: 3, simple: true, draw: function (c, w, h, t) {
      var a = ((t / 3) % 1) * TAU, S = Math.min(w, h);
      c.save(); c.translate(w / 2, h / 2 + 0.03 * S * Math.sin(a) + (opt.dy || 0) * S);
      c.rotate((opt.tilt === undefined ? 0.07 : opt.tilt) * Math.sin(a + 1.2));
      var k = size * S * (1 + (opt.pulse === undefined ? 0.03 : opt.pulse) * Math.sin(a * (opt.beats || 1)));
      c.scale(k, k); ink(c, Wt); c.lineJoin = 'round'; c.lineCap = 'round';
      shape(c, a); c.restore();
    } };
  }

  topical('n_tree', 'christmas tree', 0.86, function (c) {
    c.lineWidth = 0.05;
    [[0, -0.36, 0.2, -0.12, -0.2, -0.12], [0, -0.22, 0.29, 0.1, -0.29, 0.1], [0, -0.04, 0.38, 0.33, -0.38, 0.33]].forEach(function (p) { poly(c, p); c.stroke(); });
    c.fillRect(-0.08, 0.33, 0.16, 0.15);
    var p = [], i; for (i = 0; i < 10; i++) { var r = i % 2 ? 0.055 : 0.125, th = -PI / 2 + i * PI / 5; p.push(r * Math.cos(th), -0.4 + r * Math.sin(th)); }
    poly(c, p); c.lineWidth = 0.03; c.stroke();
    ink(c, K); disc(c, -0.1, 0.0, 0.05); disc(c, 0.12, 0.2, 0.055); disc(c, -0.16, 0.22, 0.05); disc(c, 0.06, -0.02, 0.045);
  }, { tilt: 0.05 });

  topical('n_santa', 'santa', 0.86, function (c) {
    // hat with a brim and a pompom, a face set back (grey), moustache and a scalloped beard in front
    c.beginPath(); c.moveTo(-0.3, -0.14); c.quadraticCurveTo(-0.22, -0.52, 0.08, -0.48); c.quadraticCurveTo(0.38, -0.44, 0.43, -0.12); c.lineTo(0.3, -0.12); c.quadraticCurveTo(0.27, -0.28, 0.2, -0.14); c.closePath(); c.fill();
    disc(c, 0.38, -0.07, 0.105);
    ink(c, '#4c4c4c'); ell(c, 0, 0.02, 0.25, 0.22);
    ink(c, Wt); rr(c, -0.36, -0.22, 0.72, 0.14, 0.07);
    disc(c, -0.23, 0.19, 0.13); disc(c, 0.23, 0.19, 0.13); disc(c, -0.14, 0.34, 0.15); disc(c, 0.14, 0.34, 0.15); disc(c, 0, 0.4, 0.14); c.fillRect(-0.2, 0.18, 0.4, 0.2);
    ell(c, -0.1, 0.15, 0.13, 0.07, -0.25); ell(c, 0.1, 0.15, 0.13, 0.07, 0.25); disc(c, 0, 0.09, 0.06);
    ink(c, K); disc(c, -0.11, -0.005, 0.05); disc(c, 0.11, -0.005, 0.05);
  }, { tilt: 0.06 });

  topical('n_snowman', 'snowman', 0.9, function (c) {
    disc(c, 0, 0.26, 0.24); disc(c, 0, -0.04, 0.18); disc(c, 0, -0.27, 0.13);
    c.fillRect(-0.1, -0.5, 0.2, 0.14); rr(c, -0.17, -0.39, 0.34, 0.055, 0.02);
    line(c, -0.14, -0.06, -0.38, -0.2, 0.06); line(c, 0.14, -0.06, 0.38, -0.2, 0.06);
    poly(c, [0.02, -0.29, 0.02, -0.22, 0.24, -0.25]);
    ink(c, K); disc(c, -0.05, -0.3, 0.028); disc(c, 0.03, -0.3, 0.028);
    disc(c, 0, -0.08, 0.035); disc(c, 0, 0.04, 0.035); disc(c, 0, 0.2, 0.04);
  }, { tilt: 0.06 });

  topical('n_reindeer', 'reindeer', 0.88, function (c) {
    // chunky antlers and a long face set back (grey), one big nose right up front (white)
    ink(c, '#9c9c9c');
    [-1, 1].forEach(function (s) {
      line(c, s * 0.13, -0.16, s * 0.25, -0.44, 0.08); line(c, s * 0.2, -0.3, s * 0.4, -0.34, 0.075);
      ell(c, s * 0.28, -0.08, 0.13, 0.065, s * -0.5);
    });
    ell(c, 0, 0.0, 0.2, 0.24); ell(c, 0, 0.22, 0.17, 0.19);
    ink(c, Wt); disc(c, 0, 0.3, 0.115);
    ink(c, K); disc(c, -0.09, -0.02, 0.045); disc(c, 0.09, -0.02, 0.045);
  }, { tilt: 0.06 });

  topical('n_num74', 'number 74', 0.78, function (c) {
    var w = 0.115;
    line(c, -0.4, -0.3, -0.1, -0.3, w); line(c, -0.1, -0.3, -0.29, 0.32, w);
    line(c, 0.28, -0.32, 0.04, 0.12, w); line(c, 0.04, 0.12, 0.42, 0.12, w); line(c, 0.28, -0.32, 0.28, 0.34, w);
  }, { tilt: 0.04 });

  topical('n_robot', 'robot head', 0.86, function (c) {
    rr(c, -0.33, -0.24, 0.66, 0.56, 0.1); line(c, 0, -0.24, 0, -0.37, 0.07); disc(c, 0, -0.42, 0.075);
    rr(c, -0.43, -0.06, 0.12, 0.22, 0.03); rr(c, 0.31, -0.06, 0.12, 0.22, 0.03);
    ink(c, K); disc(c, -0.15, -0.04, 0.085); disc(c, 0.15, -0.04, 0.085); rr(c, -0.19, 0.13, 0.38, 0.09, 0.03);
  }, { tilt: 0.06 });

  topical('n_duckrabbit', 'duck or rabbit', 0.92, function (c) {
    ell(c, -0.2, -0.14, 0.31, 0.085, 0.2); ell(c, -0.21, 0.05, 0.31, 0.085, -0.1);
    disc(c, 0.17, -0.02, 0.24); ell(c, 0.25, 0.27, 0.17, 0.27, -0.2);
    ink(c, K); disc(c, 0.1, -0.08, 0.05);
  }, { tilt: 0.04 });

  topical('n_vase', 'vase or two faces', 0.94, function (c) {
    // right edge of the vase = profile of a face looking left; mirrored for the other side
    var pr = [0.33, -0.47, 0.25, -0.38, 0.21, -0.26, 0.2, -0.17, 0.065, -0.06, 0.13, 0.0, 0.085, 0.045, 0.12, 0.08, 0.09, 0.12, 0.15, 0.17, 0.105, 0.25, 0.22, 0.33, 0.33, 0.47];
    c.beginPath(); c.moveTo(-pr[0], pr[1]); c.lineTo(pr[0], pr[1]);
    var i; for (i = 2; i < pr.length - 2; i += 2) c.quadraticCurveTo(pr[i], pr[i + 1], (pr[i] + pr[i + 2]) / 2, (pr[i + 1] + pr[i + 3]) / 2);
    c.lineTo(pr[pr.length - 2], pr[pr.length - 1]); c.lineTo(-pr[pr.length - 2], pr[pr.length - 1]);
    for (i = pr.length - 4; i >= 2; i -= 2) c.quadraticCurveTo(-pr[i], pr[i + 1], -(pr[i] + pr[i - 2]) / 2, (pr[i + 1] + pr[i - 1]) / 2);
    c.closePath(); c.fill();
  }, { tilt: 0.03, pulse: 0.02 });

  topical('n_gap', 'ring with a gap', 0.84, function (c) {
    c.lineCap = 'butt'; c.lineWidth = 0.2; c.beginPath(); c.arc(0, 0, 0.34, 0.27, TAU - 0.27); c.stroke();
  }, { tilt: 0.05 });

  topical('n_fingers', 'three fingers and a thumb', 0.9, function (c) {
    rr(c, -0.2, -0.04, 0.4, 0.4, 0.1); c.fillRect(-0.13, 0.3, 0.26, 0.2);
    line(c, -0.11, 0.0, -0.21, -0.36, 0.105); line(c, 0.0, 0.0, 0.0, -0.43, 0.105); line(c, 0.11, 0.0, 0.21, -0.36, 0.105);
    line(c, -0.17, 0.14, -0.39, -0.02, 0.105);
  }, { tilt: 0.06 });

  topical('n_glass', 'glass half full', 0.9, function (c) {
    poly(c, [-0.3, -0.42, 0.3, -0.42, 0.22, 0.42, -0.22, 0.42]); c.lineWidth = 0.04; c.stroke();
    ink(c, K); poly(c, [-0.215, -0.5, 0.215, -0.5, 0.175, 0.0, -0.175, 0.0]);
  }, { tilt: 0.05 });

  topical('n_pizza', 'pizza slice', 0.9, function (c) {
    poly(c, [-0.37, -0.3, 0.37, -0.3, 0, 0.47]); c.lineWidth = 0.05; c.stroke(); line(c, -0.37, -0.33, 0.37, -0.33, 0.14);
    ink(c, K); disc(c, -0.13, -0.11, 0.068); disc(c, 0.14, -0.09, 0.068); disc(c, 0.0, 0.12, 0.068);
  }, { tilt: 0.07 });

  topical('n_bird', 'middle finger', 0.9, function (c) {
    rr(c, -0.24, 0.0, 0.48, 0.36, 0.1); c.fillRect(-0.16, 0.3, 0.32, 0.2);
    disc(c, -0.165, 0.02, 0.078); disc(c, 0.12, 0.02, 0.078); disc(c, 0.225, 0.06, 0.07);
    line(c, -0.02, 0.06, -0.02, -0.42, 0.135); ell(c, -0.27, 0.17, 0.07, 0.13, 0.15);
  }, { tilt: 0.06 });

  topical('n_peach', 'peach', 0.84, function (c) {
    ell(c, -0.14, 0.08, 0.3, 0.36); ell(c, 0.14, 0.08, 0.3, 0.36); ell(c, 0.17, -0.37, 0.17, 0.075, -0.55);
    ink(c, K); c.lineWidth = 0.05; c.beginPath(); c.moveTo(0.02, -0.3); c.quadraticCurveTo(-0.1, 0.05, 0.0, 0.46); c.stroke();
    poly(c, [-0.07, 0.5, 0.07, 0.5, 0, 0.36]);
  }, { tilt: 0.05, pulse: 0.05, beats: 2 });

  topical('n_poop', 'poop', 0.9, function (c) {
    ell(c, 0, 0.28, 0.4, 0.17); ell(c, 0, 0.07, 0.3, 0.16); ell(c, 0, -0.13, 0.2, 0.14); ell(c, 0.03, -0.3, 0.095, 0.11, 0.3); ell(c, 0.09, -0.4, 0.05, 0.06);
    ink(c, K); disc(c, -0.11, 0.03, 0.058); disc(c, 0.11, 0.03, 0.058);
    c.beginPath(); c.arc(0, 0.2, 0.13, 0, PI); c.closePath(); c.fill();
  }, { tilt: 0.06 });

  topical('n_bigfoot', 'bigfoot walking', 0.98, function (c, a) {
    var s = Math.sin(a), sw = 0.07 * s;   // arms and legs swing a little, always on screen
    ell(c, 0.0, -0.1, 0.15, 0.25, 0.12); disc(c, -0.04, -0.37, 0.1); ell(c, -0.02, -0.26, 0.15, 0.09);
    line(c, -0.07, -0.2, -0.23 + sw, 0.1, 0.105); line(c, 0.09, -0.2, 0.2 - sw, 0.1, 0.105);
    line(c, -0.03, 0.1, -0.15 - sw, 0.38, 0.125); line(c, 0.04, 0.1, 0.15 + sw, 0.38, 0.125);
    line(c, -0.15 - sw, 0.42, -0.27 - sw, 0.44, 0.085); line(c, 0.15 + sw, 0.42, 0.04 + sw, 0.44, 0.085);
  }, { tilt: 0.03, pulse: 0.0 });

  topical('n_banana', 'banana taped to a wall', 0.92, function (c) {
    c.save(); c.rotate(-0.5); ink(c, '#b4b4b4');
    c.beginPath(); c.arc(0, -0.5, 0.56, 0.2 * PI, 0.8 * PI); c.arc(0, -0.82, 0.72, 0.71 * PI, 0.29 * PI, true); c.closePath(); c.fill(); c.lineWidth = 0.04; c.stroke();
    line(c, 0.45, -0.17, 0.5, -0.27, 0.06);
    c.restore(); c.save(); c.rotate(0.62); ink(c, Wt); c.fillRect(-0.34, -0.03, 0.68, 0.15); c.restore();
  }, { tilt: 0.04 });

  topical('n_battery', 'battery almost empty', 0.82, function (c) {
    rr(c, -0.45, -0.24, 0.82, 0.48, 0.08); rr(c, 0.35, -0.1, 0.11, 0.2, 0.03);
    ink(c, K); rr(c, -0.355, -0.145, 0.63, 0.29, 0.03);
    ink(c, Wt); c.fillRect(-0.37, -0.15, 0.22, 0.3);
  }, { tilt: 0.05 });

  topical('n_broken', 'broken heart', 0.82, function (c) {
    c.beginPath(); c.moveTo(0, 0.46); c.bezierCurveTo(-0.62, 0.05, -0.56, -0.5, -0.24, -0.44); c.bezierCurveTo(-0.1, -0.42, 0, -0.3, 0, -0.2);
    c.bezierCurveTo(0, -0.3, 0.1, -0.42, 0.24, -0.44); c.bezierCurveTo(0.56, -0.5, 0.62, 0.05, 0, 0.46); c.closePath(); c.fill();
    ink(c, K); var z = [-0.04, -0.34, 0.07, -0.12, -0.09, 0.03, 0.05, 0.2, -0.03, 0.5], p = [], i;
    for (i = 0; i < z.length; i += 2) p.push(z[i] - 0.04, z[i + 1]);
    for (i = z.length - 2; i >= 0; i -= 2) p.push(z[i] + 0.04, z[i + 1]);
    poly(c, p);
  }, { tilt: 0.04, pulse: 0.05, beats: 2 });

  topical('n_roll', 'toilet roll', 0.94, function (c) {
    // a roll seen from the front left, with one sheet hanging down the front
    rr(c, -0.24, -0.36, 0.56, 0.4, 0.06); ell(c, -0.24, -0.16, 0.11, 0.2); ell(c, 0.32, -0.16, 0.09, 0.2);
    c.fillRect(-0.04, -0.02, 0.36, 0.42);
    poly(c, [-0.04, 0.4, 0.02, 0.47, 0.08, 0.4, 0.14, 0.47, 0.2, 0.4, 0.26, 0.47, 0.32, 0.4]);
    ink(c, K); ell(c, -0.25, -0.16, 0.045, 0.085);
  }, { tilt: 0.05 });

  topical('n_doodle', 'desk doodle', 0.9, function (c) {
    line(c, 0, 0.14, 0, -0.3, 0.2); ell(c, 0, -0.31, 0.125, 0.13); disc(c, -0.14, 0.24, 0.155); disc(c, 0.14, 0.24, 0.155);
  }, { tilt: 0.08 });

  topical('n_almond', 'almond in an almond', 0.92, function (c) {
    function almond(top, bot, bulge) { c.beginPath(); c.moveTo(0, top); c.quadraticCurveTo(bulge, (top + bot) / 2, 0, bot); c.quadraticCurveTo(-bulge, (top + bot) / 2, 0, top); c.closePath(); c.fill(); }
    ink(c, '#8c8c8c'); almond(-0.48, 0.48, 0.6);
    ink(c, Wt); almond(-0.36, 0.4, 0.34); disc(c, 0, -0.33, 0.06);
    ink(c, K); almond(-0.2, 0.32, 0.085);
  }, { tilt: 0.04, pulse: 0.03 });
})(window.MotionOnly.FIGURES);

// Rebus series: two (or three) simple hidden pictures, one after the other, that say a word when read aloud.
// eye + sickle = icicle. Each picture gets an equal share of an exact 6 second loop. New simple icons first, then the pairs.
(function (F) {
  var PI = Math.PI, TAU = PI * 2, K = '#000', Wt = '#fff';
  function disc(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function ell(c, x, y, rx, ry, rot) { c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, TAU); c.fill(); }
  function poly(c, pts) { c.beginPath(); c.moveTo(pts[0], pts[1]); for (var i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); c.fill(); }
  function line(c, x0, y0, x1, y1, w) { c.lineCap = 'round'; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }
  function glyph(c, ch, size) { c.save(); c.scale(size / 100, size / 100); c.font = '900 100px Archivo, "Arial Black", Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(ch, 0, 6); c.restore(); }
  function simple(id, label, size, shape, opt) {
    opt = opt || {}; (window.MotionOnly.SHAPES = window.MotionOnly.SHAPES || {})[id] = shape;
    F[id] = { label: 'simple: ' + label, loop: 3, simple: true, draw: function (c, w, h, t) {
      var a = ((t / 3) % 1) * TAU, S = Math.min(w, h);
      c.save(); c.translate(w / 2, h / 2 + 0.03 * S * Math.sin(a) + (opt.dy || 0) * S);
      c.rotate((opt.tilt === undefined ? 0.07 : opt.tilt) * Math.sin(a + 1.2));
      var k = size * S * (1 + (opt.pulse === undefined ? 0.03 : opt.pulse) * Math.sin(a));
      c.scale(k, k); c.fillStyle = c.strokeStyle = Wt; c.lineJoin = 'round';
      shape(c, a); c.restore();
    } };
  }
  function cloud(c) { disc(c, -0.26, 0.06, 0.2); disc(c, 0.0, -0.1, 0.27); disc(c, 0.27, 0.04, 0.21); c.beginPath(); c.roundRect(-0.44, 0.02, 0.9, 0.24, 0.12); c.fill(); }
  function flame(c, a) {
    var s = 0.05 * Math.sin(a * 3);
    c.beginPath(); c.moveTo(s, -0.5); c.bezierCurveTo(0.1, -0.2, 0.42, -0.05, 0.36, 0.22); c.bezierCurveTo(0.3, 0.52, -0.3, 0.52, -0.36, 0.22);
    c.bezierCurveTo(-0.4, 0.02, -0.2, -0.1, -0.16, -0.26); c.bezierCurveTo(-0.08, -0.18, -0.04, -0.3, s, -0.5); c.fill();
    c.fillStyle = K; ell(c, 0, 0.24, 0.12, 0.16);
  }
  function mug(c) {
    c.lineWidth = 0.08; c.beginPath(); c.arc(0.3, 0.1, 0.13, -0.5 * PI, 0.5 * PI); c.stroke();
    c.beginPath(); c.moveTo(-0.36, -0.12); c.lineTo(0.3, -0.12); c.quadraticCurveTo(0.3, 0.38, -0.03, 0.38); c.quadraticCurveTo(-0.36, 0.38, -0.36, -0.12); c.fill();
  }

  simple('s_eye', 'eye', 0.9, function (c) {
    c.beginPath(); c.moveTo(-0.5, 0); c.quadraticCurveTo(0, -0.5, 0.5, 0); c.quadraticCurveTo(0, 0.5, -0.5, 0); c.fill();
    c.fillStyle = K; disc(c, 0, 0, 0.17);
  }, { tilt: 0.03 });
  simple('s_sickle', 'sickle', 0.86, function (c) {
    c.beginPath(); c.arc(0.02, -0.08, 0.45, 0.78 * PI, 1.97 * PI); c.arc(0.1, -0.02, 0.36, 1.9 * PI, 0.86 * PI, true); c.closePath(); c.fill();
    line(c, -0.27, 0.24, -0.1, 0.5, 0.12);
  }, { tilt: 0.1 });
  simple('s_scream', 'screaming face', 0.78, function (c) {
    disc(c, 0, 0, 0.5); c.fillStyle = K; disc(c, -0.18, -0.17, 0.08); disc(c, 0.18, -0.17, 0.08); ell(c, 0, 0.17, 0.14, 0.21);
  }, { tilt: 0.02, pulse: 0.06 });
  simple('s_bee', 'bee', 0.86, function (c, a) {
    var f = 0.1 * Math.sin(a * 6);
    ell(c, -0.2, -0.3, 0.17, 0.11, -0.7 + f); ell(c, 0.16, -0.32, 0.17, 0.11, 0.7 - f);
    ell(c, 0, 0.08, 0.34, 0.25); disc(c, 0.37, 0.04, 0.15); poly(c, [-0.32, -0.02, -0.52, 0.08, -0.32, 0.18]);
    c.fillStyle = K; c.fillRect(-0.15, -0.2, 0.09, 0.56); c.fillRect(0.06, -0.2, 0.09, 0.56);
  });
  simple('s_leaf', 'leaf', 0.86, function (c) {
    c.beginPath(); c.moveTo(-0.42, 0.38); c.bezierCurveTo(-0.5, -0.2, 0.0, -0.5, 0.46, -0.42); c.bezierCurveTo(0.5, 0.05, 0.2, 0.5, -0.42, 0.38); c.fill();
    line(c, -0.42, 0.38, -0.54, 0.5, 0.07); c.strokeStyle = K; line(c, -0.26, 0.24, 0.28, -0.28, 0.05);
  }, { tilt: 0.12 });
  simple('s_two', 'number 2', 0.74, function (c) { glyph(c, '2', 1.25); }, { tilt: 0.05 });
  simple('s_nine', 'number 9', 0.74, function (c) { glyph(c, '9', 1.25); }, { tilt: 0.05 });
  simple('s_u', 'letter U', 0.74, function (c) { glyph(c, 'U', 1.2); }, { tilt: 0.05 });
  simple('s_lips', 'lips', 0.9, function (c) {
    c.beginPath(); c.moveTo(-0.5, 0); c.bezierCurveTo(-0.3, -0.32, -0.12, -0.32, 0, -0.18); c.bezierCurveTo(0.12, -0.32, 0.3, -0.32, 0.5, 0); c.bezierCurveTo(0.25, 0.42, -0.25, 0.42, -0.5, 0); c.fill();
    c.fillStyle = K; c.beginPath(); c.moveTo(-0.36, 0); c.quadraticCurveTo(0, 0.17, 0.36, 0); c.quadraticCurveTo(0, -0.02, -0.36, 0); c.fill();
  }, { tilt: 0.04, pulse: 0.05 });
  simple('s_flame', 'flame', 0.84, flame, { tilt: 0.03 });
  simple('s_tape', 'roll of tape', 0.86, function (c) {
    disc(c, -0.08, -0.04, 0.42); c.fillRect(-0.08, 0.26, 0.58, 0.12); c.fillStyle = K; disc(c, -0.08, -0.04, 0.18);
  }, { tilt: 0.05 });
  simple('s_shell', 'shell', 0.84, function (c) {
    c.beginPath(); c.arc(0, 0.06, 0.48, PI, 0); c.lineTo(0.14, 0.44); c.lineTo(-0.14, 0.44); c.closePath(); c.fill();
    c.strokeStyle = K; line(c, 0, 0.3, 0, -0.34, 0.05); line(c, -0.05, 0.3, -0.27, -0.24, 0.05); line(c, 0.05, 0.3, 0.27, -0.24, 0.05);
  });
  simple('s_bear', 'bear', 0.8, function (c) {
    disc(c, -0.34, -0.3, 0.17); disc(c, 0.34, -0.3, 0.17); disc(c, 0, 0.05, 0.43);
    c.fillStyle = K; disc(c, -0.16, -0.05, 0.06); disc(c, 0.16, -0.05, 0.06); ell(c, 0, 0.17, 0.11, 0.08);
  });
  simple('s_foot', 'bare foot', 0.84, function (c) {
    ell(c, 0.02, 0.14, 0.22, 0.36, 0.08);
    disc(c, -0.2, -0.33, 0.105); disc(c, -0.01, -0.4, 0.078); disc(c, 0.14, -0.36, 0.07); disc(c, 0.26, -0.28, 0.062); disc(c, 0.34, -0.17, 0.056);
  }, { tilt: 0.1 });
  simple('s_wave', 'sea waves', 0.9, function (c, a) {
    c.lineCap = 'round'; c.lineWidth = 0.16;
    for (var r = 0; r < 2; r++) { c.beginPath(); for (var i = 0; i <= 40; i++) { var x = -0.5 + i / 40, y = -0.17 + r * 0.36 + 0.09 * Math.sin(x * TAU * 1.5 + a + r * 1.5); if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); }
  }, { tilt: 0, pulse: 0 });
  simple('s_tea', 'cup of tea', 0.84, function (c, a) {
    mug(c); ell(c, -0.03, 0.44, 0.44, 0.06);
    c.lineCap = 'round'; c.lineWidth = 0.065; var s = 0.04 * Math.sin(a * 2);
    c.beginPath(); c.moveTo(-0.15, -0.22); c.quadraticCurveTo(-0.22 + s, -0.34, -0.13, -0.46); c.stroke();
    c.beginPath(); c.moveTo(0.08, -0.22); c.quadraticCurveTo(0.01 + s, -0.34, 0.1, -0.46); c.stroke();
  }, { tilt: 0.03 });
  simple('s_cup', 'cup', 0.9, function (c) { c.translate(0, -0.1); mug(c); }, { tilt: 0.06 });
  simple('s_shirt', 'shirt', 0.86, function (c) {
    poly(c, [-0.2, -0.42, -0.5, -0.22, -0.38, 0.02, -0.26, -0.06, -0.26, 0.44, 0.26, 0.44, 0.26, -0.06, 0.38, 0.02, 0.5, -0.22, 0.2, -0.42]);
    c.fillStyle = K; ell(c, 0, -0.43, 0.12, 0.09);
  });
  simple('s_rain', 'rain', 0.84, function (c, a) {
    c.save(); c.translate(0, -0.2); c.scale(0.95, 0.95); cloud(c); c.restore();
    var d = 0.05 * Math.sin(a * 2);
    line(c, -0.24, 0.2 + d, -0.3, 0.42 + d, 0.08); line(c, 0.02, 0.24 - d, -0.04, 0.46 - d, 0.08); line(c, 0.28, 0.2 + d, 0.22, 0.42 + d, 0.08);
  }, { tilt: 0.02 });
  simple('s_bow', 'bow', 0.9, function (c) {
    poly(c, [0, 0, -0.5, -0.3, -0.5, 0.26]); poly(c, [0, 0, 0.5, -0.3, 0.5, 0.26]);
    poly(c, [0, 0.02, -0.26, 0.48, -0.08, 0.46]); poly(c, [0, 0.02, 0.26, 0.48, 0.08, 0.46]); disc(c, 0, 0, 0.13); c.lineWidth = 0.05; 
  }, { tilt: 0.06 });
  simple('s_sun', 'sun', 0.86, function (c, a) {
    disc(c, 0, 0, 0.27); for (var i = 0; i < 8; i++) { var th = i * PI / 4 + a / 8; line(c, 0.37 * Math.cos(th), 0.37 * Math.sin(th), 0.48 * Math.cos(th), 0.48 * Math.sin(th), 0.1); }
  }, { tilt: 0 });
  simple('s_dog', 'dog', 0.8, function (c) {
    ell(c, -0.38, -0.04, 0.14, 0.32, 0.25); ell(c, 0.38, -0.04, 0.14, 0.32, -0.25); ell(c, 0, 0, 0.35, 0.39);
    c.fillStyle = K; disc(c, -0.14, -0.09, 0.058); disc(c, 0.14, -0.09, 0.058); ell(c, 0, 0.13, 0.1, 0.07);
  });
  simple('s_cake', 'cake', 0.84, function (c, a) {
    c.beginPath(); c.roundRect(-0.44, -0.04, 0.88, 0.46, 0.07); c.fill(); c.fillRect(-0.04, -0.32, 0.08, 0.3); ell(c, 0.02 * Math.sin(a * 3), -0.4, 0.06, 0.09);
    c.fillStyle = K; c.fillRect(-0.44, 0.15, 0.88, 0.055);
  }, { tilt: 0.03 });
  simple('s_pine', 'pine tree', 0.88, function (c) {
    poly(c, [0, -0.5, -0.25, -0.17, 0.25, -0.17]); poly(c, [0, -0.32, -0.34, 0.1, 0.34, 0.1]); poly(c, [0, -0.08, -0.43, 0.36, 0.43, 0.36]); c.fillRect(-0.07, 0.34, 0.14, 0.16);
  }, { tilt: 0.04 });
  simple('s_ball', 'ball', 0.78, function (c) {
    disc(c, 0, 0, 0.5); c.fillStyle = K; var p = [], i, th;
    for (i = 0; i < 5; i++) { th = -PI / 2 + i * TAU / 5; p.push(0.17 * Math.cos(th), 0.17 * Math.sin(th)); } poly(c, p);
    for (i = 0; i < 5; i++) { th = -PI / 2 + i * TAU / 5; disc(c, 0.47 * Math.cos(th), 0.47 * Math.sin(th), 0.1); }
  }, { tilt: 0.5 });

  // ---- the pairs: each part plays one full bob in its share of the 6 seconds --------------------------------
  function rebus(id, parts, answer) {
    F[id] = { label: 'rebus: ' + answer, loop: 6, rebus: parts, draw: function (c, w, h, t) {
      var slot = 6 / parts.length, tt = ((t % 6) + 6) % 6, i = Math.min(parts.length - 1, Math.floor(tt / slot));
      F[parts[i]].draw(c, w, h, (tt - i * slot) * 3 / slot);
    } };
  }
  rebus('r_icicle', ['s_eye', 's_sickle'], 'icicle');
  rebus('r_icecream', ['s_eye', 's_scream'], 'ice cream');
  rebus('r_belief', ['s_bee', 's_leaf'], 'belief');
  rebus('r_tulips', ['s_two', 's_lips'], 'tulips');
  rebus('r_bonfire', ['s_bone', 's_flame'], 'bonfire');
  rebus('r_eyeball', ['s_eye', 's_ball'], 'eyeball');
  rebus('r_selfish', ['s_shell', 's_fish'], 'selfish');
  rebus('r_barefoot', ['s_bear', 's_foot'], 'barefoot');
  rebus('r_tshirt', ['s_tea', 's_shirt'], 'T-shirt');
  rebus('r_iloveyou', ['s_eye', 's_heart', 's_u'], 'I love you');
  rebus('r_iseeyou', ['s_eye', 's_wave', 's_u'], 'I see you');
  rebus('r_starfish', ['s_star', 's_fish'], 'starfish');
  rebus('r_catfish', ['s_cat', 's_fish'], 'catfish');
  rebus('r_rainbow', ['s_rain', 's_bow'], 'rainbow');
  rebus('r_sunflower', ['s_sun', 's_flower'], 'sunflower');
  rebus('r_hotdog', ['s_flame', 's_dog'], 'hot dog');
  rebus('r_cupcake', ['s_cup', 's_cake'], 'cupcake');
  rebus('r_pineapple', ['s_pine', 's_apple'], 'pineapple');
  rebus('r_heartburn', ['s_heart', 's_flame'], 'heartburn');
  rebus('r_starstruck', ['s_star', 's_bolt'], 'starstruck');
  rebus('r_cloudnine', ['s_cloud', 's_nine'], 'cloud nine');
  rebus('r_football', ['s_foot', 's_ball'], 'football');

  // ---- stacked pairs: every part on screen at once, one above the other, on an exact 3 second loop ----------
  function stack(id, parts, answer) {
    F[id] = { label: 'rebus stack: ' + answer, loop: 3, stack: parts, draw: function (c, w, h, t) {
      var n = parts.length, top = 0.105 * h, hc = (h - top - 0.02 * h) / n, k = 1.04;
      for (var i = 0; i < n; i++) {
        c.save(); c.translate(w / 2, top + (i + 0.5) * hc); c.scale(k, k); c.translate(-w / 2, -hc / 2);
        F[parts[i]].draw(c, w, hc, t + i * 3 / n); c.restore();
      }
    } };
  }
  Object.keys(F).forEach(function (id) { if (F[id].rebus) stack('k_' + id.slice(2), F[id].rebus, F[id].label.slice(7)); });
})(window.MotionOnly.FIGURES);

// Movers: one bold shape that travels on a smooth closed path and never leaves the picture. Every path is built
// from sines only, so there is no jerk, no bounce and no cut, and it loops exactly (3 or 6 seconds).
// Each one is also a pause game: a red outline marks one moment on the path. shape(c, a): unit coordinates,
// about -0.5..0.5, facing right where it has a front. White = the shape, black = holes.
(function (F) {
  var PI = Math.PI, TAU = PI * 2, K = '#000', M = window.MotionOnly, SH = M.SHAPES || {};
  function disc(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function ell(c, x, y, rx, ry, rot) { c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, TAU); c.fill(); }
  function poly(c, pts) { c.beginPath(); c.moveTo(pts[0], pts[1]); for (var i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); c.fill(); }
  function line(c, x0, y0, x1, y1, w) { c.lineCap = 'round'; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }
  function mir(c, fn) { fn(); c.save(); c.scale(-1, 1); fn(); c.restore(); }
  function dark(c) { c.fillStyle = c.strokeStyle = K; }

  // ---- paths: p = 0..1 round the loop. x in widths, y in heights, r = turn, s = size factor -------------
  var PATHS = {
    loop:  { L: 6, hit: 0.3,  f: function (p) { var a = TAU * p; return { x: 0.5 + 0.24 * Math.cos(a), y: 0.5 + 0.2 * Math.sin(a), r: a + PI / 2 }; } },
    orbit: { L: 6, hit: 0.6,  f: function (p) { var a = TAU * p; return { x: 0.5 + 0.22 * Math.cos(a), y: 0.5 + 0.18 * Math.sin(a), r: 0.12 * Math.sin(a) }; } },
    eight: { L: 6, hit: 0.15, f: function (p) { var a = TAU * p; return { x: 0.5 + 0.22 * Math.sin(a), y: 0.5 + 0.15 * Math.sin(2 * a), r: 0.18 * Math.sin(2 * a + 0.6) }; } },
    sweep: { L: 6, hit: 0.2,  f: function (p) { var a = TAU * p; return { x: 0.5 + 0.22 * Math.sin(a), y: 0.5 + 0.06 * Math.sin(2 * a), r: 0.1 * Math.cos(a) }; } },
    sway:  { L: 6, hit: 0.35, f: function (p) { var a = TAU * p; return { x: 0.5 + 0.22 * Math.sin(a), y: 0.5 + 0.09 * Math.cos(2 * a), r: -0.34 * Math.sin(a) }; } },
    swing: { L: 3, hit: 0.5,  f: function (p) { var th = 0.36 * Math.sin(TAU * p); return { x: 0.5 + 0.745 * Math.sin(th), y: -0.02 + 0.62 * Math.cos(th), r: -th }; } },
    bob:   { L: 3, hit: 0.25, f: function (p) { var a = TAU * p; return { x: 0.5 + 0.13 * Math.cos(a), y: 0.5 + 0.17 * Math.sin(a), r: 0.08 * Math.sin(a + 1) }; } },
    zoom:  { L: 6, hit: 0.1,  f: function (p) { var a = TAU * p; return { x: 0.5 + 0.15 * Math.cos(a), y: 0.5 + 0.12 * Math.sin(a), r: 0.06 * Math.sin(a), s: 1 + 0.25 * Math.sin(a) }; } },
    spin:  { L: 6, hit: 0.4,  f: function (p) { var a = TAU * p; return { x: 0.5 + 0.14 * Math.cos(a), y: 0.5 + 0.12 * Math.sin(a), r: a }; } },
    roll:  { L: 6, hit: 0.5,  f: function (p, size) { var d = 0.24 * Math.sin(TAU * p); return { x: 0.5 + d, y: 0.52, r: d / (size / 2) }; } }
  };
  function place(c, P, w, h, size) { c.translate(P.x * w, P.y * h); c.rotate(P.r || 0); var k = size * (P.s || 1) * Math.min(w, h); c.scale(k, k); }

  // the outline: the shape at its catch moment, grown outwards by stamping it round a circle, minus a smaller copy
  function grow(mask, r) {
    var cv = document.createElement('canvas'); cv.width = mask.width; cv.height = mask.height; var c = cv.getContext('2d');
    c.drawImage(mask, 0, 0); for (var i = 0; i < 72; i++) c.drawImage(mask, r * Math.cos(i / 72 * TAU), r * Math.sin(i / 72 * TAU));
    return cv;
  }
  function ring(fig, W, H, plain) {
    var key = W + 'x' + H + (plain ? 'p' : 'r'); if (fig._ring && fig._ring.key === key) return fig._ring.cv;
    var mask = document.createElement('canvas'); mask.width = W; mask.height = H; fig.draw(mask.getContext('2d'), W, H, fig.hit * fig.loop);
    var S = Math.min(W, H), g = Math.max(5, S * 0.012), lw = Math.max(5, S * 0.011);
    function layer(inner, outer, col) {
      var cv = grow(mask, outer), c = cv.getContext('2d'); c.globalCompositeOperation = 'source-in'; c.fillStyle = col; c.fillRect(0, 0, W, H);
      c.globalCompositeOperation = 'destination-out'; c.drawImage(grow(mask, inner), 0, 0); return cv;
    }
    var out = document.createElement('canvas'); out.width = W; out.height = H; var o = out.getContext('2d');
    o.drawImage(layer(g - 3, g + lw + 3, '#000000'), 0, 0); o.drawImage(layer(g, g + lw, plain ? '#ffffff' : '#ff1a1a'), 0, 0);
    fig._ring = { key: key, cv: out }; return out;
  }
  var N = 0;
  function mover(id, label, shape, size, path, opt) {
    opt = opt || {}; var P = PATHS[path], L = P.L, ang = [180, 90, 0, 270][N++ % 4];
    if (typeof shape === 'string') shape = SH[shape];
    F['mv_' + id] = {
      label: 'mover: ' + label, loop: L, game: true, mover: true, hit: Math.round((opt.hit === undefined ? P.hit : opt.hit) * L * 30) / (L * 30),   // on a whole frame, so the outline is exactly one frame of the film
      patch: { mode: 'motion', motion: 'shear', angle: ang, speed: 9, levels: 2 },
      pose: function (p) { var q = P.f(p, size); if (opt.turn) q.r = (q.r || 0) * opt.turn; return q; },
      draw: function (c, w, h, t) {
        var p = ((t / L) % 1 + 1) % 1; c.save(); place(c, this.pose(p), w, h, size);
        c.fillStyle = c.strokeStyle = '#fff'; c.lineJoin = 'round'; shape(c, ((t / 3) % 1) * TAU); c.restore();
      },
      overlay: function (c, W, H, t, plain, nf) {
        c.drawImage(ring(this, W, H, plain), 0, 0);
        if (plain || nf) return; var d = M.GAME.offset(t, this.hit, L);
        if (d >= -1 && d <= 1) M.GAME.flash(c, W, H, this.pose(this.hit).y <= 0.52 ? 0.85 : 0.15, d);
      }
    };
  }

  // ---- new shapes ---------------------------------------------------------------------------------------
  var S = {
    plane: function (c) { poly(c, [0.5, 0, -0.45, -0.36, -0.22, 0, -0.45, 0.36]); },
    rocket: function (c) {
      c.beginPath(); c.moveTo(0.5, 0); c.quadraticCurveTo(0.22, -0.22, -0.26, -0.18); c.lineTo(-0.26, 0.18); c.quadraticCurveTo(0.22, 0.22, 0.5, 0); c.fill();
      poly(c, [-0.06, -0.16, -0.46, -0.42, -0.3, -0.1]); poly(c, [-0.06, 0.16, -0.46, 0.42, -0.3, 0.1]); poly(c, [-0.26, -0.11, -0.5, 0, -0.26, 0.11]);
      dark(c); disc(c, 0.16, 0, 0.075);
    },
    bird: function (c, a) {
      var f = 0.08 * Math.sin(2 * a); ell(c, 0, 0.08, 0.14, 0.21); disc(c, 0, -0.14, 0.115);
      c.lineCap = 'round'; c.lineWidth = 0.2; mir(c, function () { c.beginPath(); c.moveTo(0, 0.02); c.quadraticCurveTo(-0.24, -0.32 - f, -0.46, -0.04 + f); c.stroke(); });
    },
    bat: function (c) {
      ell(c, 0, 0.02, 0.1, 0.18); mir(c, function () { poly(c, [-0.02, -0.12, -0.1, -0.3, -0.12, -0.08]); poly(c, [0, -0.1, -0.5, -0.24, -0.44, 0.04, -0.31, -0.03, -0.24, 0.14, -0.11, 0.04, 0, 0.16]); });
    },
    shark: function (c) {
      c.beginPath(); c.moveTo(0.5, 0.02); c.quadraticCurveTo(0.2, -0.22, -0.26, -0.06); c.lineTo(-0.5, -0.3); c.lineTo(-0.4, 0.02); c.lineTo(-0.5, 0.24); c.lineTo(-0.26, 0.08); c.quadraticCurveTo(0.2, 0.22, 0.5, 0.02); c.fill();
      poly(c, [0.1, -0.12, -0.06, -0.42, -0.16, -0.1]); poly(c, [0.06, 0.1, -0.1, 0.34, -0.14, 0.1]); dark(c); disc(c, 0.3, -0.03, 0.04);
    },
    whale: function (c) {
      c.beginPath(); c.moveTo(0.46, 0.06); c.bezierCurveTo(0.46, -0.3, -0.1, -0.28, -0.32, 0.02); c.bezierCurveTo(-0.1, 0.32, 0.42, 0.3, 0.46, 0.06); c.fill();
      poly(c, [-0.28, 0.04, -0.5, -0.24, -0.42, 0.02, -0.5, 0.2]);
      c.lineCap = 'round'; c.lineWidth = 0.07; c.beginPath(); c.moveTo(0.18, -0.26); c.quadraticCurveTo(0.18, -0.42, 0.06, -0.44); c.moveTo(0.18, -0.26); c.quadraticCurveTo(0.18, -0.42, 0.3, -0.44); c.stroke();
      dark(c); disc(c, 0.3, 0.02, 0.04);
    },
    jelly: function (c, a) {
      c.beginPath(); c.arc(0, -0.08, 0.36, PI, 0); c.closePath(); c.fill(); c.lineCap = 'round'; c.lineWidth = 0.09;
      for (var i = 0; i < 4; i++) { var x = -0.24 + i * 0.16, k = 0.07 * Math.sin(a + i); c.beginPath(); c.moveTo(x, -0.1); c.bezierCurveTo(x - 0.1 + k, 0.1, x + 0.1 + k, 0.25, x + k, 0.46); c.stroke(); }
      dark(c); disc(c, -0.13, -0.22, 0.055); disc(c, 0.13, -0.22, 0.055);
    },
    octopus: function (c, a) {
      disc(c, 0, -0.14, 0.32); c.lineCap = 'round'; c.lineWidth = 0.105;
      for (var i = 0; i < 6; i++) { var u = i - 2.5, k = 0.03 * Math.sin(a + i); c.beginPath(); c.moveTo(u * 0.09, 0.02); c.quadraticCurveTo(u * 0.2, 0.2, u * 0.185 + k, 0.44); c.stroke(); }
      dark(c); disc(c, -0.12, -0.16, 0.06); disc(c, 0.12, -0.16, 0.06);
    },
    turtle: function (c) {
      ell(c, -0.02, 0, 0.3, 0.25); disc(c, 0.37, 0, 0.11); poly(c, [-0.3, -0.05, -0.46, 0, -0.3, 0.05]);
      ell(c, 0.2, -0.27, 0.15, 0.075, -0.8); ell(c, 0.2, 0.27, 0.15, 0.075, 0.8); ell(c, -0.2, -0.26, 0.13, 0.07, 0.7); ell(c, -0.2, 0.26, 0.13, 0.07, -0.7);
    },
    hotair: function (c) { disc(c, 0, -0.13, 0.36); poly(c, [-0.3, 0.06, 0.3, 0.06, 0.1, 0.33, -0.1, 0.33]); c.beginPath(); c.roundRect(-0.1, 0.37, 0.2, 0.13, 0.03); c.fill(); },
    balloon: function (c, a) {
      ell(c, 0, -0.14, 0.29, 0.35); poly(c, [0, 0.17, -0.07, 0.28, 0.07, 0.28]); var k = 0.05 * Math.sin(a);
      c.lineCap = 'round'; c.lineWidth = 0.055; c.beginPath(); c.moveTo(0, 0.28); c.quadraticCurveTo(0.08 + k, 0.38, k, 0.5); c.stroke();
    },
    kite: function (c, a) {
      poly(c, [0, -0.5, 0.3, -0.14, 0, 0.26, -0.3, -0.14]); var k = 0.06 * Math.sin(a);
      c.lineCap = 'round'; c.lineWidth = 0.055; c.beginPath(); c.moveTo(0, 0.26); c.quadraticCurveTo(0.1 + k, 0.36, 0.02 + k, 0.5); c.stroke(); disc(c, 0.06 + k * 0.6, 0.36, 0.06); disc(c, 0.03 + k, 0.47, 0.05);
    },
    ufo: function (c) { ell(c, 0, 0.06, 0.5, 0.15); c.beginPath(); c.arc(0, -0.02, 0.23, PI, 0); c.closePath(); c.fill(); dark(c); disc(c, -0.26, 0.07, 0.045); disc(c, 0, 0.09, 0.045); disc(c, 0.26, 0.07, 0.045); },
    ghost: function (c) {
      c.beginPath(); c.moveTo(-0.33, 0.44); c.lineTo(-0.33, -0.12); c.arc(0, -0.12, 0.33, PI, 0); c.lineTo(0.33, 0.44);
      c.quadraticCurveTo(0.25, 0.3, 0.165, 0.44); c.quadraticCurveTo(0.08, 0.3, 0, 0.44); c.quadraticCurveTo(-0.08, 0.3, -0.165, 0.44); c.quadraticCurveTo(-0.25, 0.3, -0.33, 0.44); c.fill();
      dark(c); ell(c, -0.12, -0.14, 0.065, 0.095); ell(c, 0.12, -0.14, 0.065, 0.095); ell(c, 0, 0.08, 0.06, 0.08);
    },
    comet: function (c) {
      poly(c, [0.14, -0.2, -0.5, 0, 0.14, 0.2]); var p = [], i;
      for (i = 0; i < 10; i++) { var r = i % 2 ? 0.13 : 0.28, th = i * PI / 5; p.push(0.22 + r * Math.cos(th), r * Math.sin(th)); } poly(c, p);
    },
    planet: function (c) { disc(c, 0, 0, 0.3); c.lineWidth = 0.085; c.beginPath(); c.ellipse(0, 0, 0.5, 0.15, -0.35, 0, TAU); c.stroke(); },
    donut: function (c) { disc(c, 0, 0, 0.5); dark(c); disc(c, 0, 0, 0.19); disc(c, 0.44, -0.28, 0.17); },
    skate: function (c) {
      c.lineCap = 'round'; c.lineWidth = 0.17; c.beginPath(); c.moveTo(-0.5, -0.14); c.quadraticCurveTo(-0.42, -0.03, -0.3, -0.03); c.lineTo(0.3, -0.03); c.quadraticCurveTo(0.42, -0.03, 0.5, -0.14); c.stroke();
      disc(c, -0.26, 0.16, 0.125); disc(c, 0.26, 0.16, 0.125);
    },
    car: function (c) { c.beginPath(); c.roundRect(-0.5, -0.06, 1.0, 0.2, 0.07); c.fill(); poly(c, [-0.3, -0.05, -0.19, -0.24, 0.12, -0.24, 0.28, -0.05]); disc(c, -0.28, 0.15, 0.105); disc(c, 0.28, 0.15, 0.105); },
    boat: function (c) { poly(c, [-0.44, 0.2, 0.44, 0.2, 0.3, 0.42, -0.3, 0.42]); line(c, 0, 0.2, 0, -0.46, 0.055); poly(c, [0.06, -0.46, 0.4, 0.12, 0.06, 0.12]); poly(c, [-0.06, -0.34, -0.06, 0.12, -0.34, 0.12]); },
    sub: function (c) {
      ell(c, 0, 0.08, 0.44, 0.2); c.beginPath(); c.roundRect(-0.1, -0.28, 0.22, 0.24, 0.05); c.fill();
      c.lineCap = 'round'; c.lineWidth = 0.065; c.beginPath(); c.moveTo(0.02, -0.28); c.lineTo(0.02, -0.43); c.lineTo(0.15, -0.43); c.stroke();
      poly(c, [-0.42, 0.08, -0.52, -0.1, -0.52, 0.26]); dark(c); disc(c, -0.18, 0.08, 0.05); disc(c, 0.02, 0.08, 0.05); disc(c, 0.22, 0.08, 0.05);
    },
    bell: function (c) {
      c.beginPath(); c.moveTo(-0.38, 0.26); c.quadraticCurveTo(-0.23, 0.1, -0.23, -0.12); c.arc(0, -0.12, 0.23, PI, 0); c.quadraticCurveTo(0.23, 0.1, 0.38, 0.26); c.closePath(); c.fill();
      disc(c, 0, 0.35, 0.095); disc(c, 0, -0.4, 0.075);
    },
    spider: function (c) {
      disc(c, 0, 0.1, 0.21); disc(c, 0, -0.14, 0.13); line(c, 0, -0.2, 0, -0.5, 0.06); c.lineWidth = 0.1; c.lineCap = 'round';
      mir(c, function () { for (var i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-0.1, -0.02 + i * 0.09); c.lineTo(-0.36, -0.26 + i * 0.21); c.lineTo(-0.47, -0.05 + i * 0.22); c.stroke(); } });
    },
    anchor: function (c) {
      disc(c, 0, -0.37, 0.14); line(c, 0, -0.26, 0, 0.36, 0.16); line(c, -0.22, -0.15, 0.22, -0.15, 0.13);
      c.lineWidth = 0.16; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0.06, 0.32, 0.06 * PI, 0.94 * PI); c.stroke();
      mir(c, function () { poly(c, [-0.47, -0.06, -0.44, 0.28, -0.16, 0.14]); }); dark(c); disc(c, 0, -0.37, 0.055);
    },
    bulb: function (c) { disc(c, 0, -0.12, 0.33); poly(c, [-0.2, 0.12, 0.2, 0.12, 0.13, 0.3, -0.13, 0.3]); c.beginPath(); c.roundRect(-0.13, 0.3, 0.26, 0.18, 0.05); c.fill(); dark(c); line(c, -0.13, 0.39, 0.13, 0.39, 0.035); },
    cherry: function (c) {
      disc(c, -0.22, 0.26, 0.21); disc(c, 0.24, 0.3, 0.2); c.lineCap = 'round'; c.lineWidth = 0.06;
      c.beginPath(); c.moveTo(-0.2, 0.08); c.quadraticCurveTo(-0.16, -0.24, 0.04, -0.42); c.moveTo(0.22, 0.12); c.quadraticCurveTo(0.2, -0.2, 0.04, -0.42); c.stroke(); ell(c, 0.2, -0.38, 0.17, 0.075, -0.3);
    },
    feather: function (c) {
      c.save(); c.rotate(0.6); ell(c, 0, -0.06, 0.17, 0.42); line(c, 0, 0.3, 0, 0.5, 0.06); dark(c);
      poly(c, [0.18, -0.04, 0.05, 0.03, 0.18, 0.08]); poly(c, [-0.18, 0.1, -0.05, 0.15, -0.17, 0.2]); c.restore();
    },
    snow: function (c) {
      disc(c, 0, 0, 0.11); c.lineCap = 'round';
      for (var i = 0; i < 6; i++) { c.save(); c.rotate(i * PI / 3); line(c, 0, 0, 0, -0.46, 0.1); line(c, 0, -0.28, -0.13, -0.38, 0.08); line(c, 0, -0.28, 0.13, -0.38, 0.08); c.restore(); }
    },
    pinwheel: function (c) { for (var i = 0; i < 4; i++) { c.save(); c.rotate(i * PI / 2); poly(c, [0, 0, 0.48, 0, 0.24, -0.25]); c.restore(); } dark(c); disc(c, 0, 0, 0.06); },
    boomerang: function (c) { c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = 0.2; c.beginPath(); c.moveTo(-0.38, 0.24); c.quadraticCurveTo(0, -0.52, 0.38, 0.24); c.stroke(); },
    skull: function (c) {
      disc(c, 0, -0.1, 0.36); c.beginPath(); c.roundRect(-0.21, 0.08, 0.42, 0.33, 0.08); c.fill();
      dark(c); disc(c, -0.14, -0.08, 0.1); disc(c, 0.14, -0.08, 0.1); poly(c, [0, 0.06, -0.045, 0.16, 0.045, 0.16]);
      line(c, -0.08, 0.3, -0.08, 0.41, 0.03); line(c, 0, 0.3, 0, 0.41, 0.03); line(c, 0.08, 0.3, 0.08, 0.41, 0.03);
    },
    lock: function (c) {
      c.beginPath(); c.roundRect(-0.31, -0.06, 0.62, 0.5, 0.09); c.fill(); c.lineWidth = 0.14; c.lineCap = 'butt';
      c.beginPath(); c.moveTo(-0.19, -0.04); c.lineTo(-0.19, -0.24); c.arc(0, -0.24, 0.19, PI, 0); c.lineTo(0.19, -0.04); c.stroke();
      dark(c); disc(c, 0, 0.13, 0.075); poly(c, [-0.045, 0.15, 0.045, 0.15, 0.065, 0.33, -0.065, 0.33]);
    },
    gem: function (c) { poly(c, [-0.5, -0.14, -0.28, -0.42, 0.28, -0.42, 0.5, -0.14, 0, 0.46]); dark(c); line(c, -0.44, -0.14, 0.44, -0.14, 0.035); }
  };

  // ---- the fifty ----------------------------------------------------------------------------------------
  mover('plane', 'paper plane, loop the loop', S.plane, 0.44, 'loop');
  mover('rocket', 'rocket, loop the loop', S.rocket, 0.46, 'loop');
  mover('comet', 'shooting star, loop', S.comet, 0.46, 'loop');
  mover('shark', 'shark circling', S.shark, 0.48, 'loop');
  mover('fish', 'fish circling', 's_fish', 0.44, 'loop');
  mover('turtle', 'turtle circling', S.turtle, 0.46, 'loop');
  mover('boomerang', 'boomerang', S.boomerang, 0.44, 'spin', { turn: 2 });
  mover('bird', 'bird, figure eight', S.bird, 0.44, 'eight');
  mover('bat', 'bat, figure eight', S.bat, 0.44, 'eight');
  mover('bee', 'bee, figure eight', 's_bee', 0.42, 'eight');
  mover('ghost', 'ghost, figure eight', S.ghost, 0.46, 'eight');
  mover('kite', 'kite, figure eight', S.kite, 0.46, 'eight');
  mover('butterfly', 'butterfly, figure eight', 's_butterfly', 0.42, 'eight');
  mover('ufo', 'saucer gliding', S.ufo, 0.46, 'sweep');
  mover('hotair', 'hot air balloon gliding', S.hotair, 0.46, 'sweep');
  mover('cloud', 'cloud gliding', 's_cloud', 0.46, 'sweep');
  mover('sub', 'submarine gliding', S.sub, 0.44, 'sweep');
  mover('whale', 'whale gliding', S.whale, 0.46, 'sweep');
  mover('car', 'car gliding', S.car, 0.46, 'sweep');
  mover('boat', 'sailboat rocking', S.boat, 0.46, 'sway');
  mover('duck', 'rubber duck rocking', 's_duck', 0.44, 'sway');
  mover('skate', 'skateboard in a halfpipe', S.skate, 0.46, 'sway');
  mover('umbrella', 'umbrella drifting', 's_umbrella', 0.44, 'sway');
  mover('leaf', 'leaf drifting', 's_leaf', 0.38, 'sway');
  mover('feather', 'feather drifting', S.feather, 0.46, 'sway');
  mover('balloon', 'balloon drifting', S.balloon, 0.44, 'sway');
  mover('bell', 'bell swinging', S.bell, 0.42, 'swing');
  mover('spider', 'spider swinging', S.spider, 0.38, 'swing');
  mover('anchor', 'anchor swinging', S.anchor, 0.42, 'swing');
  mover('bulb', 'light bulb swinging', S.bulb, 0.4, 'swing');
  mover('cherry', 'cherries swinging', S.cherry, 0.42, 'swing');
  mover('lock', 'padlock swinging', S.lock, 0.42, 'swing');
  mover('jelly', 'jellyfish bobbing', S.jelly, 0.46, 'bob');
  mover('octopus', 'octopus bobbing', S.octopus, 0.46, 'bob');
  mover('crown', 'crown bobbing', 's_crown', 0.46, 'bob');
  mover('cat', 'cat face bobbing', 's_cat', 0.46, 'bob');
  mover('heart', 'heart, swooping closer', 's_heart', 0.42, 'zoom');
  mover('eye', 'eye, swooping closer', 's_eye', 0.44, 'zoom');
  mover('alien', 'alien, swooping closer', 's_alien', 0.4, 'zoom');
  mover('skull', 'skull, swooping closer', S.skull, 0.4, 'zoom');
  mover('planet', 'planet in orbit', S.planet, 0.46, 'orbit');
  mover('moon', 'moon in orbit', 's_moon', 0.42, 'orbit');
  mover('gem', 'diamond in orbit', S.gem, 0.42, 'orbit');
  mover('star', 'star turning', 's_star', 0.44, 'spin');
  mover('sun', 'sun turning', 's_sun', 0.46, 'spin');
  mover('snow', 'snowflake turning', S.snow, 0.46, 'spin');
  mover('pinwheel', 'pinwheel turning', S.pinwheel, 0.46, 'spin');
  mover('smiley', 'smiley rolling', 's_smiley', 0.4, 'roll');
  mover('ball', 'ball rolling', 's_ball', 0.4, 'roll');
  mover('donut', 'donut rolling', S.donut, 0.4, 'roll');
})(window.MotionOnly.FIGURES);
