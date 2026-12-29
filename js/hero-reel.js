// Smith Visuals: Showreel im Overlay (lädt erst beim Öffnen)
(function () {
  var modal = document.getElementById('reel-modal');
  var opens = document.querySelectorAll('[data-reel-open]');
  if (!modal || !opens.length || typeof modal.showModal !== 'function') return;
  var v = modal.querySelector('video');
  var bg = document.getElementById('hero-video');
  Array.prototype.forEach.call(opens, function (open) { open.addEventListener('click', function () {
    if (!v.src) v.src = window.matchMedia('(max-width: 767px)').matches ? v.dataset.srcSmall : v.dataset.srcWide;
    modal.showModal();
    if (bg) bg.pause();
    var p = v.play(); if (p && p.catch) p.catch(function () {});
  }); });
  function close() { v.pause(); if (modal.open) modal.close(); }
  modal.querySelector('[data-reel-close]').addEventListener('click', close);
  modal.addEventListener('click', function (e) { if (e.target === modal) close(); });
  modal.addEventListener('close', function () { v.pause(); if (bg) bg.play().catch(function () {}); });
})();
