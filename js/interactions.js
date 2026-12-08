// Smith Visuals: haptische Interaktionen
// 1) .tilt-card kippt in 3D zur Maus (Pakete, Mein Ablauf)
// 2) FAQ klappt weich auf und zu statt zu springen
(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // ---------- 3D-Karten ----------
  if (!reduce && fine) {
    document.querySelectorAll('.tilt-card').forEach(function (card) {
      var raf = 0;
      card.addEventListener('pointerenter', function () { card.classList.add('is-tilting'); });
      card.addEventListener('pointermove', function (e) {
        if (raf) return;
        raf = requestAnimationFrame(function () {
          raf = 0;
          var r = card.getBoundingClientRect();
          var x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
          card.style.setProperty('--ry', ((x - 0.5) * 12).toFixed(2) + 'deg');
          card.style.setProperty('--rx', ((0.5 - y) * 10).toFixed(2) + 'deg');
          card.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
          card.style.setProperty('--my', (y * 100).toFixed(1) + '%');
        });
      });
      card.addEventListener('pointerleave', function () {
        card.classList.remove('is-tilting');
        card.style.setProperty('--rx', '0deg');
        card.style.setProperty('--ry', '0deg');
      });
    });
  }

  // ---------- FAQ: weiches Auf- und Zuklappen, mit Maus per Hover ----------
  var DUR = reduce ? 0 : 380;
  var EASE = 'cubic-bezier(0.2, 0.8, 0.2, 1)';
  var items = Array.prototype.slice.call(document.querySelectorAll('.faq__item'));

  function setOpen(item, open, animated) {
    var summary = item.querySelector('summary');
    if (item._anim) { item._anim.cancel(); item._anim = null; }
    item.classList.remove('is-closing', 'is-opening-start');
    item.style.height = ''; item.style.overflow = '';
    if (!animated || DUR === 0 || !item.animate) { item.open = open; return; }
    item.style.overflow = 'hidden';
    var start = item.offsetHeight;
    if (open) {
      item.classList.add('is-opening-start');
      item.style.height = start + 'px';
      item.open = true;
      var end = summary.offsetHeight + item.querySelector('.faq__answer').offsetHeight +
        (item.offsetHeight - item.clientHeight);
      requestAnimationFrame(function () { item.classList.remove('is-opening-start'); });
      item._anim = item.animate({ height: [start + 'px', end + 'px'] }, { duration: DUR, easing: EASE });
    } else {
      item.classList.add('is-closing');
      var endClosed = summary.offsetHeight + (item.offsetHeight - item.clientHeight);
      item._anim = item.animate({ height: [start + 'px', endClosed + 'px'] }, { duration: DUR * 0.85, easing: EASE });
    }
    item._anim.onfinish = function () {
      item.open = open;
      item.classList.remove('is-closing', 'is-opening-start');
      item.style.height = ''; item.style.overflow = '';
      item._anim = null;
    };
  }

  items.forEach(function (item) {
    var summary = item.querySelector('summary');
    if (!summary) return;
    summary.addEventListener('click', function (e) {
      e.preventDefault();
      var opening = !item.open || item.classList.contains('is-closing');
      setOpen(item, opening, true);
    });
  });

  // Maus: Frage öffnet sich beim Darüberfahren. Die vorher offene schließt sich
  // sofort, die Scrollposition wird ausgeglichen, damit nichts unter dem Cursor springt.
  if (fine && items.length) {
    var hoverTimer = null;
    items.forEach(function (item) {
      item.addEventListener('mouseenter', function () {
        clearTimeout(hoverTimer);
        if (item.open && !item.classList.contains('is-closing')) return;
        hoverTimer = setTimeout(function () {
          var before = item.getBoundingClientRect().top;
          items.forEach(function (other) {
            if (other !== item && other.open) setOpen(other, false, false);
          });
          var shift = item.getBoundingClientRect().top - before;
          if (Math.abs(shift) > 0.5) window.scrollBy({ top: shift, left: 0, behavior: 'instant' });
          setOpen(item, true, true);
        }, 140);
      });
      item.addEventListener('mouseleave', function () { clearTimeout(hoverTimer); });
    });
  }
})();
