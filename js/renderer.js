const Renderer = (() => {
  let canvas, ctx, W = 0, H = 0, dpr = 1;

  function init(canvasEl) {
    canvas = canvasEl;
    ctx = canvas.getContext('2d');
    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('orientationchange', () => setTimeout(resize, 100));
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function project(x, y, z) {
    const t = Math.max(0, Math.min(1, z));
    const nearY = H * 0.82, farY = H * 0.28;
    const nearHalf = Math.min(W * 0.45, H * 0.85);
    const farHalf  = nearHalf * 0.55;

    const screenY = nearY + (farY - nearY) * t;
    const half = nearHalf + (farHalf - nearHalf) * t;
    const screenX = W / 2 + (x - 0.5) * 2 * half;

    const scale = 1 - t * 0.5;
    const screenY2 = screenY - y * H * 0.42 * scale;

    return { x: screenX, y: screenY2, scale };
  }

  function drawBackground() {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0a0a1a');
    g.addColorStop(0.55, '#121a33');
    g.addColorStop(1, '#0a0a1a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    const r = ctx.createRadialGradient(W / 2, H * 0.1, 0, W / 2, H * 0.1, W * 0.7);
    r.addColorStop(0, '#4cc9f018');
    r.addColorStop(1, 'transparent');
    ctx.fillStyle = r;
    ctx.fillRect(0, 0, W, H);
  }

  function drawTable() {
    const p1 = project(0.0, 0, 0.0);
    const p2 = project(1.0, 0, 0.0);
    const p3 = project(1.0, 0, 1.0);
    const p4 = project(0.0, 0, 1.0);

    ctx.save();
    ctx.fillStyle = '#00000066';
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y + 8); ctx.lineTo(p2.x, p2.y + 8);
    ctx.lineTo(p3.x, p3.y + 8); ctx.lineTo(p4.x, p4.y + 8);
    ctx.closePath(); ctx.fill();
    ctx.restore();

    const grad = ctx.createLinearGradient(0, p4.y, 0, p1.y);
    grad.addColorStop(0, '#0d4a2c');
    grad.addColorStop(0.5, '#1a7a44');
    grad.addColorStop(1, '#0d4a2c');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y);
    ctx.lineTo(p3.x, p3.y); ctx.lineTo(p4.x, p4.y);
    ctx.closePath(); ctx.fill();

    ctx.strokeStyle = '#ffffffcc';
    ctx.lineWidth = 2;
    ctx.stroke();

    const q1 = project(0.05, 0, 0.05), q2 = project(0.95, 0, 0.05);
    const q3 = project(0.95, 0, 0.95), q4 = project(0.05, 0, 0.95);
    ctx.strokeStyle = '#ffffff55';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(q1.x, q1.y); ctx.lineTo(q2.x, q2.y);
    ctx.lineTo(q3.x, q3.y); ctx.lineTo(q4.x, q4.y);
    ctx.closePath(); ctx.stroke();

    const m1 = project(0.5, 0, 0.02), m2 = project(0.5, 0, 0.98);
    ctx.strokeStyle = '#ffffff55';
    ctx.beginPath();
    ctx.moveTo(m1.x, m1.y); ctx.lineTo(m2.x, m2.y);
    ctx.stroke();

    drawNet();
  }

  function drawNet() {
    const L = project(0.02, 0, 0.5);
    const R = project(0.98, 0, 0.5);
    const netH = H * 0.09;

    ctx.fillStyle = '#ffffff11';
    ctx.fillRect(L.x, L.y - netH, R.x - L.x, netH);

    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(L.x, L.y - netH);
    ctx.lineTo(R.x, R.y - netH);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff55';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      const x = L.x + (R.x - L.x) * t;
      const y = L.y + (R.y - L.y) * t - netH;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + netH);
      ctx.stroke();
    }
    for (let j = 0; j <= 4; j++) {
      const t = j / 4;
      ctx.beginPath();
      ctx.moveTo(L.x, L.y - netH + netH * t);
      ctx.lineTo(R.x, R.y - netH + netH * t);
      ctx.stroke();
    }
  }

  function drawOpponent(x, armAngle) {
    const base = project(0.5 + (x - 0.5) * 0.7, 0, 1.02);
    const s = base.scale;
    const bodyH = H * 0.26 * s;
    const bodyW = W * 0.07 * s;

    ctx.save();
    ctx.translate(base.x, base.y);

    ctx.fillStyle = '#00000088';
    ctx.beginPath();
    ctx.ellipse(0, 0, bodyW * 1.2, bodyW * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();

    const bodyGrad = ctx.createLinearGradient(0, -bodyH, 0, 0);
    bodyGrad.addColorStop(0, '#3a3a6a');
    bodyGrad.addColorStop(1, '#1a1a3a');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.ellipse(0, -bodyH * 0.4, bodyW * 0.8, bodyH * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#4a4a7a';
    ctx.beginPath();
    ctx.arc(0, -bodyH * 0.95, bodyW * 0.55, 0, Math.PI * 2);
    ctx.fill();

    const armLen = bodyW * 2;
    const ex = Math.cos(armAngle) * armLen;
    const ey = -bodyH * 0.5 + Math.sin(armAngle) * armLen * 0.5;
    ctx.strokeStyle = '#4cc9f0';
    ctx.lineWidth = 3 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -bodyH * 0.5);
    ctx.lineTo(ex, ey);
    ctx.stroke();

    ctx.fillStyle = '#f72585';
    ctx.beginPath();
    ctx.arc(ex, ey, bodyW * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5 * s;
    ctx.stroke();

    ctx.restore();
  }

  function drawPaddle(paddlePos, paddleAngle) {
    const p = project(paddlePos, 0.03, 0.02);
    const w = Math.min(W * 0.13, 90);
    const h = w * 0.19;

    ctx.save();
    ctx.translate(p.x, p.y - h * 1.6);
    ctx.rotate(paddleAngle * 0.28);

    ctx.fillStyle = '#8b5a2b';
    ctx.fillRect(-3, h * 0.8, 6, h * 1.8);

    ctx.fillStyle = '#00000055';
    ctx.beginPath();
    ctx.ellipse(2, 3, w / 2, h, 0, 0, Math.PI * 2);
    ctx.fill();

    const grad = ctx.createRadialGradient(-w * 0.15, -h * 0.3, 2, 0, 0, w / 2);
    grad.addColorStop(0, '#ff4d6d');
    grad.addColorStop(1, '#a4161a');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, 0, w / 2, h, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.restore();
  }

  function drawBall(ball) {
    if (!ball.active) return;
    const ground = project(ball.x, 0, ball.z);
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.ellipse(ground.x, ground.y + 4, 12 * ground.scale, 5 * ground.scale, 0, 0, Math.PI * 2);
    ctx.fill();

    const p = project(ball.x, ball.y, ball.z);
    const r = 10 * p.scale;
    const grad = ctx.createRadialGradient(p.x - r * 0.35, p.y - r * 0.35, 1, p.x, p.y, r);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.6, '#ffe066');
    grad.addColorStop(1, '#f4a300');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffffaa';
    ctx.beginPath();
    ctx.arc(p.x - r * 0.3, p.y - r * 0.3, r * 0.25, 0, Math.PI * 2);
    ctx.fill();
  }

  function render(scene) {
    drawBackground();
    drawTable();
    drawOpponent(scene.opX != null ? scene.opX : 0.5, scene.opArm != null ? scene.opArm : Math.PI / 2);
    drawPaddle(scene.myX != null ? scene.myX : 0.5, scene.myAngle != null ? scene.myAngle : 0);
    drawBall(scene.ball);
  }

  return { init, render, resize };
})();