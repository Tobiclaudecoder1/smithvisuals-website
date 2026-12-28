// Smith Visuals: Punkte-Anzeige für die Wisch-Reihen auf dem Handy
(function () {
  if (!window.matchMedia('(max-width: 767px)').matches) return;
  [['.portfolio__featured-grid', '.portfolio__featured-card'], ['.services__bento-grid', '.services__bento-card'], ['.pakete__grid', '.paket-card']].forEach(function (pair) {
    var row = document.querySelector(pair[0]);
    if (!row) return;
    var cards = row.querySelectorAll(pair[1]);
    if (cards.length < 2) return;
    var hint = document.createElement('p'); hint.className = 'swipe-hint'; hint.textContent = 'Seitlich wischen →';
    row.parentNode.insertBefore(hint, row);
    var dots = document.createElement('div'); dots.className = 'swipe-dots'; dots.setAttribute('aria-hidden', 'true');
    cards.forEach(function () { dots.appendChild(document.createElement('i')); });
    row.parentNode.insertBefore(dots, row.nextSibling);
    function update() {
      var w = cards[0].getBoundingClientRect().width + 12;
      var i = Math.round(row.scrollLeft / w);
      [].forEach.call(dots.children, function (d, k) { d.classList.toggle('on', k === Math.min(i, cards.length - 1)); });
    }
    row.addEventListener('scroll', function () { requestAnimationFrame(update); }, { passive: true });
    update();
  });
  // Nach Auswahl im Hero ("Was brauchen Sie?") die Projektreihe an den Anfang setzen
  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('.hero-choice')) {
      var row = document.querySelector('.portfolio__featured-grid');
      if (row) setTimeout(function () { row.scrollLeft = 0; }, 50);
    }
  });
})();
// Über mich: langer Text auf dem Handy eingeklappt mit "Weiterlesen"
(function () {
  if (!window.matchMedia('(max-width: 767px)').matches) return;
  var prose = document.querySelector('.behind-scenes__prose--mobile');
  if (!prose) return;
  prose.classList.add('is-clamped');
  var btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'read-more'; btn.textContent = 'Weiterlesen'; btn.setAttribute('aria-expanded', 'false');
  btn.addEventListener('click', function () {
    var open = prose.classList.toggle('is-clamped') === false;
    btn.textContent = open ? 'Weniger anzeigen' : 'Weiterlesen'; btn.setAttribute('aria-expanded', String(open));
  });
  prose.appendChild(btn);
})();
