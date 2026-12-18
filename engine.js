/* AK atmosphere engine — shared by every piece. No dependencies. */
window.AK = (function () {
  var cv = document.getElementById('c');
  var ctx = cv.getContext('2d');
  var DPR = 1, W = 0, H = 0;
  var S = {
    W: 0, H: 0, p: 0, t: 0, dt: 0, q: 1,
    ptr: { x: 0, y: 0, px: 0, py: 0, vx: 0, vy: 0, down: false, inside: false, moved: false },
    reduce: false
  };
  var scenes = { init: null, frame: null, resize: null };
  var sprites = {};
  var last = 0, fpsAcc = 0, fpsN = 0, slow = 0;

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    S.W = W; S.H = H;
    if (scenes.resize) scenes.resize(W, H);
  }

  function scrollP() {
    var max = document.documentElement.scrollHeight - window.innerHeight;
    S.p = max > 8 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
  }

  function pointer(e) {
    var pt = S.ptr;
    pt.px = pt.x; pt.py = pt.y;
    pt.x = e.clientX; pt.y = e.clientY;
    if (!pt.moved) { pt.px = pt.x; pt.py = pt.y; pt.moved = true; }
    pt.vx = pt.x - pt.px; pt.vy = pt.y - pt.py;
    pt.inside = true;
  }

  function loop(now) {
    var dt = Math.min(48, now - last || 16); last = now;
    S.t = now / 1000; S.dt = dt;
    scrollP();
    fpsAcc += dt; fpsN++;
    if (fpsN >= 30) {
      var avg = fpsAcc / fpsN; fpsAcc = 0; fpsN = 0;
      if (avg > 26) { slow++; if (slow >= 3 && S.q > 0.45) { S.q *= 0.75; slow = 0; } }
      else { slow = 0; if (S.q < 1 && avg < 17) S.q = Math.min(1, S.q * 1.15); }
    }
    ctx.clearRect(0, 0, W, H);
    if (scenes.frame) scenes.frame(ctx, S);
    requestAnimationFrame(loop);
  }

  function glow(color, size) {
    var key = color + '|' + size;
    if (sprites[key]) return sprites[key];
    var c = document.createElement('canvas');
    c.width = c.height = size * 2;
    var g = c.getContext('2d');
    var rg = g.createRadialGradient(size, size, 0, size, size, size);
    rg.addColorStop(0, color);
    rg.addColorStop(0.35, color.replace(/[\d.]+\)$/, '0.35)'));
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg; g.beginPath(); g.arc(size, size, size, 0, 6.2832); g.fill();
    sprites[key] = c; return c;
  }

  function reveal() {
    var els = document.querySelectorAll('[data-in]');
    for (var i = 0; i < els.length; i++) {
      var el = els[i], a = parseFloat(el.dataset.in), b = el.dataset.out ? parseFloat(el.dataset.out) : 2;
      var o = 0, p = S.p;
      if (p < a && a > 0.001) o = 0;
      else if (p >= b) o = 0;
      else {
        var up = a <= 0.001 ? 1 : Math.min(1, (p - a) / Math.max(0.02, (el.dataset.rise ? parseFloat(el.dataset.rise) : 0.09)));
        var down = b < 1.5 ? Math.min(1, Math.max(0, (b - p) / 0.07)) : 1;
        o = Math.min(up, down);
      }
      o = o * o * (3 - 2 * o);
      el.style.opacity = o.toFixed(3);
      var y = (1 - o) * (parseFloat(el.dataset.shift || 26));
      el.style.transform = 'translate3d(0,' + y.toFixed(2) + 'px,0)';
    }
    var bar = document.getElementById('bar');
    if (bar) bar.style.transform = 'scaleY(' + S.p.toFixed(4) + ')';
    var hint = document.querySelector('.hint');
    if (hint) hint.style.opacity = S.p > 0.02 ? '0' : '.4';
  }

  var AN = null, ABUF = null, ACTX = null;
  function sound(src) {
    var btn = document.getElementById('snd');
    if (!btn || !src) return;
    var a = new Audio(); a.src = src; a.loop = true; a.preload = 'none'; a.volume = 0; a.crossOrigin = 'anonymous';
    var on = false;
    btn.addEventListener('click', function () {
      if (!on) {
        a.preload = 'auto';
        a.play().then(function () {
          on = true; btn.classList.add('on');
          try {
            if (!ACTX) {
              ACTX = new (window.AudioContext || window.webkitAudioContext)();
              var src2 = ACTX.createMediaElementSource(a);
              AN = ACTX.createAnalyser(); AN.fftSize = 128; AN.smoothingTimeConstant = .82;
              src2.connect(AN); AN.connect(ACTX.destination); ABUF = new Uint8Array(AN.frequencyBinCount);
            }
            if (ACTX.state === 'suspended') ACTX.resume();
          } catch (e) {}
          var t0 = performance.now();
          (function fade() { var k = Math.min(1, (performance.now() - t0) / 2600); a.volume = 0.55 * k; if (k < 1) requestAnimationFrame(fade); })();
        }).catch(function () {});
      } else {
        on = false; btn.classList.remove('on'); a.pause();
      }
    });
  }

  function start(opts) {
    scenes = opts || {};
    S.reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('scroll', scrollP, { passive: true });
    window.addEventListener('pointermove', pointer, { passive: true });
    window.addEventListener('pointerdown', function (e) { S.ptr.down = true; pointer(e); });
    window.addEventListener('pointerup', function () { S.ptr.down = false; });
    window.addEventListener('pointerleave', function () { S.ptr.inside = false; });
    document.addEventListener('visibilitychange', function () { last = performance.now(); });
    scrollP(); reveal();
    setInterval(reveal, 80);
    if (scenes.init) scenes.init(S);
    requestAnimationFrame(function (t) { last = t; loop(t); });
  }

  function spectrum() {
    if (!AN || !ABUF) return null;
    AN.getByteFrequencyData(ABUF);
    return ABUF;
  }

  return {
    start: start, sound: sound, glow: glow, state: S, spectrum: spectrum,
    rnd: function (a, b) { return a + Math.random() * (b - a); },
    lerp: function (a, b, t) { return a + (b - a) * t; },
    clamp: function (v, a, b) { return v < a ? a : v > b ? b : v; },
    ease: function (t) { return t * t * (3 - 2 * t); }
  };
})();
