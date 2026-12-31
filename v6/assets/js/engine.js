'use strict';
/* v6 · the pixel edition · engine.js

   A small software renderer. Every frame is drawn into a Uint32Array at a low
   resolution ("art pixels") and copied to one canvas, which CSS scales by a
   whole number of device pixels per art pixel (image-rendering: pixelated).

   Scenes (three worlds and three archives) register with V6.scene(id, def).
   main.js decides which scene is on screen and routes between views.
   Read v6/BUILD.md for the contract every module follows. */
(function () {
  const V6 = window.V6 = window.V6 || {};

  /* ---------------------------------------------------------------- math */
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  /** ordered-dither threshold for a pixel, 0 .. 15/16 */
  const bay = (x, y) => BAYER[(x & 3) | ((y & 3) << 2)] / 16;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  /** seeded generator: rng(seed)() -> [0, 1) */
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  /** stateless hash of up to three integers -> [0, 1) */
  function hash(x, y, s) {
    let h = Math.imul((x | 0) ^ 0x9E3779B9, 0x85EBCA6B) ^ Math.imul((y | 0) + 0x632BE5AB, 0xC2B2AE35) ^ Math.imul((s | 0) + 0x165667B1, 0x27D4EB2F);
    h = Math.imul(h ^ (h >>> 15), 0x2C1B3C6D);
    h = Math.imul(h ^ (h >>> 12), 0x297A2D39);
    h ^= h >>> 15;
    return (h >>> 0) / 4294967296;
  }
  const ease = {
    linear: t => t,
    inQuad: t => t * t,
    outQuad: t => t * (2 - t),
    inOutQuad: t => (t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t),
    inOutSine: t => -(Math.cos(Math.PI * t) - 1) / 2,
    outCubic: t => 1 - Math.pow(1 - t, 3),
    inOutCubic: t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    outBack: t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
  };
  /** move cur toward target, frame-rate independent (rate ~ 1/seconds) */
  const approach = (cur, target, rate, dt) => target + (cur - target) * Math.exp(-rate * dt);
  /** a value that steps at a pixel-art frame rate: frame(t, fps, count) */
  const frame = (t, fps, count) => Math.floor(t * fps) % count;

  /* -------------------------------------------------------------- colour
     Colours are packed 0xAABBGGRR (little-endian ImageData). col() accepts
     '#rgb', '#rrggbb' or an already-packed number. Pass packed numbers in hot
     loops: const C = V6.col('#545665'). 0 is transparent. */
  const CACHE = new Map();
  function col(c) {
    if (typeof c === 'number') return c;
    let v = CACHE.get(c);
    if (v === undefined) {
      let h = String(c).replace('#', '');
      if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
      const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
      v = ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
      CACHE.set(c, v);
    }
    return v;
  }
  const rgbOf = v => { v = col(v); return [v & 255, (v >>> 8) & 255, (v >>> 16) & 255]; };
  const pack = (r, g, b) => ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
  function hexOf(v) { const c = rgbOf(v); return '#' + ((1 << 24) | (c[0] << 16) | (c[1] << 8) | c[2]).toString(16).slice(1); }
  /** blend two colours, t in [0, 1]; returns packed */
  function mix(a, b, t) {
    const A = rgbOf(a), B = rgbOf(b);
    return pack(Math.round(lerp(A[0], B[0], t)), Math.round(lerp(A[1], B[1], t)), Math.round(lerp(A[2], B[2], t)));
  }

  /* ------------------------------------------------------------- surface
     A Surface is a W x H buffer of packed pixels. The screen is one; every
     sprite is one. All drawing is in integer art pixels; fractional inputs
     are floored. ox/oy translate (a camera); the clip rect bounds writes. */
  function Surface(W, H, buffer) {
    this.W = W; this.H = H;
    this.buf = buffer ? new Uint32Array(buffer) : new Uint32Array(W * H);
    this.ox = 0; this.oy = 0;
    this.cx0 = 0; this.cy0 = 0; this.cx1 = W; this.cy1 = H;
    this.ax = 0; this.ay = 0; // sprite anchor: spr() draws pixel (ax, ay) at (x, y)
    this._stack = [];
  }
  const P = Surface.prototype;

  P.clear = function (c) { this.buf.fill(c === undefined ? 0 : col(c)); return this; };
  /** push a translation and optional clip rect (in current coordinates) */
  P.push = function (dx, dy, clip) {
    this._stack.push([this.ox, this.oy, this.cx0, this.cy0, this.cx1, this.cy1]);
    this.ox += Math.floor(dx || 0); this.oy += Math.floor(dy || 0);
    if (clip) {
      const x0 = Math.floor(clip[0]) + this.ox, y0 = Math.floor(clip[1]) + this.oy;
      this.cx0 = Math.max(this.cx0, x0); this.cy0 = Math.max(this.cy0, y0);
      this.cx1 = Math.min(this.cx1, x0 + Math.floor(clip[2])); this.cy1 = Math.min(this.cy1, y0 + Math.floor(clip[3]));
    }
    return this;
  };
  P.pop = function () {
    const s = this._stack.pop();
    if (s) { this.ox = s[0]; this.oy = s[1]; this.cx0 = s[2]; this.cy0 = s[3]; this.cx1 = s[4]; this.cy1 = s[5]; }
    return this;
  };
  /** read a pixel (packed, 0 if outside) */
  P.get = function (x, y) {
    x = Math.floor(x) + this.ox; y = Math.floor(y) + this.oy;
    if (x < 0 || y < 0 || x >= this.W || y >= this.H) return 0;
    return this.buf[y * this.W + x];
  };
  P.p = function (x, y, c) {
    x = Math.floor(x) + this.ox; y = Math.floor(y) + this.oy;
    if (x < this.cx0 || y < this.cy0 || x >= this.cx1 || y >= this.cy1) return;
    this.buf[y * this.W + x] = col(c);
  };
  P.r = function (x, y, w, h, c) {
    c = col(c);
    let x0 = Math.floor(x) + this.ox, y0 = Math.floor(y) + this.oy;
    let x1 = x0 + Math.floor(w), y1 = y0 + Math.floor(h);
    if (x0 < this.cx0) x0 = this.cx0; if (y0 < this.cy0) y0 = this.cy0;
    if (x1 > this.cx1) x1 = this.cx1; if (y1 > this.cy1) y1 = this.cy1;
    if (x1 <= x0 || y1 <= y0) return;
    const W = this.W, b = this.buf;
    for (let yy = y0; yy < y1; yy++) b.fill(c, yy * W + x0, yy * W + x1);
  };
  P.hl = function (x, y, w, c) { this.r(x, y, w, 1, c); };
  P.vl = function (x, y, h, c) { this.r(x, y, 1, h, c); };
  /** rectangle with its four corner pixels cut */
  P.rr = function (x, y, w, h, c) { this.r(x + 1, y, w - 2, h, c); this.r(x, y + 1, 1, h - 2, c); this.r(x + w - 1, y + 1, 1, h - 2, c); };
  /** 1 px rectangle outline; cut = true skips the corners */
  P.box = function (x, y, w, h, c, cut) {
    const k = cut ? 1 : 0;
    this.r(x + k, y, w - 2 * k, 1, c); this.r(x + k, y + h - 1, w - 2 * k, 1, c);
    this.r(x, y + 1, 1, h - 2, c); this.r(x + w - 1, y + 1, 1, h - 2, c);
  };
  P.line = function (x0, y0, x1, y1, c) {
    c = col(c);
    x0 = Math.floor(x0); y0 = Math.floor(y0); x1 = Math.floor(x1); y1 = Math.floor(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let e = dx + dy;
    for (;;) {
      this.p(x0, y0, c);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * e;
      if (e2 >= dy) { e += dy; x0 += sx; }
      if (e2 <= dx) { e += dx; y0 += sy; }
    }
  };
  /** filled ellipse; lvl in (0, 1) fills only that share of pixels through the Bayer matrix */
  P.ell = function (cx, cy, rx, ry, c, lvl) {
    c = col(c); cx = Math.floor(cx); cy = Math.floor(cy);
    for (let dy = -ry; dy <= ry; dy++) {
      const hw = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy * dy) / (ry * ry + 0.01))));
      if (lvl === undefined || lvl >= 1) this.r(cx - hw, cy + dy, hw * 2 + 1, 1, c);
      else for (let x = cx - hw; x <= cx + hw; x++) if (bay(x, cy + dy) < lvl) this.p(x, cy + dy, c);
    }
  };
  /** ellipse whose edge dissolves through the ordered dither. feather 0..1 (share of radius), max caps the core */
  P.soft = function (cx, cy, rx, ry, c, feather, max) {
    c = col(c); cx = Math.floor(cx); cy = Math.floor(cy); max = max === undefined ? 1 : max; feather = feather || 0.5;
    for (let y = cy - ry; y <= cy + ry; y++) for (let x = cx - rx; x <= cx + rx; x++) {
      const dx = (x - cx) / rx, dy = (y - cy) / ry, d = Math.sqrt(dx * dx + dy * dy);
      if (d >= 1) continue;
      if (Math.min(max, (1 - d) / feather) > bay(x, y)) this.p(x, y, c);
    }
  };
  /** banded light pool. cols run from the dim outer band to the bright core.
      o.pow shapes the falloff (default 1.4), o.k scales it, o.flick adds a
      flicker offset in bands, o.pred(x, y) can veto pixels (for example only
      on the ground), o.only(existing) can veto by the colour already there. */
  P.light = function (cx, cy, rx, ry, cols, o) {
    o = o || {};
    const pow = o.pow || 1.4, k = o.k === undefined ? 1 : o.k, fl = o.flick || 0, n = cols.length;
    const C = cols.map(col);
    cx = Math.floor(cx); cy = Math.floor(cy);
    for (let y = cy - ry; y <= cy + ry; y++) for (let x = cx - rx; x <= cx + rx; x++) {
      const dx = (x - cx) / rx, dy = (y - cy) / ry, d = Math.sqrt(dx * dx + dy * dy);
      if (d >= 1) continue;
      if (o.pred && !o.pred(x, y)) continue;
      const b = Math.floor(Math.pow(1 - d, pow) * n * k + fl + bay(x, y));
      if (b >= 1) {
        if (o.only && !o.only(this.get(x, y))) continue;
        this.p(x, y, C[Math.min(b, n) - 1]);
      }
    }
  };
  /** ordered-dither fill of a rectangle at density lvl (0..1) */
  P.dither = function (x, y, w, h, c, lvl) {
    c = col(c);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const X = Math.floor(x) + i, Y = Math.floor(y) + j;
      if (bay(X, Y) < lvl) this.p(X, Y, c);
    }
  };
  /** 50% checkerboard of c over a rectangle */
  P.dim = function (x, y, w, h, c) {
    c = col(c); x = Math.floor(x); y = Math.floor(y);
    for (let j = 0; j < h; j++) for (let i = (x + y + j) & 1; i < w; i += 2) this.p(x + i, y + j, c);
  };
  /** replace colours inside a rectangle: map is { packedFrom: packedTo } (use V6.col keys) */
  P.remap = function (x, y, w, h, map) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const X = Math.floor(x) + i + this.ox, Y = Math.floor(y) + j + this.oy;
      if (X < this.cx0 || Y < this.cy0 || X >= this.cx1 || Y >= this.cy1) continue;
      const k = Y * this.W + X, v = map[this.buf[k]];
      if (v !== undefined) this.buf[k] = v;
    }
  };
  /** blend the existing pixels in a rectangle toward c by t. Off-palette by design:
      use for fades and veils only, never for the art itself. */
  P.veil = function (x, y, w, h, c, t) {
    const C = rgbOf(c);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const X = Math.floor(x) + i + this.ox, Y = Math.floor(y) + j + this.oy;
      if (X < this.cx0 || Y < this.cy0 || X >= this.cx1 || Y >= this.cy1) continue;
      const k = Y * this.W + X, v = this.buf[k];
      this.buf[k] = pack(Math.round(lerp(v & 255, C[0], t)), Math.round(lerp((v >>> 8) & 255, C[1], t)), Math.round(lerp((v >>> 16) & 255, C[2], t)));
    }
  };

  /** copy a surface (sprite). Transparent (0) pixels are skipped.
      o.flip mirrors horizontally, o.col paints every opaque pixel one colour
      (silhouettes, flashes), o.sx/o.sy/o.sw/o.sh pick a sub-rectangle,
      o.map recolours ({ packedFrom: packedTo }). */
  P.blit = function (s, x, y, o) {
    o = o || {};
    const sx = o.sx || 0, sy = o.sy || 0, sw = o.sw === undefined ? s.W - sx : o.sw, sh = o.sh === undefined ? s.H - sy : o.sh;
    const X0 = Math.floor(x) + this.ox, Y0 = Math.floor(y) + this.oy;
    const solid = o.col !== undefined ? col(o.col) : 0, map = o.map, flip = !!o.flip;
    const W = this.W, b = this.buf, sb = s.buf, SW = s.W;
    for (let j = 0; j < sh; j++) {
      const Y = Y0 + j;
      if (Y < this.cy0 || Y >= this.cy1) continue;
      const row = (sy + j) * SW;
      for (let i = 0; i < sw; i++) {
        const X = X0 + i;
        if (X < this.cx0 || X >= this.cx1) continue;
        let v = sb[row + sx + (flip ? sw - 1 - i : i)];
        if (!v) continue;
        if (solid) v = solid; else if (map && map[v] !== undefined) v = map[v];
        b[Y * W + X] = v;
      }
    }
  };
  /** draw a sprite at its anchor (s.ax, s.ay); same options as blit */
  P.spr = function (s, x, y, o) {
    const flip = o && o.flip;
    this.blit(s, x - (flip ? s.W - 1 - s.ax : s.ax), y - s.ay, o);
  };
  /** a 1 px outline around a sprite, drawn on the fly (hover highlights).
      Draw this first, then the sprite. corners = true for 8-neighbour. */
  P.ring = function (s, x, y, c, o) {
    o = o || {};
    const opt = Object.assign({}, o, { col: c });
    const d = o.corners ? [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]] : [[-1, 0], [1, 0], [0, -1], [0, 1]];
    for (const [dx, dy] of d) this.spr(s, x + dx, y + dy, opt);
  };
  /** text in the v6 pixel font (font.js), or the built-in 3x5 fallback.
      o: { size: 'body' | 'small' | 'title', align: 'left' | 'center' | 'right', shadow: colour }. Returns the end x. */
  P.text = function (str, x, y, c, o) {
    if (V6.font && V6.font.draw) return V6.font.draw(this, String(str), x, y, c, o || {});
    return fallbackText(this, String(str), x, y, c, o || {});
  };
  P.measure = function (str, o) {
    if (V6.font && V6.font.measure) return V6.font.measure(String(str), o || {});
    return String(str).length * 4 - 1;
  };

  const MINI = {
    A: '25755', B: '65656', C: '34443', D: '65556', E: '74647', F: '74644', G: '34553', H: '55755',
    I: '72227', J: '11152', K: '55655', L: '44447', M: '57755', N: '75555', O: '25552', P: '65644',
    Q: '25573', R: '65655', S: '34216', T: '72222', U: '55557', V: '55552', W: '55775', X: '55255',
    Y: '55222', Z: '71247', 0: '75557', 1: '26227', 2: '61247', 3: '61216', 4: '55711', 5: '74616',
    6: '34757', 7: '71222', 8: '75757', 9: '75716', '.': '00002', ':': '02020', '#': '57575',
    '/': '11244', '+': '02720', ' ': '00000', "'": '22000', '’': '22000', ',': '00024', '!': '22202', '?': '61202'
  };
  function fallbackText(g, s, x, y, c, o) {
    const w = s.length * 4 - 1;
    if (o.align === 'center') x -= Math.floor(w / 2); else if (o.align === 'right') x -= w;
    c = col(c);
    for (const ch of s.toUpperCase()) {
      const gl = MINI[ch] || MINI[' '];
      for (let r = 0; r < 5; r++) { const bits = +gl[r]; for (let k = 0; k < 3; k++) if (bits & (4 >> k)) g.p(x + k, y + r, c); }
      x += 4;
    }
    return x;
  }

  /* ------------------------------------------------------------- sprites */
  /** rows of characters -> Surface. '.' and ' ' are empty; pal maps a
      character to a colour. o.outline adds a 1 px outline (4-neighbour, or 8
      with o.corners) and pads the sprite by 1, keeping the anchor on the art. */
  function sprite(rows, pal, o) {
    o = o || {};
    const h = rows.length, w = Math.max.apply(null, rows.map(r => r.length));
    let s = new Surface(w, h);
    const P2 = {};
    for (const k in pal) if (pal[k] != null) P2[k] = col(pal[k]);
    for (let y = 0; y < h; y++) {
      const row = rows[y];
      for (let x = 0; x < row.length; x++) {
        const v = P2[row[x]];
        if (v !== undefined) s.buf[y * w + x] = v;
      }
    }
    if (o.outline) s = outlined(s, o.outline, o.corners);
    if (o.ax !== undefined) s.ax += o.ax;
    if (o.ay !== undefined) s.ay += o.ay;
    return s;
  }
  /** a new sprite with a 1 px outline around s (padded by 1; anchor kept) */
  function outlined(s, c, corners) {
    c = col(c);
    const W = s.W + 2, H = s.H + 2, o = new Surface(W, H);
    const solid = (x, y) => x >= 0 && y >= 0 && x < s.W && y < s.H && s.buf[y * s.W + x] !== 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const sx = x - 1, sy = y - 1;
      if (solid(sx, sy)) { o.buf[y * W + x] = s.buf[sy * s.W + sx]; continue; }
      let n = solid(sx - 1, sy) || solid(sx + 1, sy) || solid(sx, sy - 1) || solid(sx, sy + 1);
      if (!n && corners) n = solid(sx - 1, sy - 1) || solid(sx + 1, sy - 1) || solid(sx - 1, sy + 1) || solid(sx + 1, sy + 1);
      if (n) o.buf[y * W + x] = c;
    }
    o.ax = s.ax + 1; o.ay = s.ay + 1;
    return o;
  }
  /** draw a sprite procedurally: make(w, h, s => { s.r(...) }) */
  function make(w, h, fn) { const s = new Surface(w, h); fn(s); return s; }
  /** a recoloured copy; map is { '#from': '#to' } */
  function recolor(s, map) {
    const m = {}; for (const k in map) m[col(k)] = col(map[k]);
    const o = new Surface(s.W, s.H);
    for (let i = 0; i < s.buf.length; i++) { const v = s.buf[i]; o.buf[i] = v && m[v] !== undefined ? m[v] : v; }
    o.ax = s.ax; o.ay = s.ay;
    return o;
  }
  /** a sprite -> PNG data URL at an integer scale (cursors, favicons, previews) */
  function toDataURL(s, scale) {
    scale = scale || 1;
    const cv = document.createElement('canvas');
    cv.width = s.W * scale; cv.height = s.H * scale;
    const c = cv.getContext('2d');
    const img = c.createImageData(s.W, s.H);
    new Uint32Array(img.data.buffer).set(s.buf);
    const tmp = document.createElement('canvas'); tmp.width = s.W; tmp.height = s.H;
    tmp.getContext('2d').putImageData(img, 0, 0);
    c.imageSmoothingEnabled = false;
    c.drawImage(tmp, 0, 0, cv.width, cv.height);
    return cv.toDataURL('image/png');
  }

  /* ------------------------------------------------------------- events */
  const handlers = {};
  V6.on = (name, fn) => { (handlers[name] = handlers[name] || []).push(fn); return () => V6.off(name, fn); };
  V6.off = (name, fn) => { const a = handlers[name]; if (a) { const i = a.indexOf(fn); if (i >= 0) a.splice(i, 1); } };
  V6.emit = (name, data) => { (handlers[name] || []).slice().forEach(fn => { try { fn(data); } catch (e) { console.error(e); } }); };

  /* --------------------------------------------------------------- sound
     The interface every part calls (BUILD.md, "Sound"). sound.js replaces
     these with the real engine; until it loads, or if it fails, they do
     nothing, so a call can never break a scene.
       V6.sound.play(name, o)  -> a one-shot; o = { gain, pan, rate, delay, x }
       V6.sound.loop(name, o)  -> a handle { set(o), stop(fade) } for a bed
       V6.sound.music(name, o) -> a handle { stop(fade) } for a phrase; it
                                  emits V6.emit('sound:note', { name, i, midi, dur })
       V6.sound.on             -> whether sound is on (the visitor's choice)
       V6.sound.set(on)        -> turn it on or off; emits V6.emit('sound', on) */
  const quiet = { set() { return quiet; }, stop() {} };
  V6.sound = V6.sound || {
    play() {}, loop() { return quiet; }, music() { return quiet; },
    on: false, set() {}, stub: true
  };

  /* ------------------------------------------------------- motion & sky */
  const mq = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  V6.systemReduced = !!(mq && mq.matches);
  V6.motion = !V6.systemReduced; // main.js may override from the Motion toggle
  if (mq && mq.addEventListener) mq.addEventListener('change', e => { V6.systemReduced = e.matches; V6.setMotion(!e.matches); });
  V6.setMotion = on => { on = !!on; if (on === V6.motion) return; V6.motion = on; V6.emit('motion', on); };

  /* Groton, Massachusetts: approximate local sunrise and sunset per month
     (hours, local clock, DST included), used to pick the sky. */
  const SUN = [[7.15, 16.6], [6.75, 17.25], [6.4, 18.6], [6.2, 19.4], [5.5, 19.95], [5.15, 20.35],
    [5.35, 20.25], [5.9, 19.75], [6.5, 18.85], [7.1, 18.0], [6.6, 16.45], [7.1, 16.2]];
  /** 'night' | 'dusk' | 'day' at Groton for a Date (default now) */
  function grotonSky(date) {
    date = date || new Date();
    let h = 22, m = 10;
    try {
      const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: 'numeric', minute: 'numeric', month: 'numeric', hour12: false }).formatToParts(date);
      const get = t => +(parts.find(p => p.type === t) || {}).value;
      h = (get('hour') % 24) + get('minute') / 60; m = get('month') - 1;
    } catch (e) { /* keep night */ }
    const [rise, set] = SUN[clamp(m, 0, 11)];
    const twilight = 0.75; // 45 minutes either side
    if (Math.abs(h - rise) <= twilight || Math.abs(h - set) <= twilight) return 'dusk';
    return h > rise && h < set ? 'day' : 'night';
  }
  V6.sky = grotonSky();
  V6.setSky = k => { if (k === V6.sky) return; V6.sky = k; V6.emit('sky', k); };

  /* --------------------------------------------------------------- stage
     One canvas fills the window. The number of art pixels on screen stays
     near 320 x 200 whatever the window's shape: the device pixels per art
     pixel (sdev) is the whole number that keeps W x H closest to 64,000.
     A scene may ask for zoom 2 (twice-as-large pixels, half the art). */
  const stage = V6.stage = { W: 320, H: 200, S: 2, px: 2, T: 2, dpr: 1, zoom: 1, sdev: 2, portrait: false };
  let canvas = null, ctx2d = null, img = null, root = null, ui = null;
  V6.screen = null;

  function fit() {
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const vw = document.documentElement.clientWidth || window.innerWidth;
    const vh = window.innerHeight;
    // a scene's zoom may depend on the window: def.zoom = (vw, vh) => 1 | 2
    if (active) {
      const z = active.def.zoom;
      stage.zoom = typeof z === 'function' ? (z(vw, vh) || 1) : (z || 1);
    }
    const sdev = Math.max(2, Math.floor(Math.sqrt((vw * dpr) * (vh * dpr) / 64000)));
    const S = sdev / dpr;
    const px = S * stage.zoom;
    const W = Math.ceil(vw / px), H = Math.ceil(vh / px);
    // CSS px per font pixel: about 2, more on big screens (max(2, floor(S / 2))
    // per the type notes), always a whole number of device pixels
    const T = Math.max(Math.round(2 * dpr), Math.floor(sdev / 2), 2) / dpr;
    const changed = W !== stage.W || H !== stage.H || px !== stage.px || T !== stage.T || !V6.screen;
    Object.assign(stage, { W, H, S, px, T, dpr, sdev, portrait: vh > vw });
    if (!changed) return;
    canvas.width = W; canvas.height = H;
    canvas.style.width = (W * px) + 'px'; canvas.style.height = (H * px) + 'px';
    img = ctx2d.createImageData(W, H);
    V6.screen = new Surface(W, H, img.data.buffer); // a view on the ImageData, no copy
    const rs = document.documentElement.style;
    rs.setProperty('--px', px); rs.setProperty('--S', S); rs.setProperty('--T', T);
    rs.setProperty('--W', W); rs.setProperty('--H', H);
    if (ui) { ui.style.width = (W * px) + 'px'; ui.style.height = (H * px) + 'px'; }
    if (active && active.inst.resize) active.inst.resize(W, H);
    V6.emit('resize', stage);
  }
  V6.fit = fit;

  /** position an overlay element in art pixels (uses the .at class in v6.css) */
  V6.place = function (el, x, y, w, h) {
    el.classList.add('at');
    el.style.setProperty('--x', x);
    el.style.setProperty('--y', y);
    if (w !== undefined) el.style.setProperty('--w', w);
    if (h !== undefined) el.style.setProperty('--h', h);
    return el;
  };
  /** convert a client point to art pixels of the current stage */
  V6.toArt = function (clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    return { x: (clientX - r.left) / stage.px, y: (clientY - r.top) / stage.px };
  };

  /* -------------------------------------------------------------- scenes
     V6.scene(id, def): def = { kind: 'world' | 'archive', title, zoom: 1 | 2,
     create(ctx) -> instance }. ctx = { id, layer } where layer is this
     scene's own overlay <div> (hidden while the scene is off screen).
     Instance hooks, all optional except frame:
       show(view, params, info)  every route change while this scene is on
                                  screen; info.enter is true on arrival,
                                  info.from the id of the scene before it
       hide()                    the scene leaves the screen
       frame(g, t, dt)           draw the whole frame into g (V6.screen);
                                  t = animation seconds (frozen while motion
                                  is off), dt = real seconds since last frame
       pointer(e)                { type: 'move'|'down'|'up'|'leave', x, y,
                                  ui: true when over an HTML control, ev }
       key(ev)                   return true when handled
       resize(W, H)               after the stage changes size */
  const defs = {}, insts = {};
  let active = null;
  V6.scenes = defs;
  V6.scene = (id, def) => { defs[id] = def; };
  V6.active = () => active && active.id;
  V6.instance = id => insts[id] && insts[id].inst;

  function ensure(id) {
    if (insts[id]) return insts[id];
    const def = defs[id];
    if (!def) throw new Error('v6: no scene "' + id + '"');
    const layer = document.createElement('div');
    layer.className = 'layer layer--' + id;
    layer.hidden = true;
    ui.appendChild(layer);
    const inst = def.create({ id, layer });
    insts[id] = { id, def, inst, layer };
    return insts[id];
  }
  /** make a scene before anybody goes there (main.js, in idle time) */
  V6.prepare = id => ensure(id).inst;
  /** put a scene on screen (main.js calls this) */
  V6.show = function (id, view, params) {
    const next = ensure(id);
    const enter = !active || active.id !== id;
    const from = active ? active.id : null; // info.from: the scene it came from (a room, the pond)
    if (enter && active) {
      if (active.inst.hide) active.inst.hide();
      // let go of any hover or focus in the outgoing layer (hidden elements fire no pointerleave)
      active.layer.querySelectorAll('button').forEach(b => { if (b._release) b._release(); });
      active.layer.hidden = true;
    }
    active = next;
    if (enter) {
      next.layer.hidden = false; // shown first, so a scene can measure its own HTML in resize()
      V6.screen = null; // force fit to rebuild the buffer at the scene's zoom
      fit();
    }
    if (next.inst.show) next.inst.show(view, params || {}, { enter, from });
    return next.inst;
  };

  /* ---------------------------------------------------------------- loop */
  V6.fps = 30;
  V6.t = 0;
  let last = 0, running = false;
  const frameHooks = [];
  /** run fn(t, dt) after each frame is drawn (transitions, debug) */
  V6.afterFrame = fn => { frameHooks.push(fn); return () => { const i = frameHooks.indexOf(fn); if (i >= 0) frameHooks.splice(i, 1); }; };
  V6.frameCount = 0;
  function tick(now) {
    requestAnimationFrame(tick);
    if (!last) last = now;
    const step = 1000 / V6.fps;
    if (now - last < step - 2) return;
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (V6.motion) V6.t += dt;
    if (!V6.screen) fit();
    if (active && V6.screen) {
      try { active.inst.frame(V6.screen, V6.t, dt); } catch (e) { console.error(e); }
      ctx2d.putImageData(img, 0, 0);
      V6.frameCount++;
    }
    for (const fn of frameHooks.slice()) { try { fn(V6.t, dt); } catch (e) { console.error(e); } }
  }
  /** draw one frame now (for example right after a route change while motion is off) */
  V6.redraw = function () {
    if (active && V6.screen) { active.inst.frame(V6.screen, V6.t, 0); ctx2d.putImageData(img, 0, 0); }
  };

  /* ---------------------------------------------------------------- input */
  /* Every stage pointer event is also emitted as V6.emit('pointer', e) before
     the scene sees it (the easter egg listens there: egg.js), with the same
     { type, x, y, ui, ev } in art pixels of the scene's frame. */
  function pointerEvent(type, ev) {
    if (!active || !canvas) return;
    const a = V6.toArt(ev.clientX, ev.clientY);
    const ui2 = !!(ev.target && ev.target.closest && ev.target.closest('button, a, input, select, textarea, [role="dialog"], .hud, .panel, .card'));
    const e = { type, x: a.x, y: a.y, ui: ui2, ev };
    V6.emit('pointer', e);
    if (active.inst.pointer) active.inst.pointer(e);
  }

  /** start the engine on #stage (the wrapper), #screen (the canvas) and #ui */
  V6.boot = function () {
    if (running) return;
    root = document.getElementById('stage');
    canvas = document.getElementById('screen');
    ui = document.getElementById('ui');
    ctx2d = canvas.getContext('2d', { alpha: false });
    fit();
    addEventListener('resize', fit);
    if (window.matchMedia) {
      // devicePixelRatio changes (zoom, moving between displays)
      const watchDpr = () => {
        const m = matchMedia('(resolution: ' + (window.devicePixelRatio || 1) + 'dppx)');
        const fn = () => { fit(); watchDpr(); };
        if (m.addEventListener) m.addEventListener('change', fn, { once: true });
      };
      watchDpr();
    }
    const st = document.getElementById('stage'); if (st) st.addEventListener('scroll', () => { st.scrollTop = st.scrollLeft = 0; });      // it never scrolls: a browser without overflow: clip moves it to a focused target at the edge
    root.addEventListener('pointermove', e => pointerEvent('move', e));
    root.addEventListener('pointerdown', e => pointerEvent('down', e));
    root.addEventListener('pointerup', e => pointerEvent('up', e));
    root.addEventListener('pointerleave', e => pointerEvent('leave', e));
    document.addEventListener('keydown', ev => {
      if (!active || !active.inst.key) return;
      const t = ev.target;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      if (active.inst.key(ev)) ev.preventDefault();
    });
    // releases, for scenes that track held keys (the games); the shell stops
    // the keyups of keys typed in its own controls before they get here
    document.addEventListener('keyup', ev => {
      if (!active || !active.inst.keyup) return;
      const t = ev.target;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      if (active.inst.keyup(ev)) ev.preventDefault();
    });
    root.addEventListener('pointercancel', e => pointerEvent('up', e));
    running = true;
    requestAnimationFrame(tick);
  };

  /* -------------------------------------------------------------- export */
  Object.assign(V6, {
    BAYER, bay, clamp, lerp, rng, hash, ease, approach, frame,
    col, mix, rgbOf, hexOf, pack,
    Surface, sprite, outlined, make, recolor, toDataURL,
    grotonSky,
  });
})();
