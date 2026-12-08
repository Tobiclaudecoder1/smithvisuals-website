/* Logo-Leiste: weiches Abbremsen beim Hover statt hartem Stopp */
(function () {
  var m = document.querySelector('.clients__marquee');
  if (!m || !window.requestAnimationFrame) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var tracks = m.querySelectorAll('.clients__track');
  if (!tracks.length) return;
  m.classList.add('is-js');
  var offset = 0, speed = 0, target = 1, last = 0, dist = 0, base = 0, visible = true, raf = null;
  function measure() {
    var cs = getComputedStyle(tracks[0]);
    var gap = parseFloat(cs.columnGap || cs.gap) || 0;
    dist = tracks[0].getBoundingClientRect().width + gap;
    var dur = parseFloat(getComputedStyle(m).getPropertyValue('--clients-dur')) || 42;
    base = dist / dur; // px pro Sekunde
  }
  function frame(t) {
    raf = null;
    var dt = last ? Math.min((t - last) / 1000, 0.05) : 0;
    last = t;
    // exponentielles Easing: ca. 0,5 s bis zum Stillstand
    speed += (target - speed) * (1 - Math.exp(-dt / 0.18));
    if (Math.abs(target - speed) < 0.001) speed = target;
    offset -= speed * base * dt;
    if (dist && -offset >= dist) offset += dist;
    var tf = 'translate3d(' + offset.toFixed(2) + 'px,0,0)';
    for (var i = 0; i < tracks.length; i++) tracks[i].style.transform = tf;
    if (visible) raf = requestAnimationFrame(frame);
  }
  function start() { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } }
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (fine) {
    m.addEventListener('mouseenter', function () { target = 0; });
    m.addEventListener('mouseleave', function () { target = 1; });
  }
  m.addEventListener('focusin', function () { target = 0; });
  m.addEventListener('focusout', function () { target = 1; });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (e) { visible = e[0].isIntersecting; if (visible) start(); }).observe(m);
  }
  window.addEventListener('resize', measure);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  window.addEventListener('load', measure);
  measure(); speed = 1; start();
})();
