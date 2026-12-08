// Smith Visuals: Filme auf Projektseiten starten erst per Klick, mit Ton und Steuerung.
// Es läuft immer nur ein Film gleichzeitig.
(function () {
  var players = document.querySelectorAll('.ps-player[data-video]');
  var active = [];
  players.forEach(function (box) {
    var btn = box.querySelector('.ps-player__btn');
    if (!btn) return;
    btn.addEventListener('click', function () {
      active.forEach(function (v) { v.pause(); });
      var v = document.createElement('video');
      v.src = box.getAttribute('data-video');
      v.controls = true;
      v.playsInline = true;
      v.preload = 'auto';
      var poster = btn.querySelector('img');
      if (poster) v.poster = poster.getAttribute('src');
      v.setAttribute('aria-label', btn.getAttribute('aria-label') || 'Film');
      btn.replaceWith(v);
      active.push(v);
      v.addEventListener('play', function () { active.forEach(function (o) { if (o !== v) o.pause(); }); });
      var p = v.play();
      if (p && p.catch) p.catch(function () {});
      v.focus();
    });
  });
})();
