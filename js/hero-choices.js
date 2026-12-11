/* Hero-Auswahl: zu passenden Beispielen scrollen, Projekte fokussieren, danach dezenter Projekt-Nudge */
(function () {
  var COPY = {
    event: { label: 'Event & Aftermovie', title: 'Sie planen ein Event?', text: 'Ich halte Ihr Event so fest, dass es noch Wochen später wirkt: Aftermovie, Interviews und Clips für Social Media.', btn: 'Event-Projekt starten' },
    batch: { label: 'Batch-Produktion', title: 'Content für Monate, an einem Drehtag?', text: 'Wir planen Ihre Videos vorab und drehen sie in Serie. Sie bekommen fertigen Content für Ihre Kanäle.', btn: 'Batch-Projekt starten' },
    imagefilm: { label: 'Imagefilm', title: 'Ihr Imagefilm, klar geplant.', text: 'Vom Konzept bis zum fertigen Film: für Ihre Website, Recruiting und Präsentationen.', btn: 'Imagefilm-Projekt starten' },
    podcast: { label: 'Podcast & Interviews', title: 'Podcast oder Interviews geplant?', text: 'Aufzeichnung mit mehreren Kameras und sauberem Ton, plus kurze Clips für Social Media.', btn: 'Podcast-Projekt starten' }
  };
  var grid = document.querySelector('.portfolio__featured-grid');
  var bar = document.querySelector('.pf-focus');
  var nudge = null, timer = null, shown = false;
  try { shown = sessionStorage.getItem('sv_nudge') === '1'; } catch (e) {}

  function focusGrid(cat) {
    if (!grid || !bar) return;
    var cards = grid.querySelectorAll('.portfolio__featured-card'), n = 0;
    cards.forEach(function (c) {
      var m = (' ' + (c.getAttribute('data-cat') || '') + ' ').indexOf(' ' + cat + ' ') !== -1;
      c.classList.toggle('is-match', m); if (m) n++;
      c.classList.add('is-visible');
    });
    grid.classList.add('is-focused');
    bar.querySelector('.pf-focus__label').innerHTML = '<b>' + COPY[cat].label + ':</b> ' + n + (n === 1 ? ' passendes Projekt' : ' passende Projekte');
    bar.hidden = false;
  }
  function clearGrid() {
    if (!grid || !bar) return;
    grid.classList.remove('is-focused');
    grid.querySelectorAll('.is-match').forEach(function (c) { c.classList.remove('is-match'); });
    bar.hidden = true;
  }
  if (bar) bar.querySelector('.pf-focus__all').addEventListener('click', clearGrid);

  function buildNudge(cat) {
    var c = COPY[cat];
    if (!nudge) {
      nudge = document.createElement('aside');
      nudge.className = 'pnudge';
      nudge.setAttribute('role', 'dialog');
      nudge.setAttribute('aria-live', 'polite');
      nudge.setAttribute('aria-label', 'Projekt starten');
      document.body.appendChild(nudge);
    }
    nudge.innerHTML = '<button type="button" class="pnudge__x" aria-label="Schließen">&times;</button>' +
      '<p class="pnudge__eyebrow">' + c.label + '</p><p class="pnudge__title">' + c.title + '</p><p class="pnudge__text">' + c.text + '</p>' +
      '<div class="pnudge__actions"><a class="pnudge__btn" href="#kontakt">' + c.btn + '</a><button type="button" class="pnudge__later">Erst weiter ansehen</button></div>';
    var close = function () { nudge.classList.remove('is-in'); };
    nudge.querySelector('.pnudge__x').addEventListener('click', close);
    nudge.querySelector('.pnudge__later').addEventListener('click', close);
    nudge.querySelector('.pnudge__btn').addEventListener('click', close);
    requestAnimationFrame(function () { requestAnimationFrame(function () { nudge.classList.add('is-in'); }); });
    shown = true;
    try { sessionStorage.setItem('sv_nudge', '1'); } catch (e) {}
  }
  function scheduleNudge(cat, target) {
    if (shown) return;
    clearTimeout(timer);
    var start = Date.now();
    // erst nach ca. 7 s Anschauen oder wenn der Bereich zur Hälfte durchgescrollt ist
    timer = setTimeout(function () { buildNudge(cat); }, 7000);
    var onScroll = function () {
      if (shown) { window.removeEventListener('scroll', onScroll); return; }
      var r = target.getBoundingClientRect();
      if (Date.now() - start > 2500 && r.top < -r.height * 0.45) { clearTimeout(timer); window.removeEventListener('scroll', onScroll); buildNudge(cat); }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  document.querySelectorAll('.hero-choice[data-focus]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var cat = a.getAttribute('data-focus');
      var target = document.querySelector(a.getAttribute('href'));
      if (!target || !COPY[cat]) return;
      e.preventDefault();
      if (target.id === 'portfolio') focusGrid(cat); else clearGrid();
      var scrollEl = (target.id === 'portfolio' && bar) ? bar : target;
      scrollEl.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
      if (history.replaceState) history.replaceState(null, '', '#' + target.id);
      scheduleNudge(cat, target);
    });
  });
})();
