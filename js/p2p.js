const P2P = (() => {
  let peer = null, conn = null;
  let isHost = false;
  let myId = null;
  let onMessageCb = null;
  let onOpenCb = null;
  let onCloseCb = null;

  function generateId() {
    return 'pp-' + Math.random().toString(36).substr(2, 6).toLowerCase();
  }

  function initHost() {
    return new Promise((resolve, reject) => {
      isHost = true;
      myId = generateId();
      peer = new Peer(myId, { debug: 1 });

      const timeout = setTimeout(() => reject(new Error('Sunucu yanıt vermedi')), 12000);

      peer.on('open', id => {
        clearTimeout(timeout);
        myId = id;
        resolve(id);
      });
      peer.on('error', err => {
        clearTimeout(timeout);
        reject(err);
      });
      peer.on('connection', c => {
        if (conn && conn.open) { c.close(); return; }
        conn = c;
        setupConn();
      });
    });
  }

  function initGuest(hostId) {
    return new Promise((resolve, reject) => {
      isHost = false;
      peer = new Peer({ debug: 1 });

      const timeout = setTimeout(() => reject(new Error('Bağlantı zaman aşımı')), 15000);

      peer.on('open', id => {
        myId = id;
        conn = peer.connect(hostId, { reliable: true });
        setupConn(
          () => { clearTimeout(timeout); resolve(); },
          err => { clearTimeout(timeout); reject(err); }
        );
      });
      peer.on('error', err => {
        clearTimeout(timeout);
        reject(err);
      });
    });
  }

  function setupConn(resolve, reject) {
    conn.on('open', () => {
      if (onOpenCb) onOpenCb();
      if (resolve) resolve();
    });
    conn.on('data', data => { if (onMessageCb) onMessageCb(data); });
    conn.on('error', err => { if (reject) reject(err); });
    conn.on('close', () => { if (onCloseCb) onCloseCb(); });
  }

  function send(msg) {
    if (conn && conn.open) {
      try { conn.send(msg); } catch(e) { console.warn('Gönderim hatası', e); }
    }
  }

  function onMessage(cb) { onMessageCb = cb; }
  function onOpen(cb) { onOpenCb = cb; }
  function onClose(cb) { onCloseCb = cb; }

  function disconnect() {
    if (conn) { try { conn.close(); } catch(e){} }
    if (peer) { try { peer.destroy(); } catch(e){} }
    conn = null; peer = null;
  }

  return {
    initHost, initGuest, send, onMessage, onOpen, onClose, disconnect,
    get isHost() { return isHost; },
    get myId() { return myId; },
    get connected() { return conn && conn.open; }
  };
})();