(function () {
  var P = [], W = 0, H = 0, SP = null;
  function mk(n) { P = []; for (var i = 0; i < n; i++) P.push({ x: Math.random() * W, y: Math.random() * H, z: .2 + Math.random() * .8, ph: Math.random() * 6.3 }); }
  function init(S) { W = S.W; H = S.H; SP = AK.glow('rgba(200,220,255,1)', 30); mk(Math.round(360 * Math.min(1.5, (W * H) / 850000))); }
  function resize(w, h) { W = w; H = h; mk(P.length || 300); }
  function frame(c, S) {
    var t = S.t, p = S.p, dt = S.dt / 1000, ptr = S.ptr;
    var dir = 1 - p * 2.4;
    var speedK = 1 + Math.abs(dir) * .6;
    c.globalCompositeOperation = 'lighter';
    for (var i = 0; i < P.length; i++) {
      var f = P[i], z = f.z;
      var vy = (24 + z * 96) * dir * speedK;
      var vx = Math.sin(t * .4 + f.ph) * 22 * z;
      if (ptr.inside) {
        var dx = f.x - ptr.x, dy = f.y - ptr.y, d2 = dx * dx + dy * dy;
        if (d2 < 24000 && d2 > 1) { var k = (1 - d2 / 24000) * 120; var d = Math.sqrt(d2); vx += (dx / d) * k; vy += (dy / d) * k * .3; }
      }
      f.y += vy * dt; f.x += vx * dt;
      if (f.y > H + 20) f.y = -20; if (f.y < -20) f.y = H + 20;
      if (f.x < -20) f.x = W; if (f.x > W + 20) f.x = 0;
      var r = (.6 + z * 2.2), len = Math.min(30, Math.abs(vy) * .07);
      c.globalAlpha = .05 + z * .3;
      c.drawImage(SP, f.x - r * 2.6, f.y - r * 2.6, r * 5.2, r * 5.2);
      c.globalAlpha = .3 + z * .5;
      c.drawImage(SP, f.x - r * .5, f.y - (dir > 0 ? len : 0) - r * .5, r, len + r);
      c.globalAlpha = .5 + z * .4; c.fillStyle = '#f2f7ff';
      c.beginPath(); c.arc(f.x, f.y, r * .36, 0, 6.2832); c.fill();
    }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  }
  AK.start({ init: init, frame: frame, resize: resize });
  AK.sound('assets/amb.mp3');
})();
