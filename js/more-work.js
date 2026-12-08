// Smith Visuals — More Work Foto-Mappen
// .mw-folder ist ein echter <a href="projekt-...html">-Link.
// 1) Auf Desktop (Maus, breiter Viewport) öffnet Hover rein per CSS die
//    Fächer-Ansicht — ein Klick navigiert sofort normal weiter.
// 2) Auf Mobile/Touch (oder schmalem Viewport) soll der ERSTE Tap nur die
//    Vorschau zeigen (Fächer + Video), NICHT sofort navigieren — erst ein
//    zweiter Tap auf die bereits geöffnete Mappe lässt den Link greifen.
// 3) Sobald die Section in die Nähe des Viewports scrollt, werden die ersten
//    Frames (preload="metadata", #t=0.1) geladen, damit die oben herausschauenden
//    Fächer-Karten echte Vorschaubilder zeigen; abgespielt wird erst bei Hover/Tap.

(function () {
  var folders = document.querySelectorAll('.mw-folder');
  var isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);

  // Vorschaubilder (erster Frame) für Mappen-Videos laden, sobald Section sichtbar wird
  var section = document.getElementById('more-work');
  function preloadFolderThumbnails() {
    folders.forEach(function (folder) {
      folder.querySelectorAll('video[data-src]').forEach(function (v) {
        if (!v.getAttribute('src')) {
          v.preload = 'metadata';
          v.setAttribute('src', v.dataset.src + '#t=0.1');
        }
      });
    });
  }

  if (section && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          preloadFolderThumbnails();
          io.disconnect();
        }
      });
    }, { rootMargin: '300px 0px' });
    io.observe(section);
  } else {
    preloadFolderThumbnails();
  }

  function setOpen(folder, open) {
    folder.classList.toggle('is-open', open);
    folder.classList.toggle('pulse-white', open);
    var videos = folder.querySelectorAll('video[data-src]');
    videos.forEach(function (v) {
      if (open) {
        if (!v.getAttribute('src')) {
          v.preload = 'metadata';
          v.setAttribute('src', v.dataset.src);
        }
        v.play().catch(function () {});
      } else {
        v.pause();
      }
    });
  }

  folders.forEach(function (folder) {
    folder.addEventListener('click', function (e) {
      if (folder.dataset.justSwiped) { e.preventDefault(); return; }
      var mobileLike = isTouch || window.innerWidth <= 1024;
      if (mobileLike && !folder.classList.contains('is-open')) {
        e.preventDefault();
        document.querySelectorAll('.more-work .mw-folder.is-open').forEach(function (f) {
          if (f !== folder) setOpen(f, false);
        });
        setOpen(folder, true);
      }
    });

    folder.addEventListener('pointerenter', function (e) {
      if (e.pointerType === 'mouse') setOpen(folder, true);
    });
    folder.addEventListener('pointerleave', function (e) {
      if (e.pointerType === 'mouse') setOpen(folder, false);
    });
    folder.addEventListener('focus', function () { setOpen(folder, true); });
    folder.addEventListener('blur', function () { setOpen(folder, false); });
  });

  document.querySelectorAll('.mw-folder--slider').forEach(function (folder) {
    var images;
    try { images = JSON.parse(folder.dataset.images || '[]'); } catch (err) { images = []; }
    if (images.length < 3) return;

    var index = 0;
    var imgs = folder.querySelectorAll('.mw-photo img');
    var tracking = false, startX = 0, dx = 0;

    function render() {
      imgs[0].src = images[index % images.length];
      imgs[1].src = images[(index + 1) % images.length];
      imgs[2].src = images[(index + 2) % images.length];
    }

    function cycle(direction) {
      if (folder.dataset.cycling) return;
      folder.dataset.cycling = '1';
      folder.classList.remove('is-open', 'pulse-white');
      setTimeout(function () {
        index = (index + direction + images.length) % images.length;
        render();
        folder.classList.add('is-open', 'pulse-white');
        delete folder.dataset.cycling;
      }, 700);
    }

    folder.addEventListener('pointerdown', function (e) {
      if (!folder.classList.contains('is-open')) return;
      tracking = true;
      startX = e.clientX;
      dx = 0;
    });
    folder.addEventListener('pointermove', function (e) {
      if (!tracking) return;
      dx = e.clientX - startX;
    });
    folder.addEventListener('pointerup', function () {
      if (!tracking) return;
      tracking = false;
      if (Math.abs(dx) > 24) {
        folder.dataset.justSwiped = '1';
        cycle(dx < 0 ? 1 : -1);
        setTimeout(function () { delete folder.dataset.justSwiped; }, 0);
      }
    });
  });
})();
