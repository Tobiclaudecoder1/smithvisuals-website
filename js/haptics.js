// Smith Visuals: fühlbares Feedback beim Tippen auf Buttons.
// Android: Vibration-API. iOS (ab 18): unsichtbarer Systemschalter, der die Taptic Engine auslöst.
(function () {
  var SEL = '.btn--primary, .hero__cta, .hero__top-cta, .hero-choice, .pnudge__btn, .hero__reel-btn, .faq__more-btn';
  var label = null;
  function iosTick() {
    if (!label) {
      label = document.createElement('label');
      label.setAttribute('aria-hidden', 'true');
      label.style.cssText = 'position:fixed;left:-9999px;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none';
      var input = document.createElement('input');
      input.type = 'checkbox'; input.setAttribute('switch', ''); input.tabIndex = -1;
      label.appendChild(input);
      document.body.appendChild(label);
    }
    label.click();
  }
  function tick() {
    try {
      if (navigator.vibrate) navigator.vibrate(8);
      else iosTick();
    } catch (e) {}
  }
  document.addEventListener('pointerdown', function (e) {
    var b = e.target.closest && e.target.closest(SEL);
    if (!b) return;
    b.classList.add('is-pressed');
    var up = function () { b.classList.remove('is-pressed'); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); };
    window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  }, { passive: true });
  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest(SEL) && matchMedia('(pointer: coarse)').matches) tick();
  }, true);
})();
