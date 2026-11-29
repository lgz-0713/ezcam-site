/* EZCAM project page: playback diagnostics. Loaded ONLY when the address carries ?debug=1 (see config.js).
   Shows a small log on the page and sends the same log to the project's server, so a playback problem on a device
   we do not have can be understood. Nothing is collected in normal visits. */
(() => {
  const API = 'https://lb.openfly.art:8443/diag';
  const ROOT = new URL('./', document.currentScript.src).href;   // the site root (this file sits there)
  const sid = Math.random().toString(36).slice(2, 10);
  const t0 = performance.now();
  const log = [];
  const box = document.createElement('pre');
  box.style.cssText = 'position:fixed;left:6px;right:6px;bottom:6px;z-index:2147483647;max-height:38vh;overflow:auto;margin:0;padding:8px 10px;'
    + 'font:11px/1.35 ui-monospace,Menlo,Consolas,monospace;color:#d7ffd7;background:rgba(0,0,0,.86);border:1px solid #2c5;border-radius:8px;white-space:pre-wrap;word-break:break-all;pointer-events:none';
  const mount = () => {
    const d = document.querySelector('dialog[open]');
    (d || document.body || document.documentElement).append(box);   // a modal dialog covers the page: follow it
  };
  const say = m => {
    log.push(((performance.now() - t0) / 1000).toFixed(1) + 's ' + m);
    box.textContent = 'debug ' + sid + '\n' + log.slice(-14).join('\n');
    mount();
  };
  const caps = {};
  const send = kind => {
    const body = JSON.stringify({ sid, kind, page: location.href, caps, log: log.slice(-80) });
    try {
      if (!(navigator.sendBeacon && navigator.sendBeacon(API, new Blob([body], { type: 'text/plain' })))) {
        fetch(API, { method: 'POST', mode: 'no-cors', keepalive: true, headers: { 'Content-Type': 'text/plain' }, body });
      }
    } catch (e) {}
  };
  addEventListener('error', e => say('JS error: ' + (e.message || e.type) + (e.filename ? ' @' + e.filename.split('/').pop() + ':' + e.lineno : '')));
  addEventListener('unhandledrejection', e => say('promise: ' + (e.reason && (e.reason.message || e.reason))));

  // --- what this browser says it can play
  try {
    const v = document.createElement('video');
    const T = {
      hls: 'application/vnd.apple.mpegurl',
      hevc: 'video/mp4; codecs="hvc1.1.6.L123.90"', hevc51: 'video/mp4; codecs="hvc1.1.6.L153.90"',
      av1: 'video/mp4; codecs="av01.0.08M.08"', h264: 'video/mp4; codecs="avc1.640028"', aac: 'audio/mp4; codecs="mp4a.40.2"',
    };
    caps.ua = navigator.userAgent; caps.vendor = navigator.vendor; caps.lang = navigator.language;
    caps.screen = screen.width + 'x' + screen.height + '@' + devicePixelRatio;
    caps.canPlay = {}; for (const k in T) caps.canPlay[k] = v.canPlayType(T[k]) || 'no';
    const MS = window.ManagedMediaSource || window.MediaSource;
    caps.mse = (window.MediaSource ? 'MediaSource ' : '') + (window.ManagedMediaSource ? 'ManagedMediaSource' : '') || 'none';
    caps.mseTypes = {}; if (MS && MS.isTypeSupported) for (const k of ['hevc', 'hevc51', 'av1', 'h264']) caps.mseTypes[k] = MS.isTypeSupported(T[k]);
    const c = navigator.connection; if (c) caps.net = (c.effectiveType || '') + ' ' + (c.downlink || '') + 'Mbps' + (c.saveData ? ' saveData' : '');
    caps.dialog = typeof HTMLDialogElement !== 'undefined' && 'showModal' in HTMLDialogElement.prototype;
    say('can play: ' + Object.keys(caps.canPlay).map(k => k + '=' + caps.canPlay[k]).join(' ') + ' | ' + caps.mse);
  } catch (e) { say('caps failed: ' + e.message); }

  // --- how fast one film segment arrives from this address (6 s at most)
  (async () => {
    const base = (window.EZCAM_CONFIG && EZCAM_CONFIG.mediaBase) ? EZCAM_CONFIG.mediaBase() : new URL('./', location.href).href;
    const u = base + 'films/autonomous-eye-v4/hevc/seg_010.mp4?t=' + Date.now();
    const a = performance.now(); let got = 0, first = null;
    try {
      const ctl = new AbortController(); const stop = setTimeout(() => ctl.abort(), 6000);
      const r = await fetch(u, { cache: 'no-store', signal: ctl.signal });
      const rd = r.body && r.body.getReader ? r.body.getReader() : null;
      if (rd) { for (;;) { const { done, value } = await rd.read(); if (done) break; if (first === null) first = performance.now() - a; got += value.length; } }
      else { got = (await r.arrayBuffer()).byteLength; }
      clearTimeout(stop);
      const s = (performance.now() - a) / 1000;
      caps.speed = Math.round(got / 1024 / s) + ' KB/s (' + got + ' B in ' + s.toFixed(1) + ' s, status ' + r.status + ')';
    } catch (e) {
      const s = (performance.now() - a) / 1000;
      caps.speed = Math.round(got / 1024 / s) + ' KB/s (stopped: ' + e.name + ', ' + got + ' B in ' + s.toFixed(1) + ' s)';
    }
    say('download speed from ' + new URL(u).host + ': ' + caps.speed + (first !== null ? ', first byte ' + Math.round(first) + ' ms' : ''));
    send('load');
  })();

  // --- follow every film that is opened
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-film]');
    if (b) say('tap film "' + b.dataset.film + '"' + (b.dataset.start ? ' at ' + b.dataset.start : ''));
  }, true);
  const watch = v => {
    if (v.__dbg) return; v.__dbg = 1;
    const st = () => 'ready ' + v.readyState + ' net ' + v.networkState + ' t ' + v.currentTime.toFixed(1) + ' ' + v.videoWidth + 'x' + v.videoHeight
      + ' buf ' + (v.buffered.length ? v.buffered.end(v.buffered.length - 1).toFixed(1) : 0) + (v.error ? ' ERROR ' + v.error.code + ' ' + (v.error.message || '') : '');
    say('film player created, src ' + ((v.currentSrc || v.src || '(none yet)').split('/').slice(-3).join('/')));
    ['loadstart', 'loadedmetadata', 'loadeddata', 'canplay', 'playing', 'waiting', 'stalled', 'suspend', 'error', 'abort', 'emptied', 'pause', 'ended']
      .forEach(n => v.addEventListener(n, () => say(n + ' · ' + st())));
    let moved = false; v.addEventListener('timeupdate', () => { if (!moved && v.currentTime > 0) { moved = true; say('picture is moving · ' + st()); } });
    [6000, 15000, 30000].forEach(ms => setTimeout(() => { say('after ' + ms / 1000 + ' s: ' + (v.isConnected ? st() : 'player was replaced: ' + ((document.querySelector('#dialog-content') || {}).innerText || '').slice(0, 200))); send('film'); }, ms));
    v.addEventListener('error', () => setTimeout(() => send('error'), 300));
  };
  new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => {
    if (n.nodeType !== 1) return;
    if (n.tagName === 'VIDEO' && n.closest('dialog')) watch(n);
    else if (n.tagName === 'P' && n.closest('#dialog-content')) say('player message: ' + n.innerText.slice(0, 200));
  }))).observe(document.documentElement, { childList: true, subtree: true });
  // --- self-test: four ways of playing the shortest film, one after the other, on ONE muted video element
  const selftest = async () => {
    const base = (window.EZCAM_CONFIG && EZCAM_CONFIG.mediaBase) ? EZCAM_CONFIG.mediaBase() : ROOT;
    const F = base + 'films/behind-the-trajectories-v1/';
    const v = document.createElement('video');
    v.muted = true; v.playsInline = true; v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
    v.style.cssText = 'position:fixed;right:4px;top:4px;width:96px;height:54px;z-index:2147483646;background:#000;border:1px solid #2c5;pointer-events:none';
    document.body.append(v);
    const results = caps.selftest = {};
    const run = (name, setup, ms) => new Promise(res => {
      const ac = new AbortController(); let done = false, cleanup = null;
      const end = r => {
        if (done) return; done = true; clearTimeout(to); ac.abort();
        try { if (cleanup) cleanup(); } catch (e) {}
        try { v.pause(); v.removeAttribute('src'); v.load(); } catch (e) {}
        results[name] = r; say('TEST ' + name + ' -> ' + r); setTimeout(() => res(r), 400);
      };
      const to = setTimeout(() => end('no picture after ' + (ms || 9000) / 1000 + ' s (ready ' + v.readyState + ' net ' + v.networkState + ' ' + v.videoWidth + 'x' + v.videoHeight
        + (v.error ? ' error ' + v.error.code : '') + ')'), ms || 9000);
      v.addEventListener('timeupdate', () => { if (v.currentTime > 0.3) end('PLAYS ' + v.videoWidth + 'x' + v.videoHeight); }, { signal: ac.signal });
      v.addEventListener('error', () => end('ERROR ' + (v.error ? v.error.code + ' ' + (v.error.message || '') : '?')), { signal: ac.signal });
      try { cleanup = setup(end) || null; } catch (e) { end('setup failed: ' + e.message); return; }
      const p = v.play(); if (p && p.catch) p.catch(e => { if (done) return; if (e.name === 'NotAllowedError') { needTap = true; end('needs a tap (' + e.name + ')'); } else say('  play() refused: ' + e.name); });
    });
    const nat = u => () => { v.src = u; };
    await run('1 the film as one H.264 file', nat(F + 'film-h264.mp4'));
    await run('2 short H.264 loop', nat(ROOT + 'assets/web/films/ezcam-real-flight-v2/real-duel-ours-960.mp4'));
    await run('3 native HLS, AV1 list', nat(F + 'master.m3u8'));
    await run('4 hls.js over Media Source', end => {
      let h = null;
      const go = () => {
        const H = window.Hls;
        if (!H || !H.isSupported()) { end('hls.js is not supported here'); return; }
        h = new H();
        h.on(H.Events.MANIFEST_PARSED, (e, d) => { say('  hls.js ' + H.version + ' levels: ' + d.levels.map(l => l.videoCodec).join(', ')); v.play().catch(() => {}); });
        let n = 0; h.on(H.Events.ERROR, (e, d) => { if (d.fatal) end('hls.js fatal: ' + d.details); else if (n++ < 4) say('  hls.js: ' + d.details); });
        h.loadSource(F + 'master.m3u8'); h.attachMedia(v);
      };
      if (window.Hls) go();
      else { const s = document.createElement('script'); s.src = ROOT + 'vendor/hls.js-1.7.4/hls.min.js'; s.onload = go; s.onerror = () => end('hls.js did not load'); document.head.append(s); }
      return () => { if (h) h.destroy(); };
    }, 14000);
    v.remove();
    say('SELF-TEST DONE'); send('selftest');
    if (needTap && !tapped) document.body.append(btn);   // this browser only starts video from a tap: offer the button
  };
  // the test runs by itself when the page opens (muted video may start without a tap); the button is the fallback
  let needTap = false, tapped = false;
  const btn = document.createElement('button');
  btn.type = 'button'; btn.textContent = 'TAP HERE: run the playback test (about 30 s)';
  btn.style.cssText = 'position:fixed;left:6px;right:6px;top:64px;z-index:2147483647;padding:14px 10px;font:600 15px system-ui,sans-serif;color:#000;background:#3d6;border:0;border-radius:10px';
  btn.addEventListener('click', () => { btn.remove(); tapped = true; needTap = false; say('self-test started by a tap'); selftest(); });
  (document.body ? Promise.resolve() : new Promise(r => addEventListener('DOMContentLoaded', r))).then(() => setTimeout(() => { say('self-test started'); selftest(); }, 1500));
  say('diagnostics on · ' + location.host);
})();
