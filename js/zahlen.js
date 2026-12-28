// Smith Visuals: Zahlen zählen hoch, 40 Balken füllen sich (einmal, beim Reinscrollen)
(function () {
  var sec = document.getElementById('zahlen');
  if (!sec) return;
  var bars = sec.querySelector('.zahlen__bars');
  if (bars) for (var i = 0; i < 40; i++) bars.appendChild(document.createElement('b'));
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function fmt(n, de) { return de ? n.toLocaleString('de-DE') : String(n); }
  function run() {
    sec.classList.add('is-in');
    sec.querySelectorAll('[data-count]').forEach(function (el) {
      var end = +el.getAttribute('data-count'), de = el.getAttribute('data-format') === 'de';
      if (reduce) { el.textContent = fmt(end, de); return; }
      var t0 = null, D = 1600;
      function step(t) { if (!t0) t0 = t; var u = Math.min(1, (t - t0) / D); var e = 1 - Math.pow(1 - u, 4); el.textContent = fmt(Math.round(end * e), de); if (u < 1) requestAnimationFrame(step); }
      el.textContent = fmt(0, de); requestAnimationFrame(step);
    });
    if (bars) [].forEach.call(bars.children, function (b, i) { setTimeout(function () { b.classList.add('on'); }, reduce ? 0 : 200 + i * 38); });
  }
  if (!('IntersectionObserver' in window)) return run();
  var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { run(); io.disconnect(); } }); }, { threshold: .35 });
  io.observe(sec);
})();
