'use strict';
(function(root) {

const CALLS = ['KWA KWA!', 'Do steru!', 'Rzuć mi!', 'RATUNKU!'];
const PORTS = ['Bananowo', 'Ostra Góra', 'Hotel Perła', 'Disco Molo', 'Zatoka Fok', 'Krabowo'];
const CAST_NAMES = ['Rozbitek Mietek', 'Kaczka Rozbitka', 'Turysta z materaca', 'Kucharz bez tratwy', 'Zgubiony kurier'];
const STOPS = [[-346, -126], [-173, -126], [0, -126], [173, -126], [346, -126], [-346, 130], [0, 130], [346, 130]];
const DOCKS = [[150, 138], [684, 126], [1240, 142], [1240, 500], [720, 520], [156, 504]];
const ROCKS = [[319, 214], [410, 455], [920, 180], [1072, 392], [548, 318], [809, 421], [231, 349], [1194, 271], [990, 515], [475, 101], [79, 310], [853, 290]];
const WHIRL = [[413, 330], [1003, 297]];
const BOXES = [[120, 226], [309, 408], [460, 170], [610, 423], [745, 237], [915, 364], [1095, 222], [1286, 372], [1045, 484], [343, 100], [510, 507], [834, 503]];
const CAST_SPOTS = [[280, 280], [540, 195], [860, 210], [1110, 285], [640, 375], [875, 455], [265, 450], [1110, 445]];

function round2(v) { return Math.round(v * 100) / 100; }
function len(x, y) { return Math.hypot(x, y); }
function cap(x, a, b) { return Math.max(a, Math.min(b, x)); }
function num(s, minV, maxV) {
  const n = parseInt(s, 10);
  return Number.isFinite(n) ? Math.max(minV, Math.min(maxV, n)) : minV;
}
function randInt(maxExclusive) { return Math.floor(Math.random() * maxExclusive); }
function randRange(minIncl, maxExcl) { return minIncl + Math.floor(Math.random() * (maxExcl - minIncl)); }
function randomToken(bytes = 12) {
  let out = '';
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const arr = new Uint8Array(bytes);
    crypto.getRandomValues(arr);
    for (let i = 0; i < arr.length; i++) out += arr[i].toString(16).padStart(2, '0');
    return out;
  }
  for (let i = 0; i < bytes * 2; i++) out += randInt(16).toString(16);
  return out;
}

class Player {
  constructor(id, owner, name, hat) {
    this.peer = null;
    this.key = randomToken(12);
    this.owner = owner;
    this.id = id;
    this.name = name;
    this.hat = hat;
    this.team = 0;
    this.hand = 0;
    this.sold = 0;
    this.fell = 0;
    this.ko = 0;
    this.fix = 0;
    this.bluff = 0;
    this.vote = -1;
    this.jobs = 0;
    this.boxes = 0;
    this.rescues = 0;
    this.online = true;
    this.gone = 0;
    this.ax = 0; this.ay = 0;
    this.vx = 0; this.vy = 0;
    this.fx = 1; this.fy = 0;
    this.x = 0; this.y = 0;
    this.wet = 0; this.bubble = 0;
    this.stun = 0; this.cd = 0; this.sayCd = 0; this.useCd = 0;
    this.inv = 0; this.quiet = 0; this.ammo = 0; this.lastHit = 0;
    this.by = -1;
    this.mark = '';
    this.spawn();
  }
  spawn() {
    this.x = -237 + this.id * 158;
    this.y = 20 + 30 * (this.id % 2);
    this.vx = this.vy = this.ax = this.ay = this.wet = this.cd = this.stun = this.ammo = 0;
    this.inv = 1.6;
    this.by = -1;
    this.hand = 0;
    this.fx = this.id < 2 ? 1 : -1;
    this.fy = 0;
  }
  say(msg, duration = 1.7) { this.mark = msg; this.bubble = duration; }
  net() {
    return {
      id: this.id, name: this.name, hat: this.hat, team: this.team, hand: this.hand,
      sold: this.sold, fell: this.fell, ko: this.ko, fix: this.fix, bluff: this.bluff,
      vote: this.vote, jobs: this.jobs, boxes: this.boxes, rescues: this.rescues,
      online: this.online,
      gone: this.online ? 0 : Math.ceil(Math.max(0, this.gone)),
      x: round2(this.x), y: round2(this.y), fx: round2(this.fx), fy: round2(this.fy),
      walk: this.ax !== 0 || this.ay !== 0,
      wet: round2(this.wet), inv: round2(this.inv), cd: round2(this.cd), stun: round2(this.stun),
      say: this.bubble > 0 ? this.mark : ''
    };
  }
}

class Van {
  constructor(x = 700, y = 345, route = 0) {
    this.x = x; this.y = y;
    this.vx = 0; this.vy = 0; this.angle = 0;
    this.boost = 0; this.hit = 0; this.horn = 0; this.repair = 0; this.grill = 0;
    this.hp = 100; this.comboLeft = 0; this.stuck = 0;
    this.driver = -1; this.cash = 0; this.tips = 0; this.combo = 0;
    this.delivered = 0; this.orders = 0; this.goal = 0; this.route = route; this.rescues = 0;
    this.magnet = false; this.armor = false; this.skates = false;
    this.tickets = [];
    this.shots = [];
    this.hazards = [];
    this.eventIn = 15; this.crash = 0; this.immune = 0; this.boosting = 0; this.rest = 0;
    this.perk = -1; this.perkTime = 0;
  }
  net(handicap) {
    return {
      x: round2(this.x), y: round2(this.y), vx: round2(this.vx), vy: round2(this.vy), angle: round2(this.angle),
      boost: round2(this.boost), hit: round2(this.hit), horn: round2(this.horn), hp: round2(this.hp),
      repair: round2(this.repair), grill: round2(this.grill), stuck: round2(this.stuck),
      driver: this.driver, cash: this.cash, tips: this.tips, combo: this.combo,
      delivered: this.delivered, orders: this.orders, goal: this.goal, rescues: this.rescues,
      magnet: this.magnet, armor: this.armor, skates: this.skates, handicap,
      perk: this.perk, perkTime: round2(this.perkTime),
      tickets: this.tickets.map(o => ({
        id: o.id, claim: o.claim, recipe: o.recipe, port: o.port, price: o.price,
        client: o.client, max: o.max, left: round2(o.left), loaded: o.loaded, fake: o.fake, vip: o.vip
      })),
      shots: this.shots.map(s => ({ x: round2(s.x), y: round2(s.y), t: round2(s.t), hand: s.hand, floor: s.floor })),
      hazards: this.hazards.map(h => ({ x: round2(h.x), y: round2(h.y), time: round2(h.time), type: h.type }))
    };
  }
}

class GameEngine {
  constructor() {
    this.players = [];
    this.dirty = false;
    this.phase = 'lobby';
    this.lead = -1;
    this.mode = 0;
    this.pace = 1;
    this.day = 1;
    this.serial = 0;
    this.ticketSerial = 0;
    this.round = 0;
    this.upgrade = -1;
    this.forfeitWinner = -1;
    this.clock = 0;
    this.elapsed = 0;
    this.castIn = 22;
    this.paused = false;
    this.success = false;
    this.vans = [new Van()];
    this.castaway = { x: 0, y: 0, left: 0, max: 0, active: false, name: '' };
    this.news = [];
    this.timers = new Array(BOXES.length).fill(0);
  }
  get onlineCount() { return this.players.filter(p => p.online).length; }
  teamCount(team) { return this.players.filter(p => p.online && p.team === team).length; }
  isHandicapped(team) { return this.mode === 1 && this.teamCount(team) === 1 && this.teamCount(1 - team) >= 2; }
  event(kind, text, team = -1, who = -1) {
    this.news.push({ id: ++this.serial, team, who, kind, text });
    if (this.news.length > 12) this.news.shift();
    this.dirty = true;
  }
  packetObj() {
    const boxes = [];
    for (let i = 0; i < this.timers.length; i++) if (this.timers[i] <= 0) boxes.push(i);
    return {
      phase: this.phase, lead: this.lead, mode: this.mode, pace: this.pace,
      day: this.day, round: this.round, upgrade: this.upgrade, forfeitWinner: this.forfeitWinner,
      clock: round2(this.clock), elapsed: round2(this.elapsed),
      paused: this.paused, success: this.success,
      castaway: this.castaway.active ? {
        x: round2(this.castaway.x), y: round2(this.castaway.y),
        left: round2(this.castaway.left), max: round2(this.castaway.max), name: this.castaway.name
      } : null,
      players: this.players.map(p => p.net()),
      vans: this.vans.map((v, i) => v.net(this.isHandicapped(i))),
      news: this.news.slice(),
      boxes
    };
  }
  packet() { return JSON.stringify(this.packetObj()); }
  clearClaims(playerId) {
    for (const v of this.vans) for (const t of v.tickets) if (t.claim === playerId) t.claim = -1;
  }
  sanitizeName(nick, id) {
    let name = '';
    for (const ch of String(nick || '')) {
      if (/[\p{L}\p{N} _-]/u.test(ch)) name += ch;
      if (name.length >= 14) break;
    }
    name = name.trim();
    if (!name) name = 'Kaczor ' + (id + 1);
    if (this.players.some(z => z.name === name)) name += ' ' + (id + 1);
    return name;
  }
  join(peer, owner, nick, look, key) {
    let p = null;
    if (key) p = this.players.find(z => z.key === key && z.owner === owner) || null;
    if (!p && owner) p = this.players.find(z => z.owner && !z.online) || null;
    if (p) {
      const wasOffline = !p.online;
      const oldPeer = p.peer;
      p.peer = peer; peer.player = p; p.gone = 0; p.online = true;
      if (owner) this.lead = p.id;
      if (oldPeer && oldPeer !== peer && oldPeer.kick) oldPeer.kick('Przejęto sesję w innym oknie.');
      if (wasOffline) this.event('join', p.name + ' wraca na pokład!', -1, p.id);
      this.dirty = true;
      return null;
    }
    if (owner && this.players.some(z => z.owner && z.online)) {
      return 'Kapitan już gra w innym oknie. Do drugiej karty użyj linku dla ekipy.';
    }
    if (this.players.length >= 4) return 'Komplet na pokładzie! W pokoju są już 4 kaczki.';
    if (!owner && this.lead < 0) return 'Gospodarz jeszcze nie wszedł do pokoju.';
    let id = 0;
    for (let z = 0; z < 4; z++) {
      if (this.players.every(a => a.id !== z)) { id = z; break; }
    }
    const name = this.sanitizeName(nick, id);
    p = new Player(id, owner, name, num(look, 0, 3));
    if (this.mode === 1) {
      const c0 = this.players.filter(z => z.team === 0).length;
      const c1 = this.players.filter(z => z.team === 1).length;
      p.team = c0 <= c1 ? 0 : 1;
    }
    p.spawn();
    this.players.push(p);
    if (this.lead < 0 || owner) this.lead = id;
    p.peer = peer; peer.player = p; p.gone = 0; p.online = true;
    this.event('join', name + ' wskakuje na pokład!', -1, p.id);
    return null;
  }
  left(p) {
    p.online = false; p.peer = null; p.ax = 0; p.ay = 0;
    p.gone = this.phase === 'lobby' ? 6 : 25;
    for (const v of this.vans) if (v.driver === p.id) v.driver = -1;
    this.clearClaims(p.id);
    if (this.phase === 'play' || this.phase === 'count') {
      this.event('join', p.name + ' stracił zasięg… (czeka 25 s)', -1, p.id);
    }
    this.dirty = true;
  }
  remove(p) {
    for (const v of this.vans) if (v.driver === p.id) v.driver = -1;
    this.clearClaims(p.id);
    const idx = this.players.indexOf(p);
    if (idx >= 0) this.players.splice(idx, 1);
    if (this.lead === p.id) {
      const sorted = [...this.players].sort((a, b) => (b.owner - a.owner) || (b.online - a.online));
      this.lead = sorted.length ? sorted[0].id : -1;
      this.paused = false;
    }
    if (this.players.length === 0) {
      this.lobby(); this.news = []; this.mode = 0; return;
    }
    this.event('join', p.name + ' opuszcza pokład.');
    if (this.mode === 1 && (this.phase === 'play' || this.phase === 'count')) {
      const t0 = this.players.filter(z => z.team === 0).length;
      const t1 = this.players.filter(z => z.team === 1).length;
      if (t0 === 0 || t1 === 0) {
        this.forfeitWinner = t0 > 0 ? 0 : 1;
        this.finish(true, (this.forfeitWinner === 0 ? 'Czerwoni' : 'Niebiescy') + ' wygrywają walkowerem — rywale opuścili wyścig!');
      }
    } else if (this.mode === 0 && (this.phase === 'play' || this.phase === 'count') && this.players.length === 1) {
      this.event('join', 'Zostałeś sam na pokładzie — możesz dokończyć zmianę lub wrócić do pokoju.');
    }
  }
  lobby() {
    this.phase = 'lobby'; this.clock = 0; this.elapsed = 0; this.day = 1;
    this.paused = false; this.upgrade = -1; this.forfeitWinner = -1;
    this.castaway.active = false;
    this.vans = this.mode === 1 ? [new Van(), new Van()] : [new Van()];
    for (const p of this.players) { p.spawn(); p.vote = -1; p.bubble = 0; }
    this.dirty = true;
  }
  target(n) {
    const crew = Math.max(2, n);
    const raw = (180 + 95 * (crew - 1)) + (this.day - 1) * (65 + 22 * crew);
    const mult = this.pace === 0 ? 0.80 : this.pace === 2 ? 1.18 : 1.0;
    return Math.round(raw * mult / 5) * 5;
  }
  input(p, s) {
    if (!s || s.length > 48) return;
    if (s === 'leave') {
      const peer = p.peer;
      this.left(p); this.remove(p);
      if (peer && peer.close) peer.close();
      return;
    }
    if (s.startsWith('i|')) {
      const xy = s.split('|');
      if (xy.length === 3) { p.ax = num(xy[1], -100, 100) / 100; p.ay = num(xy[2], -100, 100) / 100; p.quiet = 0; }
      return;
    }
    if (s.startsWith('say') && p.sayCd <= 0) {
      p.say(CALLS[num(s.slice(3), 0, 3)]); p.sayCd = 1;
      this.event('quack', '', p.team, p.id); return;
    }
    if (s === 'home' && p.id === this.lead) { this.lobby(); return; }
    if (s === 'pause' && p.id === this.lead && this.phase === 'play') { this.paused = !this.paused; this.dirty = true; return; }
    if (this.phase === 'lobby') {
      if (s.startsWith('hat')) { p.hat = num(s.slice(3), 0, 3); this.dirty = true; return; }
      if (s.startsWith('pace') && p.id === this.lead) { this.pace = num(s.slice(4), 0, 2); this.dirty = true; return; }
      if (s.startsWith('mode') && p.id === this.lead) {
        const reqMode = num(s.slice(4), 0, 2);
        if (reqMode === 2) { this.event('bad', 'Bitwa na sos to tryb poboczny — tymczasowo odłożony.'); return; }
        this.mode = reqMode;
        this.players.forEach((a, i) => { a.team = this.mode === 1 ? i % 2 : 0; });
        this.lobby(); return;
      }
      if (s.startsWith('swap') && this.mode === 1) {
        const q = this.players.find(z => z.id === num(s.slice(4), 0, 3));
        if (q && (q === p || p.id === this.lead)) {
          if (this.players.filter(z => z.team !== q.team).length < 2) q.team = 1 - q.team;
          else {
            const others = this.players.filter(z => z.team !== q.team);
            const other = others[others.length - 1];
            if (other) { other.team = q.team; q.team = 1 - q.team; }
          }
          this.dirty = true;
        }
        return;
      }
    }
    if (this.phase === 'lobby' || this.phase === 'end') {
      if (s === 'start' && p.id === this.lead) {
        if (this.onlineCount < 2) { this.event('bad', 'Tryb multiplayer wymaga co najmniej 2 graczy w pokoju.'); return; }
        if (this.mode === 1 && (this.teamCount(0) === 0 || this.teamCount(1) === 0)) {
          this.event('bad', 'Potrzeba co najmniej jednej kaczki w każdej ekipie.'); return;
        }
        this.day = 1; this.start();
      }
      return;
    }
    if (this.phase === 'vote' && s.startsWith('vote')) { p.vote = num(s.slice(4), 0, 2); this.dirty = true; return; }
    if (this.phase !== 'play' || this.paused) return;
    const v = this.vans[p.team];
    if (s.startsWith('claim|')) {
      const tid = parseInt(s.slice(6), 10);
      if (!Number.isFinite(tid)) return;
      const t = v.tickets.find(o => o.id === tid && !o.loaded);
      if (!t) return;
      if (t.claim === p.id) t.claim = -1;
      else {
        for (const o of v.tickets) if (o.claim === p.id) o.claim = -1;
        t.claim = p.id; p.say('Biorę to!', 1.2);
      }
      this.dirty = true; return;
    }
    if (p.wet > 0 || p.stun > 0) return;
    if (s.startsWith('aim|') && v.driver !== p.id && p.cd <= 0) {
      const pair = s.split('|');
      if (pair.length !== 3) return;
      const dx = num(pair[1], -1000, 1000), dy = num(pair[2], -1000, 1000);
      const dist = len(dx, dy);
      if (dist < 1) return;
      p.fx = dx / dist; p.fy = dy / dist;
      this.throwItem(p, v, true);
    } else if (s === 'act' && p.useCd <= 0) {
      p.useCd = 0.19;
      if (v.driver === p.id) this.drive(p, v);
      else this.useStation(p, v);
    } else if (s === 'drive' && p.useCd <= 0) {
      p.useCd = 0.2; this.drive(p, v);
    } else if (s === 'throw' && p.cd <= 0) {
      if (v.driver === p.id) {
        if (v.boost <= 0) { v.boost = 4; v.boosting = 0.8; this.event('boost', 'TURBO!', p.team, p.id); }
      } else this.throwItem(p, v, false);
    } else if (s === 'dash' && v.driver !== p.id && p.cd <= 0) {
      this.dash(p, v);
    } else if (s === 'honk' && v.horn <= 0 && v.driver === p.id) {
      this.honk(p, v);
    }
  }
  start() {
    this.phase = 'count'; this.clock = 3.2; this.elapsed = 0; this.paused = false;
    this.success = false; this.forfeitWinner = -1; this.round++; this.news = [];
    this.castaway.active = false; this.castIn = this.pace === 0 ? 20 : this.pace === 2 ? 20 : 23;
    if (this.day === 1) this.upgrade = -1;
    this.timers.fill(0);
    for (const p of this.players) {
      p.spawn(); p.bubble = p.useCd = p.sayCd = 0; p.vote = -1;
      if (this.day === 1) p.fell = p.ko = p.sold = p.jobs = p.boxes = p.bluff = p.fix = p.rescues = 0;
    }
    const countVans = this.mode === 1 ? 2 : 1;
    const oldVans = this.vans;
    this.vans = [];
    for (let k = 0; k < countVans; k++) {
      const old = oldVans[k] || new Van();
      const v = new Van(this.mode === 1 ? 625 + 150 * k : 700, 330, randInt(6));
      if (this.day > 1) {
        v.tips = old.tips; v.cash = old.cash; v.delivered = old.delivered; v.orders = old.orders; v.rescues = old.rescues;
        v.magnet = old.magnet || this.upgrade === 0;
        v.armor = old.armor || this.upgrade === 1;
        v.skates = old.skates || this.upgrade === 2;
      }
      this.vans.push(v);
      v.goal = v.cash + this.target(this.teamCount(k));
      this.addOrder(v, false, 0);
      this.addOrder(v, false, 1);
      this.addOrder(v, true, -1);
      if (this.teamCount(k) >= 3) this.addOrder(v, false, -2);
      v.eventIn = this.pace === 0 ? 17 : this.pace === 2 ? 9 : 13;
    }
    this.dirty = true;
  }
  finish(ok, message) {
    this.success = ok; this.paused = false; this.castaway.active = false;
    if (this.mode === 0 && this.day < 3 && ok) {
      this.phase = 'vote'; this.clock = 14;
      for (const p of this.players) p.vote = -1;
    } else {
      this.phase = 'end'; this.clock = 0;
    }
    this.event(ok ? 'cash' : 'bad', message);
  }
  vote() {
    const v = this.vans[0];
    const scores = [0, 0, 0];
    if (v.magnet) scores[0] = -100;
    if (v.armor) scores[1] = -100;
    if (v.skates) scores[2] = -100;
    for (const p of this.players) if (p.vote >= 0) scores[p.vote]++;
    const order = [0, 1, 2].map(i => ({ i, s: scores[i], r: Math.random() })).sort((a, b) => (b.s - a.s) || (a.r - b.r));
    this.upgrade = order[0].i;
    this.day++;
    this.start();
  }
  spawnCastaway() {
    let bestIdx = 0, bestMinDist = -1;
    const tries = CAST_SPOTS.length, offset = randInt(tries);
    for (let k = 0; k < tries; k++) {
      const i = (offset + k) % tries;
      const [sx, sy] = CAST_SPOTS[i];
      let minD = Infinity;
      for (const v of this.vans) minD = Math.min(minD, len(v.x - sx, v.y - sy));
      if (minD > 220) { bestIdx = i; break; }
      if (minD > bestMinDist) { bestMinDist = minD; bestIdx = i; }
    }
    this.castaway.x = CAST_SPOTS[bestIdx][0];
    this.castaway.y = CAST_SPOTS[bestIdx][1];
    this.castaway.max = this.pace === 2 ? 23 : 28;
    this.castaway.left = this.castaway.max;
    this.castaway.name = CAST_NAMES[randInt(CAST_NAMES.length)];
    this.castaway.active = true;
    this.event('box', 'Rozbitek na mapie! Uratuj go za +45 zł!');
  }
  addOrder(v, delivery, preset) {
    const vip = preset === -2 || (preset < 0 && !delivery && this.elapsed > 18 && !v.tickets.some(o => o.vip) && v.tickets.length < 3 && randInt(this.pace === 2 ? 3 : 5) === 0);
    let pool = [3, 5, 9, 7, 11, 13, 15].filter(r => !v.tickets.some(o => o.recipe === r));
    if (delivery && preset < 0 && pool.some(r => r >= 7 && r !== 9)) pool = pool.filter(r => r !== 3 && r !== 5 && r !== 9);
    if (this.day === 1 && this.elapsed < 30 && !delivery) pool = pool.filter(r => r !== 15);
    if (!pool.length) pool = [3, 5, 7];
    const rec = preset === 0 ? 3 : preset === 1 ? 5 : pool[randInt(pool.length)];
    const ingredients = ((rec & 2) >> 1) + ((rec & 4) >> 2) + ((rec & 8) >> 3);
    let dest = delivery ? randInt(6) : -1;
    if (delivery && len(v.x - DOCKS[dest][0], v.y - DOCKS[dest][1]) < 260) dest = (dest + 3) % 6;
    let time = (delivery ? 56 : 33) + ingredients * 4 - (this.day - 1) * 3;
    if (vip) time = 17 + ingredients * 2;
    time *= (this.pace === 0 ? 1.22 : this.pace === 2 ? 0.86 : 1.0);
    let customer = randInt(8);
    while (v.tickets.some(o => o.client === customer)) customer = (customer + 1) % 8;
    v.tickets.push({
      id: ++this.ticketSerial, claim: -1, recipe: rec, port: dest,
      price: ((delivery ? 64 : 16) + ingredients * 8) * (vip ? 2 : 1),
      max: time, left: time, client: customer, loaded: false, fake: false, vip
    });
    v.tickets.sort((a, b) => ((a.port < 0 ? 0 : 1) - (b.port < 0 ? 0 : 1)) || ((a.vip ? 1 : 0) - (b.vip ? 1 : 0)));
  }
  paid(v, team, order, p, trickShot = false) {
    const delivery = order.port >= 0;
    const idx = v.tickets.indexOf(order);
    if (idx >= 0) v.tickets.splice(idx, 1);
    if (order.fake && Math.random() < (delivery ? 0.55 : 0.41)) {
      v.combo = 0; v.cash = Math.max(0, v.cash - 22);
      v.hazards.push({ x: 0, y: 40, type: 0, time: 10 });
      this.event('bad', '„TO JEST PARAGON!”  −22 zł i plama sosu', team);
      if (p) p.say('Była kontrola…');
    } else {
      let tip = Math.ceil(order.left / order.max * 10) + Math.min(6, v.combo) * 2 + (this.pace === 2 ? 2 : 0) + (trickShot ? 5 : 0);
      if (this.isHandicapped(team)) tip = Math.ceil(tip * 1.25);
      if (v.perk === 2) tip *= 2;
      const price = order.price * (v.perk === 3 && !delivery ? 2 : 1) + tip;
      if (v.comboLeft <= 0) v.combo = 0;
      v.tips += tip; v.cash += price; v.combo++; v.comboLeft = 11;
      if (p) p.sold++;
      if (delivery) { v.delivered++; v.perk = order.port; v.perkTime = 18; }
      else v.orders++;
      const prefix = trickShot ? 'Rzut za 3! ' : '';
      this.event('cash', prefix + (delivery ? PORTS[order.port] : order.vip ? 'Kurs VIP' : 'Okienko') + '   +' + price + ' zł' + (order.fake ? '   •   Ale łyknął!' : v.combo >= 3 ? '   •   Seria ×' + v.combo : ''), team, p ? p.id : -1);
    }
    this.addOrder(v, delivery, order.vip && v.tickets.length === 3 ? -2 : -1);
  }
  findMatchingTicket(v, hand, playerId) {
    return v.tickets.find(o => !o.loaded && o.claim === playerId && (o.recipe === hand || hand === 16))
      || v.tickets.find(o => !o.loaded && (o.recipe === hand || hand === 16))
      || null;
  }
  tryServeShot(v, team, shot) {
    const order = this.findMatchingTicket(v, shot.hand, shot.from);
    if (!order) return false;
    const thrower = this.players.find(z => z.id === shot.from) || null;
    order.fake = shot.hand === 16;
    if (order.fake && thrower) thrower.bluff++;
    order.claim = -1;
    if (order.port >= 0) {
      order.loaded = true;
      if (thrower) thrower.jobs++;
      order.left = Math.max(order.left, 24);
      this.event('load', 'Paczka wrzucona w locie! Kierunek ' + PORTS[order.port], team, shot.from);
    } else {
      this.paid(v, team, order, thrower, true);
    }
    return true;
  }
  useStation(p, v) {
    let near = -1, best = 113;
    for (let i = 0; i < 8; i++) {
      const d = len(STOPS[i][0] - p.x, STOPS[i][1] - p.y);
      if (d < best) { best = d; near = i; }
    }
    if (near === 2) { this.drive(p, v); return; }
    if (near === 0) {
      if (p.hand === 1) p.say('Mam już pitę!');
      else { p.hand = 1; this.event('take', '', p.team, p.id); }
    } else if (near === 1 || near === 3 || near === 4) {
      const bit = near === 1 ? 2 : near === 3 ? 4 : 8;
      if (p.hand === 0 || p.hand === 16) { p.say('Najpierw pita!'); return; }
      if ((p.hand & bit) === 0 && bit === 2) {
        if (v.grill > 0) { p.say('Jeszcze się piecze!'); return; }
        v.grill = v.perk === 1 ? 0 : this.isHandicapped(p.team) ? 1.0 : v.skates ? 1.1 : 2.4;
      }
      p.hand ^= bit; this.event('take', '', p.team, p.id);
    } else if (near === 5) {
      if (v.hp >= 100) { p.say('Nówka sztuka!'); return; }
      if (v.repair > 0) { p.say('Klucz stygnie!'); return; }
      v.repair = 9; v.hp = Math.min(100, v.hp + 28); p.fix++;
      this.event('fix', 'Śruba po śrubie!  +28 do kadłuba', p.team, p.id);
    } else if (near === 7) {
      p.hand = 16; p.say('100% papieru!'); this.event('take', '', p.team, p.id);
    } else if (near === 6) {
      if (p.hand === 0) { p.say('Gdzie kebab?'); return; }
      const order = this.findMatchingTicket(v, p.hand, p.id);
      if (!order) { p.say('Inny skład!'); return; }
      order.fake = p.hand === 16; if (order.fake) p.bluff++;
      order.claim = -1;
      p.hand = 0;
      if (order.port >= 0) {
        order.loaded = true; p.jobs++; order.left = Math.max(order.left, 24);
        this.event('load', 'Paczka w aucie! Kierunek ' + PORTS[order.port], p.team, p.id);
      } else this.paid(v, p.team, order, p);
    } else p.say('Bliżej blatu!');
  }
  drive(p, v) {
    if (v.driver === p.id) { v.driver = -1; p.ax = p.ay = 0; this.event('join', 'Autopilot przejął ster.', p.team); return; }
    if (v.driver >= 0) { p.say('Ster zajęty!'); return; }
    v.driver = p.id; p.ax = p.ay = p.vx = p.vy = 0; p.x = 0; p.y = -58;
    this.event('boost', p.name + ' prowadzi!', p.team);
  }
  rescueCastaway(v, team) {
    const whoName = this.castaway.name;
    this.castaway.active = false;
    this.castIn = 28 + randInt(10);
    v.cash += 45; v.hp = Math.min(100, v.hp + 15); v.rescues++;
    const driver = this.players.find(p => p.id === v.driver) || null;
    if (driver) driver.rescues++;
    this.event('box', (driver ? driver.name + ' ratuje: ' : 'Autopilot ratuje: ') + whoName + '! +45 zł, +15% kadłuba', team, driver ? driver.id : -1);
    if (this.mode === 1) this.event('bad', 'Rywale uratowali rozbitka (+45 zł)!', 1 - team);
  }
  honk(p, v) {
    v.horn = 4;
    if (this.mode === 1) {
      const other = this.vans[1 - p.team];
      if (len(v.x - other.x, v.y - other.y) < 218) {
        other.stuck = 1.6;
        this.event('bad', 'Oberwaliście falą sosu!', 1 - p.team);
        other.hazards.push({ x: randRange(-190, 190), y: randRange(-65, 65), type: 0, time: 8 });
        this.event('quack', 'Sos trafił w rywali!', p.team, p.id);
        return;
      }
    }
    this.event('quack', 'KWA KWA!', p.team, p.id);
    for (let i = 0; i < this.timers.length; i++) {
      if (this.timers[i] <= 0 && len(BOXES[i][0] - v.x, BOXES[i][1] - v.y) < 184) this.collect(v, p.team, i);
    }
    if (this.castaway.active && len(v.x - this.castaway.x, v.y - this.castaway.y) < 195) this.rescueCastaway(v, p.team);
  }
  collect(v, team, i) {
    this.timers[i] = 31;
    const driver = this.players.find(p => p.id === v.driver);
    if (driver) driver.boxes++;
    v.hp = Math.min(100, v.hp + 6); v.cash += 7;
    this.event('box', 'Łup! +7 zł i naprawa', team);
  }
  damage(v, team, amount, text) {
    if (v.immune > 0 || v.perk === 4) return;
    if (v.armor) amount = Math.floor((amount + 1) / 2);
    v.hp = Math.max(0, v.hp - amount); v.immune = 2.1; v.hit = 0.45;
    this.event('bad', text + '  −' + amount, team);
  }
  ram() {
    const v = this.vans[0], w = this.vans[1];
    let dx = v.x - w.x, dy = v.y - w.y;
    const d = len(dx, dy);
    if (d > 57 || v.crash > 0 || w.crash > 0) return;
    dx = d > 0.01 ? dx / d : 1; dy = d > 0.01 ? dy / d : 0;
    v.crash = w.crash = 2.5;
    const loser = (v.boosting > 0) === (w.boosting > 0) ? -1 : v.boosting > 0 ? 1 : 0;
    if (loser >= 0) {
      const sum = Math.min(18, this.vans[loser].cash);
      this.vans[loser].cash -= sum; this.vans[1 - loser].cash += sum;
      this.damage(this.vans[loser], loser, 12, 'Taran! −' + sum + ' zł i kadłub');
      this.event('cash', 'Udany taran! +' + sum + ' zł', 1 - loser);
    } else {
      v.hit = w.hit = 0.4;
      this.event('bad', 'Stłuczka! A kto miał pierwszeństwo?');
    }
    v.vx = dx * 260; v.vy = dy * 260; w.vx = -v.vx; w.vy = -v.vy;
    v.stuck = w.stuck = 0.52;
  }
  push(p, by, dx, dy, speed) {
    let d = len(dx, dy);
    if (d < 0.1) { d = 1; dx = 1; }
    p.vx = dx * speed / d; p.vy = dy * speed / d; p.stun = 0.38; p.by = by; p.lastHit = 3;
  }
  fall(p) {
    p.fell++; p.wet = 2.4; p.hand = 0; p.stun = p.vx = p.vy = 0; p.bubble = 0;
    const enemy = this.players.find(z => z.id === p.by && z !== p);
    if (enemy && p.lastHit > 0) {
      enemy.ko++;
      this.event('splash', enemy.name + ' wysłał ' + p.name + ' na kąpiel!', p.team, p.id);
    } else this.event('splash', p.name + ' sprawdza temperaturę wody!', p.team, p.id);
  }
  aimAssist(p) {
    let dx = p.fx, dy = p.fy, best = -100;
    for (const q of this.players) {
      if (q === p || q.team !== p.team || !q.online || q.wet > 0 || this.vans[q.team].driver === q.id) continue;
      const x = q.x - p.x, y = q.y - p.y, d = len(x, y);
      if (d < 1 || d > 680) continue;
      const dot = (x * p.fx + y * p.fy) / d;
      const score = dot - d * 0.00052 + (q.hand === 0 ? 0.23 : 0);
      if (score > best && (dot > 0.6 || (p.ax === 0 && p.ay === 0 && q.hand === 0))) {
        best = score; dx = x / d; dy = y / d;
      }
    }
    return [dx, dy];
  }
  throwItem(p, v, aimed = false) {
    if (p.cd > 0) return;
    if (p.hand === 0) { this.dash(p, v); return; }
    let dx = p.fx, dy = p.fy;
    if (!aimed) [dx, dy] = this.aimAssist(p);
    const hand = p.hand, speed = 685;
    v.shots.push({ x: p.x, y: p.y, vx: dx * speed, vy: dy * speed, t: 0.92, hand, from: p.id, floor: false });
    p.hand = 0; p.cd = 0.27;
    this.event('toss', '', p.team, p.id);
  }
  dash(p, v) {
    const dx = p.fx, dy = p.fy;
    p.cd = 0.82; p.vx = dx * 660; p.vy = dy * 660; p.stun = 0.11;
    for (const q of this.players) {
      if (q === p || q.team !== p.team || q.wet > 0 || q.inv > 0 || q.id === v.driver) continue;
      const x = q.x - p.x, y = q.y - p.y;
      if (len(x, y) < 142 && dx * x + dy * y > 0) this.push(q, p.id, x, y, 690);
    }
    this.event('toss', '', p.team, p.id);
  }
  surprise(v, team) {
    const kind = randInt(5);
    const crew = this.players.filter(p => p.team === team && p.online && p.wet <= 0 && p.id !== v.driver)
      .sort(() => Math.random() - 0.5);
    if (!crew.length) return;
    if (kind === 0) {
      const dir = randInt(2) === 0 ? 1 : -1;
      v.hazards.push({ time: 3.6, type: 2, x: dir, y: 0 });
      this.event('bad', dir > 0 ? 'Przechył! Wszyscy w prawo!' : 'Przechył! Wszyscy w lewo!', team);
    } else if (kind === 1) {
      for (const p of crew.slice(0, 2)) v.hazards.push({ x: p.x, y: p.y, time: 2.6, type: 1 });
      this.event('bad', 'Kraken! Uciekaj z czerwonego pola!', team);
    } else if (kind === 2) {
      for (let i = 0; i < 3; i++) v.hazards.push({ time: 11, type: 0, x: -255 + i * 252 + randRange(-46, 46), y: randRange(-75, 86) });
      this.event('bad', 'Kto rozlał czosnkowy?!', team);
    } else if (kind === 3) {
      const q = [...crew].sort((a, b) => b.hand - a.hand)[0];
      v.hazards.push({ x: q.x, y: q.y, time: 2.8, type: 3 });
      this.event('bad', 'Mewa poluje na kebaba!', team);
    } else {
      v.hazards.push({ x: randRange(-260, 261), y: randRange(-62, 77), time: 7, type: 4 });
      this.event('box', 'Złota napiwkowa! Złap monetę!', team);
    }
  }
  voyage(v, team, dt) {
    v.boost -= dt; v.horn -= dt; v.hit -= dt; v.grill -= dt; v.repair -= dt;
    if ((v.perkTime -= dt) <= 0) v.perk = -1;
    if (v.perk === 1) v.grill = 0;
    v.stuck -= dt; v.boosting -= dt; v.immune -= dt; v.crash -= dt; v.comboLeft -= dt; v.rest -= dt;
    if (v.comboLeft <= 0) v.combo = 0;
    for (const order of [...v.tickets]) {
      order.left -= dt;
      if (order.left > 0) continue;
      const idx = v.tickets.indexOf(order);
      if (idx >= 0) v.tickets.splice(idx, 1);
      if (order.loaded) this.event('bad', 'Klient nie czekał. Paczka do kosza!', team);
      v.combo = 0;
      this.addOrder(v, order.port >= 0, order.vip && v.tickets.length === 3 ? -2 : -1);
    }
    const delivery = v.tickets.find(o => o.port >= 0 && o.loaded) || null;
    const pilot = this.players.find(p => p.id === v.driver && p.online) || null;
    let tx, ty, scale;
    if (pilot) {
      tx = pilot.ax; ty = pilot.ay; scale = v.boosting > 0 ? 325 : 174;
      if (tx === 0 && ty === 0 && v.boosting > 0) { tx = Math.cos(v.angle); ty = Math.sin(v.angle); }
    } else {
      const targetPort = delivery ? delivery.port : v.route;
      tx = DOCKS[targetPort][0] - v.x; ty = DOCKS[targetPort][1] - v.y;
      scale = !delivery ? 56 : (this.isHandicapped(team) ? 118 : 96);
      if (!delivery && len(tx, ty) < 58) { v.route = (v.route + 1) % 6; v.rest = 1; }
      if (v.rest > 0 && !delivery) scale = 0;
    }
    const norm = Math.max(1, len(tx, ty));
    if (v.stuck <= 0) {
      v.vx += (tx / norm * scale - v.vx) * dt * 6;
      v.vy += (ty / norm * scale - v.vy) * dt * 6;
    } else { v.vx *= 0.93; v.vy *= 0.93; }
    for (let i = 0; i < 2; i++) {
      const dx = WHIRL[i][0] - v.x, dy = WHIRL[i][1] - v.y;
      if (len(dx, dy) < 73) { v.vx += dy * dt * 6; v.vy -= dx * dt * 6; }
    }
    if (len(v.vx, v.vy) > 6) v.angle = Math.atan2(v.vy, v.vx);
    v.x = cap(v.x + v.vx * dt, 46, 1354);
    v.y = cap(v.y + v.vy * dt, 85, 563);
    for (let i = 0; i < ROCKS.length; i++) {
      if (len(v.x - ROCKS[i][0], v.y - ROCKS[i][1]) < 32 && v.immune <= 0 && v.perk !== 4) {
        this.damage(v, team, pilot ? 11 : 6, 'Rafa koralowa!');
        v.vx *= 0.45; v.vy *= 0.45;
      }
    }
    for (let i = 0; i < this.timers.length; i++) {
      if (this.timers[i] <= 0 && len(v.x - BOXES[i][0], v.y - BOXES[i][1]) < (v.perk === 5 ? 185 : v.magnet ? 110 : 43)) {
        this.collect(v, team, i);
      }
    }
    if (this.castaway.active && len(v.x - this.castaway.x, v.y - this.castaway.y) < 76) this.rescueCastaway(v, team);
    if (delivery && len(v.x - DOCKS[delivery.port][0], v.y - DOCKS[delivery.port][1]) < 83) this.paid(v, team, delivery, null);
  }
  deck(v, team, dt) {
    if ((v.eventIn -= dt) <= 0) {
      this.surprise(v, team);
      const baseEv = this.pace === 0 ? 17 : this.pace === 2 ? 9 : 13;
      v.eventIn = Math.max(6, baseEv + randInt(this.pace === 2 ? 4 : 6) - this.day);
    }
    const crew = this.players.filter(p => p.team === team && p.online);
    for (const h of [...v.hazards]) {
      h.time -= dt;
      if (h.time < 0.68 && (h.type === 1 || h.type === 3) && h.time + dt >= 0.68) {
        for (const q of crew) {
          if (q.wet > 0 || q.id === v.driver || q.inv > 0 || len(q.x - h.x, q.y - h.y) > 92) continue;
          if (h.type === 1) this.push(q, -1, q.x - h.x, q.y - h.y, 1070);
          else { q.hand = 0; q.say('Oddaj!'); }
        }
        if (h.type === 1) this.damage(v, team, 6, 'Macka w pokład!');
        this.event('splat', '', team);
      }
      if (h.time <= 0) {
        const idx = v.hazards.indexOf(h);
        if (idx >= 0) v.hazards.splice(idx, 1);
      }
    }
    for (const p of crew) {
      p.cd -= dt; p.stun -= dt; p.inv -= dt; p.useCd -= dt; p.lastHit -= dt; p.ammo -= dt;
      if (p.wet > 0) {
        p.wet -= dt;
        if (p.wet <= 0) { p.spawn(); p.say('Żyję!'); }
        continue;
      }
      if (v.driver === p.id) continue;
      const speed = (v.skates ? 342 : 279) * (v.perk === 0 ? 1.28 : 1);
      const norm = Math.max(1, len(p.ax, p.ay));
      let slippery = false;
      for (const h of [...v.hazards]) {
        if (h.type === 2 && h.time < 2.8) p.vx += h.x * dt * 720;
        if (len(p.x - h.x, p.y - h.y) > 63) continue;
        if (h.type === 0) slippery = true;
        if (h.type === 4) {
          const idx = v.hazards.indexOf(h);
          if (idx >= 0) v.hazards.splice(idx, 1);
          v.cash += 25;
          this.event('cash', p.name + ' łapie +25 zł!', team, p.id);
        }
      }
      if (p.stun <= 0) {
        if (norm >= 1 && len(p.ax, p.ay) > 0.1) {
          const l = len(p.ax, p.ay);
          p.fx = p.ax / l; p.fy = p.ay / l;
        }
        if (slippery) { p.vx += p.ax * dt * 1450; p.vy += p.ay * dt * 1450; }
        else { p.x += p.ax / norm * speed * dt; p.y += p.ay / norm * speed * dt; }
      }
      p.x += p.vx * dt; p.y += p.vy * dt;
      const damping = p.stun > 0 ? 0.916 : slippery ? 0.972 : 0.82;
      p.vx *= damping; p.vy *= damping;
      for (let i = 0; i < 8; i++) {
        const dx = p.x - STOPS[i][0], dy = p.y - STOPS[i][1];
        const d = len(dx, dy * 1.35);
        if (d < 66 && d > 0.001) { p.x += dx / d * (66 - d); p.y += dy / d * (66 - d); }
      }
      const edgeY = 188;
      if ((Math.abs(p.x) > 454 || Math.abs(p.y) > edgeY + 8) && p.inv <= 0 && (p.stun > 0 || Math.abs(p.vx) > 180 || Math.abs(p.vy) > 180)) {
        this.fall(p); continue;
      }
      p.x = cap(p.x, -435, 435); p.y = cap(p.y, -edgeY, edgeY);
    }
    for (const shot of [...v.shots]) {
      shot.t -= dt;
      shot.x += shot.vx * dt; shot.y += shot.vy * dt;
      let gone = shot.t <= 0 || Math.abs(shot.x) > 468 || Math.abs(shot.y) > 224;
      if (!gone && !shot.floor && shot.hand > 0 && len(shot.x - STOPS[6][0], shot.y - STOPS[6][1]) < 68) {
        if (this.tryServeShot(v, team, shot)) gone = true;
      }
      for (const q of crew) {
        if (gone || q.wet > 0 || q.id === v.driver || (q.id === shot.from && !shot.floor) || len(q.x - shot.x, q.y - shot.y) > 44) continue;
        if (q.hand === 0) {
          q.hand = shot.hand; q.say('Dzięki!'); this.event('take', '', team, q.id);
        } else if (!shot.floor) {
          if (q.inv <= 0) this.push(q, shot.from, shot.vx, shot.vy, 625);
          q.say('Ej!');
        } else continue;
        gone = true;
      }
      if (!shot.floor && shot.t < 0.26 && !gone) {
        shot.vx = shot.vy = 0; shot.floor = true; shot.t = 7;
      }
      if (gone) {
        const idx = v.shots.indexOf(shot);
        if (idx >= 0) v.shots.splice(idx, 1);
      }
    }
  }
  tick(dt) {
    for (const p of [...this.players]) {
      p.bubble -= dt; p.sayCd -= dt; p.quiet += dt;
      if (p.quiet > 1.3) { p.ax = 0; p.ay = 0; }
      if (!p.online && (p.gone -= dt) <= 0) this.remove(p);
    }
    if (this.paused || this.phase === 'lobby' || this.phase === 'end' || this.onlineCount === 0) return;
    this.clock -= dt;
    if (this.phase === 'vote') {
      if (this.clock <= 0 || (this.clock < 12.5 && this.players.every(p => !p.online || p.vote >= 0))) this.vote();
      return;
    }
    if (this.phase === 'count') {
      if (this.clock <= 0) {
        this.phase = 'play'; this.clock = this.mode === 1 ? 180 : 105;
        this.event('go', this.mode === 1 ? 'Wyścig start! Taranuj i zgarniaj dostawy!' : this.day === 1 ? 'Otwarte! Kliknij kartę, żeby podzielić zamówienia!' : this.day === 2 ? 'Zachód słońca. Rusza druga zmiana!' : 'Nocny kurs! Ostatnia zmiana.');
      }
      return;
    }
    this.elapsed += dt;
    for (let i = 0; i < this.timers.length; i++) this.timers[i] -= dt;
    if (this.castaway.active) {
      this.castaway.left -= dt;
      if (this.castaway.left <= 0) {
        this.castaway.active = false; this.castIn = 26 + randInt(10);
        this.event('join', 'Rozbitek odpłynął na materacu…');
      }
    } else if ((this.castIn -= dt) <= 0 && this.clock > 18) {
      this.spawnCastaway();
    }
    for (let i = 0; i < this.vans.length; i++) {
      const v = this.vans[i];
      this.voyage(v, i, dt);
      this.deck(v, i, dt);
      if (v.hp <= 0) {
        if (this.mode === 0) { this.finish(false, 'Bul bul. Food truck na dnie!'); return; }
        v.hp = 75; v.stuck = 4; v.cash = Math.max(0, v.cash - 35);
        this.event('bad', 'Pomoc drogowa! −35 zł', i);
      }
    }
    if (this.mode === 1) this.ram();
    if (this.clock <= 0) {
      const ok = this.mode !== 0 || this.vans[0].cash >= this.vans[0].goal;
      this.finish(ok, ok ? 'Koniec zmiany!' : 'Zabrakło do celu. Jeszcze raz?');
    }
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { GameEngine, Player, Van };
} else {
  root.GameEngine = GameEngine;
}
})(typeof window !== 'undefined' ? window : globalThis);
