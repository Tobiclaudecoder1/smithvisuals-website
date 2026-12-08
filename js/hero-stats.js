// Smith Visuals: Kennzahlen-Karten. Zählt die Zahlen hoch, sobald sie
// sichtbar werden, und kippt die Karten haptisch zur Maus (Balken wachsen).
(function () {
  var wrap = document.querySelector('.hero-stats');
  if (!wrap) return;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  wrap.querySelectorAll('.hs-chart').forEach(function (c) {
    
  });

  function countUp(el) {
    var end = parseInt(el.dataset.count, 10);
    if (reduce) { el.textContent = end; return; }
    var start = null, dur = 1400;
    function step(t) {
      if (!start) start = t;
      var p = Math.min(1, (t - start) / dur);
      var e = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(end * e);
      if (p < 1) requestAnimationFrame(step);
    }
    el.textContent = '0';
    requestAnimationFrame(step);
  }

  function reveal() {
    if (wrap.classList.contains('is-in')) return;
    wrap.classList.add('is-in');
    wrap.querySelectorAll('.hs-count').forEach(countUp);
  }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { reveal(); io.disconnect(); } });
    }, { threshold: 0.35 });
    io.observe(wrap);
  } else { reveal(); }

  if (reduce) return;
  var fine = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  wrap.querySelectorAll('.hs-card').forEach(function (card) {
    if (fine) {
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        card.style.setProperty('--ry', ((x - 0.5) * 14).toFixed(2) + 'deg');
        card.style.setProperty('--rx', ((0.5 - y) * 12).toFixed(2) + 'deg');
        card.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
        card.style.setProperty('--my', (y * 100).toFixed(1) + '%');
      });
      card.addEventListener('pointerenter', function () { card.classList.add('is-hover'); });
      card.addEventListener('pointerleave', function () {
        card.classList.remove('is-hover');
        card.style.setProperty('--rx', '0deg');
        card.style.setProperty('--ry', '0deg');
      });
    } else {
      // Touch: kurzer "Puls" beim Antippen
      card.addEventListener('touchstart', function () {
        card.classList.add('is-hover');
        setTimeout(function () { card.classList.remove('is-hover'); }, 700);
      }, { passive: true });
    }
  });
})();
