// Smith Visuals — Testimonials Showcase Controller
// Wechselt das angezeigte Zitat beim Klick auf ein Logo im 2x3-Grid.

(function () {
  var quoteEl = document.getElementById('showcase-quote');
  var authorEl = document.getElementById('showcase-author');
  var branchEl = document.getElementById('showcase-branch');
  var quoteBox = document.querySelector('.testimonials__quote-box');
  var buttons = document.querySelectorAll('button.testimonials__logo-btn');

  if (!quoteEl || !authorEl || !branchEl || !buttons.length) return;

  var testimonialsData = [
    {
      quote: 'Mega, wie professionell, sympathisch gut und so unkompliziert mit dir zu arbeiten ist.',
      author: 'CARLUTION',
      branch: 'Marketing für Autohäuser · Partner der RTL AdAlliance'
    },
    {
      quote: 'Smith Visuals hat für uns am Flugplatz Bonn-Hangelar ein komplettes visuelles Konzept umgesetzt, ein großes Projekt mit drei vollen Drehtagen, das den Imagefilm, das Hero-Video sowie sämtliche Fotos umfasste, die heute unsere gesamte Website prägen. Besonders beeindruckend waren die Air-to-Air-Aufnahmen, bei denen aus einem Flugzeug heraus ein anderes im Flug gefilmt und fotografiert wurde, technisch und logistisch eine echte Herausforderung, die perfekt gemeistert wurde.',
      author: 'ADVANCED AVIATION TRAINING',
      branch: 'Flugschule · Bonn-Hangelar'
    },
    {
      quote: 'Gleiche Denkweise, gleiche Ideen: Zusammen macht\'s einfach mehr Spaß!',
      author: 'AUTOHAUS BRUCKER',
      branch: 'Mitarbeiter · Toyota-Händler, Pfullendorf'
    },
    {
      quote: 'Acht Imagefilme an nur einem Drehtag: Das hat unsere Erwartungen weit übertroffen. Tobiasz hat Schüler wie Lehrkräfte mit einer unglaublichen Ruhe und Professionalität durch den Dreh geführt.',
      author: 'BERUFSKOLLEG BLEIBERGQUELLE',
      branch: 'Berufskolleg & Fachschule · Velbert'
    },
    {
      quote: 'Die Ästhetik und die Details bei unseren Uhren und Schmuckstücken wurden perfekt eingefangen. Ob für Social Media oder Print: Das Bild- und Videomaterial hebt unsere Marke auf ein ganz neues Level.',
      author: 'VELTEN & TÖNNIES',
      branch: 'Juweliere & Uhrmacher · Bonn'
    }
  ];

  var currentIndex = 0;
  var autoRotateTimer = null;

  function setActive(idx) {
    if (idx === currentIndex) return;
    currentIndex = idx;

    buttons.forEach(function (btn, i) {
      var isActive = (i === idx);
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
    });

    if (quoteBox) quoteBox.classList.add('is-animating');

    setTimeout(function () {
      var item = testimonialsData[idx];
      quoteEl.textContent = item.quote;
      authorEl.textContent = item.author;
      branchEl.textContent = item.branch;
      if (quoteBox) quoteBox.classList.remove('is-animating');
    }, 200);
  }

  buttons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var idx = parseInt(btn.getAttribute('data-index'), 10);
      setActive(idx);
      stopAutoRotate();
    });
  });

  function startAutoRotate() {
    autoRotateTimer = setInterval(function () {
      var nextIdx = (currentIndex + 1) % testimonialsData.length;
      setActive(nextIdx);
    }, 8000);
  }

  function stopAutoRotate() {
    if (autoRotateTimer) clearInterval(autoRotateTimer);
  }

  startAutoRotate();
})();
