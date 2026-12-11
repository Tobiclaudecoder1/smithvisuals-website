// Smith Visuals: wählt das passende Showreel (hochkant 9:16 auf Handys, sonst 16:9)
// und wechselt beim Drehen des Handys automatisch.
(function () {
  var video = document.getElementById('hero-video');
  if (!video || !window.matchMedia) return;
  var SRC = {
    portrait: { src: 'assets/portfolio/hero-showreel-vertical.mp4', poster: 'assets/portfolio/hero-showreel-vertical-poster.webp' },
    small: { src: 'assets/portfolio/hero-showreel-720.mp4', poster: 'assets/portfolio/hero-showreel-poster.webp' },
    wide: { src: 'assets/portfolio/hero-showreel.mp4', poster: 'assets/portfolio/hero-showreel-poster.webp' }
  };
  var mqPortrait = window.matchMedia('(max-width: 767px) and (orientation: portrait)');
  var mqSmall = window.matchMedia('(max-width: 767px)');
  var landscapeOnly = video.hasAttribute('data-landscape-only');
  function pick() { return (mqPortrait.matches && !landscapeOnly) ? 'portrait' : (mqSmall.matches ? 'small' : 'wide'); }
  var current = null;
  function apply() {
    var k = pick();
    if (k === current) return;
    current = k;
    video.poster = SRC[k].poster;
    var now = video.currentSrc || '';
    if (now.indexOf(SRC[k].src) !== -1) return;
    var wasMuted = video.muted;
    video.src = SRC[k].src;
    video.muted = wasMuted;
    video.load();
    var p = video.play();
    if (p && p.catch) p.catch(function () {});
  }
  apply();
  var onChange = function () { apply(); };
  [mqPortrait, mqSmall].forEach(function (mq) {
    if (mq.addEventListener) mq.addEventListener('change', onChange); else if (mq.addListener) mq.addListener(onChange);
  });
})();
// Split-Hero: nur den Footage-Teil loopen (Logo-Wand am Ende passt nicht ins Fenster)
(function () {
  var v = document.getElementById('hero-video');
  if (!v) return;
  var end = parseFloat(v.getAttribute('data-loop-end'));
  if (!end) return;
  function check() { if (v.currentTime >= end) { v.currentTime = 0; } }
  if (v.requestVideoFrameCallback) {
    var tick = function () { check(); v.requestVideoFrameCallback(tick); };
    v.requestVideoFrameCallback(tick);
  } else {
    v.addEventListener('timeupdate', check);
  }
})();
