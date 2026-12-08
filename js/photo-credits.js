/* Bildnachweis: Fotos von Carlution mit kleinem Logo kennzeichnen */
(function () {
  var files = ['W26_','W27_','W28_','W29_','W30_','W31_','W32_','W33_','W34_','W12_unternehmen-carlution','bento-videografie-rtl'];
  var imgs = document.querySelectorAll('img[src*="assets/fotos/"]');
  for (var i = 0; i < imgs.length; i++) {
    var img = imgs[i], src = img.getAttribute('src');
    var hit = files.some(function (f) { return src.indexOf(f) !== -1; });
    if (!hit) continue;
    var box = img.parentElement;
    if (!box || box.closest('.mw-photo') || box.querySelector(':scope > .photo-credit')) continue;
    if (getComputedStyle(box).position === 'static') box.style.position = 'relative';
    var b = document.createElement('span');
    b.className = 'photo-credit';
    b.setAttribute('aria-label', 'Foto: Carlution');
    b.innerHTML = '<span class="photo-credit__txt">Foto</span><img src="assets/logos/carlution-white.svg" alt="Carlution" width="56" height="20" decoding="async">';
    box.appendChild(b);
  }
})();
