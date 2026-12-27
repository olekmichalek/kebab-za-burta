'use strict';
(function(root) {

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const PEER_PREFIX = 'kzb-m12-';
const ICE_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun2.l.google.com:19302' },
  { urls: 'stun:stun.cloudflare.com:3478' },
  { urls: 'stun:global.stun.twilio.com:3478' }
];

function normalizeCode(raw) {
  return String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
}
function validCode(code) {
  return /^[A-Z0-9]{4,8}$/.test(code);
}
function makeCode() {
  let out = '';
  for (let i = 0; i < 6; i++) out += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  return out;
}
function inviteUrlFor(code) {
  const base = location.origin && location.origin !== 'null'
    ? location.origin + location.pathname
    : location.href.split('#')[0];
  return base + '#' + code;
}

function waitForPeerLib(timeoutMs = 7000) {
  return new Promise((resolve, reject) => {
    if (typeof root.Peer === 'function') { resolve(root.Peer); return; }
    const start = Date.now();
    const timer = setInterval(() => {
      if (typeof root.Peer === 'function') { clearInterval(timer); resolve(root.Peer); return; }
      if (Date.now() - start > timeoutMs) {
        clearInterval(timer);
        reject(new Error('Nie udało się załadować biblioteki WebRTC (PeerJS). Sprawdź połączenie z internetem lub AdBlock.'));
      }
    }, 80);
  });
}

// Host session: runs GameEngine locally at 40Hz + accepts up to 3 WebRTC guests over PeerJS.
class P2PHostSocket {
  constructor(requestedCode) {
    this.readyState = 0;
    this.onopen = null;
    this.onmessage = null;
    this.onclose = null;
    this.onstatus = null;
    this.roomCode = validCode(requestedCode) ? requestedCode : makeCode();
    this.engine = new root.GameEngine();
    this.peer = null;
    this.loop = null;
    this.step = 0;
    this.lastMs = 0;
    this.acc = 0;
    this.closed = false;
    this.localPeer = {
      dead: false,
      player: null,
      send: msg => {
        if (!this.closed && this.onmessage) this.onmessage({ data: msg });
      },
      kick: reason => {
        if (!this.closed && this.onmessage) this.onmessage({ data: JSON.stringify({ err: reason }) });
        this.close();
      },
      close: () => { this.close(); }
    };
    this._boot(0);
  }
  _emitStatus(text) { if (this.onstatus) this.onstatus(text); }
  async _boot(attempt) {
    try {
      this._emitStatus('Łączenie z serwerem sygnałowym P2P…');
      const PeerCtor = await waitForPeerLib();
      if (this.closed) return;
      const peerId = PEER_PREFIX + this.roomCode;
      const peer = new PeerCtor(peerId, { debug: 0, config: { iceServers: ICE_SERVERS } });
      this.peer = peer;
      const openTimer = setTimeout(() => {
        if (this.readyState === 0 && !this.closed) {
          this._fail('Serwer sygnałowy P2P nie odpowiada. Spróbuj ponownie za chwilę.');
        }
      }, 12000);

      peer.on('open', () => {
        clearTimeout(openTimer);
        if (this.closed) { try { peer.destroy(); } catch {} return; }
        this.readyState = 1;
        this._startTick();
        if (this.onopen) this.onopen();
      });

      peer.on('connection', conn => this._acceptGuest(conn));

      peer.on('disconnected', () => {
        if (!this.closed && this.peer === peer && !peer.destroyed) {
          setTimeout(() => {
            try { if (!this.closed && !peer.destroyed && peer.disconnected) peer.reconnect(); } catch {}
          }, 1500);
        }
      });

      peer.on('error', err => {
        clearTimeout(openTimer);
        if (this.closed) return;
        if (err && err.type === 'unavailable-id' && this.readyState === 0 && attempt < 2) {
          try { peer.destroy(); } catch {}
          this.roomCode = makeCode();
          this._boot(attempt + 1);
          return;
        }
        if (this.readyState === 0) {
          this._fail('Nie udało się założyć pokoju P2P (' + (err?.type || 'błąd sieci') + ').');
        }
      });
    } catch (e) {
      this._fail(e.message || 'Nie udało się uruchomić pokoju online.');
    }
  }
  _fail(msg) {
    if (this.closed) return;
    if (this.onmessage) this.onmessage({ data: JSON.stringify({ err: msg }) });
    this.close();
  }
  _startTick() {
    this.lastMs = performance.now();
    this.acc = 0;
    this.step = 0;
    this.loop = setInterval(() => {
      if (this.closed) return;
      const now = performance.now();
      const dt = Math.min(0.1, Math.max(0, (now - this.lastMs) / 1000));
      this.lastMs = now;
      this.acc += dt;
      while (this.acc >= 0.025) {
        this.engine.tick(0.025);
        this.acc -= 0.025;
      }
      const fast = this.engine.phase === 'play' || this.engine.phase === 'count';
      if (this.engine.players.length > 0 && (this.engine.dirty || (++this.step % (fast ? 2 : 10)) === 0)) {
        const snap = this.engine.packet();
        const isDirty = this.engine.dirty;
        this.engine.dirty = false;
        for (const p of this.engine.players) {
          if (p.peer && !p.peer.dead) p.peer.send(snap, isDirty);
        }
      }
    }, 25);
  }
  _acceptGuest(conn) {
    if (this.closed) { try { conn.close(); } catch {} return; }
    let joined = false;
    let msgCount = 0;
    let windowStart = performance.now();
    const remotePeer = {
      dead: false,
      player: null,
      send: (msg, important = true) => {
        if (remotePeer.dead || !conn.open) return;
        const dc = conn.dataChannel;
        if (!important && dc && dc.bufferedAmount > 65536) return;
        try { conn.send(msg); } catch { remotePeer.close(); }
      },
      kick: reason => {
        try { if (conn.open) conn.send(JSON.stringify({ err: reason })); } catch {}
        remotePeer.close();
      },
      close: () => {
        if (remotePeer.dead) return;
        remotePeer.dead = true;
        try { conn.close(); } catch {}
      }
    };

    const drop = () => {
      remotePeer.dead = true;
      if (remotePeer.player && remotePeer.player.peer === remotePeer) {
        this.engine.left(remotePeer.player);
      }
    };

    conn.on('data', raw => {
      if (this.closed || remotePeer.dead) return;
      const s = typeof raw === 'string' ? raw : '';
      if (!s || s.length > 512) return;
      const now = performance.now();
      if (now - windowStart > 1000) { msgCount = 0; windowStart = now; }
      if (++msgCount > 120) { remotePeer.close(); return; }

      if (!joined) {
        const parts = s.split('|');
        if (parts.length !== 5 || parts[0] !== 'join' || normalizeCode(parts[1]) !== this.roomCode) {
          remotePeer.kick('Nieprawidłowy kod pokoju. Poproś gospodarza o aktualny link.');
          return;
        }
        const err = this.engine.join(remotePeer, false, parts[2], parts[3], parts[4]);
        if (err) { remotePeer.kick(err); return; }
        joined = true;
        const url = inviteUrlFor(this.roomCode);
        remotePeer.send(JSON.stringify({
          self: remotePeer.player.id,
          reconnect: remotePeer.player.key,
          roomCode: this.roomCode,
          invites: [url],
          inviteList: [{ url, label: 'Pokój #' + this.roomCode + ' (Online P2P)' }]
        }), true);
        remotePeer.send(this.engine.packet(), true);
        this.engine.dirty = true;
        return;
      }
      if (s === 'ping') { remotePeer.send('{"pong":1}', true); return; }
      if (remotePeer.player && remotePeer.player.peer === remotePeer) {
        this.engine.input(remotePeer.player, s);
      }
    });
    conn.on('close', drop);
    conn.on('error', drop);
  }
  send(s) {
    if (this.closed || this.readyState !== 1) return;
    if (s === 'ping') {
      if (this.onmessage) this.onmessage({ data: '{"pong":1}' });
      return;
    }
    if (!this.localPeer.player) {
      const parts = s.split('|');
      if (parts.length === 5 && parts[0] === 'join') {
        const err = this.engine.join(this.localPeer, true, parts[2], parts[3], parts[4]);
        if (err) { this._fail(err); return; }
        const url = inviteUrlFor(this.roomCode);
        if (this.onmessage) {
          this.onmessage({
            data: JSON.stringify({
              self: this.localPeer.player.id,
              reconnect: this.localPeer.player.key,
              roomCode: this.roomCode,
              invites: [url],
              inviteList: [{ url, label: 'Pokój #' + this.roomCode + ' (Online P2P)' }]
            })
          });
          this.onmessage({ data: this.engine.packet() });
        }
        this.engine.dirty = true;
      }
      return;
    }
    if (s === 'leave') { this.close(); return; }
    this.engine.input(this.localPeer.player, s);
  }
  close() {
    if (this.closed) return;
    this.closed = true;
    this.readyState = 3;
    if (this.loop) { clearInterval(this.loop); this.loop = null; }
    for (const p of this.engine.players) {
      if (p.peer && p.peer !== this.localPeer && p.peer.kick) {
        p.peer.kick('Gospodarz zamknął pokój.');
      }
    }
    if (this.peer) { try { this.peer.destroy(); } catch {} this.peer = null; }
    if (this.onclose) this.onclose();
  }
}

// Guest session: connects via PeerJS WebRTC DataChannel to host's room code.
class P2PGuestSocket {
  constructor(roomCode) {
    this.readyState = 0;
    this.onopen = null;
    this.onmessage = null;
    this.onclose = null;
    this.onstatus = null;
    this.roomCode = normalizeCode(roomCode);
    this.peer = null;
    this.conn = null;
    this.closed = false;
    this._boot();
  }
  _emitStatus(text) { if (this.onstatus) this.onstatus(text); }
  async _boot() {
    if (!validCode(this.roomCode)) {
      this._fail('Wpisz poprawny kod pokoju (np. 6 znaków od kapitana).');
      return;
    }
    try {
      this._emitStatus('Łączę z pokojem #' + this.roomCode + '…');
      const PeerCtor = await waitForPeerLib();
      if (this.closed) return;
      const peer = new PeerCtor(undefined, { debug: 0, config: { iceServers: ICE_SERVERS } });
      this.peer = peer;
      let opened = false;
      const timer = setTimeout(() => {
        if (!opened && !this.closed) {
          this._fail('Nie udało się połączyć z pokojem #' + this.roomCode + '. Sprawdź kod i czy gospodarz ma otwartą kartę gry.');
        }
      }, 13000);

      peer.on('open', () => {
        if (this.closed) { try { peer.destroy(); } catch {} return; }
        this._emitStatus('Nawiązywanie połączenia P2P z gospodarzem…');
        const conn = peer.connect(PEER_PREFIX + this.roomCode, { reliable: true, serialization: 'raw' });
        this.conn = conn;
        conn.on('open', () => {
          clearTimeout(timer);
          if (this.closed) { try { conn.close(); } catch {} return; }
          opened = true;
          this.readyState = 1;
          if (this.onopen) this.onopen();
        });
        conn.on('data', raw => {
          if (this.closed || !this.onmessage) return;
          const s = typeof raw === 'string' ? raw : '';
          if (s) this.onmessage({ data: s });
        });
        conn.on('close', () => { clearTimeout(timer); this.close(); });
        conn.on('error', () => {
          clearTimeout(timer);
          if (!opened) this._fail('Błąd połączenia WebRTC z pokojem #' + this.roomCode + '.');
          else this.close();
        });
      });

      peer.on('error', err => {
        clearTimeout(timer);
        if (this.closed) return;
        if (!opened) {
          const msg = err && err.type === 'peer-unavailable'
            ? 'Nie znaleziono pokoju #' + this.roomCode + '. Sprawdź kod lub poproś kapitana o nowy link.'
            : 'Błąd połączenia P2P (' + (err?.type || 'sieć') + '). Sprawdź internet lub zaporę.';
          this._fail(msg);
        } else {
          this.close();
        }
      });
    } catch (e) {
      this._fail(e.message || 'Nie udało się uruchomić połączenia P2P.');
    }
  }
  _fail(msg) {
    if (this.closed) return;
    if (this.onmessage) this.onmessage({ data: JSON.stringify({ err: msg }) });
    this.close();
  }
  send(s) {
    if (this.closed || this.readyState !== 1 || !this.conn || !this.conn.open) return;
    try { this.conn.send(s); } catch { this.close(); }
  }
  close() {
    if (this.closed) return;
    this.closed = true;
    this.readyState = 3;
    if (this.conn) { try { this.conn.close(); } catch {} this.conn = null; }
    if (this.peer) { try { this.peer.destroy(); } catch {} this.peer = null; }
    if (this.onclose) this.onclose();
  }
}

root.KzbNet = {
  normalizeCode,
  validCode,
  makeCode,
  inviteUrlFor,
  createHost: code => new P2PHostSocket(code),
  createGuest: code => new P2PGuestSocket(code)
};
})(typeof window !== 'undefined' ? window : globalThis);
