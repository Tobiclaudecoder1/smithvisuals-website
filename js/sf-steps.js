// Smith Visuals: Ablauf "Ein Drehtag" als interaktive Szene.
// Drei Schritte schalten die Bühne rechts um (Skript, Drehtag, fertige Videos).
// Läuft automatisch, sobald der Bereich sichtbar ist; Klick oder Hover auf einen
// Schritt springt direkt dorthin. Bei reduzierter Bewegung kein Autoplay.
(function () {
  var root = document.querySelector('.short-form__split');
  var stage = document.querySelector('.sf-stage');
  if (!root || !stage) return;
  var tabs = Array.prototype.slice.call(root.querySelectorAll('.short-form__step-btn'));
  var scenes = Array.prototype.slice.call(stage.querySelectorAll('.sf-scene'));
  if (!tabs.length || tabs.length !== scenes.length) return;

  var DUR = 6000;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var current = 0, timer = null, started = 0, remaining = DUR, visible = false, hovering = false;
  root.style.setProperty('--sf-dur', DUR / 1000 + 's');
  if (!reduce) root.classList.add('sf-autoplay');

  // Timecode und Videozähler in Szene 2
  var tcEl = stage.querySelector('[data-tc]');
  var countEl = stage.querySelector('[data-count]');
  var raf = null, tcStart = 0, count = 12, countTimer = null;
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function tick(t) {
    if (!tcStart) tcStart = t;
    var ms = 14 * 60000 + 23000 + (t - tcStart);
    var f = Math.floor((ms % 1000) / 40), s = Math.floor(ms / 1000);
    tcEl.textContent = '00:' + pad(Math.floor(s / 60) % 60) + ':' + pad(s % 60) + ':' + pad(f);
    raf = requestAnimationFrame(tick);
  }
  function startShoot() {
    stopShoot();
    count = 12;
    if (countEl) countEl.textContent = count;
    if (reduce) return;
    if (tcEl) { tcStart = 0; raf = requestAnimationFrame(tick); }
    if (countEl) countTimer = setInterval(function () {
      if (count >= 40) return;
      count++;
      countEl.textContent = count;
      countEl.classList.remove('is-tick'); void countEl.offsetWidth; countEl.classList.add('is-tick');
    }, 1400);
  }
  function stopShoot() {
    if (raf) cancelAnimationFrame(raf); raf = null;
    if (countTimer) clearInterval(countTimer); countTimer = null;
  }

  // Szene 3: Videos gehen nacheinander live
  var calItems = Array.prototype.slice.call(stage.querySelectorAll('.sf-cal__item'));
  var liveEl = stage.querySelector('[data-live]');
  var toast = stage.querySelector('.sf-toast');
  var postTimer = null, postToast = null;
  function startPost() {
    stopPost();
    var n = 0;
    if (reduce) {
      calItems.forEach(function (it) { it.classList.add('is-live'); });
      if (liveEl) liveEl.textContent = calItems.length;
      if (toast) toast.classList.add('is-on');
      return;
    }
    postTimer = setInterval(function () {
      if (n >= calItems.length) { clearInterval(postTimer); postTimer = null; return; }
      calItems[n].classList.add('is-live');
      n++;
      if (liveEl) liveEl.textContent = n;
      if (n === 2 && toast) toast.classList.add('is-on');
    }, 520);
  }
  function stopPost() {
    if (postTimer) clearInterval(postTimer); postTimer = null;
    calItems.forEach(function (it) { it.classList.remove('is-live'); });
    if (liveEl) liveEl.textContent = '0';
    if (toast) toast.classList.remove('is-on');
  }

  function show(i, focus) {
    current = (i + tabs.length) % tabs.length;
    tabs.forEach(function (t, k) {
      var on = k === current;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
      // Fortschrittsbalken neu starten
      var bar = t.querySelector('.short-form__step-bar i');
      if (bar && on) { bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = ''; }
    });
    scenes.forEach(function (s, k) { s.classList.toggle('is-active', k === current); });
    stage.setAttribute('data-scene', current);
    if (current === 1) startShoot(); else stopShoot();
    if (current === 2) startPost(); else stopPost();
    if (focus) tabs[current].focus();
    remaining = DUR;
    schedule();
  }

  function schedule() {
    clearTimeout(timer);
    if (reduce || !visible || hovering) return;
    started = Date.now();
    timer = setTimeout(function () { show(current + 1); }, remaining);
  }
  function pause() {
    if (reduce) return;
    clearTimeout(timer);
    remaining = Math.max(400, remaining - (Date.now() - started));
    root.classList.add('sf-paused');
  }
  function resume() {
    root.classList.remove('sf-paused');
    schedule();
  }

  tabs.forEach(function (t, k) {
    t.addEventListener('click', function () { show(k); });
    t.addEventListener('mouseenter', function () { if (k !== current) show(k); });
    t.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); show(current + 1, true); }
      else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); show(current - 1, true); }
      else if (e.key === 'Home') { e.preventDefault(); show(0, true); }
      else if (e.key === 'End') { e.preventDefault(); show(tabs.length - 1, true); }
    });
  });

  // Hover über dem ganzen Block pausiert den Ablauf (nur echte Maus)
  var canHover = window.matchMedia && window.matchMedia('(hover: hover)').matches;
  if (canHover) {
    root.addEventListener('mouseenter', function () { hovering = true; pause(); });
    root.addEventListener('mouseleave', function () { hovering = false; resume(); });
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      if (visible) { remaining = DUR; root.classList.remove('sf-paused'); show(current); }
      else { clearTimeout(timer); stopShoot(); stopPost(); }
    }, { threshold: 0.35 }).observe(root);
  } else {
    visible = true; show(0);
  }
})();
