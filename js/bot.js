const Bot = (() => {
  let targetX = 0.5;
  let arm = Math.PI / 2;
  let swingTimer = 0;
  let reactionTimer = 0;

  function update(ball, dt) {
    reactionTimer -= dt;
    if (swingTimer > 0) {
      swingTimer -= dt;
      const t = Math.max(0, 1 - swingTimer / 0.25);
      arm = Math.PI / 2 - Math.sin(t * Math.PI) * 1.2;
    } else {
      arm = Math.PI / 2;
    }

    if (ball.active && ball.vz > 0 && reactionTimer <= 0) {
      const target = ball.x + (Math.random() - 0.5) * 0.05;
      targetX += (target - targetX) * Math.min(1, dt * 4);
    } else {
      targetX += Math.sin(performance.now() / 900) * 0.001;
    }
    targetX = Math.max(0.15, Math.min(0.85, targetX));

    const inWindow = ball.active && ball.vz > 0 && ball.z >= 0.60 && ball.z <= 0.92;
    if (inWindow && swingTimer <= 0) {
      const dx = Math.abs(ball.x - targetX);
      if (dx < 0.22) {
        const strength = 0.6 + Math.random() * 0.35;
        const angle = (ball.x - 0.5) * 1.1 + (Math.random() - 0.5) * 0.5;
        const result = Physics.tryHit(ball, targetX, angle, strength, false);
        swingTimer = 0.25;
        reactionTimer = 0.15;
        if (result && result.type === 'hit') {
          SFX.hit();
          return { type: 'hit' };
        }
      }
    }
    return null;
  }

  return { update, get x() { return targetX; }, get arm() { return arm; } };
})();