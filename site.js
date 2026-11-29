/* EZCAM keynote edition. Every number shown comes from the paper. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const REL = 'assets/';
  const EZ = window.EZCAM_CONFIG || {};   // config.js; the fallbacks keep an older cached copy of it working
  const ezBase = () => (EZ.mediaBase ? EZ.mediaBase() : (EZ.MEDIA_BASE || ''));
  const ezAsset = rel => (EZ.assetUrl ? EZ.assetUrl(rel) : rel);
  const MEDIA = 'assets/web/overview/';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const saveData = !!(navigator.connection && navigator.connection.saveData);
  const canHover = matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---------- Navigation ---------- */
  const nav = $('#nav');
  const toggle = $('#menu-toggle');
  const menu = $('#menu');
  const closeMenu = () => { menu.hidden = true; toggle.setAttribute('aria-expanded', 'false'); toggle.setAttribute('aria-label', 'Open menu'); };
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.hidden = !open;
  });
  $$('a, button', menu).forEach(a => a.addEventListener('click', closeMenu));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });
  const navLinks = $$('.nav-links a');
  const chapterIO = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      navLinks.forEach(a => {
        const on = a.hash === '#' + entry.target.id;
        a.classList.toggle('active', on);
        if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      });
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  $$('.chapter').forEach(c => chapterIO.observe(c));

  /* ---------- Reveal on scroll + number counters ---------- */
  const fmt = (v, d) => d > 0 ? v.toFixed(d) : Math.round(v).toLocaleString('en-US');
  function countUp(el) {
    const target = parseFloat(el.dataset.count), d = parseInt(el.dataset.decimals || '0', 10);
    if (reduced || !isFinite(target)) { el.textContent = fmt(target, d); return; }
    const t0 = performance.now(), dur = 600;
    const step = now => {
      const k = clamp((now - t0) / dur);
      const e = 1 - Math.pow(1 - k, 4);
      el.textContent = fmt(target * e, d);
      if (k < 1) requestAnimationFrame(step); else el.textContent = fmt(target, d);
    };
    requestAnimationFrame(step);
  }
  const revealIO = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      el.classList.add('in');
      $$('[data-count]', el).forEach(c => { if (!c.dataset.done) { c.dataset.done = '1'; countUp(c); } });
      revealIO.unobserve(el);
    });
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0.01 });
  $$('.reveal').forEach(el => revealIO.observe(el));
  // counters that are not inside a .reveal element
  const countIO = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const c = entry.target;
      if (!c.dataset.done) { c.dataset.done = '1'; countUp(c); }
      countIO.unobserve(c);
    });
  }, { rootMargin: '0px 0px -10% 0px' });
  $$('[data-count]').forEach(c => { if (!c.closest('.reveal')) countIO.observe(c); });

  /* ---------- Motion from the film "The Autonomous Eye" ----------
     Small vanilla ports of the film's Remotion kits (kit/star, kit/viz, kit/bench, components/Chapter), which adapt
     WiseWong6/wise-motion (Apache-2.0). As in the film, every frame is a pure function of a local clock t (s). Each piece
     plays once, starts when it is well in view and pauses while it is off screen; under reduced motion it shows its final
     state, and without JS the plain HTML is the settled page. */
  const smooth = x => { const u = clamp(x); return u * u * (3 - 2 * u); };
  const sstep = (a, b, x) => smooth((x - a) / (b - a));
  const cubicOut = x => 1 - Math.pow(1 - clamp(x), 3);
  const expoOut = x => { const u = clamp(x); return u >= 1 ? 1 : 1 - Math.pow(2, -10 * u); };
  const inOutCubic = x => { const u = clamp(x); return u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
  const softOut = x => { // the film's soft landing, cubic-bezier(.19, 1, .22, 1)
    const u = clamp(x);
    if (u <= 0 || u >= 1) return u;
    const bx = s => 3 * (1 - s) * (1 - s) * s * .19 + 3 * (1 - s) * s * s * .22 + s * s * s;
    let s = u;
    for (let i = 0; i < 10; i++) { const d = (bx(s + 1e-4) - bx(s - 1e-4)) / 2e-4; s = clamp(s - (bx(s) - u) / Math.max(1e-4, d)); }
    return 3 * (1 - s) * (1 - s) * s + 3 * (1 - s) * s * s + s * s * s;
  };
  const sq = x => x * x;
  // keyframe track with p^2 (3 - 2p) inside each segment: the Aperture kit's mechanical stop-and-go
  const keys = (p, tab) => {
    if (p <= tab[0][0]) return tab[0][1];
    for (let i = 1; i < tab.length; i++) if (p <= tab[i][0]) { const [a, va] = tab[i - 1], [b, vb] = tab[i]; return va + (vb - va) * smooth((p - a) / (b - a)); }
    return tab[tab.length - 1][1];
  };
  const IRIS = [[0, 0], [.3, .13], [.56, .19], [1, 1]];
  const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const rng = seed => { // seeded mulberry32, never Math.random: the same sky every time
    let a = (seed * 2654435761) | 0;
    const r = () => { a = (a + 0x6d2b79f5) | 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
    r.range = (lo, hi) => lo + (hi - lo) * r();
    r.gauss = () => Math.sqrt(-2 * Math.log(Math.max(1e-9, r()))) * Math.cos(2 * Math.PI * r());
    return r;
  };
  const noise2 = seed => { // seeded 2D gradient noise, about [-1, 1]
    const r = rng(seed + 77), p = new Uint8Array(256), perm = new Uint16Array(512), gx = new Float32Array(256), gy = new Float32Array(256);
    for (let i = 0; i < 256; i++) p[i] = i;
    for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)), k = p[i]; p[i] = p[j]; p[j] = k; }
    for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
    for (let i = 0; i < 256; i++) { const an = r() * Math.PI * 2; gx[i] = Math.cos(an); gy[i] = Math.sin(an); }
    return (x, y) => {
      const x0 = Math.floor(x), y0 = Math.floor(y), xf = x - x0, yf = y - y0, X = x0 & 255, Y = y0 & 255;
      const a = perm[X] + Y, b = perm[X + 1] + Y, g00 = perm[a], g01 = perm[a + 1], g10 = perm[b], g11 = perm[b + 1];
      const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10), v = yf * yf * yf * (yf * (yf * 6 - 15) + 10);
      const n00 = gx[g00] * xf + gy[g00] * yf, n10 = gx[g10] * (xf - 1) + gy[g10] * yf;
      const n01 = gx[g01] * xf + gy[g01] * (yf - 1), n11 = gx[g11] * (xf - 1) + gy[g11] * (yf - 1);
      const nx0 = n00 + u * (n10 - n00), nx1 = n01 + u * (n11 - n01);
      return (nx0 + v * (nx1 - nx0)) * 1.4142;
    };
  };
  const fbm = (nz, x, y, oct) => { let s = 0, a = 1, f = 1, n = 0; for (let i = 0; i < oct; i++) { s += a * nz(x * f + i * 17.13, y * f - i * 9.71); n += a; a *= .5; f *= 2.03; } return s / n; };
  // style writes only when a value changes (most of a timeline is holds)
  const css = (el, prop, v) => { const c = el._css || (el._css = {}); if (c[prop] !== v) { c[prop] = v; el.style[prop] = v; } };
  const mkCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  // backing-store scale: devicePixelRatio capped at 2 and the canvas capped at `cap` pixels
  const canvasScale = (w, h, cap) => { let s = Math.min(2, devicePixelRatio || 1); if (w * h * s * s > cap) s = Math.sqrt(cap / (w * h)); return s; };
  const rgbaOf = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  const sprites = new Map();
  const spriteOf = (key, S, paint) => { let c = sprites.get(key); if (!c) { c = mkCanvas(S, S); paint(c.getContext('2d'), S); sprites.set(key, c); } return c; };
  // soft round light with a white-hot centre (kit/star util glowSprite)
  const glowSprite = (c, core, tail) => spriteOf(`g${c}|${core}|${tail}`, 64, (g, S) => {
    const r = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(core, 'rgba(255,253,248,.92)'); r.addColorStop(core * 2.6, rgbaOf(c, .42));
    r.addColorStop(.5, rgbaOf(c, tail)); r.addColorStop(.78, rgbaOf(c, tail * .25)); r.addColorStop(1, rgbaOf(c, 0));
    g.fillStyle = r; g.fillRect(0, 0, S, S);
  });
  // thin four-point glint: tapered horizontal and vertical rays, a hot core (kit/star util crossSprite)
  const crossSprite = c => spriteOf(`x${c}`, 160, (g, S) => {
    g.setTransform(2, 0, 0, 2, S / 2, S / 2);
    const halo = g.createRadialGradient(0, 0, 0, 0, 0, 7);
    halo.addColorStop(0, 'rgba(255,255,255,1)'); halo.addColorStop(.16, rgbaOf(c, .9)); halo.addColorStop(.45, rgbaOf(c, .26)); halo.addColorStop(1, rgbaOf(c, 0));
    g.fillStyle = halo; g.fillRect(-7, -7, 14, 14);
    [0, Math.PI / 2].forEach(an => {
      g.save(); g.rotate(an);
      const ray = g.createLinearGradient(-38, 0, 38, 0);
      ray.addColorStop(0, rgbaOf(c, 0)); ray.addColorStop(.3, rgbaOf(c, .38)); ray.addColorStop(.47, 'rgba(255,255,255,.95)');
      ray.addColorStop(.53, 'rgba(255,255,255,.95)'); ray.addColorStop(.7, rgbaOf(c, .38)); ray.addColorStop(1, rgbaOf(c, 0));
      g.fillStyle = ray; g.beginPath(); g.moveTo(-38, 0); g.quadraticCurveTo(-2, -.28, 0, -1.05); g.quadraticCurveTo(2, -.28, 38, 0);
      g.quadraticCurveTo(2, .28, 0, 1.05); g.quadraticCurveTo(-2, .28, -38, 0); g.fill(); g.restore();
    });
    g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 1.1, 0, Math.PI * 2); g.fill();
  });

  // GlintSwarm: lights leave staggered, travel on seeded cubic curves (outward-bowing when the run is sideways) with
  // tapered trails, then land with a short cross glint and stay as stars, or vanish into their target
  const G_HOLD = .18, G_K = 8, G_AL = 16, G_WQ = [.62, .84, 1.06, 1.28];
  const GOLD = { glow: [242, 188, 80], trail: 'rgb(255,212,132)', halo: 'rgb(242,188,80)', star: [255, 220, 150], cross: [255, 228, 172] };
  const glide = x => { const u = Math.pow(clamp(x), .78); return u * u * u * (u * (u * 6 - 15) + 10); };
  function glintsBuild(origins, targets, starts, o) {
    const r = rng(o.seed || 1), n = Math.max(origins.length, targets.length), out = [], size = o.size;
    for (let i = 0; i < n; i++) {
      const [ox, oy] = origins[i % origins.length], [tx, ty] = targets[i % targets.length];
      const dx = tx - ox, dy = ty - oy, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
      const side = Math.abs(dx) > .2 * len && r() < .82 ? (dx > 0 ? -1 : 1) : r() < .5 ? -1 : 1;
      const b1 = side * len * r.range(.06, .28), b2 = side * len * r.range(-.04, .14);
      const appr = Math.min(.24 * len, r.range(.4, .92) * o.approach), up = dy <= 0 ? 1 : -1;
      const b = clamp(o.bright ? o.bright[i] : .22 + .78 * Math.pow(r(), 2.2)), sz = size * (.62 + .62 * b);
      out.push({ ox, oy, tx, ty, t0: starts[i], b, sz,
        ax: ox + dx * r.range(.1, .26) + nx * b1, ay: oy + dy * r.range(.36, .52) + ny * b1,
        bx: tx - dx * r.range(.05, .16) + nx * b2, by: ty + up * appr + ny * b2 * .5,
        dur: o.flight * r.range(.86, 1.14), tl: o.trail * r.range(.85, 1.15),
        wq: Math.max(0, Math.min(3, Math.round(((sz / size - .62) / .62) * 3))), fl: (.3 + .7 * Math.pow(b, 1.5)) * (r() < .045 ? 1 : .6), baked: false });
    }
    return out;
  }
  const gPos = (q, age, xs, ys, k) => {
    const u = glide((age - G_HOLD) / q.dur), v = 1 - u, a = v * v * v, b = 3 * v * v * u, c = 3 * v * u * u, d = u * u * u;
    xs[k] = a * q.ox + b * q.ax + c * q.bx + d * q.tx; ys[k] = a * q.oy + b * q.ay + c * q.by + d * q.ty;
  };
  const GX = new Float32Array(G_K + 1), GY = new Float32Array(G_K + 1);
  // settled stars go once into a layer that is drawn whole, so a finished sky costs one drawImage per frame
  function glintsBake(list, t, g, gain = 1) {
    const star = glowSprite(GOLD.star, .1, .12);
    for (const q of list) {
      if (q.baked || t - q.t0 - G_HOLD - q.dur < .6) continue;
      q.baked = true;
      const s = q.sz * (4.2 + 2.6 * q.b);
      g.globalAlpha = Math.min(1, (.3 + .7 * q.b) * .85 * gain); g.drawImage(star, q.tx - s / 2, q.ty - s / 2, s, s);
    }
    g.globalAlpha = 1;
  }
  function glintsDraw(g, list, t, o) {
    const size = o.size, vanish = !!o.vanish, gain = o.trailGain || 1, starGain = o.starGain || 1;
    const head = glowSprite(GOLD.glow, .07, .2), star = glowSprite(GOLD.star, .1, .12), cross = crossSprite(GOLD.cross);
    // 1. trails, batched into Path2D buckets by (segment, alpha level, width level)
    const buckets = new Map();
    for (const q of list) {
      const fly = t - q.t0 - G_HOLD;
      if (fly <= .02 || fly > q.dur + .5) continue;
      let ta = smooth(fly / .4) * (.35 + .65 * q.b) * (1 - smooth((fly - q.dur) / .45)) * gain;
      if (vanish) ta *= 1 - smooth((fly / q.dur - .7) / .3);
      if (ta < .02) continue;
      let m = 0;
      for (let k = 0; k <= G_K; k++) { const a = fly - k * q.tl / G_K; gPos(q, Math.max(0, a) + G_HOLD, GX, GY, k); m = k; if (a <= 0) break; }
      for (let k = 0; k < m; k++) {
        const aq = Math.round(ta * Math.pow(1 - (k + .5) / G_K, 2.2) * G_AL);
        if (aq <= 0) continue;
        const key = (k * (G_AL + 1) + aq) * 4 + q.wq;
        let p = buckets.get(key);
        if (!p) buckets.set(key, p = new Path2D());
        p.moveTo(GX[k], GY[k]); p.lineTo(GX[k + 1], GY[k + 1]);
      }
    }
    g.lineCap = 'butt';
    buckets.forEach((p, key) => {
      const wq = key % 4, rest = (key - wq) / 4, aq = rest % (G_AL + 1), k = (rest - aq) / (G_AL + 1);
      const w = size * G_WQ[wq] * Math.pow(1 - k / G_K, .85) + .25, a = aq / G_AL;
      g.strokeStyle = GOLD.halo; g.globalAlpha = a * .12; g.lineWidth = w * 3.4; g.stroke(p);
      g.strokeStyle = GOLD.trail; g.globalAlpha = Math.min(1, a * .62); g.lineWidth = w * .85; g.stroke(p);
    });
    // 2. stars still settling (the rest are baked)
    if (!vanish) for (const q of list) {
      if (q.baked) continue;
      const sa = smooth((t - q.t0 - G_HOLD - q.dur + .15) / .7);
      if (sa <= .003) continue;
      const s = q.sz * (4.2 + 2.6 * q.b);
      g.globalAlpha = Math.min(1, sa * (.3 + .7 * q.b) * .85 * starGain); g.drawImage(star, q.tx - s / 2, q.ty - s / 2, s, s);
    }
    // 3. heads
    for (const q of list) {
      const age = t - q.t0;
      if (age <= 0) continue;
      const u = (age - G_HOLD) / q.dur;
      if (u > 1.3) continue;
      let a = smooth(age / .22) * (.45 + .55 * q.b), s = q.sz * 7.5 * (.5 + .5 * smooth(age / .3));
      if (vanish) { a *= 1 - smooth((u - .68) / .32); s *= 1 - .5 * smooth((u - .6) / .4); }
      else { const land = smooth((u - .9) / .25); a *= 1 - land; s *= 1 - .4 * land; }
      if (a < .004) continue;
      gPos(q, age, GX, GY, 0);
      g.globalAlpha = Math.min(1, a); g.drawImage(head, GX[0] - s / 2, GY[0] - s / 2, s, s);
    }
    // 4. landing glints: 0.1 s up, about 1 s down
    if (!vanish) for (const q of list) {
      const arr = t - q.t0 - G_HOLD - q.dur;
      if (arr < 0 || arr > 1.3) continue;
      const e = smooth(arr / .1) * (1 - smooth((arr - .12) / .85)) * q.fl;
      if (e < .01) continue;
      const s = q.sz * (8 + 7 * q.b) * (.75 + .25 * e);
      g.globalAlpha = Math.min(1, e); g.drawImage(cross, q.tx - s / 2, q.ty - s / 2, s, s);
    }
    g.globalAlpha = 1;
  }
  // ShutterFlash: a white-gold core that flares and swells, three thin rings leaving 0.13 s apart
  function shutterFlash(g, x, y, u, sc) {
    if (u < 0 || u > 1.7) return;
    const op = g.globalCompositeOperation;
    g.globalCompositeOperation = 'screen';
    const disc = (r, stops, a) => {
      if (a <= .002) return;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      stops.forEach(([o, c]) => gr.addColorStop(o, c));
      g.globalAlpha = a; g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    };
    disc(sc * 70, [[0, 'rgba(255,250,240,.9)'], [.35, 'rgba(255,233,184,.35)'], [1, 'rgba(242,193,78,0)']], smooth(u / .05) * (1 - smooth((u - .02) / .5)));
    disc(sc * (24 + 310 * expoOut(u / 1.1)), [[0, 'rgba(255,255,255,1)'], [.2, 'rgba(255,246,223,.85)'], [.55, 'rgba(242,193,78,.3)'], [1, 'rgba(242,193,78,0)']],
      smooth(u / .07) * (1 - smooth((u - .06) / 1)));
    g.strokeStyle = '#fff6e2';
    for (let k = 0; k < 3; k++) {
      const q = clamp((u - .04 - k * .13) / 1.3);
      if (q <= 0 || q >= 1) continue;
      g.globalAlpha = smooth(q / .05) * Math.pow(1 - q, 1.6) * (.62 - .12 * k); g.lineWidth = Math.max(.8, 1.7 * (1 - .5 * q));
      g.beginPath(); g.arc(x, y, sc * (30 + 370 * expoOut(q * .9)), 0, Math.PI * 2); g.stroke();
    }
    g.globalAlpha = 1; g.globalCompositeOperation = op;
  }

  // Runs render(t) once: from when `el` is at least `start` in view to `end` s, pausing while it is off screen.
  // Reduced motion: render(end) once it is near. el._mo = { seek, pause, play } lets a debugger step the timeline.
  const motionResize = [];
  let motionRT = 0;
  addEventListener('resize', () => { clearTimeout(motionRT); motionRT = setTimeout(() => motionResize.forEach(f => f()), 180); });
  function playOnce(el, render, end, start = .3) {
    const E = typeof end === 'function' ? end : () => end;
    let t = 0, last = 0, raf = 0, on = false, begun = false, over = false, held = false;
    const tick = now => {
      raf = 0;
      if (!on || over) return;
      if (last) t += Math.min(.05, (now - last) / 1000);
      last = now;
      if (t >= E()) { t = E(); over = true; }
      render(t);
      if (over) io.disconnect(); else raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(([e]) => {
      if (reduced) { if (e.isIntersecting) { io.disconnect(); over = true; t = E(); render(t); } return; }
      if (!begun && e.intersectionRatio < start) return;
      begun = true; on = e.isIntersecting && !held; last = 0;
      if (on && !raf) raf = requestAnimationFrame(tick);
    }, reduced ? { rootMargin: '300px 0px' } : { threshold: [0, start] });
    const api = el._mo = {
      get t() { return t; }, get over() { return over; },
      seek(s) { t = clamp(s, 0, E()); render(t); },
      pause() { held = true; on = false; },
      play() { held = false; begun = on = true; last = 0; if (!raf && !over) raf = requestAnimationFrame(tick); }
    };
    if (!reduced) render(0);
    io.observe(el);
    return api;
  }

  /* ---------- The Autonomous Eye: film teaser ----------
     The task is typed into a glass input at 18 characters a second and sent; one ripple dissolves it and every letter
     leaves as gold light that flies into the aperture (Composer -> GlintSwarm); the shutter fires, the film's still opens
     through an iris from the aperture, and the title rises letter by letter over three gold segments (ShutterFlash,
     Aperture, Chapter). About 8.5 s, once. */
  const eye = $('#eye-stage');
  if (eye) {
    const q = s => $(s, eye);
    const task = q('.eye-task'), text = q('.eye-task-text'), glass = q('.eye-glass'), glow = q('.eye-glow'), label = q('.eye-task-label');
    const send = q('.eye-send'), sendOn = q('.eye-send i'), arrow = q('.eye-send svg'), caret = q('.eye-caret');
    const cv = q('.eye-glints'), ctx = cv.getContext('2d'), still = q('.eye-still'), ap = q('.eye-ap');
    const apCore = q('.eye-ap-core'), apIris = q('.eye-ap-iris'), apArc = q('.eye-ap-arc'), apPlay = q('.eye-ap-play');
    const title = q('.eye-title'), segs = $$('.eye-segs i', eye), meta = q('.eye-meta');
    const TASK = text.textContent.trim();
    const split = (s, wc, lc) => s.split(' ').map(w => `<span class="${wc}">${[...w].map(c => `<span class="${lc}">${c}</span>`).join('')}</span>`).join(' ');
    text.innerHTML = split(TASK, 'eye-word', 'eye-ch');
    title.innerHTML = split(title.textContent.trim(), 'eye-w', 'eye-l');
    const letters = $$('.eye-l', title), chEls = $$('.eye-ch', text);
    let ci = 0;
    const G = [...TASK].map(ch => ({ ch, el: ch === ' ' ? null : chEls[ci++] }));
    const INK = G.filter(g => g.el);
    // typing rhythm: uneven key intervals, a breath after spaces and full stops, (N - 1) / 18 s in all
    const CPS = 18, TYPE0 = 1.15, DIS = 1.2, FADE = .5 * DIS;
    const raw = G.map((g, i) => {
      if (!i) return 0;
      const p = G[i - 1].ch;
      let w = .62 + .76 * hash(i * 7.31 + 3.7);
      if (p === ' ') w *= 1.3;
      if (',;:'.includes(p)) w *= 1.9;
      if ('.!?'.includes(p)) w *= 2.4;
      return w;
    });
    const unit = (G.length - 1) / CPS / raw.reduce((a, b) => a + b, 0);
    let acc = TYPE0;
    G.forEach((g, i) => { acc += raw[i] * unit; g.at = acc; });
    const SEND = G[G.length - 1].at + .45, RIPPLE = SEND + .12, OUT = RIPPLE + .78 * DIS;
    let geo = null, swarm = [], arrivals = [], SHUT = RIPPLE + 2.1, painted = false;
    const END = () => SHUT + 2.05;
    // hairline border traced from the top centre to the bottom centre, both ways, with a brighter travelling head
    const NS = 'http://www.w3.org/2000/svg', trace = document.createElementNS(NS, 'svg'), tp = [];
    trace.setAttribute('class', 'eye-trace');
    for (let i = 0; i < 6; i++) { const p = document.createElementNS(NS, 'path'); p.setAttribute('pathLength', '1'); p.setAttribute('class', ['tb', 'tf', 'th'][i % 3]); trace.append(p); tp.push(p); }
    task.insertBefore(trace, label);
    const half = (w, h, r, side) => {
      const x0 = .5, y0 = .5, x1 = w - .5, y1 = h - .5, rr = Math.max(1, r - .5), mx = w / 2;
      return side > 0 ? `M${mx} ${y0}H${x1 - rr}A${rr} ${rr} 0 0 1 ${x1} ${y0 + rr}V${y1 - rr}A${rr} ${rr} 0 0 1 ${x1 - rr} ${y1}H${mx}`
        : `M${mx} ${y0}H${x0 + rr}A${rr} ${rr} 0 0 0 ${x0} ${y0 + rr}V${y1 - rr}A${rr} ${rr} 0 0 0 ${x0 + rr} ${y1}H${mx}`;
    };
    // the aperture's iris: a hexagonal opening whose sides run on to the rim as blade edges
    const irisD = (ro, th) => {
      const V = [];
      for (let k = 0; k < 6; k++) V.push([ro * Math.cos(th + k * Math.PI / 3), ro * Math.sin(th + k * Math.PI / 3)]);
      let d = 'M44 0A44 44 0 1 0-44 0A44 44 0 1 0 44 0ZM' + V.map(v => v[0].toFixed(2) + ' ' + v[1].toFixed(2)).join('L') + 'Z';
      for (let k = 0; k < 6; k++) {
        const [x0, y0] = V[k], [x1, y1] = V[(k + 1) % 6], L = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / L, uy = (y1 - y0) / L;
        const b = x1 * ux + y1 * uy, s = Math.max(0, -b + Math.sqrt(Math.max(0, b * b - (x1 * x1 + y1 * y1 - 44 * 44))));
        d += `M${x1.toFixed(2)} ${y1.toFixed(2)}L${(x1 + ux * s).toFixed(2)} ${(y1 + uy * s).toFixed(2)}`;
      }
      return d;
    };
    const setIris = d => { if (apIris._d !== d) { apIris._d = d; apIris.setAttribute('d', d); } };
    const measure = () => {
      const W = eye.clientWidth, H = eye.clientHeight, cs = getComputedStyle(task), fs = parseFloat(cs.fontSize) || 20;
      const tx = task.offsetLeft, ty = task.offsetTop, ox = text.offsetLeft, oy = text.offsetTop;
      INK.forEach(g => { g.x0 = ox + g.el.offsetLeft; g.x1 = g.x0 + g.el.offsetWidth; g.y = oy + g.el.offsetTop; g.h = g.el.offsetHeight; });
      G.forEach((g, i) => { if (!g.el) { const p = G[i - 1], n = G[i + 1]; g.x0 = p.x1; g.y = p.y; g.h = p.h; g.x1 = n && n.y === p.y ? n.x0 : p.x1 + .28 * fs; } });
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      INK.forEach(g => { x0 = Math.min(x0, g.x0); x1 = Math.max(x1, g.x1); y0 = Math.min(y0, g.y); y1 = Math.max(y1, g.y + g.h); });
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
      let dMax = 1;
      INK.forEach(g => {
        g.cx = (g.x0 + g.x1) / 2; g.cy = g.y + g.h / 2; g.dist = Math.hypot(g.cx - cx, g.cy - cy);
        g.ux = g.dist > 1 ? (g.cx - cx) / g.dist : 0; g.uy = g.dist > 1 ? (g.cy - cy) / g.dist : 0;
        dMax = Math.max(dMax, g.dist + (g.x1 - g.x0) / 2);
      });
      const speed = dMax / (.5 * DIS);
      INK.forEach(g => { g.rel = RIPPLE + g.dist / speed; });
      const apR = ap.offsetWidth / 2, ax = ap.offsetLeft + apR, ay = ap.offsetTop + apR, sd = send.offsetWidth;
      // two glints per letter, each leaving as the ripple reaches its letter
      const org = [], tgt = [], st = [];
      INK.forEach((g, j) => {
        for (let m = 0; m < 2; m++) {
          org.push([tx + g.cx + (hash(j * 13.13 + m * 1.71) - .5) * (g.x1 - g.x0) * .72, ty + g.cy + (hash(j * 5.37 + m * 9.13) - .5) * fs * .5]);
          tgt.push([ax + (hash(j * 3.31 + m * 2.2) - .5) * apR * .35, ay + (hash(j * 7.73 + m * 4.1) - .5) * apR * .35]);
          st.push(g.rel + (m ? .03 + .05 * hash(j * 3.1 + m * 7.7) : 0));
        }
      });
      const size = clamp(W / 560, 1.5, 2.2);
      swarm = glintsBuild(org, tgt, st, { seed: 5, flight: 1, size, trail: .4, approach: 70 });
      arrivals = swarm.map(s => s.t0 + G_HOLD + s.dur).sort((a, b) => a - b);
      SHUT = arrivals[arrivals.length - 1] + .04;
      const tw = task.offsetWidth, th = task.offsetHeight, rad = parseFloat(cs.borderTopLeftRadius) || 16;
      trace.setAttribute('viewBox', `0 0 ${tw} ${th}`);
      tp.forEach((p, i) => p.setAttribute('d', half(tw, th, rad, i < 3 ? 1 : -1)));
      const s = canvasScale(W, H, 2.2e6);
      cv.width = Math.round(W * s); cv.height = Math.round(H * s);
      geo = { W, H, fs, k: fs / 34, tx, ty, cx, cy, speed, ax, ay, sx: tx + send.offsetLeft + sd / 2, sy: ty + send.offsetTop + sd / 2, sd, s, size,
        R: Math.hypot(Math.max(ax, W - ax), Math.max(ay, H - ay)) + 4, sc: clamp(W / 1700, .3, .62) };
      painted = false;
    };
    motionResize.push(() => { if (geo && eye.clientWidth !== geo.W && !(eye._mo && eye._mo.over)) geo = null; });
    if (document.fonts) document.fonts.ready.then(() => { if (!(eye._mo && eye._mo.over)) geo = null; });
    const ready = () => { // before it plays: everything waits off stage
      css(task, 'opacity', '0'); css(caret, 'opacity', '0');
      INK.forEach(g => css(g.el, 'opacity', '0'));
      css(still, 'clipPath', 'circle(0px at 50% 56%)');
      css(ap, 'opacity', '0'); css(apPlay, 'opacity', '0'); css(apCore, 'opacity', '0'); css(apArc, 'opacity', '1');
      css(apArc, 'strokeDasharray', '0 1'); setIris(irisD(8, .9));
      letters.forEach(l => css(l, 'transform', 'translateY(112%)'));
      segs.forEach(s => css(s, 'transform', 'scaleX(0)'));
      css(meta, 'opacity', '0');
    };
    const settle = () => { // the final card, the same as the plain HTML
      css(task, 'visibility', 'hidden'); css(still, 'clipPath', ''); css(ap, 'opacity', '');
      css(apPlay, 'opacity', ''); css(apPlay, 'transform', ''); css(apCore, 'opacity', '0'); css(apArc, 'opacity', '0'); setIris('');
      letters.forEach(l => css(l, 'transform', ''));
      segs.forEach(s => css(s, 'transform', ''));
      css(meta, 'opacity', ''); css(meta, 'transform', '');
      if (cv.width > 1) cv.width = cv.height = 1;
      painted = false; geo = null;
    };
    const TXT = [244, 240, 232], HOT = [255, 236, 186];
    const render = t => {
      if (t >= END()) return settle();
      if (t <= 0) return ready();
      if (!geo) measure();
      const { fs, k } = geo;
      // 1. the glass input: border traced in, glass filling behind it as it rises; it fades once the text is gone
      const outQ = smooth((t - OUT) / .8);
      css(task, 'visibility', outQ >= 1 ? 'hidden' : '');
      if (outQ < 1) {
        css(task, 'opacity', (1 - outQ).toFixed(3));
        css(task, 'transform', `translateY(${((1 - softOut((t - .1) / 1.2)) * 18 * k + outQ * 6 * k).toFixed(2)}px)`);
        css(glass, 'opacity', smooth((t - .2) / 1).toFixed(3));
        const tr = inOutCubic(t / 1.05), fresh = .32 * (1 - smooth((t - .95) / .6)), hd = tr > 0 && tr < 1 ? 1 - smooth((tr - .78) / .22) : 0;
        for (let i = 0; i < 6; i += 3) {
          css(tp[i], 'strokeDasharray', `${tr.toFixed(4)} 1`);
          css(tp[i + 1], 'strokeDasharray', `${tr.toFixed(4)} 1`); css(tp[i + 1], 'opacity', fresh.toFixed(3));
          css(tp[i + 2], 'strokeDashoffset', (.08 - tr).toFixed(4)); css(tp[i + 2], 'opacity', hd.toFixed(3));
        }
        css(label, 'opacity', softOut((t - .6) / .8).toFixed(3));
        // send: turns gold on the first letter, is pressed once; its ring is drawn on the canvas
        const act = softOut((t - G[0].at - .02) / .45) * (1 - smooth((t - SEND - .4) / .6)), pq = clamp((t - SEND) / .3);
        css(send, 'opacity', softOut((t - .7) / .8).toFixed(3));
        css(send, 'transform', pq > 0 && pq < 1 ? `scale(${(1 - .08 * Math.sin(Math.PI * pq)).toFixed(4)})` : '');
        css(sendOn, 'opacity', act.toFixed(3));
        css(arrow, 'stroke', `rgba(${Math.round(244 - 222 * act)},${Math.round(240 - 222 * act)},${Math.round(232 - 222 * act)},${(.38 + .62 * act).toFixed(3)})`);
        const sg = clamp((t - SEND) / 1.3);
        css(glow, 'opacity', sg > 0 && sg < 1 ? (Math.sin(Math.PI * Math.pow(sg, .6)) * .12).toFixed(3) : '0');
        // caret: glides behind the newest letter, blinks while idle, leaves when the task is sent
        let n = -1;
        while (n + 1 < G.length && G[n + 1].at <= t) n++;
        const last = n >= 0 ? G[n] : null, prev = n > 0 ? G[n - 1] : null, ln = last || G[0];
        const from = last ? (prev && prev.y === last.y ? prev.x1 : last.x0) : G[0].x0;
        const x = last ? from + (last.x1 - from) * cubicOut((t - last.at) / .08) : G[0].x0;
        const idle = t >= G[0].at - .05 && t <= G[G.length - 1].at + .35 ? 1 : clamp(.5 + 2.2 * Math.cos(2 * Math.PI * (t - .6) / 1.1));
        css(caret, 'opacity', (smooth((t - .9) / .3) * (1 - smooth((t - SEND) / .14)) * idle).toFixed(3));
        css(caret, 'transform', `translate(${(x + fs * .05).toFixed(1)}px,${(ln.y + (ln.h - fs * 1.12) / 2).toFixed(1)}px)`);
        // letters: typed with a soft lift; then one ripple from the text centre refracts, warms, blurs and fades them
        const wa = t - RIPPLE, wave = wa > 0 && wa < DIS + .9
          ? { R: geo.speed * wa, sig: fs * (.85 + .6 * wa), lam: fs * 1.35 * (1 + .4 * wa), A: smooth(wa / .12) * Math.exp(-1.05 * wa) * (1 - smooth((wa - DIS) / .85)) } : null;
        for (const g of INK) {
          const tau = t - g.rel, dq = smooth(tau / FADE);
          if (t < g.at || dq >= .999) { css(g.el, 'opacity', '0'); continue; }
          const pin = smooth((t - g.at) / .16);
          let dx = 0, dy = (1 - softOut((t - g.at) / .34)) * 5 * k, sx = 1, sy = 1, blur = (1 - pin) * 2.2 * k, col = '', sh = 'none';
          if (wave) {
            const xw = g.dist - wave.R, z = xw / wave.sig;
            if (z > -3.2 && z < 3.2) {
              const e = wave.A * Math.exp(-z * z), ph = 2 * Math.PI * xw / wave.lam;
              const slope = e * (-(z * wave.lam) / (Math.PI * wave.sig) * Math.cos(ph) - Math.sin(ph)), hgt = e * Math.cos(ph);
              dx += g.ux * slope * fs * .09; dy += g.uy * slope * fs * .09 - hgt * fs * .05; sx = 1 - .04 * hgt; sy = 1 + .08 * hgt;
            }
          }
          if (tau > 0) {
            dx += g.ux * 6 * k * dq; dy -= 5 * k * dq; blur += 5.5 * k * smooth(tau / (.7 * FADE));
            const m = smooth(tau / (.4 * FADE));
            col = `rgb(${Math.round(TXT[0] + (HOT[0] - TXT[0]) * m)},${Math.round(TXT[1] + (HOT[1] - TXT[1]) * m)},${Math.round(TXT[2] + (HOT[2] - TXT[2]) * m)})`;
            const gl = Math.sin(Math.PI * clamp(tau / (.75 * FADE))) * .85;
            if (gl > .01) sh = `0 0 ${(fs * .4).toFixed(1)}px rgba(242,193,78,${gl.toFixed(3)})`;
          }
          css(g.el, 'opacity', (pin * (1 - dq)).toFixed(3));
          css(g.el, 'transform', `translate(${dx.toFixed(2)}px,${dy.toFixed(2)}px) scale(${sx.toFixed(4)},${sy.toFixed(4)})`);
          css(g.el, 'filter', blur > .05 ? `blur(${blur.toFixed(2)}px)` : 'none');
          css(g.el, 'color', col);
          css(g.el, 'textShadow', sh);
        }
      }
      // 2. light on one canvas: the send ring, the glints, the shutter flash, the edge of the opening iris
      const so = t - SHUT, rq = clamp((t - SEND - .03) / .9), ip = (so - .05) / 1.3;
      const lit = (rq > 0 && rq < 1) || (t > RIPPLE && so < 1.7);
      if (lit || painted) {
        const g = ctx;
        g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
        g.clearRect(0, 0, cv.width, cv.height);
        painted = lit;
        if (lit) {
          g.setTransform(geo.s, 0, 0, geo.s, 0, 0);
          if (rq > 0 && rq < 1) {
            g.globalAlpha = .8 * Math.pow(1 - rq, 1.6) * smooth(rq / .06); g.strokeStyle = '#f2c14e'; g.lineWidth = 1.5;
            g.beginPath(); g.arc(geo.sx, geo.sy, geo.sd / 2 + fs * 1.75 * cubicOut(rq), 0, Math.PI * 2); g.stroke();
          }
          g.globalCompositeOperation = 'lighter';
          glintsDraw(g, swarm, t, { size: geo.size, vanish: true });
          shutterFlash(g, geo.ax, geo.ay, so, geo.sc);
          if (ip > 0 && ip < 1) {
            const r = geo.R * keys(ip, IRIS), ea = smooth(ip / .08) * (1 - smooth((ip - .72) / .26));
            g.strokeStyle = 'rgb(255,226,170)';
            g.globalAlpha = .14 * ea; g.lineWidth = 6; g.beginPath(); g.arc(geo.ax, geo.ay, r, 0, Math.PI * 2); g.stroke();
            g.globalAlpha = .9 * ea; g.lineWidth = 1.6; g.stroke();
          }
          g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
        }
      }
      // 3. the still opens through an iris centred on the aperture (Aperture, 'iris')
      css(still, 'clipPath', ip >= 1 ? '' : `circle(${ip > 0 ? (geo.R * keys(ip, IRIS)).toFixed(1) : 0}px at ${geo.ax.toFixed(1)}px ${geo.ay.toFixed(1)}px)`);
      // 4. the aperture: a gold arc fills as the light arrives, the pupil glows, the iris opens at the shutter
      css(ap, 'opacity', softOut((t - .6) / .9).toFixed(3));
      let f = 0;
      while (f < arrivals.length && arrivals[f] <= t) f++;
      let pulse = 0;
      for (let i = Math.max(0, f - 10); i < f; i++) pulse += clamp(1 - (t - arrivals[i]) / .3);
      const fr = f / arrivals.length, open = cubicOut(so / .55), gone = smooth(so / .5);
      css(apCore, 'opacity', (so < 0 ? clamp(.1 + .5 * fr + .15 * pulse) : .9 * (1 - gone)).toFixed(3));
      setIris(open >= 1 ? '' : irisD(8 + 5 * fr + 44 * open, .9 * (1 - open) + .3 * fr));
      css(apArc, 'strokeDasharray', `${(fr * .999).toFixed(4)} 1`); css(apArc, 'opacity', (1 - gone).toFixed(3));
      const pe = smooth((so - .2) / .45);
      css(apPlay, 'opacity', pe.toFixed(3)); css(apPlay, 'transform', pe < 1 ? `scale(${(.6 + .4 * pe).toFixed(3)})` : '');
      // 5. the title rises letter by letter out of its clip, three gold segments follow (Chapter)
      const T0 = SHUT + .45;
      letters.forEach((l, i) => { const p = softOut((t - T0 - .04 * i) / .8); css(l, 'transform', p >= 1 ? '' : `translateY(${((1 - p) * 112).toFixed(1)}%)`); });
      segs.forEach((s, i) => { const p = cubicOut((t - T0 - .5 - .16 * i) / .7); css(s, 'transform', p >= 1 ? '' : `scaleX(${p.toFixed(4)})`); });
      const me = softOut((t - T0 - .8) / .7);
      css(meta, 'opacity', me.toFixed(3)); css(meta, 'transform', `translateY(${((1 - me) * 8).toFixed(2)}px)`);
    };
    playOnce(eye, render, END, .35);
  }

  /* ---------- Aperture reveals: a few key pictures open through an iris as they enter view (film: kit/bench Aperture) ---------- */
  function irisReveal(box, pic, cx, cy, dur = 1.3) {
    if (!box || !pic) return;
    let edge = null, ring = null, R = 0, X = 0, Y = 0;
    playOnce(box, t => {
      const p = t / dur;
      if (p >= 1) { css(pic, 'clipPath', ''); if (edge) { edge.remove(); edge = null; } return; }
      if (!t || !R) { const w = box.clientWidth, h = box.clientHeight; X = cx * w; Y = cy * h; R = Math.hypot(Math.max(X, w - X), Math.max(Y, h - Y)) + 4; }
      const r = R * keys(p, IRIS), ea = smooth(p / .08) * (1 - smooth((p - .72) / .26));
      css(pic, 'clipPath', `circle(${r.toFixed(1)}px at ${X.toFixed(1)}px ${Y.toFixed(1)}px)`);
      if (ea > .002 && !edge) {
        edge = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        edge.setAttribute('class', 'iris-edge'); edge.setAttribute('aria-hidden', 'true');
        edge.innerHTML = '<circle stroke-width="6" stroke-opacity=".14"/><circle stroke-width="1.6" stroke-opacity=".9"/>';
        box.append(edge);
        ring = [...edge.children];
      }
      if (edge) {
        edge.setAttribute('viewBox', `0 0 ${box.clientWidth} ${box.clientHeight}`);
        ring.forEach(c => { c.setAttribute('cx', X.toFixed(1)); c.setAttribute('cy', Y.toFixed(1)); c.setAttribute('r', r.toFixed(1)); });
        edge.style.opacity = ea.toFixed(3);
      }
    }, dur, .35);
  }
  const gf = $('.games-film');
  if (gf) irisReveal(gf, $('img', gf), .5, .46);
  /* ---------- Real Flight film card: a gold line wipes the picture in, then a viewfinder snaps onto it (film: LineWipe, Snap) ---------- */
  function lineWipeReveal(box) {
    const pic = $('img', box), line = $('.rf-wipe', box), vf = $('.rf-vf', box);
    if (!pic || !line || !vf) return;
    playOnce(box, t => {
      const w = inOutCubic(t / 1.2);
      css(pic, 'clipPath', w < 1 ? `inset(0 ${(100 - 100 * w).toFixed(2)}% 0 0)` : '');
      css(line, 'transform', `translateX(${(w * box.clientWidth).toFixed(1)}px)`);
      css(line, 'opacity', (sstep(0, .08, t) * (1 - sstep(1.1, 1.35, t))).toFixed(3));
      const s = softOut((t - 1.0) / .75);
      css(vf, 'opacity', (sstep(1.0, 1.2, t) * (1 - .4 * sstep(2.0, 2.5, t))).toFixed(3));
      css(vf, 'transform', `scale(${(1.07 - .07 * s).toFixed(4)})`);
      vf.style.setProperty('--ok', (sstep(1.6, 1.72, t) * (1 - sstep(1.9, 2.3, t))).toFixed(3));
    }, 2.6, .35);
  }
  const rgf = $('#real .games-film');
  if (rgf) lineWipeReveal(rgf);
  /* ---------- 11-12c Behind the Trajectories card: the wall of end frames assembles tile by tile from the centre, then one
     gold route climbs through the tiles to the end frame, which is framed and pulses (film: the wall, Search). `.btt-film._mo` ---------- */
  const btt = $('.btt-film');
  if (btt) {
    const cv = $('.btt-tiles', btt), g = cv.getContext('2d'), sv = $('.btt-route', btt);
    const C = 16, R = 9, U = 100, V = 100;                    // cells of the card picture in the 1600 x 900 viewBox
    // the route climbs the right side, clear of the play button and the title, to the end frame at col 11, row 1 (card.py END)
    const STOPS = [[15, 8], [13, 7], [14, 5], [12, 4], [13, 2], [11, 1]].map(([c, r]) => [(c + .5) * U, (r + .5) * V]);
    const END = STOPS[STOPS.length - 1];
    // a smooth path through the stops (Catmull-Rom as cubic Beziers)
    let d = `M ${STOPS[0][0]} ${STOPS[0][1]}`;
    for (let i = 0; i < STOPS.length - 1; i++) {
      const p0 = STOPS[Math.max(0, i - 1)], p1 = STOPS[i], p2 = STOPS[i + 1], p3 = STOPS[Math.min(STOPS.length - 1, i + 2)];
      d += ` C ${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)} ${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)} ${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0]} ${p2[1]}`;
    }
    sv.innerHTML = `<path class="btt-glow" pathLength="1" d="${d}"/><path class="btt-line" pathLength="1" d="${d}"/>`
      + STOPS.slice(0, -1).map(([x, y]) => `<circle class="btt-stop" cx="${x}" cy="${y}" r="9"/>`).join('')
      + `<rect class="btt-ring" x="${END[0] - U / 2}" y="${END[1] - V / 2}" width="${U}" height="${V}" rx="6"/>`
      + `<rect class="btt-end" x="${END[0] - U / 2}" y="${END[1] - V / 2}" width="${U}" height="${V}" rx="6"/><circle class="btt-pen" r="11"/>`;
    const glow = $('.btt-glow', sv), line = $('.btt-line', sv), stops = $$('.btt-stop', sv), ring = $('.btt-ring', sv), endR = $('.btt-end', sv), head = $('.btt-pen', sv);
    const LEN = line.getTotalLength();
    const frac = STOPS.map((_, i) => i / (STOPS.length - 1));
    // every tile opens from the centre outward, with a little disorder
    const delay = [];
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
      const dist = Math.hypot((c + .5 - 8.5) / 8.5, (r + .5 - 4.5) / 4.5) / Math.SQRT2;
      delay.push(.12 + 1.05 * dist + .3 * hash(r * 16 + c + 7));
    }
    const T_TILES = 2.0, T_ROUTE = 1.7, T_DRAW = 1.9, T_END = T_ROUTE + T_DRAW, DUR = T_END + 1.3;
    const render = t => {
      const w = btt.clientWidth, h = btt.clientHeight, dpr = Math.min(2, devicePixelRatio || 1);
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
      g.clearRect(0, 0, cv.width, cv.height);
      if (t < T_TILES) {
        const cw = cv.width / C, ch = cv.height / R;
        for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
          const q = clamp((t - delay[r * C + c]) / .42);
          if (q >= 1) continue;
          g.fillStyle = `rgba(16,16,18,${(1 - smooth(q)).toFixed(3)})`;
          g.fillRect(Math.floor(c * cw), Math.floor(r * ch), Math.ceil(cw) + 1, Math.ceil(ch) + 1);
          if (q > 0) { g.fillStyle = `rgba(255,214,140,${(.34 * Math.sin(Math.PI * q)).toFixed(3)})`; g.fillRect(c * cw + 1, r * ch + 1, cw - 2, ch - 2); }
        }
      }
      const p = inOutCubic((t - T_ROUTE) / T_DRAW), rest = 1 - .35 * sstep(DUR - .8, DUR, t);
      css(line, 'strokeDashoffset', (1 - p).toFixed(4)); css(glow, 'strokeDashoffset', (1 - p).toFixed(4));
      css(sv, 'opacity', (p > 0 ? rest : 0).toFixed(3));
      stops.forEach((s, i) => css(s, 'opacity', sstep(frac[i] - .02, frac[i] + .04, p + (i ? 0 : .05)).toFixed(3)));
      const pt = line.getPointAtLength(LEN * p);
      head.setAttribute('cx', pt.x.toFixed(1)); head.setAttribute('cy', pt.y.toFixed(1));
      css(head, 'opacity', (p > 0 && p < 1 ? 1 : 0).toFixed(0));
      const a = sstep(T_END - .1, T_END + .25, t), k = clamp((t - T_END) / 1.0);
      css(endR, 'opacity', a.toFixed(3));
      css(ring, 'opacity', (k > 0 && k < 1 ? .9 * (1 - k) : 0).toFixed(3));
      css(ring, 'transform', `scale(${(1 + 1.5 * cubicOut(k)).toFixed(3)})`);
    };
    playOnce(btt, render, DUR, .35);
    motionResize.push(() => { if (btt._mo) btt._mo.seek(btt._mo.t); });
  }
  const fsi = $('.frame-spec-img');
  if (fsi) irisReveal(fsi, $('img', fsi), .5, .5);

  /* ---------- Hero: one cross-flare light sweep across the title after load ---------- */
  const heroTitle = $('#hero-title');
  if (heroTitle && !reduced) {
    let swept = false;
    const sweep = () => {
      if (swept || scrollY > innerHeight * .4 || document.hidden) return;
      swept = true;
      const sheen = document.createElement('span');
      sheen.className = 'hero-sheen'; sheen.setAttribute('aria-hidden', 'true'); sheen.innerHTML = heroTitle.innerHTML;
      const flare = document.createElement('span');
      flare.className = 'hero-flare'; flare.setAttribute('aria-hidden', 'true');
      const tail = $('.grad-warm', heroTitle), rg = document.createRange();
      rg.selectNodeContents(tail);
      const rs = rg.getClientRects(), lr = rs[rs.length - 1], hr = heroTitle.getBoundingClientRect();
      if (lr) { flare.style.left = `${(lr.right - hr.left).toFixed(1)}px`; flare.style.top = `${(lr.top - hr.top + lr.height * .52).toFixed(1)}px`; }
      heroTitle.append(sheen, flare);
      flare.addEventListener('animationend', e => { if (e.target === flare && !e.pseudoElement) { sheen.remove(); flare.remove(); } });
    };
    const loaded = new Promise(r => { if (document.readyState === 'complete') r(); else addEventListener('load', r, { once: true }); });
    Promise.race([Promise.all([loaded, document.fonts ? document.fonts.ready : null]), new Promise(r => setTimeout(r, 3000))]).then(() => setTimeout(sweep, 350));
  }

  /* ---------- Hero video ---------- */
  const hero = $('#top');
  const heroVideo = $('#hero-video');
  const heroStart = parseFloat(heroVideo.dataset.start || '0');
  let heroVisible = true;
  function heroPlay() {
    if (reduced || saveData || !heroVisible || document.hidden || $('#media-dialog').open) return;
    if (!heroVideo.getAttribute('src')) { heroVideo.src = ezAsset(heroVideo.dataset.src); heroVideo.load(); }
    heroVideo.play().catch(() => {});
  }
  heroVideo.addEventListener('loadedmetadata', () => { if (heroVideo.duration > heroStart + 2) heroVideo.currentTime = heroStart; });
  heroVideo.addEventListener('playing', () => heroVideo.classList.add('ready'));
  // an intro-skipping start point needs a manual loop; a loop made for the hero (start 0) uses the native one
  heroVideo.addEventListener('timeupdate', () => { if (heroStart > 0 && heroVideo.duration && heroVideo.currentTime > heroVideo.duration - 0.6) heroVideo.currentTime = heroStart; });
  heroVideo.addEventListener('error', () => heroVideo.classList.remove('ready'));
  new IntersectionObserver(e => { heroVisible = e[0].isIntersecting; if (heroVisible) heroPlay(); else heroVideo.pause(); }, { threshold: 0.02 }).observe(hero);
  if (document.readyState === 'complete') heroPlay(); else addEventListener('load', heroPlay, { once: true });

  /* ---------- Manifesto: words light up with scroll ---------- */
  const manifesto = $('#manifesto');
  const mText = $('.manifesto-text', manifesto);
  const words = mText.textContent.trim().split(/\s+/);
  mText.setAttribute('aria-label', mText.textContent.trim());
  mText.innerHTML = words.map(w => `<span class="w" aria-hidden="true">${w} </span>`).join('');
  const wordEls = $$('.w', mText);
  let litCount = -1;

  /* ---------- Worlds rail ---------- */
  const rail = $('#worlds-rail');
  const prev = $('#rail-prev'), next = $('#rail-next');
  const cardStep = () => { const c = $('.world', rail); return c ? c.getBoundingClientRect().width + 18 : 400; };
  prev.addEventListener('click', () => rail.scrollBy({ left: -cardStep(), behavior: reduced ? 'auto' : 'smooth' }));
  next.addEventListener('click', () => rail.scrollBy({ left: cardStep(), behavior: reduced ? 'auto' : 'smooth' }));
  const railButtons = () => { prev.disabled = rail.scrollLeft < 8; next.disabled = rail.scrollLeft > rail.scrollWidth - rail.clientWidth - 8; };
  rail.addEventListener('scroll', railButtons, { passive: true });
  railButtons();
  $$('.world', rail).forEach(card => {
    let v = null;
    const start = () => {
      if (reduced || saveData) return;
      if (!v) {
        v = document.createElement('video');
        v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto';
        v.setAttribute('aria-hidden', 'true');
        v.src = ezAsset(card.dataset.video);
        const s = parseFloat(card.dataset.start || '0');
        v.addEventListener('loadedmetadata', () => { if (v.duration > s + 2) v.currentTime = s; });
        v.addEventListener('playing', () => v.classList.add('on'));
        card.insertBefore(v, card.querySelector('.world-meta'));
      }
      v.play().catch(() => {});
    };
    const stop = () => { if (v) { v.pause(); v.classList.remove('on'); } };
    if (canHover) { card.addEventListener('pointerenter', start); card.addEventListener('pointerleave', stop); }
    card.addEventListener('focus', start); card.addEventListener('blur', stop);
  });

  /* ---------- Generic compare sliders ---------- */
  $$('[data-slider]').forEach(s => {
    const r = $('.slider-range', s);
    const set = () => { s.style.setProperty('--x', r.value + '%'); };
    r.addEventListener('input', set); set();
  });

  /* ---------- Path-check illustration ---------- */
  const pc = $('#pathcheck');
  if (pc) {
    const g = $('.cells', pc);
    const blocked = (x, y) => x >= 180 && x < 240 && y >= 60 && y < 140;
    let cells = '';
    for (let y = 20; y < 190; y += 20) for (let x = 20; x < 340; x += 20) {
      const inside = ((x - 180) ** 2) / (165 ** 2) + ((y - 105) ** 2) / (92 ** 2) < 1;
      if (inside && !blocked(x, y)) cells += `<rect x="${x + 1}" y="${y + 1}" width="18" height="18" rx="3"/>`;
    }
    g.innerHTML = cells;
    new IntersectionObserver(e => pc.classList.toggle('run', e[0].isIntersecting && !reduced), { threshold: 0.3 }).observe(pc);
  }

  /* ---------- EZCAM-Policy architecture diagram (Figure 7, drawn natively) ---------- */
  const arch = $('#arch');
  if (arch) {
    $('.tok', arch).innerHTML = '<i class="cls"></i>' + '<i></i>'.repeat(16);
    $('.dit-stack', arch).innerHTML = '<i></i>'.repeat(18);
    // 32 increments along a gentle arc; the first one is executed
    let dots = '<path d="M8 46 C 60 40, 120 18, 192 10" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="1.5" stroke-dasharray="3 4"/>';
    for (let k = 0; k < 32; k++) {
      const t = k / 31, x = 8 + 184 * t, y = 46 - 36 * Math.pow(t, 1.25);
      dots += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${k ? 2.1 : 4.6}" class="${k ? '' : 'first'}"/>`;
    }
    $('#arch-chunk').innerHTML = dots;
    new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { arch.classList.add('run'); o.disconnect(); } }, { threshold: 0.2 }).observe(arch);
  }

  // detailed diagram: drawn as blocks, animated as the closed loop it describes
  const archx = $('#archx');
  if (archx) {
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const box = (x, y, w, h, cls, extra = '') => `<rect x="${+x.toFixed(2)}" y="${+y.toFixed(2)}" width="${w}" height="${h}" class="${cls}"${extra}/>`;
    const put = (id, html) => { const g = $('#' + id); g.innerHTML = html; return g; };
    const chan = r => r < 3 ? 'c-p' : r < 9 ? 'c-r' : 'c-c'; // 3 translation, 6 rotation, 1 compatibility channel
    const reflow = el => el.getBoundingClientRect();
    const snap = (el, fn) => { el.classList.add('snap'); fn(); reflow(el); el.classList.remove('snap'); };
    let s = '';
    for (let g = 0; g < 4; g++) { // per frame: CLS + 4 x 4 grid tokens
      const x0 = 260 + g * 46;
      s += box(x0, 116, 38, 6, 'c-cls', ` rx="2" style="--i:${g * 17}"`);
      for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) s += box(x0 + c * 10, 126 + r * 10, 8, 8, 'c-tok', ` rx="2" style="--i:${g * 17 + 1 + r * 4 + c}"`);
    }
    put('ax-tok', s);
    s = ''; for (let k = 0; k < 16; k++) s += box(260 + k * 7.5, 300, 6, 10, 'c-dim', ` rx="1.5" style="--i:${k}"`);
    put('ax-proj', s);
    s = ''; for (let h = 0; h < 16; h++) s += box(500 + (h % 8) * 10, 100 + Math.floor(h / 8) * 10, 7, 7, 'c-head', ` rx="1.5" style="--i:${h}"`);
    put('ax-heads', s);
    s = ''; for (let k = 0; k < 18; k++) s += box(500, 132 + (17 - k) * 12, 170, 8, 'c-layer', ` rx="3" style="--i:${k}"`);
    put('ax-bars', s + '<text class="ax-tag" x="680" y="139">L18</text><text class="ax-tag" x="680" y="343">L1</text>');
    s = ''; for (let k = 0; k < 8; k++) s += box(500 + k * 16, 392, 12, 12, 'c-step on', ` rx="3" style="--k:${(.25 + .75 * k / 7).toFixed(2)}"`);
    const steps = [...put('ax-steps', s).children];
    s = ''; for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) s += box(558 + c * 5, -15 + r * 5, 4, 4, 'c-n', ` rx="1" style="opacity:${(.3 + .6 * rnd()).toFixed(2)}"`);
    put('ax-noisechip', s);
    s = ''; const blocked = ['4,0', '4,1', '5,1'];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) s += box(1000 + c * 23, 130 + r * 23, 20, 20, blocked.includes(c + ',' + r) ? 'c-block' : 'c-cell', ' rx="3"');
    put('ax-cells', s);

    // executed actions: one 10-channel column each; the newest slides in from the right
    const col = () => Array.from({ length: 10 }, (_, r) => r === 9 ? .6 : .55 + .45 * rnd());
    const actG = $('#ax-act');
    const drawActs = cols => { actG.innerHTML = cols.map((v, a) => v.map((o, r) => box(30 + a * 16, 292 + r * 4.6, 10, 3.8, chan(r), ` rx="1" style="opacity:${o.toFixed(2)}"`)).join('')).join(''); };
    let acts = [col(), col(), col(), col()], lastAct = col();
    drawActs(acts);

    // the 32 x 10 chunk, plus one column waiting outside the clip for the slide
    const makePlan = () => {
      const ph = Array.from({ length: 10 }, () => [rnd() * 6.28, .1 + .25 * rnd()]);
      return Array.from({ length: 33 }, (_, c) => ph.map(([p, f], r) => r === 9 ? .6 : .5 + .5 * (.5 + .5 * Math.sin(p + c * f))));
    };
    let plan = makePlan();
    s = ''; for (let c = 0; c < 33; c++) for (let r = 0; r < 10; r++) s += box(760 + c * 5.6, 106 + r * 5.6, 4.4, 4.4, chan(r), ` style="opacity:${plan[c][r].toFixed(2)}"`);
    const chG = put('ax-chunk', s), cells = [...chG.children];
    const fly = $('#ax-fly'), flyCells = $('#ax-flycells');

    // training: a 36-step window sliding along a 48-step trajectory, 8 x 5 stand-ins for z, the 32 x 10 mask
    s = ''; for (let i = 0; i < 56; i++) s += box(30 + i * 4.15, 600, 3.3, 16, 'c-traj', ' rx="1"');
    const wcells = [...put('ax-win', s).children], bracket = $('#ax-bracket');
    const grid = (x0, cls, vals) => vals.map((o, i) => box(x0 + (i % 8) * 7.2, 572 + Math.floor(i / 8) * 7.2, 6, 6, typeof cls === 'function' ? cls(i) : cls, ` rx="1.2" style="opacity:${o.toFixed(2)}"`)).join('');
    const zc = i => i < 16 ? 'c-p' : 'c-r';
    const z0 = Array.from({ length: 40 }, (_, i) => .4 + .6 * (.5 + .5 * Math.sin(i * .7 + (i >> 3))));
    let eps = z0.map(() => .2 + .8 * rnd());
    const vel = () => eps.map((e, i) => .25 + .75 * Math.abs(e - z0[i]));
    put('ax-noise', `${grid(332, zc, z0)}<g id="ax-eps">${grid(412, 'c-n', eps)}</g><g class="zt-a">${grid(492, zc, z0)}</g><g class="zt-b">${grid(492, 'c-n', eps)}</g>`);
    s = `<g class="zt-a">${grid(634, zc, z0)}</g><g class="zt-b">${grid(634, 'c-n', eps)}</g><g id="ax-v">${grid(782, 'c-vel', vel())}</g>`;
    for (let k = 0; k < 4; k++) s += box(716, 576 + k * 8, 42, 5, 'c-layer', ` rx="2" style="--i:${k * 3}"`);
    put('ax-vel', s);
    s = ''; for (let c = 0; c < 32; c++) for (let r = 0; r < 10; r++) s += box(936 + c * 5.6, 568 + r * 5.6, 4.4, 4.4, 'c-valid');
    const mcells = [...put('ax-mask', s).children];
    const setT = t => { $$('.zt-a', archx).forEach(g => g.style.opacity = (1 - t).toFixed(2)); $$('.zt-b', archx).forEach(g => g.style.opacity = t.toFixed(2)); };
    const setWin = w => { // future steps past the end of the trajectory are missing and masked
      const miss = Math.max(0, w + 36 - 48);
      wcells.forEach((el, i) => el.setAttribute('class', i < w || i >= w + 36 ? (i < 48 ? 'c-traj' : 'c-none') : i < w + 4 ? 'c-past' : i < 48 ? 'c-fut' : 'c-miss'));
      bracket.style.transform = `translateX(${(w * 4.15).toFixed(2)}px)`;
      mcells.forEach((el, i) => el.setAttribute('class', i % 10 < 9 && (i / 10 | 0) < 32 - miss ? 'c-valid' : 'c-masked'));
    };
    setT(.4); setWin(18);

    // history frames (a camera move on the RE9 side street) and the new view, cross-faded per slot
    const SEQ = Array.from({ length: 16 }, (_, i) => `${REL}arch/seq-${String(i).padStart(2, '0')}.webp`);
    const slots = [0, 1, 2, 3, 4].map(i => $$(`#ax-s${i} image`));
    const front = [0, 0, 0, 0, 0];
    const swap = (i, href) => {
      const a = slots[i][front[i]], b = slots[i][1 - front[i]];
      if (a.getAttribute('href') === href) return;
      snap(b, () => { b.classList.add('enter'); b.classList.remove('shown', 'gone'); b.setAttribute('href', href); });
      b.classList.remove('enter'); b.classList.add('shown');
      a.classList.remove('shown'); a.classList.add('gone');
      front[i] = 1 - front[i];
    };
    let hist = [0, 1, 2, 3], view = 4;
    const courier = $('#ax-courier'), cimg = $('#ax-cimg'), cmove = $('#ax-cmove'), tnow = $('#ax-tnow');

    // one action request: observe -> 8 decoding steps -> the first column drops to Decode -> execute -> new view -> back to the history
    const dd = $('#ax-dd'), tval = $('#ax-tval');
    let n = 0, timers = [], running = false, trainTimer = 0, w = 0, hold = 0, tick = 0;
    const at = (ms, fn) => timers.push(setTimeout(fn, ms));
    const cycle = () => {
      timers = [];
      const reject = n++ % 4 === 3; // this request would cross a blocked cell: rejected, pose kept
      hist = [...hist.slice(1), view];
      hist.forEach((h, i) => swap(i, SEQ[h]));
      tnow.classList.remove('flash'); reflow(tnow); tnow.classList.add('flash');
      drawActs([...acts, lastAct]); snap(actG, () => { actG.style.transform = 'none'; });
      actG.style.transform = 'translateX(-16px)';
      acts = [...acts.slice(1), lastAct];
      archx.classList.add('enc'); reflow(archx); archx.classList.remove('enc');
      at(600, () => {
        archx.classList.remove('acc', 'rej');
        plan = makePlan();
        snap(chG, () => { chG.style.transform = 'none'; });
        snap(fly, () => { fly.classList.remove('drop'); flyCells.innerHTML = ''; });
        const th = cells.map(() => 1 + Math.floor(rnd() * 8));
        cells.forEach(el => { el.classList.add('nz'); el.style.opacity = (.15 + .6 * rnd()).toFixed(2); });
        steps.forEach(el => el.classList.remove('on'));
        dd.style.opacity = 0;
        for (let st = 1; st <= 8; st++) at(250 * st, () => {
          steps[st - 1].classList.add('on');
          cells.forEach((el, i) => { if (th[i] === st) { el.classList.remove('nz'); el.style.opacity = plan[i / 10 | 0][i % 10].toFixed(2); } });
        });
      });
      at(2900, () => { // the first increment leaves the plan; the rest slides left
        lastAct = reject ? Array(10).fill(.25) : plan[0].slice();
        flyCells.innerHTML = plan[0].map((o, r) => box(760, 106 + r * 5.6, 4.4, 4.4, chan(r), ` style="opacity:${o.toFixed(2)}"`)).join('');
        reflow(fly); fly.classList.add('drop');
        chG.style.transform = 'translateX(-5.6px)';
      });
      at(3600, () => { // decode: normalized value -> per-channel quantile range
        const u = .1 + .8 * rnd();
        snap(dd, () => { dd.style.transform = `translate(${(802 + 98 * u).toFixed(1)}px, 344px)`; dd.style.opacity = 1; });
        dd.style.transform = `translate(${(760 + 182 * u).toFixed(1)}px, 382px)`;
      });
      at(4200, () => archx.classList.add(reject ? 'rej' : 'acc'));
      at(4900, () => { if (!reject) { view = (view + 1) % SEQ.length; swap(4, SEQ[view]); } });
      at(5300, () => { cimg.setAttribute('href', SEQ[view]); courier.classList.add('go'); if (cmove.beginElement) cmove.beginElement(); });
      at(6800, () => courier.classList.remove('go'));
      at(7000, cycle);
    };
    const train = () => {
      if (hold) { if (!--hold) w = 0; } else if (w < 20) w++; else hold = 6;
      setWin(w);
      if (tick++ % 5 === 0) {
        eps = z0.map(() => .2 + .8 * rnd());
        const t = rnd(), v = vel();
        [$('#ax-eps'), ...$$('.zt-b', archx)].forEach(g => [...g.children].forEach((el, i) => { el.style.opacity = eps[i].toFixed(2); }));
        [...$('#ax-v').children].forEach((el, i) => { el.style.opacity = v[i].toFixed(2); });
        setT(t); tval.textContent = `t = ${t.toFixed(2)} ~ U(0, 1)`;
      }
    };
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const start = () => {
      if (running || reduce) return;
      running = true; archx.classList.add('anim'); archx.classList.remove('paused');
      cycle(); trainTimer = setInterval(train, 320);
    };
    const stop = () => {
      if (!running) return;
      running = false; timers.forEach(id => clearTimeout(id)); timers = []; clearInterval(trainTimer); archx.classList.add('paused');
      courier.classList.remove('go');
    };
    SEQ.forEach(u => { new Image().src = u; });
    new IntersectionObserver(e => { if (e[0].isIntersecting) { archx.classList.add('run'); start(); } else stop(); }, { threshold: 0.15 }).observe(archx);
    archx._ax = { cycle, train, start, stop };
  }

  /* ---------- Table 1 leaderboard ---------- */
  const MODELS = [
    { name: 'EZCAM-Policy (ours)', us: true, all: .5126, seen: .8480, dev: .7638, unseen: .3985 },
    { name: 'DualVLN', all: .2817, seen: .7919, dev: .6483, unseen: .1094 },
    { name: 'StreamVLN', all: .2637, seen: .4167, dev: .4538, unseen: .2054 },
    { name: 'Uni-NaVid', all: .2302, seen: .4087, dev: .4755, unseen: .1602 },
    { name: 'NavGPT-2', all: .2171, seen: .5416, dev: .5425, unseen: .0999 },
    { name: 'NaviLLM', all: .2077, seen: .3703, dev: .5440, unseen: .1345 },
    { name: 'NaVid', all: .2006, seen: .3373, dev: .4895, unseen: .1386 }
  ];
  const SPLITS = {
    all: ['All 49 scenes', '294 episodes per model.'],
    seen: ['10 training scenes', '60 episodes per model.'],
    dev: ['3 development scenes', '18 episodes per model.'],
    unseen: ['36 unseen scenes', '216 episodes per model, on scenes never used in training.']
  };
  const board = $('#board');
  board.innerHTML = MODELS.map(m => `<div class="brow${m.us ? ' us' : ''}"><span>${m.name}</span><div class="track"><div class="fill"></div></div><b>–</b></div>`).join('')
    + '<div class="brow axis" aria-hidden="true"><span></span><div class="axis-line"><span>0</span><span class="axis-max"></span></div><b></b></div>';
  board.classList.add('pre');
  function setSplit(split) {
    const max = Math.max(...MODELS.map(m => m[split]));
    const axis = Math.ceil(max * 10 + 1e-9) / 10;
    $$('.brow:not(.axis)', board).forEach((row, k) => {
      const v = MODELS[k][split];
      row.querySelector('.fill').style.setProperty('--w', (v / axis * 100).toFixed(2) + '%');
      row.querySelector('b').textContent = v.toFixed(4);
    });
    $('.axis-max', board).textContent = axis.toFixed(1);
    board.setAttribute('aria-label', `${SPLITS[split][0]}, mean best-observed gain: ` + MODELS.map(m => `${m.name} ${m[split].toFixed(4)}`).join('; '));
    $('#board-title').textContent = SPLITS[split][0];
    $('#board-note').textContent = SPLITS[split][1];
    $$('[data-split]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.split === split)));
  }
  $$('[data-split]').forEach(b => b.addEventListener('click', () => setSplit(b.dataset.split)));
  setSplit('all');
  new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { requestAnimationFrame(() => board.classList.remove('pre')); o.disconnect(); } }, { threshold: 0.3 }).observe(board);

  /* ---------- Human study: 60 pairs, majority agreed on 51 (Figure 3f) ---------- */
  // the pairs answer one signal in order of their distance from the middle (film: ParticipantField ripple); --d drives the CSS
  const dots = $('#pair-dots');
  if (dots) dots.innerHTML = Array.from({ length: 60 }, (_, k) => {
    const d = Math.hypot(k % 10 - 4.5, (k / 10 | 0) - 2.5) / Math.hypot(4.5, 2.5);
    return `<i class="${k < 51 ? 'on' : ''}" style="--i:${k};--d:${d.toFixed(3)}"></i>`;
  }).join('');

  /* ---------- EZCAM-Policy in real games, and seven models from one EZCAM-Bench start ---------- */
  // [id, place, start score, landing score, gain, path length in m, note, picture ratio]. Frames are the films' start and
  // landing frames, unmirrored and ungraded: assets/games/<id>-before / -after / -thumb.webp. Scores and gains as in the films.
  // s*: In Flight (r6) flights, first logged step to the photo step; k*, g*, r*: In Real Games (v5) paths.
  const GAMES = {
    kcd2: [
      ['scastle', 'Castle on the lake', '5.22', '6.39', '+1.17'],
      ['k31', 'Trosky Castle', '4.64', '6.21', '+1.57', 7.4],
      ['smanor', 'The manor', '4.65', '5.93', '+1.28'],
      ['k15', 'Village terraces', '3.97', '5.80', '+1.83', 8.7],
      ['sbarn', 'Barn and stone wall', '4.68', '5.84', '+1.16'],
      ['k08', 'Town in amber light', '4.59', '5.55', '+0.96', 7.7],
      ['k32', 'Lake and castle', '5.14', '6.23', '+1.09', 7.5],
      ['stown', 'River town', '4.80', '5.60', '+0.81'],
      ['k22', 'Golden fields', '4.62', '5.79', '+1.17', 7.4]
    ],
    wukong: [
      ['gB001', 'Forest canyon', '4.96', '6.56', '+1.60', 17.7, '', '2480 / 1440']
    ],
    re9: [
      ['rN210', 'Under the bridge', '3.52', '6.14', '+2.62', 14.9, 'recorded at 1920 × 1080', '1373 / 804'],
      ['gN124', 'Rain street', '5.98', '7.04', '+1.06', 5.5, 'recorded at 2560 × 1440', '1830 / 1072'],
      ['rN114', 'Umbrellas', '5.51', '6.60', '+1.09', 16.3, 'recorded at 1920 × 1080', '1373 / 804']
    ]
  };
  const GAME_NAMES = { kcd2: 'Kingdom Come: Deliverance II', wukong: 'Black Myth: Wukong', re9: 'RE9' };
  // Figure 9 starts: each model's highest-scoring frame among 41 observations, assets/fig9/<scene>-<model>.webp.
  const FIG9 = {
    lakeside: { title: 'Lakeside', q0: '3.67', rows: [['policy', 'EZCAM-Policy', '7.03', '+3.37'], ['dualvln', 'DualVLN', '3.95', '+0.28'], ['streamvln', 'StreamVLN', '3.95', '+0.28'], ['uninavid', 'Uni-NaVid', '3.83', '+0.16'], ['navgpt2', 'NavGPT-2', '4.03', '+0.36'], ['navillm', 'NaviLLM', '4.05', '+0.39'], ['navid', 'NaVid', '3.90', '+0.24']] },
    office: { title: 'Office', q0: '4.53', rows: [['policy', 'EZCAM-Policy', '5.95', '+1.42'], ['dualvln', 'DualVLN', '4.53', '+0.00'], ['streamvln', 'StreamVLN', '4.73', '+0.21'], ['uninavid', 'Uni-NaVid', '4.53', '+0.00'], ['navgpt2', 'NavGPT-2', '4.63', '+0.10'], ['navillm', 'NaviLLM', '4.78', '+0.25'], ['navid', 'NaVid', '4.53', '+0.00']] }
  };
  const gameCmp = $('#game-cmp');
  if (gameCmp) {
    const gRange = $('.slider-range', gameCmp), gBefore = $('#game-before'), gAfter = $('#game-after'), gChips = $('#game-chips'), gScenes = $('#game-scenes');
    const gImg = (id, side) => `${REL}games/${id}-${side}.webp`;
    const f9 = (scene, col) => `${REL}fig9/${scene}-${col}.webp`;
    let gGame = 'kcd2', gScene = 'lakeside', gRAF = 0, gToken = 0;
    const gSet = v => { gRange.value = String(Math.round(v)); gameCmp.style.setProperty('--x', v + '%'); };
    // On every change the divider wipes from the start frame across to 35 %, revealing the landing view.
    function gSweep() {
      cancelAnimationFrame(gRAF);
      if (reduced) { gSet(35); return; }
      const t0 = performance.now();
      const step = now => {
        const k = Math.min(1, (now - t0) / 1100), e = 1 - Math.pow(1 - k, 3);
        gSet(100 - 65 * e);
        if (k < 1) gRAF = requestAnimationFrame(step);
      };
      gRAF = requestAnimationFrame(step);
    }
    ['pointerdown', 'keydown'].forEach(ev => gRange.addEventListener(ev, () => cancelAnimationFrame(gRAF)));
    // Both frames swap once decoded; the divider wipes again only when the start frame changes.
    function gShow(after, before, ratio, altAfter, altBefore) {
      const token = ++gToken;
      gameCmp.style.aspectRatio = ratio;
      gameCmp.classList.add('loading');
      const a = new Image(), b = new Image();
      a.src = after; b.src = before;
      Promise.all([a, b].map(i => i.decode().catch(() => {}))).then(() => {
        if (token !== gToken) return;
        const newStart = gBefore.src !== b.src;
        gAfter.src = a.src; gBefore.src = b.src;
        gAfter.alt = altAfter; gBefore.alt = altBefore;
        gameCmp.classList.remove('loading');
        if (newStart) gSweep();
      });
    }
    function gPath(id) {
      if (gGame === 'bench') {
        const sc = FIG9[gScene], r = sc.rows.find(x => x[0] === id);
        gShow(f9(gScene, id), f9(gScene, 'initial'), '640 / 544', `${r[1]} best-observed frame, EZCAM-Bench ${sc.title}`, `Starting view, EZCAM-Bench ${sc.title}`);
        $('#game-left').textContent = `Start · ${sc.q0}`;
        $('#game-right').textContent = `${r[1]} · ${r[2]} (${r[3]})`;
        $('#game-name').textContent = r[1];
        $('#game-meta').textContent = `EZCAM-Bench · ${sc.title} start · best of 41 observations`;
      } else {
        const p = GAMES[gGame].find(r => r[0] === id), place = `${p[1]}, ${GAME_NAMES[gGame]}`;
        gShow(gImg(id, 'after'), gImg(id, 'before'), p[7] || '16 / 9', `Landing view, ${place}`, `Starting view, ${place}`);
        $('#game-left').textContent = `Start · ${p[2]}`;
        $('#game-right').textContent = `Landing · ${p[3]} (${p[4]})`;
        $('#game-name').textContent = p[1];
        $('#game-meta').textContent = (p[5] ? `Path length ${p[5]} m` : 'From the In Flight film') + (p[6] ? ` · ${p[6]}` : '');
      }
      $$('.gchip', gChips).forEach(c => c.setAttribute('aria-pressed', String(c.dataset.path === id)));
    }
    function gSelect(game) {
      gGame = game;
      const bench = game === 'bench';
      gScenes.hidden = !bench;
      $('#game-caption').hidden = bench;
      $('#bench-caption').hidden = !bench;
      gameCmp.classList.toggle('tall', bench);
      gChips.setAttribute('aria-label', bench ? 'Choose a model' : 'Choose a path');
      gChips.innerHTML = bench
        ? FIG9[gScene].rows.map(r => `<button type="button" class="gchip${r[0] === 'policy' ? ' us' : ''}" data-path="${r[0]}" aria-pressed="false"><img src="${f9(gScene, r[0])}" alt="" loading="lazy" decoding="async"><b>${r[1]}</b><span>${r[2]} <em>${r[3]}</em></span></button>`).join('')
        : GAMES[game].map(p => `<button type="button" class="gchip" data-path="${p[0]}" aria-pressed="false"><img src="${gImg(p[0], 'thumb')}" alt="" loading="lazy" decoding="async"><b>${p[1]}</b><span>${p[2]} → ${p[3]} <em>${p[4]}</em></span></button>`).join('');
      $$('.gchip', gChips).forEach(c => c.addEventListener('click', () => gPath(c.dataset.path)));
      $$('[data-game]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.game === game)));
      gPath(bench ? 'policy' : GAMES[game][0][0]);
    }
    $$('[data-game]').forEach(b => b.addEventListener('click', () => gSelect(b.dataset.game)));
    $$('[data-bench]').forEach(b => b.addEventListener('click', () => {
      gScene = b.dataset.bench;
      $$('[data-bench]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      gSelect('bench');
    }));
    new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { gSelect('kcd2'); o.disconnect(); } }, { rootMargin: '400px 0px' }).observe(gameCmp);
  }

  /* ---------- Real Flight, side by side: both recordings play muted while each flight's score is drawn (film: the split) ---------- */
  const duel = $('#rf-duel');
  if (duel) {
    // three-model score minus each flight's first frame, 10 Hz over the film's 19.6-s split (Real Flight plan, compare.split)
    const DQ = {"rnd":[0.0,-0.002,-0.074,-0.109,-0.11,-0.111,-0.111,-0.112,-0.113,-0.117,-0.145,-0.177,-0.177,-0.172,-0.183,-0.191,-0.194,-0.226,-0.276,-0.277,-0.279,-0.28,-0.282,-0.284,-0.285,-0.303,-0.329,-0.34,-0.357,-0.353,-0.335,-0.321,-0.318,-0.319,-0.329,-0.346,-0.407,-0.426,-0.431,-0.432,-0.434,-0.435,-0.437,-0.438,-0.444,-0.456,-0.477,-0.496,-0.536,-0.559,-0.588,-0.632,-0.659,-0.675,-0.683,-0.69,-0.694,-0.697,-0.7,-0.702,-0.702,-0.7,-0.697,-0.691,-0.684,-0.683,-0.679,-0.67,-0.661,-0.649,-0.642,-0.637,-0.633,-0.632,-0.638,-0.648,-0.671,-0.703,-0.756,-0.802,-0.825,-0.83,-0.835,-0.839,-0.841,-0.845,-0.847,-0.85,-0.858,-0.914,-0.934,-0.956,-0.969,-0.988,-1.005,-1.02,-1.037,-1.054,-1.062,-1.068,-1.073,-1.077,-1.079,-1.081,-1.082,-1.083,-1.084,-1.086,-1.087,-1.09,-1.091,-1.094,-1.098,-1.102,-1.111,-1.116,-1.117,-1.113,-1.099,-1.087,-1.063,-1.052,-1.039,-1.035,-1.033,-1.032,-1.032,-1.032,-1.032,-1.032,-1.032,-1.032,-1.031,-1.031,-1.031,-1.031,-1.031,-1.031,-1.031,-1.031,-1.032,-1.032,-1.032,-1.032,-1.032,-1.032,-1.033,-1.033,-1.034,-1.035,-1.036,-1.037,-1.037,-1.038,-1.039,-1.041,-1.042,-1.043,-1.044,-1.045,-1.045,-1.045,-1.045,-1.046,-1.046,-1.046,-1.047,-1.047,-1.048,-1.049,-1.05,-1.052,-1.053,-1.054,-1.054,-1.054,-1.051,-1.049,-1.045,-1.041,-1.036,-1.032,-1.026,-1.024,-1.023,-1.025,-1.027,-1.033,-1.037,-1.045,-1.049,-1.057,-1.063,-1.072,-1.076,-1.078,-1.081],"ours":[0.0,-0.0,0.0,0.001,0.003,0.007,0.014,0.024,0.039,0.056,0.075,0.094,0.113,0.133,0.152,0.171,0.19,0.211,0.234,0.257,0.28,0.303,0.322,0.338,0.348,0.354,0.355,0.353,0.349,0.341,0.33,0.318,0.307,0.299,0.297,0.309,0.341,0.379,0.413,0.435,0.441,0.438,0.429,0.411,0.387,0.365,0.354,0.385,0.371,0.411,0.434,0.433,0.412,0.405,0.399,0.392,0.385,0.378,0.371,0.364,0.357,0.35,0.344,0.34,0.339,0.343,0.355,0.39,0.452,0.492,0.501,0.511,0.524,0.547,0.559,0.564,0.569,0.575,0.582,0.589,0.598,0.608,0.62,0.631,0.674,0.691,0.687,0.649,0.595,0.56,0.559,0.592,0.622,0.619,0.604,0.602,0.603,0.603,0.603,0.604,0.604,0.604,0.601,0.603,0.616,0.641,0.671,0.696,0.702,0.707,0.711,0.715,0.72,0.728,0.741,0.74,0.728,0.712,0.699,0.694,0.698,0.712,0.737,0.776,0.825,0.848,0.779,0.756,0.747,0.739,0.732,0.725,0.718,0.71,0.704,0.696,0.689,0.681,0.672,0.656,0.577,0.659,0.669,0.677,0.685,0.695,0.714,0.767,0.768,0.767,0.765,0.764,0.762,0.761,0.76,0.76,0.759,0.759,0.759,0.759,0.76,0.761,0.762,0.764,0.765,0.768,0.784,0.784,0.783,0.783,0.819,0.901,0.911,0.887,0.87,0.84,0.839,0.839,0.839,0.882,0.916,0.92,0.923,0.927,0.931,0.937,0.963,0.977,0.983,0.991,0.999,1.007,1.019,1.022,1.023,1.022,1.022]};
    const DT = 19.6, DN = DQ.ours.length, LO = -1.3, HI = 1.3;
    const [vr, vo] = $$('video', duel), sides = $$('.rf-side', duel), vals = $$('.rf-val', duel);
    const chart = $('.rf-chart', duel), zero = $('line', chart), [cr, co] = $$('path', chart), [hr, ho] = $$('circle', chart);
    let CW = 0, CH = 0, inView = false, raf = 0, hold = 0;
    const X = i => 6 + (CW - 12) * i / (DN - 1), Y = q => 6 + (CH - 12) * (1 - (q - LO) / (HI - LO));
    const sign = q => (q < 0 ? '−' : '+') + Math.abs(q).toFixed(2);
    function draw(t) {
      if (chart.clientWidth !== CW || chart.clientHeight !== CH) {
        CW = chart.clientWidth; CH = chart.clientHeight;
        chart.setAttribute('viewBox', `0 0 ${CW} ${CH}`);
        zero.setAttribute('x1', 6); zero.setAttribute('x2', CW - 6); zero.setAttribute('y1', Y(0).toFixed(1)); zero.setAttribute('y2', Y(0).toFixed(1));
      }
      const k = Math.round(clamp(t / DT) * (DN - 1));
      [[DQ.rnd, cr, hr, vals[0]], [DQ.ours, co, ho, vals[1]]].forEach(([q, p, h, v]) => {
        let d = '';
        for (let i = 0; i <= k; i++) d += `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(q[i]).toFixed(1)}`;
        p.setAttribute('d', d);
        h.setAttribute('cx', X(k).toFixed(1)); h.setAttribute('cy', Y(q[k]).toFixed(1));
        v.textContent = sign(q[k]);
      });
      sides[1].classList.toggle('landed', k === DN - 1);
    }
    const still = () => { vr.pause(); vo.pause(); vr.poster = vr.dataset.end; vo.poster = vo.dataset.end; draw(DT); };
    function tick() {
      raf = 0;
      if (!inView || document.body.classList.contains('modal-open')) { vr.pause(); vo.pause(); return; }
      if (hold) {
        if (performance.now() < hold) { raf = requestAnimationFrame(tick); return; }
        hold = 0; vr.currentTime = 0; vo.currentTime = 0; vr.play().catch(() => {}); vo.play().catch(() => {});
      }
      const t = vo.currentTime;
      if (!vr.seeking && Math.abs(vr.currentTime - t) > .2) vr.currentTime = t;
      draw(vo.ended ? DT : t);
      if (vo.ended) hold = performance.now() + 2400;   // the landing stays on screen, then both flights start again
      raf = requestAnimationFrame(tick);
    }
    function start() {
      [vr, vo].forEach(v => { if (!v.getAttribute('src')) { v.src = ezAsset(v.dataset.src); v.load(); } });
      Promise.all([vr.play(), vo.play()]).then(() => { if (!raf) raf = requestAnimationFrame(tick); }).catch(still);
    }
    draw(0);
    if (reduced || saveData) still();
    else {
      new IntersectionObserver(([e]) => {
        inView = e.isIntersecting && e.intersectionRatio >= .3;
        if (inView) start(); else { vr.pause(); vo.pause(); }
      }, { threshold: [0, .3] }).observe(duel);
      $('#media-dialog').addEventListener('close', () => { if (inView) start(); });
    }
  }

  /* 11-12d: the Demo tabs and the Gaussian reveal were removed with the #demo section */

  /* ---------- Dialog: films and paper figures ---------- */
  const dialog = $('#media-dialog');
  const FILMS = {
    eye: { title: 'The Autonomous Eye', poster: 'assets/web/films/autonomous-eye-remotion-v4/poster.jpg?v=r4a', caption: 'EZCAM end to end, narrated. The first-person flight replays a recorded EZCAM-Data trajectory; game and real-drone flights are closed-loop EZCAM-Policy flights. Scores and curves come from an offline scorer run afterwards; no policy sees them while flying. Music: “Hyperion” by Scott Buckley (CC BY 4.0); narration: Kokoro-82M.', credits: 'assets/web/films/autonomous-eye-remotion-v4/MUSIC-CREDITS.txt' },
    pipeline: { title: 'Behind the Trajectories', poster: 'assets/web/films/behind-the-trajectories-remotion-v1/poster.jpg?v=v1', caption: 'How 96,700 video–pose trajectories are built: sample, score, search, replay. Music: “Cinematic Minimal Orchestral Percussion Trailer” by Gregor Quendel (CC BY 4.0); narration: Kokoro-82M.', credits: 'assets/web/films/behind-the-trajectories-remotion-v1/MUSIC-CREDITS.txt' },
    games: { title: 'In Flight', poster: 'assets/web/films/ezcam-kcd2-sphere-v5/poster-EZCAM-InFlight-r7.jpg?v=r7b', caption: 'EZCAM-Policy closed-loop in Kingdom Come: Deliverance II, Black Myth: Wukong and RE9, each shot from a dull start to the best view. Scores and curves come from an offline scorer run afterwards; no policy sees them while flying. Music: “Hyperion” by Scott Buckley; “Cinematic Oriental Trailer – I” and “Cinematic Modern Orchestral Trailer” by Gregor Quendel (CC BY 4.0).', credits: 'assets/web/films/ezcam-kcd2-sphere-v5/MUSIC-CREDITS.txt' },
    real: { title: 'Real Flight', poster: 'assets/web/films/ezcam-real-flight-v2/poster.jpg?v=v2d', caption: 'EZCAM-Policy beside a random policy on the same DJI Matrice 30T, with one instruction. Scores and curves come from an offline scorer run afterwards; no policy sees them while flying. Music: “Machinery of the Stars” by Scott Buckley (CC BY 4.0); narration: Kokoro-82M.', credits: 'assets/web/films/ezcam-real-flight-v2/MUSIC-CREDITS.txt' }
  };
  /* ---------- Films as HLS (GitHub Pages build) ----------
     Each film is one master playlist in the media repo: an AV1 and an HEVC (hvc1) rendition at native size, sharing one AAC track.
     Apple browsers play it natively (they choose the rendition from CODECS); everywhere else hls.js (vendored, loaded on first use)
     plays it and stays on AV1 when the browser decodes AV1, else on HEVC. MEDIA_BASE is the only value to change per host. */
  // the film source is asked from config.js when a film opens (ezBase())
  const HLS_JS = 'vendor/hls.js-1.7.4/hls.min.js';   // relative: works at the domain root and under any sub-path
  const MP4_FALLBACK = false;   // true only where the progressive MP4s in FILMS[*].sources exist (the lab server)
  const MEDIA_TEST = false;       // test page only: says in the caption how the film is being played
  FILMS.eye.hls = 'films/autonomous-eye-v4/master.m3u8';
  FILMS.games.hls = 'films/in-flight-r7/master.m3u8';
  FILMS.real.hls = 'films/real-flight-v2/master.m3u8';
  FILMS.pipeline.hls = 'films/behind-the-trajectories-v1/master.m3u8';
  // one plain H.264 file per film: Apple's players use it directly, every other browser when streaming fails
  FILMS.eye.mp4 = 'films/autonomous-eye-v4/film-h264.mp4?v=6986efb8';
  FILMS.pipeline.mp4 = 'films/behind-the-trajectories-v1/film-h264.mp4?v=b436af6b';
  FILMS.games.mp4 = 'films/in-flight-r7/film-h264.mp4?v=fac918ec';
  FILMS.real.mp4 = 'films/real-flight-v2/film-h264.mp4?v=8b4f6cb8';
  let hlsLib = null, hls = null;
  const loadHls = () => hlsLib || (hlsLib = new Promise((ok, no) => {
    if (window.Hls) { ok(window.Hls); return; }
    const s = document.createElement('script');
    s.src = ezAsset(HLS_JS); s.async = true;
    s.onload = () => (window.Hls ? ok(window.Hls) : no(new Error('hls.js')));
    s.onerror = () => { hlsLib = null; s.remove(); no(new Error('hls.js')); };
    document.head.append(s);
  }));
  const dropHls = () => { if (hls) { hls.destroy(); hls = null; } };
  const tell = m => {
    if (!MEDIA_TEST) return;
    let t = $('#dialog-caption .hls-tell');
    if (!t) { t = document.createElement('b'); t.className = 'hls-tell'; t.style.cssText = 'display:block;margin-top:6px;color:#ffd47a;font-weight:600'; $('#dialog-caption').append(t); }
    t.textContent = 'Test page · ' + m;
  };
  function attachFilm(v, f, start) {
    // what the player is doing, shown to the visitor only when a film does not start (so a problem can be reported)
    let mode = 'start', from = '', triedMp4 = false, firstWhy = '';
    const state = () => mode + (from ? ' · ' + from : '') + ' · ready ' + v.readyState + ' · net ' + v.networkState
      + (v.error ? ' · error ' + v.error.code + (v.error.message ? ' (' + v.error.message + ')' : '') : '')
      + ' · buffered ' + (v.buffered && v.buffered.length ? v.buffered.end(v.buffered.length - 1).toFixed(1) : '0') + ' s';
    setTimeout(() => {
      if (!v.isConnected || v.readyState >= 2) return;
      const n = document.createElement('small');
      n.style.cssText = 'display:block;margin-top:8px;opacity:.7';
      n.textContent = 'Still loading. Details: ' + state();
      $('#dialog-caption').append(n);
    }, 12000);
    function mp4() {
      triedMp4 = true; mode = 'H.264 file'; dropHls();
      v.src = ezBase() + f.mp4; from = new URL(v.src, location.href).host; seek(); v.load();
      v.addEventListener('error', () => fail('H.264 file error ' + (v.error ? v.error.code + (v.error.message ? ' (' + v.error.message + ')' : '') : '?')), { once: true });
      v.play().catch(() => {});
    }
    const seek = () => { if (start > 0) v.addEventListener('loadedmetadata', () => { v.currentTime = start; }, { once: true }); };
    let failed = false;
    const fail = why => {
      if (failed || !v.isConnected) return;
      if (!triedMp4 && f.mp4) { firstWhy = why + ' · ' + state(); mp4(); return; }   // streaming failed: play the H.264 file
      const details = (firstWhy ? firstWhy + ' | then ' : '') + why + ' · ' + state();
      failed = true; dropHls(); v.removeAttribute('src');
      if (MP4_FALLBACK && f.sources) {
        f.sources.forEach(([src, type]) => { const s = document.createElement('source'); s.src = src; s.type = type; v.append(s); });
        seek(); v.load(); v.play().catch(() => {});
        tell('progressive MP4 fallback (' + why + ')');
      } else {
        const p = document.createElement('p');
        p.className = 'dialog-caption';
        p.textContent = 'The film could not be loaded. Please reload the page in a moment, or try a current Chrome, Edge, Firefox or Safari.';
        const d = document.createElement('small'); d.style.cssText = 'display:block;margin-top:8px;opacity:.7'; d.textContent = 'Details: ' + details; p.append(d);
        v.replaceWith(p);
      }
    };
    if (!f.hls) { fail('no stream'); return; }
    const url = ezBase() + f.hls;
    from = new URL(url, location.href).host;
    const native = () => {
      v.src = url; seek();
      v.addEventListener('error', () => fail('native HLS error'), { once: true });
      v.addEventListener('loadedmetadata', () => tell('native HLS · ' + v.videoWidth + '×' + v.videoHeight), { once: true });
      v.play().catch(() => {});
    };
    const canNative = !!v.canPlayType('application/vnd.apple.mpegurl');
    // Safari and every iOS browser (in-app ones too) play the plain H.264 file; ?player=mp4 forces it anywhere, for a test
    if (f.mp4 && (/Apple/.test(navigator.vendor || '') || /[?&]player=mp4(?:&|$)/.test(location.search))) { mp4(); return; }
    loadHls().then(Hls => {
      if (!v.isConnected) return;
      if (!Hls.isSupported()) { fail('no Media Source'); return; }
      dropHls();
      mode = 'hls.js';
      const h = hls = new Hls({ startPosition: start > 0 ? start : -1, maxBufferLength: 30, maxMaxBufferLength: 60 });
      let healed = false;
      h.on(Hls.Events.MANIFEST_PARSED, (e, d) => {
        const i = d.levels.findIndex(l => /^av01/.test(l.videoCodec || ''));
        if (i >= 0) h.currentLevel = i;   // one quality per codec: AV1 wherever MSE decodes it, else the HEVC level (the only one left)
        const l = d.levels[i >= 0 ? i : 0];
        tell('hls.js ' + Hls.version + ' · ' + (l ? l.videoCodec + ' ' + l.width + '×' + l.height : '?'));
        v.play().catch(() => {});
      });
      h.on(Hls.Events.ERROR, (e, d) => {
        if (!d.fatal) return;
        if (d.type === Hls.ErrorTypes.MEDIA_ERROR && !healed) { healed = true; h.recoverMediaError(); }
        else fail(d.details);
      });
      h.loadSource(url);
      h.attachMedia(v);
    }, () => fail('hls.js did not load'));
  }
  const FIGS = {
    architecture: { title: 'Figure 4 · EZCAM-Policy', src: REL + 'figs/fig07-policy.webp?v=1027d', caption: '(a) History conditions 32 predicted increments; the first is executed before replanning. (b) Internet and game/3DGS data supply motion targets. From the paper; images, paths and source proportions are schematic.' },
    comparison: { title: 'Figure 5 · Best frames from identical starts', src: REL + 'figs/fig09-bestframes.webp?v=1027d', caption: 'Highest-scoring frames among 41 observations from the same start; labels show score q and gain q − q0.' }
  };
  // a small shutter flash as a film opens: light core and three rings (film: ShutterFlash), CSS only, gone in 1.6 s
  const shutter = host => {
    if (reduced) return;
    const s = document.createElement('span');
    s.className = 'shutter'; s.setAttribute('aria-hidden', 'true'); s.innerHTML = '<i></i><i></i><i></i><i></i>';
    host.append(s);
    setTimeout(() => s.remove(), 1800);
  };
  function openDialog(title, node, caption) {
    heroVideo.pause();
    $('#dialog-title').textContent = title;
    $('#dialog-content').replaceChildren(node);
    $('#dialog-caption').textContent = caption;
    document.body.classList.add('modal-open');
    dialog.showModal();
  }
  $$('[data-film]').forEach(b => b.addEventListener('click', () => {
    const f = FILMS[b.dataset.film];
    const v = document.createElement('video');
    v.controls = true; v.playsInline = true; v.preload = 'metadata'; v.poster = f.poster;
    v.setAttribute('controlslist', 'nodownload'); v.disablePictureInPicture = true;
    v.setAttribute('aria-label', f.title);
    const start = Number(b.dataset.start);
    openDialog(f.title, v, f.caption);
    shutter($('#dialog-content'));
    if (f.credits) {
      const a = document.createElement('a');
      a.href = f.credits; a.target = '_blank'; a.rel = 'noopener'; a.textContent = ' Credits ›';
      $('#dialog-caption').append(a);
    }
    attachFilm(v, f, start);
  }));
  $$('[data-figure]').forEach(b => b.addEventListener('click', () => {
    const f = FIGS[b.dataset.figure];
    const img = new Image(); img.src = f.src; img.alt = f.title;
    openDialog(f.title, img, f.caption);
  }));
  // no Save video as… on any video of the page (the player itself hides its Download item via controlslist)
  document.addEventListener('contextmenu', e => { if (e.target instanceof Element && e.target.closest('video')) e.preventDefault(); });
  $('.dialog-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => {
    const v = $('video', dialog);
    dropHls();
    if (v) { v.pause(); $$('source', v).forEach(s => s.remove()); v.removeAttribute('src'); v.load(); }
    $('#dialog-content').replaceChildren(); document.body.classList.remove('modal-open'); heroPlay();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { heroVideo.pause(); const v = $('video', dialog); if (v) v.pause(); }
    else if (!dialog.open) heroPlay();
  });

  /* ---------- Scroll-linked effects (one rAF per frame) ---------- */
  const closing = $('.closing');
  const prog = el => { const r = el.getBoundingClientRect(); const t = r.height - innerHeight; return t > 0 ? clamp(-r.top / t) : (r.top < 0 ? 1 : 0); };
  let ticking = false;
  function onScroll() {
    ticking = false;
    nav.classList.toggle('solid', scrollY > 24);
    if (!reduced) {
      const hr = hero.getBoundingClientRect();
      if (hr.bottom > 0) hero.style.setProperty('--p', prog(hero).toFixed(4));
      const mr = manifesto.getBoundingClientRect();
      if (mr.top < innerHeight && mr.bottom > 0) {
        const p = clamp((prog(manifesto) - 0.06) / 0.78);
        const lit = Math.round(p * wordEls.length);
        if (lit !== litCount) { litCount = lit; wordEls.forEach((w, k) => w.classList.toggle('on', k < lit)); }
      }
      const cr = closing.getBoundingClientRect();
      if (cr.top < innerHeight && cr.bottom > 0) closing.style.setProperty('--cp', clamp(1 - (cr.bottom) / (innerHeight + cr.height)).toFixed(4));
    } else if (litCount < 0) { litCount = wordEls.length; wordEls.forEach(w => w.classList.add('on')); }
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } });
  onScroll();
})();
/* 11-08a: copy the BibTeX (the site is plain http, so fall back to a selection copy) */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-copy]');
  if (!b) return;
  const src = document.querySelector(b.dataset.copy);
  if (!src) return;
  const label = b.textContent;
  const done = () => { b.textContent = 'Copied'; setTimeout(() => { b.textContent = label; }, 1600); };
  if (navigator.clipboard && window.isSecureContext) { navigator.clipboard.writeText(src.innerText).then(done, () => {}); return; }
  const r = document.createRange(), s = getSelection();
  r.selectNodeContents(src); s.removeAllRanges(); s.addRange(r);
  try { if (document.execCommand('copy')) done(); } catch (_) {}
  s.removeAllRanges();
});

