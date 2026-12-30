// Fotografie lightbox: tap to open, arrows/swipe to move, Esc or tap outside to close
(function () {
  var lb = document.querySelector('.fotos-lb'); if (!lb || !lb.showModal) return;
  var btns = Array.prototype.slice.call(document.querySelectorAll('.fotos__btn'));
  var img = lb.querySelector('img'), cap = lb.querySelector('figcaption'), i = 0;
  function show(k) { i = (k + btns.length) % btns.length; var b = btns[i]; img.src = b.dataset.full; img.alt = b.querySelector('img').alt; cap.textContent = b.dataset.cap; }
  btns.forEach(function (b, k) { b.addEventListener('click', function () { show(k); lb.showModal(); }); });
  lb.querySelector('.fotos-lb__close').addEventListener('click', function () { lb.close(); });
  lb.querySelector('.fotos-lb__nav--prev').addEventListener('click', function () { show(i - 1); });
  lb.querySelector('.fotos-lb__nav--next').addEventListener('click', function () { show(i + 1); });
  lb.addEventListener('click', function (e) { if (e.target === lb || e.target.classList.contains('fotos-lb__fig')) lb.close(); });
  lb.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') show(i + 1); if (e.key === 'ArrowLeft') show(i - 1); });
  var x0 = null;
  lb.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', function (e) { if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 45) show(dx < 0 ? i + 1 : i - 1); x0 = null; });
})();
