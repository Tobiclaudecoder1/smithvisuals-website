/* Weitere Arbeiten: Loops erst im Viewport laden, Klick öffnet das ganze Video mit Ton */
(function () {
  var sec = document.querySelector('.rw'); if (!sec) return;
  var loops = sec.querySelectorAll('.rw__loop');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var v = e.target;
        if (e.isIntersecting) {
          if (!v.src && v.dataset.src) v.src = v.dataset.src;
          if (!reduce) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
        } else if (!v.paused) v.pause();
      });
    }, { rootMargin: '200px 0px' });
    loops.forEach(function (v) { io.observe(v); });
  }
  // Handy: nur 7 zeigen (6 Reels + Querformat), Rest per Button
  var more = sec.querySelector('.rw__more');
  var items = sec.querySelectorAll('.rw__item');
  if (more && items.length > 7) { sec.classList.add('is-collapsed'); more.hidden = false;
    var mq = window.matchMedia('(max-width: 43.99rem)');
    var sync = function () { more.style.display = mq.matches && sec.classList.contains('is-collapsed') ? '' : 'none'; };
    sync(); if (mq.addEventListener) mq.addEventListener('change', sync);
    more.addEventListener('click', function () { sec.classList.remove('is-collapsed'); sync(); });
  }
  var modal = document.getElementById('rw-modal'); if (!modal) return;
  var mv = modal.querySelector('video');
  sec.querySelectorAll('.rw__card').forEach(function (c) {
    c.addEventListener('click', function () {
      mv.src = c.dataset.rwSrc; mv.setAttribute('aria-label', c.dataset.rwTitle || 'Video');
      if (modal.showModal) modal.showModal(); else modal.setAttribute('open', '');
      var p = mv.play(); if (p && p.catch) p.catch(function () {});
    });
  });
  function close() { mv.pause(); mv.removeAttribute('src'); mv.load(); if (modal.open) modal.close(); }
  modal.querySelector('[data-rw-close]').addEventListener('click', close);
  modal.addEventListener('click', function (e) { if (e.target === modal) close(); });
  modal.addEventListener('close', function () { mv.pause(); });
})();