/* 11-08v: EZCAM-Data source ring. User 11-08: a part under the pointer should spill out of the ring; the zoom-in drill-down was
   not good, use another motion; keep the scene-level split and the Internet scene types.
   Inner thin ring = the two parents (recorded routes, Internet clips). Outer ring = their parts, each drawn right over its parent.
   Hover / focus: that part swells out past the ring on a spring, the rest dims, the centre reads it out.
   Click / tap: the dial turns that part toward the breakdown panel and a beam of light carries it there; the bars grow in.
   Counts: dataset inventory (96,700 = six RE9 areas 58,000 + Black Wind Cave 3,000 + seven Wukong levels x 5,100) and the
   Internet clips' own scene tags (all 347,111 captions, grouped by keyword rules; tally 2026-11-08). */
(() => {
  const host = document.querySelector('[data-tree]'); if (!host) return;
  const body = host.querySelector('.dz-body'), ringBox = host.querySelector('.dz-ring'), legend = host.querySelector('.dz-legend');
  const detail = host.querySelector('.dz-detail'), beam = host.querySelector('.dz-beam');
  const PAL = {
    warm: ['#ffc547', '#ff375f'], re9: ['#ffb340', '#ff5e3a'], cool: ['#64d2ff', '#2f7bff'], violet: ['#bf5af2', '#ff5f8f'],
    titan: ['#d1d1d6', '#7c7c82'], mint: ['#c4f5d8', '#4fcf8a'], sand: ['#ffe9bd', '#e5ab4f'], sky: ['#d3e9ff', '#78b0ff'],
    stone: ['#c7c7cc', '#8e8e93']
  };
  const grad = k => `linear-gradient(90deg, ${PAL[k][0]}, ${PAL[k][1]})`;
  const TREE = { name: 'Everything collected', kids: [
    { name: 'Recorded routes', of: 'recorded routes', note: 'video with recorded camera poses', pal: 'warm', kids: [
      { name: 'RE9', note: 'recorded in game · 6 areas', pal: 're9', kids: [
        { name: 'Main Street', note: 'area 1.1', v: 4000 },
        { name: 'Restaurant side street', note: 'area 1.2', v: 10000 },
        { name: 'Elevated district', note: 'area 1.3', v: 3000 },
        { name: 'Area 2', v: 13000 },
        { name: 'Area 3.1', v: 15000 },
        { name: 'Area 3.2', v: 13000 }] },
      { name: 'Black Myth: Wukong', note: 'recorded in game', pal: 'cool', kids: [
        { name: 'Black Wind Cave', v: 3000 }] },
      { name: '3DGS reconstructions', note: '7 Wukong levels · 5,100 routes each', pal: 'violet', kids: [
        'Mount Huaguo', 'Temple of Yellow Flowers', 'Ziyun Mountain', 'Mirrormere', 'Estate of the Zhu', 'Yellow Wind Ridge',
        'North Shore of the Bitter Lake'].map(name => ({ name, v: 5100 })) }] },
    { name: 'Internet clips', of: 'Internet clips', note: 'estimated camera motion · auxiliary', pal: 'titan', kids: [
      { name: 'Outdoor', note: 'city, nature, countryside, waterfront', pal: 'mint', kids: [
        { name: 'City', note: 'street scenes, squares, alleys', v: 150603 },
        { name: 'Nature', note: 'trails, forests, valleys', v: 63019 },
        { name: 'Countryside', note: 'villages and fields', v: 38827 },
        { name: 'Waterfront', note: 'harbors, marinas, promenades', v: 11706 }] },
      { name: 'Roads & drives', note: 'scenes tagged road, highway or drive', pal: 'sand', kids: [
        { name: 'Mountain & forest roads', v: 20106 },
        { name: 'Country roads', v: 10893 },
        { name: 'City roads & highways', v: 1049 },
        { name: 'Coastal roads', v: 202 }] },
      { name: 'Indoor', note: 'homes and other interiors', pal: 'sky', kids: [
        { name: 'Homes', note: 'living rooms, bedrooms, kitchens', v: 32242 },
        { name: 'Other interiors', note: 'churches, malls, libraries', v: 18405 }] },
      { name: 'Other', note: 'tags too rare to group', pal: 'stone', v: 59 }] }] };

  // ---------- values and angles ----------
  (function sum(n) { if (n.kids) { n.kids.forEach(k => { k.parent = n; sum(k); }); n.v = n.kids.reduce((s, k) => s + k.v, 0); } })(TREE);
  const parents = TREE.kids, parts = parents.flatMap(p => p.kids);
  let acc = 0;
  parents.forEach(p => {
    p.a0 = acc * 360 / TREE.v;
    p.kids.forEach((k, i) => { k.a0 = acc * 360 / TREE.v; acc += k.v; k.a1 = acc * 360 / TREE.v; k.first = i === 0; k.last = i === p.kids.length - 1; });
    p.a1 = acc * 360 / TREE.v;
  });
  const fmt = v => v.toLocaleString('en-US');
  const pct = (v, t) => { const p = 100 * v / t; return (p < .1 ? p.toFixed(2) : p.toFixed(1)) + '%'; };

  // ---------- the ring ----------
  const NS = 'http://www.w3.org/2000/svg', C = 120;
  const el = (tag, a) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); return e; };
  const pt = (r, deg) => { const a = deg * Math.PI / 180; return [C + r * Math.sin(a), C - r * Math.cos(a)]; };
  const f2 = v => v.toFixed(2);
  const sector = (r0, r1, a0, a1) => {
    const L = a1 - a0 > 180 ? 1 : 0, [x0, y0] = pt(r1, a0), [x1, y1] = pt(r1, a1), [x2, y2] = pt(r0, a1), [x3, y3] = pt(r0, a0);
    return `M${f2(x0)} ${f2(y0)}A${f2(r1)} ${f2(r1)} 0 ${L} 1 ${f2(x1)} ${f2(y1)}L${f2(x2)} ${f2(y2)}A${f2(r0)} ${f2(r0)} 0 ${L} 0 ${f2(x3)} ${f2(y3)}Z`;
  };
  const P_IN = 60, P_OUT = 68, Q_IN = 73, Q_OUT = 98, POP = 111, PIN = 104, LIFT = 101;
  const svg = el('svg', { viewBox: '0 0 240 240', 'aria-hidden': 'true' });
  const defs = el('defs', {});
  Object.entries(PAL).forEach(([k, [a, b]]) => {
    const g = el('linearGradient', { id: `dz-${k}`, gradientUnits: 'userSpaceOnUse', x1: 16, y1: 16, x2: 224, y2: 224 });
    g.append(el('stop', { offset: 0, 'stop-color': a }), el('stop', { offset: 1, 'stop-color': b })); defs.append(g);
  });
  const dial = el('g', { class: 'dz-dial' });
  const ticks = [];
  for (let i = 0; i < 120; i++) {
    const major = i % 10 === 0, [x1, y1] = pt(major ? 113.5 : 115.5, i * 3), [x2, y2] = pt(118.5, i * 3);
    const t = el('line', { x1: f2(x1), y1: f2(y1), x2: f2(x2), y2: f2(y2), class: 'dz-tick' + (major ? ' major' : '') });
    t._deg = i * 3; ticks.push(t); dial.append(t);
  }
  parents.forEach(p => { p.el = el('path', { class: 'dz-parent', fill: `url(#dz-${p.pal})` }); p.ro = p.tro = P_OUT; p.vro = 0; dial.append(p.el); });
  parts.forEach(n => { n.el = el('path', { class: 'dz-part', fill: `url(#dz-${n.pal})` }); n.ro = n.tro = Q_OUT; n.vro = 0; dial.append(n.el); });
  svg.append(defs, dial);
  const center = document.createElement('div');
  center.className = 'dz-center';
  ringBox.append(svg, center);

  // ---------- drawing + spring ----------
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const easeOut = t => 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);
  let grow = 0, introT0 = 0;
  const trim = (n, a0, a1, end) => [a0 + (n.first || end ? 1.1 : .32), a1 - (n.last || end ? 1.1 : .32)];
  const draw = () => {
    const g1 = easeOut(grow * 1.35), g2 = easeOut(grow * 1.35 - .3);
    parents.forEach(p => {
      const [a0, a1] = trim(p, p.a0 * g1, p.a1 * g1, true);
      p.el.style.display = a1 - a0 > .15 ? '' : 'none';
      if (a1 - a0 > .15) p.el.setAttribute('d', sector(P_IN, p.ro, a0, a1));
    });
    parts.forEach(n => {
      const [a0, a1] = trim(n, n.a0 * g2, n.a1 * g2, false);
      n.el.style.display = a1 - a0 > .15 ? '' : 'none';
      if (a1 - a0 > .15) n.el.setAttribute('d', sector(Q_IN, n.ro, a0, a1));
    });
  };
  let looping = false;
  const loop = now => {
    let moving = false;
    if (grow < 1) { grow = Math.min(1, (now - introT0) / 1500); moving = true; }
    [...parents, ...parts].forEach(n => {
      if (reduce) { n.ro = n.tro; n.vro = 0; return; }
      n.vro = (n.vro + (n.tro - n.ro) * .17) * .7;
      n.ro += n.vro;
      if (Math.abs(n.tro - n.ro) < .02 && Math.abs(n.vro) < .02) { n.ro = n.tro; n.vro = 0; } else moving = true;
    });
    draw();
    if (moving) requestAnimationFrame(loop); else looping = false;
  };
  const kick = () => { if (!looping) { looping = true; requestAnimationFrame(loop); } };

  // ---------- state ----------
  let hot = null, sel = null, turn = 0;
  const isPart = n => n && n.parent && n.parent !== TREE;
  const targets = () => {
    parts.forEach(n => {
      n.tro = n === hot ? POP : (isPart(hot) || !hot) && n === sel ? PIN : hot && !isPart(hot) && n.parent === hot ? LIFT : Q_OUT;
      n.el.classList.toggle('on', !!hot && (n === hot || n.parent === hot));
      n.el.classList.toggle('pop', n === hot);
    });
    parents.forEach(p => {
      p.tro = hot && (p === hot || p === hot.parent) ? P_OUT + 2.5 : P_OUT;
      p.el.classList.toggle('on', !!hot && (p === hot || p === hot.parent));
    });
    ringBox.classList.toggle('has-hot', !!hot);
    // the dial's ticks over the part under the pointer light up in its colour
    ticks.forEach(t => {
      const on = !!hot && t._deg >= hot.a0 - .5 && t._deg <= hot.a1 + .5;
      t.classList.toggle('lit', on);
      t.style.stroke = on ? PAL[hot.pal][0] : '';
    });
    kick();
  };
  const setCenter = () => {
    const n = hot;
    center.innerHTML = !n ? `<b>${fmt(TREE.v)}</b><span>items collected</span>`
      : isPart(n) ? `<b>${fmt(n.v)}</b><span>${n.name}</span><small>${pct(n.v, n.parent.v)} of ${n.parent.of}</small>`
      : `<b>${fmt(n.v)}</b><span>${n.name}</span><small>${pct(n.v, TREE.v)} of all</small>`;
  };
  const hover = n => {
    hot = n; targets(); setCenter();
    legend.querySelectorAll('[data-k]').forEach(b => b.classList.toggle('on', !!n && b._n === n));
  };

  // ---------- breakdown panel + beam ----------
  const stacked = () => matchMedia('(max-width: 760px)').matches;
  const face = () => stacked() ? 180 : 90; // the panel sits right of the ring, or below it
  const render = n => {
    const p = n.parent, kids = n.kids || [], max = Math.max(1, ...kids.map(k => k.v));
    detail.style.setProperty('--g', grad(n.pal));
    detail.innerHTML = `<p class="dz-path" style="--d:0ms">${p.name} · ${fmt(p.v)}</p>`
      + `<h4 class="dz-title" style="--d:40ms"><i></i>${n.name}</h4>`
      + (n.note ? `<p class="dz-note" style="--d:70ms">${n.note}</p>` : '')
      + `<p class="dz-big" style="--d:100ms"><b>${fmt(n.v)}</b><span>${pct(n.v, p.v)} of ${p.of} · ${pct(n.v, TREE.v)} of all</span></p>`
      + (kids.length
        ? `<ol class="dz-bars">${kids.map((k, i) => `<li style="--w:${(100 * k.v / max).toFixed(2)}%;--d:${160 + i * 60}ms">`
          + `<span class="dz-name">${k.name}${k.note ? `<small>${k.note}</small>` : ''}</span><span class="dz-num">${fmt(k.v)}</span>`
          + `<b>${pct(k.v, n.v)}</b><i></i></li>`).join('')}</ol>`
        : `<p class="dz-leaf" style="--d:160ms">Scene tags too rare to form a group, such as temple courtyards and church entrances.</p>`);
    detail.classList.remove('in'); void detail.offsetWidth; detail.classList.add('in');
  };
  const beamPts = () => {
    if (!sel) return null;
    const br = body.getBoundingClientRect(), sr = svg.getBoundingClientRect(), dr = detail.getBoundingClientRect(), s = sr.width / 240;
    // 11-09 (user: "back to the first arc"): the first version's curves again (leave along the slice's outward direction,
    // bend into the panel header, top+20 to top+150), from the slice's two ends; only slices wider than ±24° differ from the
    // first version, now joined at their REAL two ends (user drew it for Outdoor: the curves wrap around the ring to the
    // panel). Control points stay inside the card.
    const F = face(), half = Math.max(.8, Math.min((sel.a1 - sel.a0) / 2 - .6, 170)), R = PIN + 1;
    const at = deg => { const [x, y] = pt(R, deg); return [sr.left - br.left + x * s, sr.top - br.top + y * s]; };
    // set-off direction: outward for small slices (the first version); for wide slices it turns toward the ring's tangent,
    // so the edges hug the ring on their way to the panel (user's drawing for Outdoor) instead of bulging away from it
    const wt = Math.max(0, Math.min(1, (half - 30) / 60));
    const dir = (deg, sign) => {
      const a = deg * Math.PI / 180, r = [Math.sin(a), -Math.cos(a)], t = [sign * Math.cos(a), sign * Math.sin(a)];
      const x = r[0] * (1 - wt) + t[0] * wt, y = r[1] * (1 - wt) + t[1] * wt, n = Math.hypot(x, y) || 1;
      return [x / n, y / n];
    };
    const A = at(F - half), B = at(F + half), X1 = dr.left - br.left - 10;
    const TA = [X1, dr.top - br.top + 20], TB = [X1, Math.min(dr.bottom - br.top - 20, dr.top - br.top + 150)];
    return { A, B, r: R * s, half, da: dir(F - half, 1), db: dir(F + half, -1), TA, TB, w: br.width, h: br.height };
  };
  const drawBeam = animate => {
    if (stacked()) { beam.innerHTML = ''; return; } // panel right under the ring: the turned slice already points at it
    const q = beamPts(); if (!q) return;
    const [c0, c1] = PAL[sel.pal], P = p => `${f2(p[0])} ${f2(p[1])}`;
    const lim = y => Math.min(q.h - 6, Math.max(6, y)); // keep every control point inside the card
    const ctrl = (S, d, T) => { const k = Math.hypot(T[0] - S[0], T[1] - S[1]) * .42; return [[S[0] + d[0] * k, lim(S[1] + d[1] * k)], [T[0] - k, T[1]]]; };
    const [a1, a2] = ctrl(q.A, q.da, q.TA), [b1, b2] = ctrl(q.B, q.db, q.TB);
    // curved edges from the slice's two ends, closed along the slice's own outer arc (B back to A, counter-clockwise)
    const cone = `M${P(q.A)}C${P(a1)} ${P(a2)} ${P(q.TA)}L${P(q.TB)}C${P(b2)} ${P(b1)} ${P(q.B)}A${f2(q.r)} ${f2(q.r)} 0 ${q.half * 2 > 180 ? 1 : 0} 0 ${P(q.A)}Z`;
    const up = `M${P(q.A)}C${P(a1)} ${P(a2)} ${P(q.TA)}`, dn = `M${P(q.B)}C${P(b1)} ${P(b2)} ${P(q.TB)}`;
    beam.setAttribute('viewBox', `0 0 ${f2(q.w)} ${f2(q.h)}`);
    // the first version's light: a diagonal fade from the slice to the panel
    beam.innerHTML = `<defs><linearGradient id="dz-beam-g" gradientUnits="userSpaceOnUse" x1="${f2(q.A[0])}" y1="${f2(q.A[1])}" x2="${f2(q.TB[0])}" y2="${f2(q.TB[1])}">`
      + `<stop offset="0" stop-color="${c0}" stop-opacity=".3"/><stop offset="1" stop-color="${c1}" stop-opacity=".04"/></linearGradient>`
      + `<linearGradient id="dz-ray-g" gradientUnits="userSpaceOnUse" x1="${f2(q.A[0])}" y1="${f2(q.A[1])}" x2="${f2(q.TA[0])}" y2="${f2(q.TA[1])}">`
      + `<stop offset="0" stop-color="${c0}" stop-opacity=".9"/><stop offset="1" stop-color="${c1}" stop-opacity=".25"/></linearGradient></defs>`
      + `<path class="cone" d="${cone}" fill="url(#dz-beam-g)"/>`
      + `<path class="ray" pathLength="1" d="${up}" stroke="url(#dz-ray-g)"/><path class="ray" pathLength="1" d="${dn}" stroke="url(#dz-ray-g)"/>`;
    beam.classList.remove('draw');
    if (animate) { void beam.getBoundingClientRect(); beam.classList.add('draw'); }
  };
  let beamTimer = 0;
  const select = n => {
    if (!isPart(n)) n = n.kids[0];
    sel = n;
    legend.querySelectorAll('[data-k]').forEach(b => { if (isPart(b._n)) b.setAttribute('aria-pressed', String(b._n === n)); });
    const mid = (n.a0 + n.a1) / 2, target = face() - mid;
    turn += ((target - turn) % 360 + 540) % 360 - 180;
    dial.style.transform = `rotate(${f2(turn)}deg)`;
    beam.innerHTML = '';
    render(n); targets();
    clearTimeout(beamTimer);
    beamTimer = setTimeout(() => drawBeam(true), reduce ? 0 : 700);
  };
  // the beam is computed from the angle the dial turns to (not read back from the DOM), so it is right even mid-turn;
  // on resize (the panel may move from beside the ring to below it) re-aim the dial and redraw the beam without animation
  new ResizeObserver(() => {
    if (!sel) return;
    const t = face() - (sel.a0 + sel.a1) / 2, d = ((t - turn) % 360 + 540) % 360 - 180;
    if (Math.abs(d) > .01) { turn += d; dial.style.transform = `rotate(${f2(turn)}deg)`; }
    drawBeam(false);
  }).observe(body);

  // ---------- legend: each parent with its parts ----------
  parents.forEach(p => {
    const g = document.createElement('div'); g.className = 'dz-group'; g.style.setProperty('--g', grad(p.pal));
    const h = document.createElement('button'); h.type = 'button'; h.className = 'dz-head'; h.dataset.k = ''; h._n = p;
    h.innerHTML = `<i></i>${p.name}<span>${fmt(p.v)} · ${pct(p.v, TREE.v)}</span>`;
    const chips = document.createElement('div'); chips.className = 'dz-chips';
    p.kids.forEach(n => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'dz-chip'; b.dataset.k = ''; b._n = n;
      b.style.setProperty('--g', grad(n.pal)); b.setAttribute('aria-pressed', 'false');
      b.innerHTML = `<i></i>${n.name}<span>${fmt(n.v)}</span>`;
      chips.append(b);
    });
    g.append(h, chips); legend.append(g);
  });
  const wire = (elm, n) => {
    elm.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') hover(n); });
    elm.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') hover(null); });
    elm.addEventListener('focus', () => hover(n));
    elm.addEventListener('blur', () => hover(null));
    elm.addEventListener('click', () => select(n));
  };
  legend.querySelectorAll('[data-k]').forEach(b => wire(b, b._n));
  [...parents, ...parts].forEach(n => wire(n.el, n));

  // ---------- start ----------
  setCenter(); draw();
  const start = () => {
    introT0 = performance.now(); kick();
    setTimeout(() => { if (!sel) select(parts[0]); }, reduce ? 0 : 1250); // never override a part the visitor already picked
  };
  if (reduce || !('IntersectionObserver' in window)) { grow = 1; draw(); select(parts[0]); }
  else {
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); start(); } }, { threshold: .3 });
    io.observe(ringBox);
  }
  host._dz = { select: name => select(parts.find(n => n.name === name) || parents.find(n => n.name === name)), hover: name => hover([...parents, ...parts].find(n => n.name === name) || null), finish: () => { grow = 1; [...parents, ...parts].forEach(n => { n.ro = n.tro; n.vro = 0; }); draw(); }, parts, parents };
})();

