// Package cards: show 3 bullets, rest on tap
(function () {
  document.querySelectorAll('.paket-card').forEach(function (c) {
    var b = c.querySelector('.paket-card__toggle'); if (!b) return;
    var label = b.textContent; c.classList.add('is-closed');
    b.addEventListener('click', function () {
      var open = c.classList.toggle('is-closed') === false;
      b.setAttribute('aria-expanded', open); b.textContent = open ? 'Weniger anzeigen' : label;
    });
  });
})();
