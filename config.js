/* EZCAM project page: the only host-dependent code.
   Every address serves the pages AND the films itself, so a visitor's page never depends on a second site:
     https://openfly.art/             GitHub Pages (repo lgz-0713/ezcam-site, custom domain)
     https://lgz-0713.github.io/ezcam-site/   GitHub Pages (deployed by the project repo's workflow)
     https://cn.openfly.art:8443/     the project's own server
   Films and background videos are therefore taken from the address the visitor opened.
   Test switch only: add ?media=server to play them from the project's own server instead (kept for this browser
   tab; ?media=github goes back). */
window.EZCAM_CONFIG = (() => {
  const SERVER = 'https://cn.openfly.art:8443/';
  const SELF = new URL('./', document.currentScript.src).href;
  const onServer = location.hostname.toLowerCase() === 'cn.openfly.art';
  let useServer = false;
  try {
    const KEY = 'ezcam-media-test';
    const q = (new URLSearchParams(location.search).get('media') || '').toLowerCase();
    if (q === 'server' || q === 'fast') sessionStorage.setItem(KEY, 'server');
    if (q === 'github' || q === 'same') sessionStorage.removeItem(KEY);
    useServer = !onServer && sessionStorage.getItem(KEY) === 'server';
    localStorage.removeItem('ezcam-media-source');   // left by an earlier version of this file
  } catch (e) {}
  const mediaBase = () => (useServer ? SERVER : SELF);
  // ?debug=1: playback diagnostics (an on-page log that is also sent to the project's server); off otherwise
  if (/[?&]debug=1(?:&|$)/.test(location.search)) {
    const s = document.createElement('script');
    s.src = SELF + 'diag.js?t=' + Date.now();
    document.head.append(s);
  }
  return {
    mediaBase,
    get MEDIA_BASE() { return mediaBase(); },          // name used by an earlier site.js (a browser may still hold it)
    // site-relative path of a background video or of the player library -> where to load it from
    assetUrl: rel => (useServer && !/^(?:[a-z][a-z0-9+.-]*:)?\/\//i.test(rel) ? SERVER + rel.replace(/^\.?\//, '') : rel),
    source: () => (useServer ? 'server' : 'same address'),
    decided: () => true,
    whenReady: cb => cb(),
    ready: Promise.resolve('same address'),
  };
})();
