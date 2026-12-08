// Smith Visuals — Hero-Hintergrundtext: zwei unabhaengige, statische
// Ecken (oben rechts / unten links) tippen jeweils ihre eigene Phrasen-
// Liste ein -- abgestimmt auf Unternehmen, Events & Bildung.

(function () {
  var targetA = document.getElementById('hero-bg-type-a'); // oben rechts: Unternehmen & Serie
  var targetB = document.getElementById('hero-bg-type-b'); // unten links: Events & Bildung
  if (!targetA || !targetB) return;

  var phrasesA = [
    'Ein Drehtag. Content für Monate.',
    '40 Kurzvideos aus 8 Stunden Dreh.',
    '28 Kurzvideos aus 4 Stunden Dreh.',
    'Dreh mit Live-Regiemonitor.',
    'Social-Media-Content in Serie.'
  ];

  var phrasesB = [
    'Aftermovies für Events & Messen.',
    'Imagefilme für Unternehmen & Bildung.',
    'Teaser schon am nächsten Tag.',
    'Klar geplant, entspannt gedreht.'
  ];

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (reduceMotion) {
    targetA.textContent = phrasesA[0];
    targetB.textContent = phrasesB[0];
    return;
  }

  function runLoop(target, phrases) {
    var TYPE_SPEED = 55;
    var DELETE_SPEED = 30;
    var HOLD_MS = 1800;
    var NEXT_DELAY = 300;

    var phraseIndex = 0;
    var charIndex = 0;

    function type() {
      var phrase = phrases[phraseIndex];
      if (charIndex < phrase.length) {
        charIndex++;
        target.textContent = phrase.slice(0, charIndex);
        setTimeout(type, TYPE_SPEED);
      } else {
        setTimeout(erase, HOLD_MS);
      }
    }

    function erase() {
      var phrase = phrases[phraseIndex];
      if (charIndex > 0) {
        charIndex--;
        target.textContent = phrase.slice(0, charIndex);
        setTimeout(erase, DELETE_SPEED);
      } else {
        phraseIndex = (phraseIndex + 1) % phrases.length;
        setTimeout(type, NEXT_DELAY);
      }
    }

    type();
  }

  runLoop(targetA, phrasesA);
  setTimeout(function () { runLoop(targetB, phrasesB); }, 900);
})();
