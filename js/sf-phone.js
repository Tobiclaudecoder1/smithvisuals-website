// Smith Visuals: legt das Reel-Video perspektivisch korrekt in den Bildschirm
// des Smartphone-Mockups (Homographie -> CSS matrix3d). Die Eckpunkte des
// Displays stehen relativ (0..1) im data-quad-Attribut.
(function () {
  var phone = document.querySelector('.sf-phone[data-quad]');
  if (!phone) return;
  var video = phone.querySelector('.sf-phone__screen video, .sf-phone__screen img');
  if (!video) return;
  var quad = phone.dataset.quad.split(' ').map(function (p) { return p.split(',').map(Number); });

  function solve(A, b) {
    var n = b.length, i, j, k;
    for (i = 0; i < n; i++) {
      var max = i;
      for (j = i + 1; j < n; j++) if (Math.abs(A[j][i]) > Math.abs(A[max][i])) max = j;
      var t = A[i]; A[i] = A[max]; A[max] = t; var tb = b[i]; b[i] = b[max]; b[max] = tb;
      for (j = i + 1; j < n; j++) {
        var f = A[j][i] / A[i][i];
        for (k = i; k < n; k++) A[j][k] -= f * A[i][k];
        b[j] -= f * b[i];
      }
    }
    var x = new Array(n);
    for (i = n - 1; i >= 0; i--) {
      var s = b[i];
      for (j = i + 1; j < n; j++) s -= A[i][j] * x[j];
      x[i] = s / A[i][i];
    }
    return x;
  }

  function update() {
    var W = phone.clientWidth, H = phone.clientHeight;
    if (!W || !H) return;
    var w = video.offsetWidth, h = video.offsetHeight;
    var src = [[0, 0], [w, 0], [w, h], [0, h]];
    var dst = quad.map(function (p) { return [p[0] * W, p[1] * H]; });
    var A = [], b = [];
    for (var i = 0; i < 4; i++) {
      var x = src[i][0], y = src[i][1], u = dst[i][0], v = dst[i][1];
      A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u);
      A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v);
    }
    var m = solve(A, b);
    video.style.transform = 'matrix3d(' + [m[0], m[3], 0, m[6], m[1], m[4], 0, m[7], 0, 0, 1, 0, m[2], m[5], 0, 1].join(',') + ')';
  }

  update();
  if (video.tagName === 'IMG' && !video.complete) video.addEventListener('load', update);
  if ('ResizeObserver' in window) new ResizeObserver(update).observe(phone);
  else window.addEventListener('resize', update);
})();
