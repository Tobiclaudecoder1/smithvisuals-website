// Smith Visuals — Herzensprojekt-Video: Klick-zum-Laden
// Das Video liegt auf dem eigenen Server (keine Drittanbieter). Erst der
// Klick auf den Play-Button lädt und startet es, vorher wird nur das
// Vorschaubild geladen.

(function () {
  var player = document.querySelector('.portfolio-video__player');
  if (!player) return;

  var playBtn = player.querySelector('.portfolio-video__play');
  var src = player.dataset.videoSrc;
  if (!playBtn || !src) return;

  playBtn.addEventListener('click', function () {
    var video = document.createElement('video');
    video.src = src;
    video.controls = true;
    video.autoplay = true;
    video.playsInline = true;
    video.preload = 'auto';
    video.setAttribute('aria-label', playBtn.getAttribute('aria-label') || 'Video');
    player.appendChild(video);
    player.classList.add('is-playing');
    var p = video.play();
    if (p && p.catch) p.catch(function () {});
  });
})();
