const Physics = (() => {
  const BALL_RADIUS = 0.02;
  const GRAVITY = 3.5;
  const HIT_WINDOW_NEAR = [0.08, 0.32];
  const HIT_WINDOW_FAR  = [0.68, 0.92];

  function createBall() {
    return {
      x: 0.5, y: 0.35, z: 0.5,
      vx: 0, vy: 0, vz: 0,
      active: false, lastHitBy: null
    };
  }

  function resetServe(ball, server) {
    ball.x = 0.5; ball.y = 0.35;
    if (server === 'me') {
      ball.z = 0.15; ball.vz = 0.85;
    } else {
      ball.z = 0.85; ball.vz = -0.85;
    }
    ball.vx = 0; ball.vy = 0.55;
    ball.active = true;
    ball.lastHitBy = server;
  }

  function updateBall(ball, dt) {
    if (!ball.active) return null;
    ball.x += ball.vx * dt;
    ball.z += ball.vz * dt;
    ball.vy -= GRAVITY * dt;
    ball.y += ball.vy * dt;

    let event = null;

    if (ball.y <= BALL_RADIUS && ball.vy < 0) {
      ball.y = BALL_RADIUS;
      ball.vy = Math.abs(ball.vy) * 0.55;
      ball.vx *= 0.95;
      ball.vz *= 0.95;
      event = { type: 'bounce' };
    }

    if (ball.x < 0.03) { ball.x = 0.03; ball.vx = Math.abs(ball.vx) * 0.7; }
    if (ball.x > 0.97) { ball.x = 0.97; ball.vx = -Math.abs(ball.vx) * 0.7; }

    return event;
  }

  function tryHit(ball, paddlePos, paddleAngle, strength, isMe) {
    if (!ball.active) return null;

    const window = isMe ? HIT_WINDOW_NEAR : HIT_WINDOW_FAR;
    const inWindow = ball.z >= window[0] && ball.z <= window[1];

    if (!inWindow) {
      const dx = Math.abs(ball.x - paddlePos);
      if (dx < 0.2 && ball.active && (isMe ? ball.vz < 0 : ball.vz > 0)) {
        return { type: 'late' };
      }
      return null;
    }

    const dx = Math.abs(ball.x - paddlePos);
    if (dx > 0.18) {
      return { type: 'miss' };
    }

    const speed = 0.65 + strength * 0.95;
    ball.vz = isMe ? speed : -speed;
    ball.vx = (paddleAngle || 0) * 0.9;
    ball.vy = 0.45 + strength * 0.35;
    ball.lastHitBy = isMe ? 'me' : 'op';
    return { type: 'hit', speed };
  }

  return {
    createBall, updateBall, tryHit, resetServe,
    BALL_RADIUS, HIT_WINDOW_NEAR, HIT_WINDOW_FAR
  };
})();