/* Kundenstimmen-Revolver: hoch/runter wischen, Pfeile, Auto-Weiterdrehen */
(function () {
  var ul = document.querySelector('.stimmen__wheel'); if (!ul) return;
  var cards = [].slice.call(ul.querySelectorAll('.stimmen__card')); var n = cards.length; if (n < 2) return;
  var sec = ul.closest('.stimmen'), count = sec.querySelector('.stimmen__count b');
  var cur = 0, timer = null, reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function render() {
    cards.forEach(function (c, i) {
      var k = (i - cur + n) % n; if (k === n - 1) k = -1;
      c.setAttribute('data-k', k > 3 ? 3 : k);
      c.setAttribute('aria-hidden', k === 0 ? 'false' : 'true');
    });
    if (count) count.textContent = cur + 1;
  }
  function size() {
    var h = 0; cards.forEach(function (c) { c.style.minHeight = ''; h = Math.max(h, c.offsetHeight); });
    cards.forEach(function (c) { c.style.minHeight = h + 'px'; });
    ul.style.height = (h + 64) + 'px';
  }
  function go(d) { cur = (cur + d + n) % n; render(); if (navigator.vibrate) try { navigator.vibrate(8); } catch (e) {} }
  function start() { if (reduce) return; stop(); timer = setInterval(function () { go(1); }, 6000); }
  function stop() { if (timer) clearInterval(timer); timer = null; }
  sec.querySelectorAll('.stimmen__btn').forEach(function (b) { b.addEventListener('click', function () { go(+b.dataset.dir); start(); }); });
  ul.addEventListener('click', function (e) { var c = e.target.closest('.stimmen__card'); if (c && c.getAttribute('data-k') === '1') { go(1); start(); } });
  var y0 = null, x0 = null;
  ul.addEventListener('touchstart', function (e) { y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; stop(); }, { passive: true });
  ul.addEventListener('touchend', function (e) {
    if (y0 === null) return; var t = e.changedTouches[0], dy = t.clientY - y0, dx = t.clientX - x0; y0 = null;
    if (Math.abs(dy) > 35 && Math.abs(dy) > Math.abs(dx)) go(dy < 0 ? 1 : -1);
    start();
  }, { passive: true });
  ul.addEventListener('mouseenter', stop); ul.addEventListener('mouseleave', start);
  sec.addEventListener('focusin', stop); sec.addEventListener('focusout', start);
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { es[0].isIntersecting ? start() : stop(); }, { threshold: .3 }).observe(ul);
  render(); size(); window.addEventListener('resize', size);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(size);
})();
