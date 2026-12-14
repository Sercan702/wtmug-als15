const Sensors = (() => {
  let calibration = { beta: 0, gamma: 0 };
  let lastOrientation = { beta: 0, gamma: 0 };
  let lastHitTime = 0;
  let onHitCallback = null;
  let attached = false;

  const state = {
    paddlePos: 0.5,
    paddleAngle: 0,
    forwardPush: 0,
    sensorAvailable: false
  };

  async function requestPermission() {
    let granted = true;
    try {
      if (typeof DeviceOrientationEvent !== 'undefined' &&
          typeof DeviceOrientationEvent.requestPermission === 'function') {
        const r = await DeviceOrientationEvent.requestPermission();
        if (r !== 'granted') granted = false;
      }
      if (typeof DeviceMotionEvent !== 'undefined' &&
          typeof DeviceMotionEvent.requestPermission === 'function') {
        try { await DeviceMotionEvent.requestPermission(); } catch(e){}
      }
    } catch(e) { granted = false; }

    if (granted) attachSensors();
    attachFallback();
    return granted;
  }

  function attachSensors() {
    if (attached) return;
    attached = true;
    window.addEventListener('deviceorientation', onOrient, true);
    window.addEventListener('devicemotion', onMotion, true);
  }

  function attachFallback() {
    const moveHandler = e => {
      if (state.sensorAvailable) return;
      const cx = e.clientX != null ? e.clientX : (e.touches && e.touches[0] ? e.touches[0].clientX : null);
      if (cx == null) return;
      state.paddlePos = Math.max(0.02, Math.min(0.98, cx / window.innerWidth));
      updateIndicator();
    };
    const hitHandler = () => {
      if (state.sensorAvailable) return;
      const now = performance.now();
      if (now - lastHitTime < 350) return;
      lastHitTime = now;
      if (onHitCallback) onHitCallback(0.75, 0, state.paddlePos);
    };
    window.addEventListener('mousemove', moveHandler);
    window.addEventListener('touchmove', moveHandler, { passive: true });
    window.addEventListener('mousedown', hitHandler);
    window.addEventListener('touchstart', e => {
      if (state.sensorAvailable) return;
      const cx = e.touches && e.touches[0] ? e.touches[0].clientX : null;
      if (cx != null) state.paddlePos = Math.max(0.02, Math.min(0.98, cx / window.innerWidth));
      hitHandler();
    }, { passive: true });

    window.addEventListener('keydown', e => {
      if (state.sensorAvailable) return;
      if (e.key === 'ArrowLeft')  { state.paddlePos = Math.max(0.02, state.paddlePos - 0.05); updateIndicator(); }
      if (e.key === 'ArrowRight') { state.paddlePos = Math.min(0.98, state.paddlePos + 0.05); updateIndicator(); }
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); hitHandler(); }
    });
  }

  function onOrient(e) {
    if (e.beta == null || e.gamma == null) return;
    state.sensorAvailable = true;

    const rawBeta = e.beta;
    const rawGamma = e.gamma;
    lastOrientation = { beta: rawBeta, gamma: rawGamma };

    const g = rawGamma - calibration.gamma;
    const b = rawBeta - calibration.beta;

    const angle = (screen.orientation && screen.orientation.angle) || window.orientation || 0;
    let lateral, tilt;

    if (angle === 90) {
      lateral = b;
      tilt = -g;
    } else if (angle === -90 || angle === 270) {
      lateral = -b;
      tilt = g;
    } else {
      lateral = g;
      tilt = b;
    }

    const lateralNorm = Math.max(-1, Math.min(1, lateral / 40));
    state.paddlePos = Math.max(0.02, Math.min(0.98, 0.5 + lateralNorm * 0.42));
    state.paddleAngle = Math.max(-1, Math.min(1, tilt / 55));

    updateIndicator();
  }

  function onMotion(e) {
    const accel = e.acceleration;
    if (!accel) return;
    state.sensorAvailable = true;

    const push = Math.max(0, Math.abs(accel.y || 0));
    state.forwardPush = push;

    const now = performance.now();
    if (push > 8 && now - lastHitTime > 350) {
      lastHitTime = now;
      const strength = Math.min(1, push / 25);
      if (onHitCallback) onHitCallback(strength, state.paddleAngle, state.paddlePos);
    }
  }

  function updateIndicator() {
    const ind = document.getElementById('paddle-indicator');
    if (ind) ind.style.left = (state.paddlePos * 100) + '%';
  }

  function calibrate() {
    calibration.beta = lastOrientation.beta;
    calibration.gamma = lastOrientation.gamma;
  }

  function onHit(cb) { onHitCallback = cb; }

  return {
    requestPermission,
    calibrate,
    onHit,
    state,
    get sensorAvailable() { return state.sensorAvailable; }
  };
})();