/* 11-12: motion pass on the flat blocks (user: "改"). Small builders (49 scene dots, the 32-step plan glyph), the three data
   steps played as one sequence (sample -> search -> replay), the 49-asset wall (46 pictured assets + 3 assets that
   are not pictured), and the score study's wall of 1,609 directional choices (1,417 with the score; a sorted unit chart,
   not a per-person record). */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.append(e); return e; };
  const rng = s => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };

  // ---------- Results: 43 of 49 scenes ----------
  const tv = document.getElementById('tv-scenes');
  if (tv) tv.innerHTML = Array.from({ length: 49 }, (_, k) => `<i class="${k < 43 ? 'on' : ''}" style="--i:${k}"></i>`).join('');

  // ---------- Pillars: 32 planned steps, the first one executed ----------
  const plan = document.getElementById('pg-plan');
  if (plan) for (let k = 0; k < 32; k++) el('rect', { x: (k * 3.5).toFixed(1), y: k ? 20 : 10, width: 2, height: k ? 22 : 36, rx: 1, class: k ? '' : 'now', style: `--i:${k}` }, plan);

  // ---------- Data: sample, search, replay ----------
  const steps = document.getElementById('steps'), svgs = steps ? [...steps.querySelectorAll('.step-viz')] : [];
  if (svgs.length === 3) {
    const ROUTE = [[22, 98, .12], [52, 85, .3], [84, 75, .46], [112, 53, .62], [150, 45, .78], [196, 23, 1]];
    const R = rng(20261112), pts = ROUTE.map(p => ({ x: p[0], y: p[1], s: p[2], route: true }));
    for (let guard = 0; pts.length < 27 && guard < 600; guard++) {
      const x = 12 + 216 * R(), y = 12 + 88 * R();
      if (pts.some(p => Math.hypot(p.x - x, p.y - y) < 15)) continue;
      pts.push({ x, y, s: Math.max(.06, Math.min(.88, .06 + .8 * (.6 * x / 240 + .4 * (1 - y / 104)) + (R() - .5) * .26)) });
    }
    const rad = p => 1.5 + 2.7 * p.s, alpha = p => .22 + .78 * p.s;
    // card 1: every sampled view, brighter and larger with its score
    const order = pts.map((_, i) => i).sort(() => R() - .5);
    const c1 = pts.map(p => el('circle', { class: 'sv-pt', cx: p.x.toFixed(1), cy: p.y.toFixed(1), r: rad(p).toFixed(2), 'fill-opacity': alpha(p).toFixed(2) }, svgs[0]));
    // card 2: the same views; the route climbs through nearby ones to the best
    const g2 = el('defs', {}, svgs[1]), lg = el('linearGradient', { id: 'sv-g', gradientUnits: 'userSpaceOnUse', x1: 0, y1: 0, x2: 240, y2: 0 }, g2);
    el('stop', { offset: 0, 'stop-color': '#ffd60a' }, lg); el('stop', { offset: 1, 'stop-color': '#ff7a3d' }, lg);
    const edges = [];
    ROUTE.slice(0, -1).forEach((n, i) => {
      const near = pts.filter(p => !p.route).map(p => ({ p, d: Math.hypot(p.x - n[0], p.y - n[1]) })).sort((a, b) => a.d - b.d).slice(0, 2);
      near.forEach(({ p }) => edges.push({ i, e: el('line', { class: 'sv-edge', x1: n[0], y1: n[1], x2: p.x.toFixed(1), y2: p.y.toFixed(1), opacity: 0 }, svgs[1]) }));
    });
    const c2 = pts.map(p => el('circle', { class: 'sv-pt', cx: p.x.toFixed(1), cy: p.y.toFixed(1), r: rad(p).toFixed(2), 'fill-opacity': (alpha(p) * .5).toFixed(2) }, svgs[1]));
    const segs = ROUTE.slice(0, -1).map((n, i) => el('path', { class: 'sv-route', pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 1, d: `M${n[0]} ${n[1]}L${ROUTE[i + 1][0]} ${ROUTE[i + 1][1]}` }, svgs[1]));
    const best = el('circle', { class: 'sv-best', cx: 196, cy: 23, r: 8, opacity: 0 }, svgs[1]);
    // card 3: the route as one continuous flight, frame after frame
    let d = `M${ROUTE[0][0]} ${ROUTE[0][1]}`;
    for (let i = 0; i < ROUTE.length - 1; i++) {
      const p0 = ROUTE[Math.max(0, i - 1)], p1 = ROUTE[i], p2 = ROUTE[i + 1], p3 = ROUTE[Math.min(ROUTE.length - 1, i + 2)];
      d += `C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)} ${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)} ${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0]} ${p2[1]}`;
    }
    el('path', { class: 'sv-ghost', d }, svgs[2]);
    const trail = el('path', { class: 'sv-route', pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 1, d }, svgs[2]);
    const cam = el('g', { class: 'sv-cam' }, svgs[2]);
    el('path', { d: 'M3 0L19 -9L19 9Z' }, cam); el('rect', { x: -5, y: -3.5, width: 10, height: 7, rx: 1.6 }, cam);
    const cells = Array.from({ length: 10 }, (_, k) => el('rect', { class: 'sv-cell', x: 10 + k * 22, y: 112, width: 18, height: 9, rx: 2 }, svgs[2]));
    const LEN = trail.getTotalLength();
    const place = u => {
      const a = trail.getPointAtLength(u * LEN), b = trail.getPointAtLength(Math.min(LEN, u * LEN + 1.5)), c = trail.getPointAtLength(Math.max(0, u * LEN - 1.5));
      cam.setAttribute('transform', `translate(${a.x.toFixed(2)} ${a.y.toFixed(2)}) rotate(${(Math.atan2(b.y - c.y, b.x - c.x) * 57.2958).toFixed(1)})`);
      trail.setAttribute('stroke-dashoffset', (1 - u).toFixed(4));
      cells.forEach((cl, k) => cl.classList.toggle('on', u > 0 && u >= (k + .5) / 10));
    };
    const clamp = v => Math.max(0, Math.min(1, v)), io = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    const draw = t => {                                   // t in seconds within one loop
      order.forEach((idx, j) => { const k = clamp((t - 1.8 * j / order.length) / .4), s = 1 + .35 * Math.sin(Math.PI * k) * (1 - k); c1[idx].style.transform = `scale(${(k * s).toFixed(3)})`; });
      segs.forEach((s, i) => s.setAttribute('stroke-dashoffset', (1 - clamp((t - 2.1 - i * .44) / .44)).toFixed(3)));
      edges.forEach(({ i, e }) => e.setAttribute('opacity', clamp((t - 2.0 - i * .44) / .3).toFixed(2)));
      c2.forEach((c, i) => { if (pts[i].route) c.setAttribute('fill-opacity', (alpha(pts[i]) * (.5 + .5 * clamp((t - 2.1 - (i - 1) * .44 - .44) / .2))).toFixed(2)); });
      const b = clamp((t - 4.3) / .4); best.setAttribute('opacity', b.toFixed(2)); best.style.transform = `scale(${(1 + .25 * Math.sin((t - 4.3) * 3.2) * b).toFixed(3)})`;
      place(io(clamp((t - 4.7) / 2.8)));
    };
    const LOOP = 9.6;
    if (reduce || !('IntersectionObserver' in window)) draw(LOOP - .5);
    else {
      let seen = false, t0 = 0, raf = 0;
      const tick = now => {
        raf = 0; if (!seen) return;
        let t = (now - t0) / 1000;
        if (t > LOOP) { t0 = now; t = 0; }
        const fade = t > LOOP - .5 ? 1 - (t - (LOOP - .5)) / .5 : Math.min(1, t / .3);   // dip between loops
        svgs.forEach(s => { s.style.opacity = fade.toFixed(2); });
        draw(t); raf = requestAnimationFrame(tick);
      };
      draw(0);
      new IntersectionObserver(es => {
        const was = seen; seen = es.some(e => e.isIntersecting);
        if (seen && !was) { t0 = performance.now(); if (!raf) raf = requestAnimationFrame(tick); }
      }, { threshold: .25 }).observe(steps);
      steps._sv = { draw };
    }
  }

  // ---------- Bench: the 49 scene assets ----------
  const wall = document.getElementById('inv-wall'), legend = document.getElementById('inv-legend');
  if (wall) {
    const CATS = [
      ['b1-heifengdong', 'b1-huaguoshan', 'b1-huangfengling-sihaliguo', 'b1-pansidong', 'b1-pansiling-zhujiadayuan', 'b1-xiaoxitian-kuhaibeian', 'b1-xiaoxitian-zhaojinghu', 'b1-ziyunshan', 'kcd2-humian', 're9-scene1', 're9-scene2', 're9-scene31'],
      ['interior-0007-840137', 'interior-0022-840117', 'interior-0032-839877', 'interior-0034-839886', 'interior-0036-839878', 'interior-0039-839888', 'interior-0040-839882', 'interior-0042-839881', 'interior-0044-839926', 'interior-0045-839925', 'interior-0047-839892', 'interior-0048-839893', 'interior-0049-839890', 'interior-0086-839945', 'fo-dataset-playroom'],
      ['ply-scene64', 'ply-scene65', 'ply-scene66', 'ply-scene67', 'ply-scene68', 'ply-scene69', 'ply-scene70', 'ply-scene71'],
      ['scene_shibo', null, null, null],
      ['ply910_babylon_lion', 'ply910_christmas_stitch', 'ply910_devils_tower', 'ply910_everest_drive', 'ply910_fongle_park', 'ply910_lighthouse', 'ply910_lockworks_tavern', 'ply910_park_bench', 'ply910_tesla_car', 'ply910_toucheng_temple']
    ];
    let k = 0;
    wall.innerHTML = CATS.map((ids, c) => ids.map(id => `<span class="inv-t${id ? '' : ' none'}" data-cat="${c + 1}" style="--i:${k++}"${id ? '' : ' title="Not pictured"'}>${id ? `<img src="assets/scenes49/${id}.webp" alt="" loading="lazy" decoding="async" width="240" height="204">` : ''}<i class="s${c + 1}"></i></span>`).join('')).join('');
    const tiles = [...wall.children];
    if ('IntersectionObserver' in window) new IntersectionObserver((es, o) => { if (es.some(e => e.isIntersecting)) { o.disconnect(); setTimeout(() => wall.classList.add('ready'), 2300); } }, { threshold: .2 }).observe(wall);
    else wall.classList.add('ready');
    let locked = 0;
    const pick = c => { wall.classList.toggle('pick', !!c); tiles.forEach(t => t.classList.toggle('hit', +t.dataset.cat === c)); [...legend.children].forEach(li => li.classList.toggle('on', +li.dataset.cat === c)); };
    if (legend) [...legend.children].forEach(li => {
      const c = +li.dataset.cat;
      li.addEventListener('pointerenter', () => { if (!locked) pick(c); });
      li.addEventListener('pointerleave', () => { if (!locked) pick(0); });
      li.addEventListener('focus', () => { if (!locked) pick(c); });
      li.addEventListener('blur', () => { if (!locked) pick(0); });
      const toggle = () => { locked = locked === c ? 0 : c; pick(locked); };
      li.addEventListener('click', toggle);
      li.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
    });
  }

  // ---------- Data: the score study's wall, 1,609 directional choices ----------
  const cv = document.querySelector('.st-dots');
  if (cv) {
    const N = 1609, WITH = 1417, COLS = 60, ROWS = 27, pctEl = document.querySelector('.st-pct'), nEl = document.querySelector('.st-n'), big = pctEl && pctEl.closest('.pref-big');
    const warm = c => `rgb(255,${Math.round(197 - 142 * c / (COLS - 1))},${Math.round(71 + 24 * c / (COLS - 1))})`;
    let g = null, W = 0, H = 0, t0 = 0, done = reduce || !('IntersectionObserver' in window);
    const size = () => { const d = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = Math.round(W * d); cv.height = Math.round(H * d); g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); };
    const back = t => { const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
    const paint = now => {
      if (!g || !W) return;
      const el2 = done ? 9 : t0 ? ((now || performance.now()) - t0) / 2600 : 0, cw = W / COLS, rh = H / ROWS, r = Math.min(cw, rh) * .36;
      g.clearRect(0, 0, W, H);
      let lit = 0;
      for (let c = 0; c < COLS; c++) for (let q = 0; q < ROWS; q++) {
        const i = c * ROWS + q; if (i >= N) continue;                        // column by column: with the score first
        const s = (c / COLS * .7 + q / ROWS * .3) * .8, t = Math.max(0, Math.min(1, (el2 - s) / .2)), x = (c + .5) * cw, y = (q + .5) * rh;
        g.beginPath();
        if (t <= 0) { g.fillStyle = 'rgba(255,255,255,.05)'; g.arc(x, y, r * .7, 0, 6.2832); g.fill(); continue; }
        if (t > .5 && i < WITH) lit++;
        g.fillStyle = i < WITH ? warm(c) : 'rgba(235,235,245,.42)'; g.arc(x, y, r * Math.max(.2, back(t)), 0, 6.2832); g.fill();
      }
      if (!done && t0) {
        if (el2 >= 1) { done = true; pctEl.textContent = '88.07'; nEl.textContent = '1,417'; big.classList.add('done'); }
        else { pctEl.textContent = (100 * lit / N).toFixed(2); nEl.textContent = lit.toLocaleString('en-US'); requestAnimationFrame(paint); }
      }
    };
    size(); paint();
    new ResizeObserver(() => { size(); if (done || !t0) paint(); }).observe(cv);
    if (!done) {
      pctEl.textContent = '0.00'; nEl.textContent = '0';
      new IntersectionObserver((es, o) => { if (es.some(e => e.isIntersecting)) { o.disconnect(); t0 = performance.now(); requestAnimationFrame(paint); } }, { threshold: .4 }).observe(cv);
    }
    cv._st = { finish: () => { done = true; pctEl.textContent = '88.07'; nEl.textContent = '1,417'; paint(); } };
  }
})();

