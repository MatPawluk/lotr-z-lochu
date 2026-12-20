function initTorches(canvas, enabled) {
  // The torch bowls in ink0.png are centred at (84, 405) and (1588, 405).
  const W = 1672, H = 941;
  const {sin, cos, PI} = Math;
  let ctx, glow, frame = 0, last = 0, time = 0;
  if (!canvas) return () => {};

  function drawTorch(x, sign, t) {
    ctx.save();
    ctx.translate(x, 400);
    ctx.scale(sign, 1);
    // Limit both clearing and shading to the sconce and its plume.
    ctx.clearRect(-132, -235, 280, 331);
    const eddy = sin(t * 4.7) + .36 * sin(t * 10.1);
    const rise = cos(t * 6.4) + .32 * sin(t * 13.9);
    const draft = sin(t * 2.4) * 5 + eddy * 2;
    const tip = 25 + draft, top = -70 - rise * 7;
    ctx.fillStyle = glow;
    ctx.globalAlpha = .76 + .11 * rise + .055 * eddy;
    ctx.fillRect(-120, -162, 256, 250);

    // Three cut tongues, anchored above the black iron teeth of the basket.
    ctx.globalAlpha = .78;
    ctx.fillStyle = '#d34a1e';
    ctx.beginPath();
    ctx.moveTo(-19, -6);
    ctx.bezierCurveTo(-31, -23, -10 + draft, -28, -10 + draft, -41 - 6 * eddy);
    ctx.bezierCurveTo(-5 + draft, -27, -22, -24, -19, -6);
    ctx.moveTo(20, -4);
    ctx.bezierCurveTo(35, -13, 16, -24, 46 + draft, -46 - rise * 5);
    ctx.bezierCurveTo(31 + draft, -25, 41, -11, 20, -4);
    ctx.fill();

    ctx.globalAlpha = .9;
    ctx.fillStyle = '#ffad40';
    ctx.beginPath();
    ctx.moveTo(-12, -9);
    ctx.bezierCurveTo(-21, -32, 6 + eddy * 3, -27, 8 + eddy * 4, -43);
    ctx.bezierCurveTo(13 + eddy * 5, -52, tip, -49, tip, top);
    ctx.bezierCurveTo(tip + 9, top + 20, 2 + eddy * 5, -42, 9, -23);
    ctx.lineTo(13 + rise * 3, -32);
    ctx.quadraticCurveTo(10, -20, 24, -21, 14, -6);
    ctx.lineTo(9, -14);
    ctx.lineTo(2, -8);
    ctx.lineTo(-2, -13);
    ctx.fill();

    ctx.fillStyle = '#ffe4a0';
    ctx.beginPath();
    ctx.moveTo(-8, -8);
    ctx.quadraticCurveTo(-16, -25, 4 + eddy * 4, -30 - rise * 5);
    ctx.quadraticCurveTo(-3, -20, 9, -16);
    ctx.lineTo(14, -23 + eddy * 3);
    ctx.lineTo(10, -6);
    ctx.lineTo(3, -13);
    ctx.lineTo(0, -8);
    ctx.lineTo(-2, -14);
    ctx.fill();

    // Flecks of ochre in the outer contour, then the reflected edge of the iron.
    ctx.fillStyle = '#ffcc73';
    ctx.beginPath();
    ctx.moveTo(21, -11);
    ctx.lineTo(32 + eddy * 2, -28 - rise * 3);
    ctx.lineTo(26, -14);
    ctx.moveTo(-17, -19);
    ctx.lineTo(-10 + draft, -34);
    ctx.lineTo(-16, -22);
    ctx.fill();
    ctx.globalAlpha = .49 + rise * .14;
    ctx.beginPath();
    ctx.moveTo(-23, 12);
    ctx.quadraticCurveTo(2, 1, 25, 15);
    ctx.quadraticCurveTo(4, 5, -23, 12);
    ctx.fill();

    for (let i = 0; i < 8; i++) {
      const u = (t * (.44 + .084 * (i % 4)) + .38197 * i) % 1;
      const a = i * 7.3, life = sin(PI * u);
      const px = 9 + 19 * sin(a) + u * (34 + 26 * cos(a)) + life * 10 * sin(7 * u + a);
      const py = -37 - (88 + 19 * (i % 5)) * u;
      const size = (.73 + (i % 3) * .32) * life;
      ctx.globalAlpha = life * (.68 + .16 * sin(14 * u + a));
      ctx.fillStyle = i % 3 ? '#ff8b38' : '#ffe59b';
      ctx.beginPath();
      ctx.moveTo(px - size, py);
      ctx.lineTo(px + size * (1 + sin(9 * u + a)), py - size * 3.2);
      ctx.lineTo(px + size, py + size);
      ctx.lineTo(px, py + size * 1.8);
      ctx.fill();
    }
    ctx.restore();
  }

  function tick(stamp) {
    frame = 0;
    if (document.hidden || !enabled()) {refresh();return;}
    if (!last || stamp - last >= 39) {
      if (last) time += Math.min(.09, (stamp - last) / 1000);
      last = stamp;
      drawTorch(84, 1, time);
      drawTorch(W - 84, -1, time * .933 + 4.1);
    }
    frame = requestAnimationFrame(tick);
  }
  function refresh() {
    if (frame) cancelAnimationFrame(frame);
    frame = last = 0;
    if (document.hidden) return;
    if (window.innerWidth <= 760 || !enabled() || !canvas.clientWidth || !canvas.clientHeight) {
      if (canvas.width !== 1) canvas.width = canvas.height = 1;
      return;
    }
    // The ink is already painted into the background. No full-size HiDPI layer is needed.
    const width = Math.min(W, canvas.clientWidth), height = Math.min(H, canvas.clientHeight);
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    ctx = ctx || canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(width / W, 0, 0, height / H, 0, 0);
    if (!glow) {
      glow = ctx.createRadialGradient(8, -37, 5, 8, -37, 125);
      glow.addColorStop(0, 'rgba(255,154,42,.35)');
      glow.addColorStop(.42, 'rgba(255,106,20,.14)');
      glow.addColorStop(1, 'rgba(255,89,20,0)');
    }
    frame = requestAnimationFrame(tick);
  }
  document.addEventListener('visibilitychange', refresh);
  window.addEventListener('resize', refresh, {passive:true});
  refresh();
  return refresh;
}
