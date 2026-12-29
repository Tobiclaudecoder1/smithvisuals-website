// Hero viewer: lazy muted loop + views counter that runs up like a timecode
(function () {
  var v = document.querySelector('.hero__viewer-video');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (v && !reduce) {
    var start = function () { if (!v.src) v.src = v.dataset.src; var p = v.play(); if (p && p.catch) p.catch(function () {}); };
    if (document.readyState === 'complete') setTimeout(start, 300); else window.addEventListener('load', function () { setTimeout(start, 300); });
  }
  var n = document.querySelector('[data-views]');
  if (!n || reduce) return;
  var target = +n.dataset.views, t0 = null, dur = 2200;
  var fmt = function (x) { return Math.round(x).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'); };
  n.textContent = '0';
  function step(ts) { if (!t0) t0 = ts; var k = Math.min(1, (ts - t0) / dur); n.textContent = fmt(target * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); }
  setTimeout(function () { requestAnimationFrame(step); }, 600);
})();
