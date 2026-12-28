// Smith Visuals: Showreel im Intro spielt erst nach Klick, direkt an Ort und Stelle mit Ton
(function () {
  var box = document.querySelector('.intro-reel__player');
  if (!box) return;
  box.querySelector('.intro-reel__play').addEventListener('click', function () {
    var v = document.createElement('video');
    v.src = matchMedia('(max-width: 767px)').matches ? box.dataset.srcSmall : box.dataset.srcWide;
    v.controls = true; v.playsInline = true; v.setAttribute('playsinline', '');
    box.innerHTML = ''; box.appendChild(v);
    var bg = document.getElementById('hero-video'); if (bg) bg.pause();
    var p = v.play(); if (p && p.catch) p.catch(function () {});
  });
})();
