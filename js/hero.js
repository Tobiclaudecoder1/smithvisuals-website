// Smith Visuals — Hero Video Controller
// Startet das Showreel zuverlässig im Autoplay (stumm), pausiert es außerhalb
// des Viewports zur Ressourcenschonung und steuert den Ton-Toggle-Button.

(function () {
  var hero = document.getElementById('hero');
  var video = document.getElementById('hero-video');
  var soundToggle = document.getElementById('hero-sound-toggle');
  var soundLabel = soundToggle ? soundToggle.querySelector('.hero__sound-label') : null;

  if (!video) return;

  // Autoplay sicherstellen (stumm)
  video.muted = true;
  var playPromise = video.play();
  if (playPromise !== undefined) {
    playPromise.catch(function () {
      var resume = function () {
        video.play().catch(function () {});
        window.removeEventListener('click', resume);
        window.removeEventListener('touchstart', resume);
      };
      window.addEventListener('click', resume, { once: true });
      window.addEventListener('touchstart', resume, { once: true });
    });
  }

  // Ton-Toggle (Unmute / Mute)
  if (soundToggle) {
    soundToggle.addEventListener('click', function (e) {
      e.preventDefault();
      if (video.muted) {
        video.muted = false;
        soundToggle.classList.add('is-unmuted');
        soundToggle.setAttribute('aria-pressed', 'true');
        soundToggle.setAttribute('aria-label', 'Ton ausschalten');
        if (soundLabel) soundLabel.textContent = 'Ton aus';
        video.play().catch(function () {});
      } else {
        video.muted = true;
        soundToggle.classList.remove('is-unmuted');
        soundToggle.setAttribute('aria-pressed', 'false');
        soundToggle.setAttribute('aria-label', 'Ton einschalten');
        if (soundLabel) soundLabel.textContent = 'Ton an';
      }
    });
  }

  // Ressourcenschonung: Pausieren wenn aus dem Viewport gescrollt
  if ('IntersectionObserver' in window && hero) {
    var heroObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          if (video.paused) {
            video.play().catch(function () {});
          }
        } else {
          if (!video.paused) {
            video.pause();
          }
        }
      });
    }, { rootMargin: '100px 0px' });

    heroObserver.observe(hero);
  }
})();
