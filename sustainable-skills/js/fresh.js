/* Keeps the page and its saved scripts in step after an update.

   The page always comes fresh from the network when there is a connection, but the offline copy (sw.js) can hand
   back last version's scripts on the first visit after an update. js/app.js says which version it is (S.build), and
   the page says which version it expects (<meta name="sles-build">). If they differ and the device is online, the
   saved copies of this page's scripts are fetched again and the page reloads once, so every file is from the same
   version. Offline, or if anything fails, nothing changes.

   When you publish a change to any file in data/ or js/, change S.build in js/app.js and the sles-build line in
   index.html to the same new value (today's date). _build/build-pages.mjs warns if they differ. */
(function () {
  'use strict';
  var meta = document.querySelector('meta[name="sles-build"]'), want = meta && meta.content, S = window.SLES || {};
  if (!want || S.build === want || !window.caches || !window.fetch || navigator.onLine === false) return;
  // Once per version and tab, so it can never loop.
  try { if (sessionStorage.getItem('sles-refreshed') === want) return; sessionStorage.setItem('sles-refreshed', want); } catch (e) { return; }
  var paths = Array.prototype.slice.call(document.scripts).map(function (s) { return s.src; })
    .filter(function (u) { return u && u.indexOf(location.origin + '/') === 0; })
    .map(function (u) { return u.slice(location.origin.length).split('?')[0]; });
  // First check the connection: the offline copy does not answer HEAD requests, so this one goes to the network.
  fetch(location.pathname, { method: 'HEAD', cache: 'no-store' }).then(function (r) {
    if (!r.ok) throw new Error('no connection');
    return caches.keys();
  }).then(function (keys) {
    return Promise.all(keys.map(function (k) { return caches.open(k).then(function (c) { return Promise.all(paths.map(function (p) { return c.delete(p, { ignoreSearch: true }); })); }); }));
  }).then(function () {
    // Fetch each script again, past the browser's own short-term cache; the offline copy saves the new versions.
    return Promise.all(paths.map(function (p) { return fetch(p, { cache: 'reload' }).then(function (r) { if (!r.ok) throw new Error(p); }); }));
  }).then(function () { location.reload(); }).catch(function () { /* offline or blocked: carry on with what this visit has */ });
})();