/* 11-10b: blind photo test, 106 complete questionnaires (data: 106份完整答卷_数据与答案.json; PPL = every person's 15 real
   choices, bit i = pair i picked EZCAM-Policy, people sorted by how many they gave EZCAM-Policy). Stage: a pair opens like an
   aperture, unlabelled; the 106 people (dots under the photos) cast their real votes for that pair as streaks of light into
   the photo they picked; counters tick; then EZCAM-Policy's photo is revealed. Board: the share counts up while all 1,590
   choices fill a wall (row = pair, column = person); the pair on stage is outlined there, and a row click opens that pair. */
(() => {
  const box = document.getElementById('pref'); if (!box) return;
  const P = [
    ['p000', 're9-scene31', 'navgpt2', 105, 1], ['p001', 'b1-xiaoxitian-zhaojinghu', 'uninavid', 98, 8], ['p002', 'b1-huaguoshan', 'streamvln', 99, 7],
    ['p003', 'b1-ziyunshan', 'navillm', 97, 9], ['p004', 'b1-xiaoxitian-kuhaibeian', 'navid', 89, 17], ['p005', 'b1-pansiling-zhujiadayuan', 'navid', 101, 5],
    ['p006', 'b1-huangfengling-sihaliguo', 'navillm', 103, 3], ['p007', 'b1-huaguoshan', 'navid', 101, 5], ['p008', 'b1-xiaoxitian-zhaojinghu', 'streamvln', 89, 17],
    ['p009', 'b1-pansidong', 'streamvln', 103, 3], ['p010', 'b1-heifengdong', 'uninavid', 105, 1], ['p011', 'b1-ziyunshan', 'navillm', 101, 5],
    ['p012', 'b1-pansidong', 'navillm', 95, 11], ['p013', 'captured', 'uninavid', 103, 3, 1], ['p014', 'interior-0049-839890', 'navillm', 102, 4]
  ].map(([id, scene, opp, a, b, hide]) => ({ id, scene, opp, a, b, hide: !!hide }));   // hide: photos not published (GitHub build); still in every total and the dot wall
  const PPL = [...Array(63).fill(0x7fff), ...('77ff,7eff,7fef,7dff,7fef,7eff,6fff,7fef,7eff,7fef,7ff7,7ffd,7ffd,6fff,7eff,7eff,7efb,7fe7,7eef,3ffb,6fef,7efd,7e7f,' +
    '7eef,6eff,6eff,7fe7,7feb,6feb,775f,6ef7,7ee7,6fe7,7fc7,5ff9,77dd,7e67,63fd,6eaf,3fea,1d5f,6e9d,1531').split(',').map(h => parseInt(h, 16))];
  const NP = PPL.length, NQ = P.length, picked = (k, i) => (PPL[k] >> i) & 1;
  const nextShown = i => { let j = (i + 1) % NQ; while (P[j].hide) j = (j + 1) % NQ; return j; };
  const NAME = { navgpt2: 'NavGPT-2', uninavid: 'Uni-NaVid', streamvln: 'StreamVLN', navillm: 'NaviLLM', navid: 'NaVid' };
  const SCENE = { 're9-scene31': 'RE9', 'b1-xiaoxitian-zhaojinghu': 'Mirrormere', 'b1-huaguoshan': 'Mount Huaguo', 'b1-ziyunshan': 'Ziyun Mountain',
    'b1-xiaoxitian-kuhaibeian': 'North Shore of the Bitter Lake', 'b1-pansiling-zhujiadayuan': 'Estate of the Zhu', 'b1-huangfengling-sihaliguo': 'Yellow Wind Ridge',
    'b1-pansidong': 'Temple of Yellow Flowers', 'b1-heifengdong': 'Black Wind Cave', captured: 'Captured scene', 'interior-0049-839890': 'Interior' };
  const DIR = 'assets/pref/', src = (p, side) => `${DIR}${p.id}-${side}.webp`;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const WARM = Array.from({ length: 106 }, (_, x) => `rgb(255,${Math.round(197 - 142 * x / 105)},${Math.round(71 + 24 * x / 105)})`), warm = k => WARM[k];
  const GREY = 'rgba(235,235,245,.45)', DIM = 'rgba(255,255,255,.1)';
  const rng = s => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const fmt = v => Math.round(v).toLocaleString('en-US');
  const dot = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill(); };

  // ---------- the stage ----------
  const stage = box.querySelector('.pref-stage'), arena = stage.querySelector('.pref-arena'), jury = stage.querySelector('.pref-jury'), fx = stage.querySelector('.pref-fx');
  const figs = [...stage.querySelectorAll('.pref-ph')], cntBox = figs.map(f => f.querySelector('.pref-count')), cntEl = cntBox.map(c => c.querySelector('b')), cntSm = cntBox.map(c => c.querySelector('small'));
  const sceneEl = stage.querySelector('.pref-scene'), votesEl = stage.querySelector('.pref-votes'), strip = stage.querySelector('.pref-strip');
  const thumbs = P.map((p, i) => {
    if (p.hide) return null;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'pref-thumb';
    b.style.setProperty('--w', (100 * p.a / (p.a + p.b)).toFixed(1) + '%');
    b.setAttribute('aria-label', `Pair ${i + 1}, ${SCENE[p.scene]}: ${p.a} of ${p.a + p.b} picked EZCAM-Policy`);
    b.innerHTML = `<img src="${src(p, 'ezcam')}" alt="" loading="lazy" decoding="async"><i></i>`;
    b.addEventListener('click', () => pick(i));
    strip.append(b); return b;
  });
  const preload = p => { [src(p, 'ezcam'), src(p, 'other')].forEach(u => { const im = new Image(); im.src = u; }); };

  let g = null, W = 0, H = 0, L = null;
  const layout = () => {
    const d = Math.min(2, devicePixelRatio || 1); W = arena.clientWidth; H = arena.clientHeight;
    fx.width = Math.round(W * d); fx.height = Math.round(H * d); g = fx.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0);
    const rel = el => ({ x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight }); // offsets: immune to the reveal and win transforms
    L = { f: figs.map(rel), j: rel(jury) };
  };
  const jx = k => L.j.x + (k + .5) * L.j.w / NP, jy = () => L.j.y + L.j.h / 2, jr = () => Math.max(1, Math.min(3.4, L.j.w / NP * .34));

  let cur = -1, seq = 0, votes = [], ripples = [], counts = [0, 0], bump = [0, 0], nextAt = 0, hold = 0, inView = false, hovering = false, started = false;
  const jstate = new Uint8Array(NP), jcast = new Float64Array(NP);
  let tA = 0, tB = 0, tC = 0, raf = 0;
  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
  const qb = (v, t) => { const u = 1 - t; return [u * u * v.x0 + 2 * u * t * v.cx + t * t * v.x1, u * u * v.y0 + 2 * u * t * v.cy + t * t * v.y1]; };
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  function frame(now) {
    raf = 0; if (!g || !L) return;
    let busy = false;
    g.clearRect(0, 0, W, H);
    const r = jr(), y = jy(), sc = Math.max(.42, Math.min(1, L.f[0].w / 520)); // effects scale with the photo size (phones)
    for (let k = 0; k < NP; k++) {                       // the jury
      g.fillStyle = jstate[k] === 0 ? DIM : jstate[k] === 1 ? warm(k) : GREY; dot(g, jx(k), y, r);
    }
    g.globalCompositeOperation = 'lighter';
    for (let k = 0; k < NP; k++) {                       // a flash where someone has just voted
      const age = (now - jcast[k]) / 450; if (!jstate[k] || age >= 1) continue;
      g.globalAlpha = .55 * (1 - age); g.fillStyle = jstate[k] === 1 ? warm(k) : GREY; dot(g, jx(k), y, r * (2 + 2 * age)); busy = true;
    }
    g.globalAlpha = 1;
    for (const v of votes) {                              // the votes in flight
      if (v.landed) continue;
      if (now < v.t0) { busy = true; continue; }
      if (!v.cast) { v.cast = true; jstate[v.k] = v.ours ? 1 : 2; jcast[v.k] = now; }
      const t = (now - v.t0) / v.dur;
      if (t >= 1) { land(v, now); continue; }
      busy = true;
      const e = ease(t), e0 = Math.max(0, ease(Math.max(0, t - .2)));
      g.strokeStyle = v.col; g.lineWidth = 1.6 * Math.max(.7, sc); g.lineCap = 'round';
      let [px, py] = qb(v, e0);
      for (let s = 1; s <= 7; s++) {
        const [qx, qy] = qb(v, e0 + (e - e0) * s / 7);
        g.globalAlpha = .1 + .75 * s / 7; g.beginPath(); g.moveTo(px, py); g.lineTo(qx, qy); g.stroke(); px = qx; py = qy;
      }
      g.globalAlpha = .28; g.fillStyle = v.col; dot(g, px, py, 5.5 * sc);
      g.globalAlpha = 1; dot(g, px, py, 2.1 * Math.max(.65, sc));
    }
    ripples = ripples.filter(rp => {                      // where a vote lands
      const age = (now - rp.t0) / 560; if (age >= 1) return false;
      g.globalAlpha = .85 * (1 - age); g.strokeStyle = rp.col; g.lineWidth = 1.3 * Math.max(.7, sc);
      g.beginPath(); g.arc(rp.x, rp.y, (2 + 15 * Math.sqrt(age)) * sc, 0, 6.2832); g.stroke(); busy = true; return true;
    });
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    for (let s = 0; s < 2; s++) {                         // the counters bump on every vote
      if (bump[s] > .02) { bump[s] *= .84; cntBox[s].style.transform = `scale(${(1 + .16 * bump[s]).toFixed(3)})`; busy = true; }
      else if (bump[s]) { bump[s] = 0; cntBox[s].style.transform = ''; }
    }
    if (busy) kick();
  }
  function land(v, now) {
    v.landed = true; counts[v.side]++; cntEl[v.side].textContent = counts[v.side]; cntSm[v.side].textContent = counts[v.side] === 1 ? 'vote' : 'votes'; bump[v.side] = 1;
    if (now !== undefined) ripples.push({ x: v.x1, y: v.y1, t0: now, col: v.col });
  }
  function launch(i, ezLeft) {
    layout();
    const R = rng(7919 * (i + 1)), order = Array.from({ length: NP }, (_, k) => k);
    for (let j = NP - 1; j > 0; j--) { const m = Math.floor(R() * (j + 1)); [order[j], order[m]] = [order[m], order[j]]; }
    const now = performance.now(), T = 1500, y0 = jy();
    votes = order.map((k, j) => {
      const ours = picked(k, i), side = (ours === 1) === ezLeft ? 0 : 1, f = L.f[side];
      const x0 = jx(k), x1 = f.x + f.w * (.14 + .72 * R()), y1 = f.y + f.h * (.28 + .52 * R());
      return { k, ours, side, col: ours ? warm(k) : GREY, t0: now + T * Math.pow(j / (NP - 1), .78) + 40 * R(), dur: 640 + 380 * R(),
        x0, y0, x1, y1, cx: x0 + (x1 - x0) * .1, cy: y1 - f.h * .14, cast: false, landed: false };
    });
    const end = Math.max(...votes.map(v => v.t0 + v.dur));
    tB = setTimeout(reveal, end - now + 260);
    kick();
  }
  function settle() {                                     // every vote cast and counted (also when frames were paused)
    votes.forEach(v => { if (!v.cast) { v.cast = true; jstate[v.k] = v.ours ? 1 : 2; } if (!v.landed) land(v); });
    kick();
  }
  function reveal() {
    settle(); const p = P[cur];
    stage.classList.add('revealed');
    votesEl.textContent = `${p.a} of ${p.a + p.b} people picked EZCAM-Policy`;
    nextAt = performance.now() + 4400;
  }
  function show(i) {
    if (P[i].hide) return;
    cur = i; const my = ++seq, p = P[i], ezLeft = i % 2 === 0, first = !figs[0].querySelector('img').getAttribute('src');
    clearTimeout(tA); clearTimeout(tB); clearTimeout(tC); nextAt = 0;
    stage.classList.remove('revealed');
    thumbs.forEach((t, k) => t && t.classList.toggle('on', k === i));
    votes = []; ripples = []; jstate.fill(0); counts = [0, 0]; cntEl.forEach(e => { e.textContent = '0'; }); cntSm.forEach(e => { e.textContent = 'votes'; });
    figs.forEach(f => f.classList.remove('open'));
    if (wDone) wallDraw(); kick();
    tA = setTimeout(() => {
      figs.forEach((f, k) => {
        const ez = (k === 0) === ezLeft;
        f.querySelector('img').src = src(p, ez ? 'ezcam' : 'other');
        f.classList.toggle('win', ez); f.classList.toggle('lose', !ez);
        f.querySelector('figcaption b').textContent = ez ? 'EZCAM-Policy' : NAME[p.opp];
      });
      sceneEl.textContent = `${SCENE[p.scene]} · EZCAM-Policy vs ${NAME[p.opp]}`;
      votesEl.textContent = `${p.a} of ${p.a + p.b} people picked EZCAM-Policy`; // transparent until the reveal; holds the line so nothing jumps
      let gone = false;
      const go = () => {
        if (gone || my !== seq) return; gone = true; clearTimeout(tC);
        figs.forEach(f => f.classList.add('open'));
        if (reduce) { launchNow(i, ezLeft); return; }
        tC = setTimeout(() => { if (my === seq) launch(i, ezLeft); }, 420);
      };
      Promise.all(figs.map(f => f.querySelector('img').decode().catch(() => {}))).then(go);
      tC = setTimeout(go, 1600);
    }, reduce || first ? 0 : 340);
    preload(P[nextShown(i)]);
  }
  function launchNow(i, ezLeft) {                         // reduced motion: no flight, just the result
    votes = Array.from({ length: NP }, (_, k) => { const ours = picked(k, i); return { k, ours, side: (ours === 1) === ezLeft ? 0 : 1, cast: false, landed: false }; });
    reveal();
  }
  const pick = i => { hold = performance.now() + 9000; show(i); };
  setInterval(() => {
    const now = performance.now();
    if (nextAt && now > nextAt && inView && !hovering && !reduce && now > hold) show(nextShown(cur));
  }, 250);
  stage.addEventListener('pointerenter', () => { hovering = true; });
  stage.addEventListener('pointerleave', () => { hovering = false; });
  new ResizeObserver(() => { layout(); kick(); }).observe(arena);

  // ---------- the board: the share and all 1,590 real choices ----------
  const cv = box.querySelector('.pref-dots'), pctEl = box.querySelector('.pref-pct'), nEl = box.querySelector('.pref-n'), big = box.querySelector('.pref-big');
  const N = NP * NQ, OURS = P.reduce((s, p) => s + p.a, 0);
  let wg = null, WW = 0, WH = 0, w0 = 0, wDone = !('IntersectionObserver' in window) || reduce, hoverRow = -1, wraf = 0;
  const wsize = () => { const d = Math.min(2, devicePixelRatio || 1); WW = cv.clientWidth; WH = cv.clientHeight; cv.width = Math.round(WW * d); cv.height = Math.round(WH * d); wg = cv.getContext('2d'); wg.setTransform(d, 0, 0, d, 0, 0); };
  const backOut = t => { const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
  function wallDraw(now) {
    if (!wg || !WW) return;
    now = now || performance.now();
    const T = 2600, el = wDone ? 9 : w0 ? (now - w0) / T : 0, cw = WW / NP, rh = WH / NQ, r = Math.min(cw * .4, rh * .34);
    wg.clearRect(0, 0, WW, WH);
    const band = (row, a) => { wg.fillStyle = `rgba(255,170,70,${a})`; wg.beginPath(); wg.roundRect ? wg.roundRect(.75, row * rh + .75, WW - 1.5, rh - 1.5, rh / 2) : wg.rect(0, row * rh, WW, rh); wg.fill(); };
    if (el >= 1 && hoverRow >= 0 && hoverRow !== cur) band(hoverRow, .07);
    if (el >= 1 && cur >= 0) band(cur, .13);
    let lit = 0;
    for (let q = 0; q < NQ; q++) for (let k = 0; k < NP; k++) {
      const s = (k / NP * .68 + q / NQ * .32) * .8, t = Math.min(1, Math.max(0, (el - s) / .2)), o = picked(k, q), x = (k + .5) * cw, y = (q + .5) * rh;
      if (t <= 0) { wg.fillStyle = 'rgba(255,255,255,.05)'; dot(wg, x, y, r * .7); continue; }
      if (t > .5) lit += o;
      wg.fillStyle = o ? warm(k) : GREY; dot(wg, x, y, r * Math.max(.2, backOut(t)));
    }
    if (el >= 1 && cur >= 0) {                              // the pair on stage
      wg.strokeStyle = 'rgba(255,190,90,.95)'; wg.lineWidth = 1.5; wg.beginPath();
      wg.roundRect ? wg.roundRect(.75, cur * rh + .75, WW - 1.5, rh - 1.5, rh / 2) : wg.rect(.75, cur * rh + .75, WW - 1.5, rh - 1.5); wg.stroke();
    }
    if (!wDone && w0) {
      nEl.textContent = fmt(lit); pctEl.textContent = (100 * lit / N).toFixed(1);
      if (el >= 1) { wDone = true; nEl.textContent = fmt(OURS); pctEl.textContent = (100 * OURS / N).toFixed(1); big.classList.add('done'); }
      else wraf = requestAnimationFrame(wallDraw);
    }
  }
  const rowAt = e => { const b = cv.getBoundingClientRect(); return Math.max(0, Math.min(NQ - 1, Math.floor((e.clientY - b.top) / b.height * NQ))); };
  cv.addEventListener('pointermove', e => { const r = rowAt(e); if (r !== hoverRow) { hoverRow = r; if (wDone) wallDraw(); } });
  cv.addEventListener('pointerleave', () => { hoverRow = -1; if (wDone) wallDraw(); });
  cv.addEventListener('click', e => { pick(rowAt(e)); stage.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' }); });
  wsize(); wallDraw();
  new ResizeObserver(() => { wsize(); if (wDone) wallDraw(); }).observe(cv);

  // ---------- start when seen ----------
  if (!('IntersectionObserver' in window)) { show(0); return; }
  if (!reduce) { pctEl.textContent = '0.0'; nEl.textContent = '0'; }
  new IntersectionObserver(es => {
    inView = es.some(e => e.isIntersecting);
    if (inView && !started) { started = true; show(0); }
  }, { threshold: .35 }).observe(arena);
  new IntersectionObserver((es, io) => {
    if (es.some(e => e.isIntersecting)) { io.disconnect(); if (!wDone) { w0 = performance.now(); cancelAnimationFrame(wraf); wraf = requestAnimationFrame(wallDraw); } }
  }, { threshold: .4 }).observe(cv);
  box._pref = { show, P, PPL, settle, reveal, finishWall: () => { wDone = true; nEl.textContent = fmt(OURS); pctEl.textContent = (100 * OURS / N).toFixed(1); wallDraw(); } };
})();

/* 11-08z2: Complete-corpus audit, every frame through three scorers (user 11-08: "the 14-frame version feels like skipping
   frames", "show that it is three scorers averaged", "show a route that climbs steadily"). One real 3DGS route (all three
   per-frame scores exist only for 3DGS; game frames are scored by LAION V1 alone and are never labelled a three-scorer mean):
   the reel runs EVERY frame through the gate, first one by one, then faster; each frame splits to LAION Aesthetics V1,
   Aesthetic Predictor V2.5 and ArtiMuse, the three merge into their mean, the frame gets its mean stamped, the chart draws
   the three scorer curves, the mean curve and a one-bar-per-frame strip. Then 480 other routes drawn at random rise behind it
   and the counter runs from this route's frames to all 44,264,749. */
(() => {
  const box = document.getElementById('scan'); if (!box) return;
  const stage = box.querySelector('.scan-stage'), reel = box.querySelector('.scan-reel'), cv = box.querySelector('.scan-chart');
  const judges = box.querySelector('.scan-judges'), wires = box.querySelector('.scan-wires');
  const jNum = [...box.querySelectorAll('.scan-judge b')], jBox = [...box.querySelectorAll('.scan-judge')];
  const meanBox = box.querySelector('.scan-mean'), meanNum = meanBox.querySelector('b'), meanNote = meanBox.querySelector('span');
  const count = box.querySelector('.scan-count'), replay = box.querySelector('.scan-replay');
  const R = {"audit_id":"5ec0375c9889b170391d","route":"b1_3dgs/selected_15s/b1_scene03/traj_01450","level":"Temple of Yellow Flowers","frames":450,"v1":[3.099,3.195,3.137,3.127,3.153,3.206,3.196,3.155,3.109,3.114,3.229,3.109,3.118,3.182,3.181,3.137,3.08,3.169,3.297,3.213,3.277,3.131,3.075,3.156,3.438,3.449,3.68,3.482,3.539,3.33,3.264,3.34,3.297,3.168,3.188,3.222,3.267,3.372,3.249,3.302,3.455,3.177,3.013,3.414,3.757,3.692,3.622,3.817,3.875,3.893,3.826,3.924,4.075,4.253,3.919,3.956,4.212,3.673,3.499,3.979,3.967,3.708,3.628,3.487,3.779,3.771,3.853,3.676,4.061,4.124,4.582,4.524,4.256,4.748,4.5,4.021,3.962,4.053,4.185,3.93,4.132,4.108,4.238,3.996,4.095,4.081,4.256,4.155,4.004,4.262,4.369,4.155,3.878,4.2,4.151,4.066,3.86,4.139,4.078,4.138,4.016,3.951,4.212,4.049,4.087,4.153,3.946,4.065,3.962,3.921,4.101,4.055,4.252,4.268,4.234,4.355,4.5,4.515,4.537,4.575,4.792,4.696,4.688,4.679,4.545,4.598,4.712,4.578,4.639,4.626,4.79,4.732,4.685,4.542,4.565,4.76,4.696,4.597,4.721,4.586,4.519,4.458,4.453,4.612,4.628,4.555,4.673,4.356,4.535,4.702,4.844,4.891,4.829,4.963,4.672,4.811,4.618,4.656,4.431,4.408,4.491,4.574,4.872,4.965,4.909,4.708,4.895,4.961,4.755,4.713,4.707,4.603,4.594,4.687,4.759,4.964,4.888,4.911,4.99,5.03,4.894,5.003,5.112,5.039,5.069,5.145,5.358,5.253,5.108,5.021,5.079,4.947,4.961,4.938,4.796,4.811,4.688,4.781,4.644,4.629,4.733,4.885,4.701,4.891,5.025,5.002,5.079,5.064,4.98,4.836,4.971,5.001,5.029,4.87,5.03,5.115,5.161,5.131,5.261,5.137,5.316,5.16,5.299,5.351,5.329,5.345,5.265,5.146,5.411,5.104,5.007,5.097,5.114,5.263,5.245,5.407,5.445,5.235,5.216,5.354,5.162,5.076,5.015,5.079,5.195,5.35,5.395,5.424,5.385,5.44,5.444,5.601,5.775,5.59,5.639,5.75,5.609,5.718,5.553,5.502,5.575,5.704,5.817,5.659,5.642,5.489,5.707,5.616,5.681,5.915,5.758,5.503,5.803,5.785,5.853,6.029,5.649,5.541,5.419,5.501,5.478,5.322,5.594,5.52,5.658,5.632,5.625,5.685,5.577,5.548,5.644,5.524,5.732,5.644,5.762,5.503,5.7,5.728,5.637,5.705,5.742,5.829,5.787,5.593,5.819,5.771,5.785,5.892,5.776,5.847,5.904,5.601,5.68,5.771,5.951,5.834,5.981,6.094,6.029,6.041,5.928,6.054,5.852,6.061,6.214,5.948,5.711,5.621,5.772,5.656,5.744,5.893,5.759,5.799,5.938,5.913,6.087,5.887,5.617,5.646,5.8,5.81,5.846,5.875,5.977,6.08,5.751,5.92,6.015,5.957,6.093,5.696,5.937,5.877,6.104,6.285,6.157,5.939,6.103,5.957,6.175,6.068,5.978,5.906,5.917,6.174,6.015,6.066,6.163,6.135,5.981,5.993,6.509,6.803,6.68,6.644,6.414,6.287,6.4,6.214,6.499,6.348,6.05,6.225,6.157,6.265,6.253,6.122,6.209,6.203,6.633,6.626,6.887,6.664,6.941,7.064,7.201,6.823,6.431,6.785,6.924,7.094,6.75,6.521,6.574,6.972,7.118,6.793,6.804,6.408,6.998,6.88,6.251,6.505,6.812,6.792,6.979,7.036,6.632,6.534,6.667,6.468,6.609,6.658,6.647,6.746,6.426,6.185,6.406,6.647,6.585,6.681,6.502,6.633,6.695,6.652,6.821,6.643,6.722,6.623,6.6,6.706,6.88,6.89,6.807,6.861,6.811,6.806,6.749,6.799],"v25":[4.406,4.438,4.406,4.438,4.406,4.438,4.406,4.469,4.312,4.25,4.344,4.219,4.188,4.219,4.312,4.344,4.281,4.219,4.312,4.25,4.344,4.594,4.438,4.344,4.344,4.344,4.375,4.281,4.406,4.188,4.344,4.25,4.188,4.156,4.406,4.406,4.188,4.188,4.125,4.094,4.219,4.188,3.953,4.188,3.953,4.031,4.031,4.219,4.188,4.062,4.25,4.094,4.188,4.125,4.156,4.094,4.125,4.125,3.969,3.906,3.938,4.125,4.031,4.031,4.094,4.156,4.125,3.953,4.188,4.094,4.094,4.188,4.094,4.031,4.094,4.25,4.188,4.219,4.344,4.375,4.344,4.25,4.344,4.406,4.219,4.281,4.344,4.5,4.438,4.344,4.406,4.375,4.594,4.594,4.531,4.562,4.438,4.406,4.531,4.312,4.562,4.594,4.688,4.469,4.438,4.438,4.344,4.5,4.469,4.562,4.469,4.469,4.562,4.562,4.531,4.406,4.438,4.438,4.562,4.75,4.5,4.531,4.531,4.5,4.406,4.438,4.5,4.469,4.5,4.594,4.375,4.375,4.594,4.438,4.562,4.469,4.531,4.406,4.5,4.438,4.406,4.5,4.562,4.562,4.531,4.344,4.375,4.531,4.438,4.469,4.375,4.406,4.562,4.594,4.75,4.688,4.625,4.5,4.5,4.406,4.469,4.562,4.531,4.625,4.656,4.75,4.562,4.656,4.562,4.688,4.75,4.625,4.719,4.594,4.625,4.656,4.656,4.656,4.719,4.719,4.75,4.75,4.875,4.844,4.906,4.906,4.875,4.719,4.625,4.812,4.844,4.781,4.844,4.75,4.781,4.875,4.844,4.969,4.969,4.875,4.844,4.812,4.719,4.688,4.781,4.812,4.906,4.844,4.875,4.906,4.906,4.844,4.844,4.844,4.812,4.906,4.938,4.969,4.938,4.938,5.0,4.969,5.031,5.125,5.156,5.062,5.062,5.094,5.0,5.0,5.031,5.0,5.281,5.125,5.312,5.125,5.125,5.0,5.094,4.938,4.938,5.0,5.094,5.25,5.25,5.344,5.25,5.156,5.156,5.031,5.094,5.0,5.094,5.094,5.125,5.156,5.125,5.188,5.125,5.156,5.125,5.125,5.156,5.125,5.094,5.062,5.25,5.344,5.469,5.281,5.406,5.312,5.156,5.094,5.031,5.062,5.062,5.188,4.969,5.094,5.219,5.156,5.219,5.25,5.281,5.312,5.375,5.438,5.25,5.312,5.125,5.094,5.156,5.062,5.25,5.344,5.375,5.344,5.312,5.312,5.188,5.312,5.438,5.406,5.438,5.469,5.344,5.312,5.438,5.25,5.188,5.5,5.406,5.281,5.406,5.406,5.438,5.312,5.219,5.312,5.375,5.375,5.438,5.469,5.562,5.344,5.406,5.375,5.375,5.25,5.344,5.25,5.312,5.438,5.5,5.531,5.438,5.5,5.562,5.469,5.656,5.469,5.5,5.531,5.5,5.469,5.469,5.375,5.469,5.5,5.438,5.5,5.625,5.562,5.656,5.594,5.625,5.594,5.75,5.625,5.656,5.656,5.688,5.969,5.844,5.75,5.781,5.75,5.656,5.812,5.656,5.531,5.594,5.812,5.656,5.531,5.5,5.531,5.562,5.688,5.5,5.562,5.812,5.75,5.531,5.375,5.562,5.438,5.625,5.438,5.625,5.5,5.719,5.688,5.656,5.719,5.688,5.719,5.812,5.719,5.75,5.75,5.812,5.625,5.75,5.469,5.594,5.812,5.719,5.781,5.719,5.875,5.812,5.812,5.906,5.812,5.812,5.938,5.969,5.969,5.969,5.812,5.781,5.812,5.719,5.875,5.969,5.938,6.062,6.0,5.938,6.0,6.031,6.031,5.906,5.969,5.875,5.875,5.969,6.062,6.031,5.969,6.0,6.0,6.0,6.0,6.0,5.969,5.969,5.969],"art":[4.55,4.5,4.55,4.425,4.375,4.3,4.3,4.1,4.25,4.35,4.6,4.575,4.6,4.675,4.775,4.6,4.575,4.475,4.775,4.825,4.825,4.95,4.675,4.975,4.825,4.725,4.5,4.45,4.625,4.65,4.3,4.6,4.425,4.925,4.55,4.45,4.475,4.8,3.95,4.05,4.3,5.075,4.375,4.625,5.375,5.025,4.825,5.025,4.6,4.45,4.4,4.575,4.875,4.525,4.675,4.475,4.75,4.125,4.675,4.275,4.775,4.475,4.5,4.275,5.1,5.025,4.7,5.275,5.05,4.675,4.65,4.575,4.575,4.3,4.35,4.575,4.625,4.725,4.475,4.575,4.375,4.45,4.875,4.525,4.65,4.5,4.275,4.375,4.7,4.225,4.625,4.175,5.125,4.75,4.55,4.825,4.4,4.55,4.525,4.225,3.95,4.45,4.4,4.425,3.975,4.125,4.55,4.375,4.25,4.425,4.725,4.525,4.625,4.625,4.55,4.625,4.6,4.375,4.725,4.3,3.8,4.25,4.85,4.9,4.9,4.125,4.3,4.175,4.475,4.225,4.375,4.15,4.325,4.35,4.525,4.4,4.45,4.2,4.425,4.55,4.625,4.225,4.45,4.2,4.525,4.25,4.15,4.525,4.775,4.325,4.25,4.35,4.175,4.25,4.375,4.05,4.05,4.4,4.775,4.075,4.325,4.4,4.5,4.1,3.975,3.95,4.125,4.15,4.375,4.25,4.375,4.15,4.875,4.675,4.525,4.575,4.775,4.725,4.975,4.9,4.925,4.975,4.55,5.05,5.025,4.9,5.225,5.25,5.05,5.275,5.15,5.2,5.3,5.275,5.275,5.45,5.325,5.475,5.3,5.3,5.35,4.975,5.125,5.125,5.2,5.05,5.1,5.2,5.15,4.625,4.85,4.6,4.525,4.825,4.925,4.475,5.35,4.975,5.15,5.075,5.225,5.0,5.4,5.35,5.425,5.125,5.15,5.2,5.65,5.05,4.825,4.975,5.6,5.55,5.7,5.45,5.575,5.375,5.7,5.475,5.425,5.45,5.85,5.5,5.725,5.2,5.05,5.35,5.45,5.35,5.75,5.6,5.725,5.475,5.65,5.45,4.775,5.0,5.425,5.275,5.3,5.575,6.025,5.65,5.625,5.375,5.5,5.375,5.575,5.95,6.0,6.15,5.825,5.775,6.025,5.4,5.6,5.75,6.375,6.375,6.55,6.1,6.125,5.75,5.85,5.925,5.9,5.675,6.075,5.975,6.125,6.125,6.05,6.275,6.275,6.075,6.075,5.925,6.325,6.25,6.45,6.325,6.3,6.45,6.075,6.0,6.1,6.025,6.125,5.825,6.125,5.85,5.775,5.95,6.375,6.4,6.05,5.825,6.225,5.85,6.3,5.9,5.65,5.9,6.3,6.15,5.65,5.825,5.775,5.7,6.25,6.275,5.625,6.125,5.75,6.125,6.075,5.825,6.0,5.8,6.15,6.075,5.925,5.625,5.7,5.825,6.05,5.8,5.85,6.1,6.275,6.175,6.95,6.3,6.6,6.6,6.55,5.8,5.775,6.3,6.275,6.5,6.15,6.375,5.4,6.55,6.4,6.45,5.8,6.65,6.2,6.85,6.45,6.45,6.85,6.45,6.7,6.55,6.175,6.375,6.85,6.3,6.45,6.275,6.45,6.35,6.4,5.675,6.45,6.9,6.5,6.1,6.7,6.2,6.2,6.1,6.6,6.55,6.8,6.45,6.45,6.35,7.1,6.75,6.225,6.9,6.9,6.95,6.8,6.55,7.15,7.1,6.85,7.0,7.6,7.35,7.3,7.1,7.35,7.5,7.4,7.5,7.35,7.1,7.25,7.45,7.2,7.05,7.1,7.3,7.4,7.25,6.95,7.35,7.45,7.35,7.55,7.4,7.45,7.6,7.35,7.35,7.6,7.6,7.65,7.6,7.6,7.55,7.55,7.55],"mean":[4.018,4.044,4.031,3.996,3.978,3.981,3.968,3.908,3.89,3.905,4.057,3.967,3.969,4.025,4.09,4.027,3.979,3.954,4.128,4.096,4.148,4.225,4.062,4.158,4.202,4.173,4.185,4.071,4.19,4.056,3.969,4.063,3.97,4.083,4.048,4.026,3.977,4.12,3.775,3.815,3.991,4.146,3.78,4.076,4.362,4.249,4.159,4.354,4.221,4.135,4.159,4.198,4.379,4.301,4.25,4.175,4.362,3.974,4.047,4.053,4.227,4.103,4.053,3.931,4.324,4.317,4.226,4.301,4.433,4.298,4.442,4.429,4.308,4.36,4.315,4.282,4.258,4.332,4.334,4.293,4.284,4.269,4.485,4.309,4.321,4.288,4.291,4.343,4.381,4.277,4.467,4.235,4.532,4.515,4.411,4.485,4.232,4.365,4.378,4.225,4.176,4.331,4.433,4.314,4.166,4.238,4.28,4.313,4.227,4.303,4.432,4.35,4.48,4.485,4.438,4.462,4.512,4.442,4.608,4.542,4.364,4.492,4.69,4.693,4.617,4.387,4.504,4.407,4.538,4.482,4.513,4.419,4.534,4.443,4.551,4.543,4.559,4.401,4.549,4.524,4.517,4.394,4.488,4.458,4.561,4.383,4.399,4.471,4.583,4.498,4.49,4.549,4.522,4.602,4.599,4.516,4.431,4.519,4.569,4.296,4.428,4.512,4.634,4.563,4.513,4.469,4.528,4.589,4.564,4.55,4.611,4.459,4.729,4.652,4.636,4.732,4.773,4.764,4.895,4.883,4.856,4.909,4.846,4.978,5.0,4.984,5.153,5.074,4.928,5.036,5.024,4.976,5.035,4.988,4.951,5.045,4.952,5.075,4.971,4.935,4.976,4.891,4.848,4.901,5.002,4.955,5.028,5.036,5.002,4.789,4.909,4.815,4.799,4.846,4.922,4.832,5.149,5.025,5.116,5.05,5.18,5.043,5.243,5.275,5.303,5.178,5.159,5.146,5.354,5.051,4.954,5.024,5.332,5.313,5.419,5.327,5.382,5.203,5.337,5.255,5.175,5.175,5.32,5.276,5.39,5.298,5.232,5.31,5.33,5.274,5.429,5.4,5.531,5.386,5.471,5.452,5.17,5.302,5.368,5.311,5.333,5.468,5.666,5.478,5.454,5.309,5.486,5.445,5.575,5.715,5.721,5.655,5.595,5.551,5.636,5.497,5.437,5.493,5.588,5.657,5.749,5.526,5.646,5.507,5.596,5.623,5.633,5.599,5.634,5.612,5.631,5.581,5.646,5.66,5.762,5.64,5.717,5.665,5.758,5.756,5.793,5.822,5.842,5.816,5.777,5.747,5.743,5.743,5.779,5.641,5.739,5.65,5.621,5.667,5.911,5.88,5.823,5.744,5.824,5.734,5.868,5.776,5.646,5.81,6.026,5.814,5.589,5.607,5.641,5.535,5.779,5.806,5.565,5.787,5.729,5.857,5.867,5.737,5.727,5.638,5.869,5.785,5.757,5.677,5.726,5.791,5.757,5.698,5.778,5.852,5.935,5.79,6.171,5.913,6.12,6.16,6.111,5.778,5.876,5.961,6.035,6.075,5.939,6.083,5.72,6.158,6.066,6.089,5.873,6.199,5.946,6.125,6.184,6.355,6.395,6.208,6.205,6.123,6.046,6.092,6.283,6.07,6.104,6.083,6.046,5.997,6.072,5.745,6.095,6.18,6.253,6.075,6.435,6.184,6.266,6.294,6.496,6.364,6.348,6.318,6.375,6.398,6.554,6.299,6.183,6.447,6.537,6.518,6.441,6.246,6.622,6.618,6.305,6.439,6.773,6.651,6.697,6.691,6.65,6.667,6.679,6.593,6.58,6.523,6.539,6.69,6.532,6.391,6.523,6.649,6.641,6.644,6.495,6.671,6.684,6.657,6.749,6.639,6.713,6.762,6.661,6.675,6.827,6.83,6.819,6.82,6.804,6.775,6.756,6.773],"sprite":{"file":"route3-sprite.webp","cw":128,"ch":72,"cols":16,"n":450}};
  const O_B64 = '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', OPTS = 36, OQ = 24, ONG = 240, TOTAL = 44264749;
  const raw = Uint8Array.from(atob(O_B64), c => c.charCodeAt(0)), others = [];
  for (let i = 0; i * OPTS < raw.length; i++) {
    const v = new Float32Array(OPTS);
    for (let k = 0; k < OPTS; k++) { const b = raw[i * OPTS + k]; v[k] = (b > 127 ? b - 256 : b) / OQ; }
    others.push({ v, dgs: i >= ONG });
  }
  const N = R.mean.length, S0 = R.mean[0], fmt = v => Math.round(v).toLocaleString('en-US');
  const JC = ['#64d2ff', '#c77dff', '#4cd97b'], JS = [R.v1, R.v25, R.art];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const sprite = new Image(); sprite.decoding = 'async'; sprite.src = 'assets/audit/' + R.sprite.file;
  sprite.onload = () => drawReel();

  // ---------- state ----------
  const st = { p: 0, scored: -1, others: 0, judgesFade: 1, pulse: 0 };
  let rc, rW = 0, rH = 0, cc, cW = 0, cH = 0;
  const fit = (c, el) => { const d = Math.min(2, devicePixelRatio || 1), w = el.clientWidth, h = el.clientHeight; c.width = Math.round(w * d); c.height = Math.round(h * d); const x = c.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); return [x, w, h]; };

  // ---------- the reel: every frame of the route, the gate in the middle ----------
  const drawReel = () => {
    if (!rc || !rW) return;
    const g = rc, FW = Math.min(150, Math.max(96, rW * .12)), FH = FW * 9 / 16, GAP = 6, P = FW + GAP, cx = rW / 2, top = (rH - FH) / 2;
    g.clearRect(0, 0, rW, rH);
    g.fillStyle = '#0b0b0c'; g.fillRect(0, 0, rW, rH);
    // sprocket holes travel with the film
    const hs = P / 4, off = -((st.p * P) % hs);
    g.fillStyle = 'rgba(255,255,255,.12)';
    for (let x = off - hs; x < rW + hs; x += hs) { g.fillRect(x, 6, hs * .45, 6); g.fillRect(x, rH - 12, hs * .45, 6); }
    const i0 = Math.max(0, Math.floor(st.p - cx / P) - 1), i1 = Math.min(N - 1, Math.ceil(st.p + cx / P) + 1);
    g.font = '600 10px -apple-system, BlinkMacSystemFont, "Inter", sans-serif'; g.textBaseline = 'alphabetic';
    for (let i = i0; i <= i1; i++) {
      const x = cx + (i - st.p) * P - FW / 2, S = R.sprite;
      if (sprite.complete && sprite.naturalWidth) g.drawImage(sprite, (i % S.cols) * S.cw, Math.floor(i / S.cols) * S.ch, S.cw, S.ch, x, top, FW, FH);
      else { g.fillStyle = '#18181a'; g.fillRect(x, top, FW, FH); }
      const d = Math.abs(i - st.p);
      if (i > st.scored) { g.fillStyle = `rgba(0,0,0,${d < .5 ? 0 : .62})`; g.fillRect(x, top, FW, FH); }
      else if (d >= .5) { g.fillStyle = 'rgba(0,0,0,.34)'; g.fillRect(x, top, FW, FH); }
      if (i <= st.scored) { // every scored frame carries its mean
        const t = R.mean[i].toFixed(2), w = g.measureText(t).width + 8;
        g.fillStyle = 'rgba(0,0,0,.62)'; g.fillRect(x + 4, top + FH - 16, w, 13);
        g.fillStyle = '#ffd38a'; g.fillText(t, x + 8, top + FH - 6);
      }
    }
    // the gate, and a light that sweeps each frame as it is scored
    const gx = cx - FW / 2 - 5, gy = top - 5, gw = FW + 10, gh = FH + 10;
    g.save(); g.shadowColor = 'rgba(255,197,71,.35)'; g.shadowBlur = 18; g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1.5;
    g.beginPath(); g.roundRect ? g.roundRect(gx, gy, gw, gh, 7) : g.rect(gx, gy, gw, gh); g.stroke(); g.restore();
    if (st.pulse > 0 && st.pulse < 1) {
      const sx = gx + st.pulse * gw, gr = g.createLinearGradient(sx - 30, 0, sx + 30, 0);
      gr.addColorStop(0, 'rgba(255,236,200,0)'); gr.addColorStop(.5, 'rgba(255,236,200,.5)'); gr.addColorStop(1, 'rgba(255,236,200,0)');
      g.fillStyle = gr; g.fillRect(Math.max(gx, sx - 30), gy, Math.min(60, gx + gw - (sx - 30)), gh);
    }
  };

  // ---------- wires: gate -> three scorers -> mean ----------
  let wireEls = [];
  const layoutWires = () => {
    const b = judges.getBoundingClientRect(); if (!b.width) return;
    wires.setAttribute('viewBox', `0 0 ${b.width.toFixed(1)} ${b.height.toFixed(1)}`);
    const top = [b.width / 2, 0], m = meanBox.getBoundingClientRect(), mt = [m.left - b.left + m.width / 2, m.top - b.top];
    wires.innerHTML = '';
    wireEls = jBox.map((j, k) => {
      const r = j.getBoundingClientRect(), a = [r.left - b.left + r.width / 2, r.top - b.top], z = [a[0], r.bottom - b.top];
      const d1 = `M${top[0]} ${top[1]}C${top[0]} ${(top[1] + a[1]) / 2} ${a[0]} ${(top[1] + a[1]) / 2} ${a[0]} ${a[1]}`;
      const d2 = `M${z[0]} ${z[1]}C${z[0]} ${(z[1] + mt[1]) / 2} ${mt[0]} ${(z[1] + mt[1]) / 2} ${mt[0]} ${mt[1]}`;
      const mk = (d, cls) => { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d); p.setAttribute('class', cls); p.style.setProperty('--c', JC[k]); wires.append(p); return p; };
      const w = [mk(d1, 'w'), mk(d2, 'w'), mk(d1, 'run'), mk(d2, 'run')];
      w.slice(2).forEach(p => p.setAttribute('pathLength', '1'));
      return w;
    });
  };
  const flow = () => { // one light runs down each wire: frame -> scorer -> mean
    if (reduce) return;
    wireEls.forEach(([, , r1, r2]) => {
      r1.getAnimations().forEach(a => a.cancel()); r2.getAnimations().forEach(a => a.cancel());
      r1.animate([{ strokeDashoffset: 1.12 }, { strokeDashoffset: -.12 }], { duration: 260, easing: 'ease-in' });
      r2.animate([{ strokeDashoffset: 1.12 }, { strokeDashoffset: -.12 }], { duration: 240, delay: 200, easing: 'ease-out', fill: 'backwards' });
    });
  };

  // ---------- chart: three scorer curves, their mean, one bar per frame ----------
  const Y0 = 1.8, Y1 = 8.4, PL = 26, PR = 8, PT = 8, PB = 34;
  const X = f => PL + f * (cW - PL - PR), Y = s => PT + (1 - (clamp(s, Y0, Y1) - Y0) / (Y1 - Y0)) * (cH - PT - PB);
  const line = (arr, upto) => { cc.beginPath(); cc.moveTo(X(0), Y(arr[0])); for (let i = 1; i <= upto; i++) cc.lineTo(X(i / (N - 1)), Y(arr[i])); };
  const drawChart = () => {
    if (!cc || !cW) return;
    const g = cc, up = Math.min(N - 1, st.scored);
    g.clearRect(0, 0, cW, cH);
    g.font = '11px -apple-system, BlinkMacSystemFont, "Inter", sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'right';
    for (let s = 2; s <= 8; s += 2) {
      g.strokeStyle = 'rgba(255,255,255,.06)'; g.lineWidth = 1; g.beginPath(); g.moveTo(X(0), Y(s) + .5); g.lineTo(X(1), Y(s) + .5); g.stroke();
      g.fillStyle = 'rgba(255,255,255,.34)'; g.fillText(String(s), PL - 7, Y(s));
    }
    if (st.others > 0) {
      g.globalCompositeOperation = 'lighter'; g.lineWidth = 1;
      const upto = st.others * (OPTS - 1), a = (cW < 560 ? .045 : .07) * st.others;
      for (const o of others) {
        g.strokeStyle = o.dgs ? `rgba(191,110,255,${a})` : `rgba(255,165,80,${a})`;
        g.beginPath(); g.moveTo(X(0), Y(S0 + o.v[0]));
        const n = Math.floor(upto);
        for (let k = 1; k <= n; k++) g.lineTo(X(k / (OPTS - 1)), Y(S0 + o.v[k]));
        if (n < OPTS - 1) { const f = upto - n; g.lineTo(X((n + f) / (OPTS - 1)), Y(S0 + o.v[n] + (o.v[n + 1] - o.v[n]) * f)); }
        g.stroke();
      }
      g.globalCompositeOperation = 'source-over';
    }
    if (up >= 0) {
      g.lineJoin = 'round'; g.lineCap = 'round'; // user 11-08: the chart shows only the mean line and the crowd of routes
      const wg = g.createLinearGradient(X(0), 0, X(1), 0); wg.addColorStop(0, '#ffc547'); wg.addColorStop(1, '#ff375f');
      line(R.mean, up); g.strokeStyle = 'rgba(0,0,0,.65)'; g.lineWidth = 6; g.stroke(); // keeps the mean on top of the crowd
      line(R.mean, up); g.strokeStyle = 'rgba(255,170,90,.2)'; g.lineWidth = 9; g.globalCompositeOperation = 'lighter'; g.stroke(); g.globalCompositeOperation = 'source-over';
      line(R.mean, up); g.strokeStyle = wg; g.lineWidth = 2.4; g.stroke();
      if (up < N - 1) { // the frame being scored: its scorers and their mean, tied down to its bar
        const x = X(up / (N - 1));
        g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, Y(R.mean[up])); g.lineTo(x, cH - PB + 10); g.stroke();
        g.fillStyle = 'rgba(255,190,110,.3)'; g.beginPath(); g.arc(x, Y(R.mean[up]), 7, 0, 7); g.fill();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(x, Y(R.mean[up]), 3.6, 0, 7); g.fill();
      }
    }
    // one bar per frame, coloured by its mean; a bar lights when its frame is scored
    const by = cH - PB + 6, bh = 9, bw = (X(1) - X(0)) / N;
    for (let i = 0; i < N; i++) {
      if (i <= up) { const u = clamp((R.mean[i] - 2.5) / 4); g.fillStyle = `rgba(${255},${Math.round(200 - 140 * u)},${Math.round(80 + 15 * u)},${.35 + .65 * u})`; }
      else g.fillStyle = 'rgba(255,255,255,.07)';
      g.fillRect(X(0) + i * bw, by, Math.max(.6, bw - .35), bh);
    }
    g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.fillStyle = 'rgba(255,255,255,.34)';
    g.fillText('first frame', X(0), cH - 2); g.textAlign = 'right'; g.fillText(`frame ${N}`, X(1), cH - 2);
  };

  // ---------- readout ----------
  const readout = i => {
    JS.forEach((arr, k) => { jNum[k].textContent = arr[i].toFixed(2); });
    meanNum.textContent = R.mean[i].toFixed(2);
    meanNote.textContent = `mean of three · frame ${i + 1} of ${N}`;
  };
  const setP = p => {
    st.p = p;
    const s = Math.floor(p + .5);
    if (s !== st.scored) { st.scored = s; readout(s); count.textContent = fmt(s + 1); }
    drawReel(); drawChart();
  };

  // ---------- the sequence ----------
  let run = 0;
  const STOP = Symbol('stop');
  const sleep = (ms, tok) => new Promise(r => setTimeout(r, ms)).then(() => { if (tok !== run) throw STOP; });
  const tween = (ms, fn, tok, e = ease) => new Promise((res, rej) => {
    const t0 = performance.now();
    const f = now => { if (tok !== run) return rej(STOP); const t = Math.min(1, (now - t0) / ms); fn(e(t)); if (t < 1) requestAnimationFrame(f); else res(); };
    requestAnimationFrame(f);
  });
  const finish = () => {
    run++; box.classList.add('done'); box.classList.remove('playing');
    st.others = 1; st.judgesFade = .5; st.pulse = 0; st.scored = -2; setP(N - 1);
    meanNote.textContent = `mean of three · all ${N} frames scored`; count.textContent = fmt(TOTAL);
  };
  const play = async () => {
    const tok = ++run;
    box.classList.remove('done'); box.classList.add('playing');
    Object.assign(st, { others: 0, judgesFade: 1, pulse: 0, scored: -2 });
    setP(0); st.scored = -1; drawReel(); drawChart(); count.textContent = '0';
    jNum.forEach(b => { b.textContent = '–'; }); meanNum.textContent = '–'; meanNote.textContent = 'mean of three';
    try {
      await sleep(350, tok);
      // the first frames one by one: a frame stops in the gate, light sweeps it, it splits to the scorers and merges
      const SLOW = 5;
      for (let k = 0; k < SLOW; k++) {
        if (k) await tween(220, e => setP(k - 1 + e), tok);
        st.scored = k - 1; flow(); judges.classList.remove('hit'); void judges.offsetWidth; judges.classList.add('hit');
        await tween(380, e => { st.pulse = e; setP(k); }, tok, t => t);
        st.pulse = 0; drawReel();
      }
      // then every other frame, faster and faster, landing gently on the last one
      judges.classList.add('fast');
      await tween(5200, e => setP(SLOW - 1 + (N - SLOW) * e), tok, t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
      judges.classList.remove('fast');
      setP(N - 1); meanNote.textContent = `mean of three · all ${N} frames scored`;
      await sleep(450, tok);
      await tween(2300, e => { st.others = e; st.judgesFade = 1 - .5 * e; count.textContent = fmt(N + (TOTAL - N) * e); drawChart(); }, tok, t => t * t * (3 - 2 * t));
      finish();
    } catch (err) { if (err !== STOP) throw err; }
  };

  // ---------- start, resize, replay ----------
  const resize = () => { [rc, rW, rH] = fit(reel, reel); [cc, cW, cH] = fit(cv, cv); layoutWires(); drawReel(); drawChart(); };
  resize();
  new ResizeObserver(resize).observe(stage);
  replay.addEventListener('click', () => { if (reduce) finish(); else play(); });
  if (reduce || !('IntersectionObserver' in window)) finish();
  else {
    count.textContent = '0';
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); play(); } }, { threshold: .35 });
    io.observe(stage);
  }
  box._scan = { play, finish, st };
})();
