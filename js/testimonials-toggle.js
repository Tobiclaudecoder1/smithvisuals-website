// Smith Visuals — Testimonials: "Mehr lesen" einblenden, wenn das
// Zitat ueber die CSS-line-clamp-Grenze hinausgeht.

(function () {
  var cards = document.querySelectorAll('.testimonials__card');
  if (!cards.length) return;

  function setUp(card) {
    var text = card.querySelector('.testimonials__text');
    var toggle = card.querySelector('.testimonials__toggle');
    if (!text || !toggle) return;

    function checkClamp() {
      if (card.classList.contains('is-expanded')) return;
      toggle.hidden = !(text.scrollHeight > text.clientHeight + 1);
    }

    checkClamp();
    window.addEventListener('resize', checkClamp);

    toggle.addEventListener('click', function () {
      var expanded = card.classList.toggle('is-expanded');
      toggle.setAttribute('aria-expanded', expanded ? 'true' : 'false');
      toggle.textContent = expanded ? 'Weniger anzeigen' : 'Mehr lesen';
    });
  }

  cards.forEach(setUp);
})();
