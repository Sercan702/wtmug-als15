const Game = (() => {
  let mode = 'bot';
  let running = false;
  let ball = null;
  let myScore = 0, opScore = 0;
  const TARGET = 11;
  let myX = 0.5, myAngle = 0;
  let opX = 0.5, opArm = Math.PI / 2;
  let lastTime = 0;
  let warnTimer = 0;
  let opRemoteX = 0.5;
  let syncTimer = 0;

  function start(m) {
    mode = m;
    myScore = 0; opScore = 0;
    ball = Physics.createBall();
    Physics.resetServe(ball, 'me');
    running = true;
    myX = 0.5; myAngle = 0;
    opX = 0.5; opArm = Math.PI / 2;
    opRemoteX = 0.5;
    updateHUD();
    lastTime = performance.now();
    requestAnimationFrame(loop);
  }

  function loop(t) {
    if (!running) return;
    const dt = Math.min(0.05, (t - lastTime) / 1000);
    lastTime = t;

    const ev = Physics.updateBall(ball, dt);
    if (ev && ev.type === 'bounce') SFX.bounce();

    myX = Sensors.state.paddlePos;
    myAngle = Sensors.state.paddleAngle;

    if (mode === 'bot') {
      Bot.update(ball, dt);
      opX = Bot.x;
      opArm = Bot.arm;
    } else {
      opX += (opRemoteX - opX) * Math.min(1, dt * 6);
      opArm += (Math.PI / 2 - opArm) * Math.min(1, dt * 5);
      syncTimer -= dt;
      if (syncTimer <= 0) {
        P2P.send({ t: 'sync', x: myX });
        syncTimer = 0.1;
      }
    }

    if (ball.active && ball.z > 1.15) {
      if (ball.lastHitBy === 'me') { opScore++; } else { myScore++; }
      onPoint();
      return;
    }
    if (ball.active && ball.z < -0.15) {
      if (ball.lastHitBy === 'op') { myScore++; } else { opScore++; }
      onPoint();
      return;
    }

    if (warnTimer > 0) {
      warnTimer -= dt;
      if (warnTimer <= 0) showWarning('');
    }

    Renderer.render({ ball, myX, myAngle, opX, opArm });
    requestAnimationFrame(loop);
  }

  function onPoint() {
    SFX.score();
    updateHUD();
    if (myScore >= TARGET || opScore >= TARGET) {
      return endGame();
    }
    const serveWho = ball.lastHitBy === 'me' ? 'op' : 'me';
    Physics.resetServe(ball, serveWho);
  }

  function handleHit(strength, angle, pos) {
    if (!running || !ball.active) return;
    const result = Physics.tryHit(ball, pos, angle, strength, true);
    if (!result) return;

    if (result.type === 'hit') {
      SFX.hit();
      SFX.vibrate(30);
      if (mode === 'p2p') {
        P2P.send({ t: 'hit', s: strength, a: angle, x: pos, z: ball.z });
      }
    } else if (result.type === 'miss') {
      showWarning('Ters Taraf / Iska');
      opScore++;
      SFX.miss();
      updateHUD();
      if (opScore >= TARGET) return endGame();
      Physics.resetServe(ball, 'op');
    } else if (result.type === 'late') {
      showWarning('Geç Kaldın');
      opScore++;
      SFX.miss();
      updateHUD();
      if (opScore >= TARGET) return endGame();
      Physics.resetServe(ball, 'op');
    }
  }

  function handleRemoteHit(msg) {
    if (!running) return;
    ball.active = true;
    ball.x = 1 - msg.x;
    ball.z = 1 - msg.z;
    ball.vx = -msg.a * 0.9;
    ball.vy = 0.45 + msg.s * 0.35;
    ball.vz = -(0.65 + msg.s * 0.95);
    ball.lastHitBy = 'op';

    opArm = Math.PI * 0.15;
    setTimeout(() => { opArm = Math.PI / 2; }, 220);
    SFX.hit();
  }

  function handleMessage(msg) {
    if (msg.t === 'hit') handleRemoteHit(msg);
    else if (msg.t === 'sync') opRemoteX = 1 - msg.x;
    else if (msg.t === 'rematch') { start(mode); }
    else if (msg.t === 'start') { start(mode); }
  }

  function showWarning(text) {
    const el = document.getElementById('warning');
    el.textContent = text;
    el.classList.toggle('hidden', !text);
    warnTimer = text ? 1.2 : 0;
  }

  function updateHUD() {
    document.getElementById('score-me').textContent = myScore;
    document.getElementById('score-op').textContent = opScore;
  }

  function endGame() {
    running = false;
    const won = myScore >= TARGET;
    won ? SFX.win() : SFX.lose();
    document.getElementById('end-title').textContent = won ? '🏆 Kazandın!' : '😞 Kaybettin';
    document.getElementById('end-score').textContent = myScore + ' - ' + opScore;
    App.showScreen('screen-end');
  }

  function stop() { running = false; }
  function notifyRematch() { P2P.send({ t: 'rematch' }); start(mode); }

  return { start, stop, handleHit, handleMessage, notifyRematch };
})();