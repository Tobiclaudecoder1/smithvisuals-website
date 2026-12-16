// Smith Visuals — Herzensprojekt-Video: Klick-zum-Laden
// Vor dem Klick wird nur das lokale Vorschaubild geladen, keine Verbindung
// zu Drittanbietern. Erst der Klick auf Play lädt das Video:
// - data-youtube-id: YouTube im erweiterten Datenschutzmodus (youtube-nocookie.com)
// - data-video-src:  eigene Videodatei vom eigenen Server

(function () {
  var player = document.querySelector('.portfolio-video__player');
  if (!player) return;

  var playBtn = player.querySelector('.portfolio-video__play');
  if (!playBtn) return;

  var ytId = player.dataset.youtubeId;
  var src = player.dataset.videoSrc;
  if (!ytId && !src) return;

  playBtn.addEventListener('click', function () {
    var label = playBtn.getAttribute('aria-label') || 'Video';

    if (ytId) {
      var iframe = document.createElement('iframe');
      iframe.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(ytId) +
        '?autoplay=1&rel=0&modestbranding=1&playsinline=1';
      iframe.title = label;
      iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      iframe.allowFullscreen = true;
      iframe.referrerPolicy = 'strict-origin-when-cross-origin';
      player.appendChild(iframe);
    } else {
      var video = document.createElement('video');
      video.src = src;
      video.controls = true;
      video.autoplay = true;
      video.playsInline = true;
      video.preload = 'auto';
      video.setAttribute('aria-label', label);
      player.appendChild(video);
      var p = video.play();
      if (p && p.catch) p.catch(function () {});
    }

    player.classList.add('is-playing');
  });
})();
