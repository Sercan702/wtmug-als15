const App = (() => {
  let mode = null;

  function showScreen(id) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById(id).classList.add('active');
  }

  async function init() {
    if ('serviceWorker' in navigator) {
      try { await navigator.serviceWorker.register('./sw.js'); } catch(e) { console.warn(e); }
    }

    Renderer.init(document.getElementById('game-canvas'));

    if (typeof DeviceOrientationEvent === 'undefined') {
      document.getElementById('sensor-status').textContent =
        '⚠️ Sensör yok — fare/klavye yedek aktif';
    }

    Sensors.onHit((s, a, p) => Game.handleHit(s, a, p));

    document.getElementById('btn-single').onclick = onSinglePlayer;
    document.getElementById('btn-host').onclick = onHost;
    document.getElementById('btn-join').onclick = () => { SFX.unlock(); showScreen('screen-join'); };
    document.getElementById('btn-cancel-host').onclick = () => { P2P.disconnect(); showScreen('screen-menu'); };
    document.getElementById('btn-cancel-join').onclick = () => {
      stopScan();
      P2P.disconnect();
      showScreen('screen-menu');
    };
    document.getElementById('btn-connect').onclick = () => {
      const id = document.getElementById('input-room').value.trim();
      if (id) connectGuest(id);
    };
    document.getElementById('btn-scan').onclick = startScan;

    document.getElementById('btn-calibrate').onclick = () => {
      Sensors.calibrate();
      SFX.unlock();
      if (mode === 'p2p') P2P.send({ t: 'calib-done' });
      startMatch();
    };
    document.getElementById('btn-calib-skip').onclick = () => {
      SFX.unlock();
      if (mode === 'p2p') P2P.send({ t: 'calib-done' });
      startMatch();
    };

    document.getElementById('btn-calib-ingame').onclick = () => {
      Sensors.calibrate();
      SFX.vibrate(50);
    };

    document.getElementById('btn-replay').onclick = () => {
      if (mode === 'p2p') {
        P2P.send({ t: 'rematch' });
        Game.start(mode);
      } else {
        Game.start(mode);
      }
    };
    document.getElementById('btn-menu').onclick = () => {
      Game.stop();
      P2P.disconnect();
      showScreen('screen-menu');
    };

    P2P.onMessage(msg => {
      if (msg.t === 'calib-done') {
        const calibActive = document.getElementById('screen-calib').classList.contains('active');
        if (calibActive) startMatch();
      } else {
        Game.handleMessage(msg);
      }
    });
    P2P.onOpen(() => {
      showScreen('screen-calib');
    });
    P2P.onClose(() => {
      if (mode === 'p2p') {
        alert('Bağlantı koptu');
        Game.stop();
        showScreen('screen-menu');
      }
    });
  }

  async function onSinglePlayer() {
    SFX.unlock();
    mode = 'bot';
    const ok = await Sensors.requestPermission();
    if (!ok) {
      document.getElementById('sensor-status').textContent =
        'Sensör izni yok — fare/dokunmatik kullan';
    }
    showScreen('screen-calib');
  }

  async function onHost() {
    SFX.unlock();
    mode = 'p2p';
    try {
      const id = await P2P.initHost();
      document.getElementById('room-id').textContent = id;
      try {
        await QRCode.toCanvas(document.getElementById('qr-canvas'), id, {
          width: 220, margin: 1, color: { dark: '#0a0a1a', light: '#ffffff' }
        });
      } catch(e) { console.warn('QR oluşturulamadı', e); }
      showScreen('screen-host');
    } catch (e) {
      alert('Oda kurulamadı: ' + (e.message || e));
      showScreen('screen-menu');
    }
  }

  async function connectGuest(id) {
    SFX.unlock();
    mode = 'p2p';
    try {
      await P2P.initGuest(id);
      await Sensors.requestPermission();
    } catch (e) {
      alert('Bağlantı hatası: ' + (e.message || e));
      P2P.disconnect();
      showScreen('screen-menu');
    }
  }

  let scanStream = null;
  let scanRAF = null;

  async function startScan() {
    const container = document.getElementById('scanner');
    const video = document.getElementById('scan-video');
    container.classList.remove('hidden');
    try {
      scanStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' }
      });
      video.srcObject = scanStream;
      await video.play();

      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');

      const scan = () => {
        if (video.readyState === video.HAVE_ENOUGH_DATA) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          ctx.drawImage(video, 0, 0);
          try {
            const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const code = jsQR(img.data, img.width, img.height);
            if (code && code.data) {
              const id = code.data.trim();
              stopScan();
              document.getElementById('input-room').value = id;
              connectGuest(id);
              return;
            }
          } catch(e) {}
        }
        scanRAF = requestAnimationFrame(scan);
      };
      scan();
    } catch (e) {
      alert('Kamera hatası: ' + (e.message || e));
      container.classList.add('hidden');
    }
  }

  function stopScan() {
    if (scanRAF) { cancelAnimationFrame(scanRAF); scanRAF = null; }
    if (scanStream) {
      scanStream.getTracks().forEach(t => t.stop());
      scanStream = null;
    }
    document.getElementById('scanner').classList.add('hidden');
  }

  async function startMatch() {
    if (!Sensors.sensorAvailable) {
      await Sensors.requestPermission();
    }
    showScreen('screen-game');
    Game.start(mode);
  }

  return { init, showScreen, startMatch };
})();

window.addEventListener('DOMContentLoaded', App.init);