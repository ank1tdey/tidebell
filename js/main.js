// Tidebell, build 1. Runs the rules, draws the two shores, and moves between the screens.
import * as THREE from 'three';
import { buildShore } from './build.js'; import * as A from './actors.js'; import { buildRoom } from './room.js';
import { newMatch, step, P, CHOOSE, REVEAL, STEPS, atBell, atChest, atKnot, nearBoat, landing } from './sim.js';
import { level, rising, canRing, T } from './tide.js'; import { newBot, botInput } from './bot.js'; import { goal } from './goal.js'; import * as IN from './input.js'; import * as SND from './sound.js'; import { Hud, NAME, show } from './hud.js';
import { GATE, ground, HOUSES, DECKS, BOXES, MANGROVES, roofY, LOW, HIGH, HOME, POLE } from './map.js';

const $ = s => document.querySelector(s), hyp = Math.hypot, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), wrap = A.wrapA;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('tidebell.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('tidebell.' + k, JSON.stringify(v)); } catch {} } };
const coarse = matchMedia('(pointer: coarse)').matches, calmMotion = matchMedia('(prefers-reduced-motion: reduce)').matches, canvas = $('#view');
const app = { mode: 'load', players: 1, M: null, bots: [null, null], t: 0, acc: 0, slow: 0, q: 0, shake: 0, stats: null, warm: false, views: [], pip: null, hold: false };
const small = () => Math.min(innerWidth, innerHeight) < 560;
let R, stages, room, hud;

function solid(x, y, z) {                                      // is the camera inside something?
  for (const b of BOXES) if (y > b.y0 && y < b.y1 + 0.2 && Math.abs(x - b.x) < b.hw + 0.25 && Math.abs(z - b.z) < b.hd + 0.25) return true;
  for (const h of HOUSES) { const r = roofY(h, x, z); if (r !== null && y > 2.5 && y < r + 0.25) return true; }
  for (const d of DECKS) if (y > d.y - 0.6 && y < d.y + 0.15 && Math.abs(x - d.x) < d.hw + 0.2 && Math.abs(z - d.z) < d.hd + 0.2) return true;
  return false;                                                // trees are not in this list: their crowns dissolve instead
}
class Stage {
  constructor(i) {
    const S = this.S = buildShore(i, { shadow: coarse ? 1024 : 2048 }); this.i = i; const add = o => (S.scene.add(o.root || o), o);
    this.hero = add(new A.Hero(S, i ? 'boy' : 'girl')); this.boats = [0, 1].map(() => add(A.makeBoat(S, i))); this.bird = add(new A.Shalik(S)); this.bell = add(A.makeBell(S, i)); this.chest = add(A.makeChest(S, i)); this.key = add(A.makeKey(S)); this.pole = add(A.makePole(S)); this.mark = add(A.makeMark(S)); this.fx = new A.Fx(S); this.ghosts = new Map(); this.fly = [];
    this.cam = new THREE.PerspectiveCamera(52, 1.6, 0.12, 620); this.c = { up: 0, yaw: 0, pitch: 0.3, dist: 7, free: 0, x: 0, y: 0, z: 0, snap: true, near: 1 }; this.sw = 0; this.swT = 9; this.stepT = 0; this.wl = LOW; this.hid = [];
  }
  reset() { this.hid.length = 0; this.S.fade.fill(0); for (const [, g] of this.ghosts) this.S.scene.remove(g.root); this.ghosts.clear(); for (const f of this.fly) this.S.scene.remove(f.m); this.fly = []; this.c.snap = true; this.c.yaw = -0.13; this.c.pitch = 0.34; this.c.up = 0; this.bird.root.position.set(HOME.x + 2, 6, HOME.z + 2); this.swT = 9; }
  sync(M, dt, t, g) {
    const W = M.worlds[this.i], p = W.player, td = M.tide, wl = level(td, this.i), S = this.S, mv = td.phase === 'move' ? Math.sin(Math.PI * Math.min(1, td.t / T.move)) : 0; this.wl = wl; S.level(wl, mv, t); S.look(p.x, p.z);
    this.hero.pose({ x: p.x, y: p.y, z: p.z, yaw: p.yaw, speed: p.boat >= 0 ? p.moving * 0.7 : p.moving, swing: p.swing > 0 ? 1 - p.swing / P.swing : -1, dash: p.dash > 0, mode: p.boat >= 0 ? 'row' : p.ring > 0.02 ? 'pull' : p.open > 0.02 ? 'reach' : 'walk', inv: p.inv, air: p.air, hide: p.out > 0 }, dt);
    W.boats.forEach((b, k) => { const m = this.boats[k]; m.position.set(b.x, b.y + (wl - ground(b.x, b.z) > 0.4 ? Math.sin(t * 1.7 + k) * 0.04 : 0), b.z); m.rotation.set(Math.sin(t * 1.3 + k) * 0.02, b.yaw, Math.sin(t * 1.1 + k * 2) * 0.035); });
    for (const gh of W.ghosts) { let v = this.ghosts.get(gh.id); if (!v) { v = new A.Ghost(S, gh.col); S.scene.add(v.root); this.ghosts.set(gh.id, v); } v.pose(gh, dt, t); v.seen = t; const cp = this.cam.position; v.root.visible = hyp(cp.x - gh.x, cp.z - gh.z) > 1.7 + gh.size * 0.7 || Math.abs(cp.y - gh.y) > 3.6; } for (const [id, v] of this.ghosts) if (v.seen !== t) { S.scene.remove(v.root); this.ghosts.delete(id); }
    this.swT += dt; const a = this.swT < 6 ? Math.sin(this.swT * 5.2) * 0.42 * Math.exp(-this.swT * 0.55) : 0, pull = p.ring > 0.02 ? Math.sin(t * 9) * 0.07 : 0; this.bell.bell.rotation.z = a + pull; this.bell.clap.rotation.z = -a * 1.3; this.bell.rope.rotation.z = pull * 0.4;
    this.chest.lid.rotation.x = damp(this.chest.lid.rotation.x, W.strands[0] ? -1.9 : 0, 7, dt); this.key.root.visible = !W.key; this.key.g.rotation.y = t * 2.2; this.key.r.rotation.z = t * 0.5; this.key.r.lookAt(this.cam.position); this.key.root.children[0].position.y = Math.sin(t * 2) * 0.08;
    this.pole.run.visible = !W.knot; this.pole.top.visible = !W.strands[1]; this.pole.loose.visible = W.knot && !W.strands[1]; this.pole.loose.rotation.y = Math.sin(t) * 0.4;
    const show = !!g && g.x !== undefined; this.mark.visible = show && !(hyp(g.x - p.x, g.z - p.z) < 1.4 && !g.hunt); if (show) { this.mark.position.set(g.x, g.y + 0.75 + Math.sin(t * 3.4) * 0.16, g.z); this.mark.rotation.y = t * 1.6; const s = clamp(this.cam.position.distanceTo(this.mark.position) / 17, 0.75, 2.6); this.mark.scale.setScalar(s); }
    const bx = show ? g.x - p.x : Math.sin(t * 0.7), bz = show ? g.z - p.z : Math.cos(t * 0.7), bd = hyp(bx, bz) || 1, lead = Math.min(2.6, bd * 0.6); this.bird.root.visible = p.out <= 0; this.bird.fly(p.x + bx / bd * lead, p.y + 2.35, p.z + bz / bd * lead, show ? g.x : p.x, show ? g.z : p.z, dt, t);
    if (p.out <= 0 && p.moving > 1.5 && (this.stepT -= dt) <= 0) { const d = wl - p.y; if (p.boat >= 0) { this.fx.rings(p.x - Math.sin(p.yaw) * 1.2, wl, p.z - Math.cos(p.yaw) * 1.2, 1.5, S.pal.foam, 1); this.stepT = 0.28; } else { if (d > 0.04) { this.fx.rings(p.x, wl, p.z, 0.8, S.pal.foam, 1); this.fx.burst(p.x, wl, p.z, S.pal.foam, 4, 1.8, 0.05); } else if (!p.air) this.fx.burst(p.x, p.y + 0.05, p.z, S.pal.bank, 3, 1.1, 0.07, 3); this.stepT = 0.3; } }
    for (let k = this.fly.length - 1; k >= 0; k--) { const f = this.fly[k]; f.t += dt; const u = Math.min(1, f.t / 1.15), e = u * u * (3 - 2 * u); f.m.position.set(f.x + (p.x - f.x) * e, f.y + (p.y + 1.2 - f.y) * e + Math.sin(u * Math.PI) * 1.9, f.z + (p.z - f.z) * e); f.m.rotation.y = f.t * 7; f.m.scale.setScalar(1.25 * (1 - Math.max(0, u - 0.8) * 4)); if (u >= 1) { S.scene.remove(f.m); this.fly.splice(k, 1); this.fx.burst(p.x, p.y + 1.2, p.z, '#EFB437', 10, 3.4, 0.08, 6, this.fx.star); } }
    this.fx.eye = this.cam.position; this.fx.update(dt);
  }
  view(p, b, I, dt, moving, follow) {                          // the camera walks behind you and turns gently as you turn
    const c = this.c, boat = p.boat >= 0; if (I.lx) { c.yaw -= I.lx * 2.6 * dt; c.free = 1.4; } if (I.dx || I.dy) { c.yaw -= I.dx * 0.0052; c.pitch = clamp(c.pitch + I.dy * 0.0032, 0.04, 1.05); c.free = 1.8; }
    const p0 = boat ? 0.33 : p.y > 3 ? 0.34 : 0.27; if (c.free > 0) c.free -= dt; else { if (follow) c.yaw += wrap(p.yaw - c.yaw) * Math.min(1, dt * 1.1); else if (boat) c.yaw += wrap(b.yaw - c.yaw) * Math.min(1, dt * 1.25 * clamp(Math.abs(b.v) / 5, 0, 1)); else c.yaw -= I.x * dt * (I.y < -0.4 ? 0.35 : 1.35); c.pitch = damp(c.pitch, p0 + (moving ? 0.12 : 0), 1.2, dt); }
    const want = (boat ? 9 : 6.7) + (moving ? 1.8 : 0); if (c.snap) { c.x = p.x; c.y = p.y; c.z = p.z; c.dist = want; c.near = 1; } else { c.x = damp(c.x, p.x, 14, dt); c.y = damp(c.y, p.y, 7, dt); c.z = damp(c.z, p.z, 14, dt); c.dist = damp(c.dist, want, 2, dt); }
    const tx = c.x, ty = c.y + 1.3, tz = c.z, clear = up => { const a = c.pitch + up, x = -Math.sin(c.yaw) * Math.cos(a), y = Math.sin(a), z = -Math.cos(c.yaw) * Math.cos(a); for (let q = 0.14; q <= 1; q += 0.07) { const d = q * c.dist; if (solid(tx + x * d, ty + y * d, tz + z * d)) return Math.max(0.24, q - 0.1); } return 1; };
    let lift = 0, k = clear(0); if (k < 0.8) for (const u of [0.25, 0.5, 0.75]) { const n = clear(u); if (n > k + 0.12) { k = n; lift = u; if (n >= 0.8) break; } }     // blocked? look from higher up before coming closer
    c.up = c.snap ? lift : damp(c.up, lift, lift > c.up ? 5 : 1.6, dt); const pt = c.pitch + c.up, dx = -Math.sin(c.yaw) * Math.cos(pt), dy = Math.sin(pt), dz = -Math.cos(c.yaw) * Math.cos(pt); c.near = c.snap ? k : k < c.near ? damp(c.near, k, 18, dt) : damp(c.near, k, 2.4, dt); c.snap = false;
    const d = c.dist * c.near, x = tx + dx * d, z = tz + dz * d; let y = ty + dy * d; y = Math.max(y, ground(x, z) + 0.7, this.wl + 0.65); const s = app.shake * (calmMotion ? 0 : 1); this.cam.position.set(x + (Math.random() - 0.5) * s, y + (Math.random() - 0.5) * s, z + (Math.random() - 0.5) * s); this.cam.lookAt(tx - dx * 1.2, ty + 0.25 + (1 - c.near) * 0.3, tz - dz * 1.2); this.S.sky.position.set(x, 0, z); this.crowns(x, y, z, c.x, c.y + 1.1, c.z, dt);
  }
  crowns(x, y, z, hx, hy, hz, dt) {                             // which tree crowns stand between the camera and you?
    const F = this.S.fade, vx = hx - x, vy = hy - y, vz = hz - z, L = vx * vx + vy * vy + vz * vz || 1, off = (bx, by, bz, r, m0, m1) => { const t = clamp(((bx - x) * vx + (by - y) * vy + (bz - z) * vz) / L, 0, 0.92); return Math.hypot(x + vx * t - bx, y + vy * t - by, z + vz * t - bz) - r - m0 - m1 * t; };
    for (const [, v] of this.ghosts) { const q = v.root.position, s = v.sc || 1; v.see(this.S, off(q.x, q.y + 0.75 * s, q.z, 0.45 * s, v.thin ? 0.25 : 0.05, 0.3) < 0); }
    this.S.crowns.forEach((B, k) => { if (!k) return; let gap = 9; for (const [bx, by, bz, r] of B) gap = Math.min(gap, off(bx, by, bz, r, 0.3, 0.9)); if (gap < 0) this.hid[k] = 1; else if (gap > 0.5) this.hid[k] = 0; F[k] = damp(F[k], this.hid[k] ? 1.02 : -0.02, this.hid[k] ? 11 : 6, dt); });
  }
}

class RoomStage {
  constructor() { const r = this.r = buildRoom(); this.heroes = ['girl', 'boy'].map(k => { const h = new A.Hero(r, k); r.scene.add(h.root); return h; }); this.birds = [0, 1].map(() => { const b = new A.Shalik(r); r.scene.add(b.root); return b; }); this.fx = new A.Fx(r); this.cam = new THREE.PerspectiveCamera(46, 1.6, 0.1, 200); this.mend = 0; this.v = { x: 0, y: 5.4, z: 14, lx: 0, ly: 2.6 }; this.sw = 0; }
  sync(M, dt, t) {
    const D = M.duel, tilt = D ? D.tilt : 0, end = M.phase === 'peace' || (M.phase === 'over' && M.winner === 2); this.mend = end ? Math.min(1, this.mend + dt / 2.6) : 0; if (this.mend >= 1 && !this.rung) { this.rung = true; this.sw = 0.001; SND.bell(0, 1); SND.bell(1, 1, 0.02); app.shake = 0.25; } if (!end) this.rung = false; if (this.sw) this.sw += dt; this.r.update(t, tilt, this.mend, this.rung ? Math.sin(this.sw * 3.6) * 0.2 * Math.exp(-this.sw * 0.25) : 0);
    for (const i of [0, 1]) { const f = D ? D.f[i] : { x: i ? 4 : -4, z: 0, yaw: i ? -Math.PI / 2 : Math.PI / 2, swing: 0, dash: 0, inv: 0, moving: 0 }, lost = D && D.over > 0 && M.winner === 1 - i, down = (M.phase === 'reveal' && M.t > 0.5 || end) && M.choice[i] === 'down'; this.heroes[i].pose({ x: f.x, y: this.r.floorY(f.x, tilt), z: f.z, yaw: f.yaw, speed: f.moving, swing: f.swing > 0 ? 1 - f.swing / (P.swing + 0.08) : -1, dash: f.dash > 0, inv: f.inv, mode: end ? 'pull' : down ? 'down' : 'walk', air: lost, hide: lost && D.over > 1.5 }, dt); const b = this.birds[i], a = t * 1.6 + i * Math.PI; if (end) b.fly(Math.sin(a) * 2.6, 3.4 + this.mend * 4.4, Math.cos(a) * 2.6, Math.sin(a + 0.6) * 2.6, Math.cos(a + 0.6) * 2.6, dt, t); else b.fly(f.x + (i ? 1.1 : -1.1), this.r.floorY(f.x, tilt) + 2.1, f.z - 0.5, f.x + (i ? -3 : 3), f.z, dt, t); }
    const lost = D && D.over > 0 ? 1 - M.winner : -1, [a, b] = (D ? D.f : [{ x: -4, z: 0 }, { x: 4, z: 0 }]).map((f, i) => i === lost ? { x: clamp(f.x, -5, 5), z: f.z } : f), sep = hyp(a.x - b.x, a.z - b.z), asp = this.cam.aspect, wide = Math.max(1, 1.5 / asp), v = this.v; let q = { x: (a.x + b.x) / 2, y: 4.6, z: 0, d: (6.4 + sep * 0.62) * wide, ly: 1.9 }; if (M.phase === 'choose' || M.phase === 'reveal') q = { x: 0, y: 3.6, z: 0, d: 12.8 * wide, ly: 4.0 }; if (end) q = { x: 0, y: 3.4, z: 0, d: 13.6 * wide, ly: 4.3 }; v.x = damp(v.x, q.x, 4, dt); v.y = damp(v.y, q.y, 2.5, dt); v.z = damp(v.z, q.d, 2.5, dt); v.ly = damp(v.ly, q.ly, 2.5, dt); const s = app.shake * (calmMotion ? 0 : 1); this.cam.position.set(v.x + (Math.random() - 0.5) * s, v.y + (Math.random() - 0.5) * s, v.z); this.cam.lookAt(v.x, v.ly, 0); this.fx.eye = this.cam.position; this.fx.update(dt);
  }
}

// ---- screens
function setMode(m) { app.mode = m; document.body.dataset.mode = m; for (const id of ['title', 'story', 'how', 'pause', 'end']) if (id !== m) show(id, false); if (['title', 'story', 'how', 'pause', 'end'].includes(m)) show(m); if (m === 'title') { for (const S of stages) S.S.fade.fill(0); SND.setMood('calm'); SND.rush(0); } IN.clearKeys(); layout(); }
function start(players, fresh = true) {
  app.players = players; if (fresh || !app.M) { const seed = (Math.random() * 2 ** 31) | 0; app.M = newMatch({ seed, high: players === 1 ? 0 : seed & 1 }); app.bots = [null, players === 1 ? newBot(0.62, store.get('easy', 1.3)) : null]; if (app.bots[1]) app.bots[1].trust = clamp(0.5 + store.get('trust', 0) * 0.12, 0.14, 0.86); app.stats = { t: 0, down: [0, 0], ring: [0, 0], first: {} }; }
  app.M.events.length = 0; for (const q of pend) q.swing = q.use = false; chooser(false); big('', 0); stages.forEach(s => s.reset()); room.mend = 0; room.rung = false; app.endT = 0; app.acc = 0; for (const p of hud.p) { p.sayT = 0; p.el.querySelector('.say').classList.remove('on'); } setMode('play'); if (fresh) { hud.p[0].say(players === 1 ? 'The village is under water' : 'Find three strands of rope', 3.2); if (players === 2) hud.p[1].say('Find three strands of rope', 3.2); }
}
const inRoom = () => app.M && !['play', 'opening'].includes(app.M.phase);
function layout() {
  if (!R) return; const w = innerWidth, h = innerHeight, play = ['play', 'pause', 'end'].includes(app.mode); R.setSize(w, h, false); app.pip = null; const V = app.views = [], tide = $('#tide'); document.body.classList.toggle('two', app.players === 2 && play); document.body.classList.toggle('room', play && inRoom());
  if (!play) V.push({ k: 'title', x: 0, y: 0, w, h }); else if (inRoom()) V.push({ k: 'room', x: 0, y: 0, w, h });
  else if (app.players === 1) { V.push({ k: 0, x: 0, y: 0, w, h }); const pw = Math.round(clamp(w * 0.25, 128, 340)), ph = Math.round(pw * 0.62), m = small() ? 8 : 26; if (w > 700) { app.pip = { k: 1, x: touchOn() ? w - pw - 142 : w - pw - m, y: touchOn() ? 26 : h - ph - m, w: pw, h: ph }; V.push(app.pip); } }
  else if (w / h > 1.05) { const g = 64, a = Math.floor((w - g) / 2); V.push({ k: 0, x: 0, y: 0, w: a, h }, { k: 1, x: w - a, y: 0, w: a, h }); } else { const g = 6, a = Math.floor((h - g) / 2); V.push({ k: 0, x: 0, y: 0, w, h: a }, { k: 1, x: 0, y: h - a, w, h: a }); }
  for (const i of [0, 1]) { const v = V.find(q => q.k === i && q !== app.pip); hud.p[i].place(v, !!v && play); } const pb = $('#pip'); pb.style.cssText = app.pip ? `display:block;left:${app.pip.x}px;top:${app.pip.y}px;width:${app.pip.w}px;height:${app.pip.h}px` : ''; tide.className = !play ? 'off' : inRoom() ? 'mid' : app.players === 2 ? (w / h > 1.05 ? 'bar' : 'mid2') : 'solo';
}
const touchOn = () => IN.touch.on;
function useHint(M, i) {
  const W = M.worlds[i], p = W.player, td = M.tide, wl = level(td, i); if (M.phase !== 'play' || p.out > 0) return null;
  if (p.boat >= 0) return landing(W.boats[p.boat], wl, W.boats[p.boat].yaw) ? { t: 'Step off' } : null;
  if (atBell(p)) return canRing(td) ? { t: 'Hold to ring the bell', k: p.ring / T.hold } : { t: td.phase === 'still' ? `The rope is slack for ${Math.ceil(td.slack)} s` : 'The tide is turning', off: true };
  if (atChest(W, wl)) return W.key ? { t: 'Hold to open the chest', k: p.open / P.open } : { t: 'Locked. Its key is on the far roof', off: true };
  if (atKnot(W, wl)) return { t: 'Hold to untie the rope', k: p.open / P.open }; if (nearBoat(W) >= 0) return { t: 'Get in the boat' }; if (hyp(p.x - GATE.x, p.z - GATE.z - 1) < 2.6 && p.y < 2) return { t: 'Sealed. The Root Maze lies behind it', off: true }; return null;
}

// ---- things that happen
function on(e) {
  const M = app.M, solo = app.players === 1, i = e.i, S = stages[i], me = i === 0 || !solo, v = hud.p[i], ot = hud.p[1 - i], q = me ? 1 : 0.25, foam = S?.S.pal.foam, once = k => { if (app.stats.first[k]) return false; app.stats.first[k] = 1; return true; };
  switch (e.type) {
    case 'ring': SND.bell(i, me ? 1 : 0.85); SND.setMood('warn'); S.swT = 0; app.stats.ring[i]++; stages.forEach((s, k) => { const wet = rising(M.tide, k); if (k === 0 || !solo) hud.p[k].say(k === i ? (wet ? 'Water in five seconds. Hold on!' : 'The water will leave in five seconds') : wet ? 'The other bell! Climb!' : 'The other bell! Your water will leave', 3, wet ? 'bad' : ''); }); break;
    case 'tideMove': SND.rush(1); break; case 'tideStill': SND.rush(0); SND.setMood('calm'); break;
    case 'swing': if (me) SND.sfx.swing(); break; case 'dash': if (me) SND.sfx.dash(); if (!e.duel && S) S.fx.burst(M.worlds[i].player.x, M.worlds[i].player.y + 0.1, M.worlds[i].player.z, S.S.pal.bank, 6, 2, 0.09, 4); break;
    case 'ghostHit': S.fx.hitStar(e.x, e.y + 0.9, e.z); if (me) { SND.sfx.hit(); app.shake = Math.max(app.shake, 0.1); } break;
    case 'ghostDown': S.fx.rings(e.x, Math.max(e.y, S.wl), e.z, 2.6, foam, 3); if (me) SND.sfx.down(e.size); app.stats.down[i]++; if (me) { if (e.rests) v.say('It rests for good. One heart back', 2.4); else if (once('down' + i)) v.say(`It sinks, and climbs out on ${NAME[1 - i]}'s shore`, 3.2); } break;
    case 'ghostUp': S.fx.rings(e.x, Math.max(e.y, S.wl), e.z, 2.4, foam, 3); if (me && e.col !== null) { SND.sfx.up(e.size); if (once('up' + i)) v.say(`A ghost from ${NAME[1 - i]}'s shore!`, 2.6, 'bad'); } break;
    case 'ghostWind': if (me) SND.sfx.wind(); break; case 'hurt': S.fx.hitStar(e.x, e.y + 1, e.z, '#E2492F'); if (me) { SND.sfx.hurt(); app.shake = Math.max(app.shake, 0.28); } break; case 'faint': if (me) v.say('You wake up at home', 2.6); break;
    case 'sweep': S.fx.rings(e.x, S.wl, e.z, 3, foam, 3); S.fx.burst(e.x, S.wl, e.z, foam, 16, 5, 0.13); if (me) { SND.sfx.sweep(); v.say('The flood carries you home', 2.8, 'bad'); } break; case 'home': S.c.snap = true; S.c.yaw = -0.13; break;
    case 'board': if (me) SND.sfx.board(); break; case 'step': if (me) SND.sfx.step(); break; case 'land': if (me) SND.sfx.step(); break; case 'nowhere': if (me) { SND.sfx.no(); v.say('Nowhere to step off here', 1.4); } break; case 'locked': if (me) SND.sfx.no(); break; case 'fetched': if (me) { SND.sfx.board(); v.say('The shalik brings a boat', 2); } break; case 'boatHome': S.fx.rings(e.x, S.wl, e.z, 2, foam, 2); break;
    case 'key': if (me) { SND.sfx.pick(); v.say('You have the key to the chest', 2.6); } S.fx.burst(e.x, e.y + 0.8, e.z, '#EFB437', 14, 3.6, 0.09, 6, S.fx.star); break; case 'knot': if (me) { SND.sfx.untie(); v.say('Untied. Take it from the top at high water', 3); } break;
    case 'strand': { const m = A.hank(S.S), at = [[5, ground(5, 3.5) + 0.8, 3.5], [POLE.x, POLE.h, POLE.z], [e.x, e.y + 3, e.z]][e.k]; S.S.scene.add(m); S.fly.push({ m, t: 0, x: at[0], y: at[1], z: at[2] }); const n = M.worlds[i].strands.filter(Boolean).length; if (me) SND.sfx.strand(); if (me) v.say(`Strand ${n} of 3`, 2.4, 'good'); if (!solo) ot.say(`${NAME[i]} has ${n} of 3 strands`, 2.2); else if (i === 1) hud.p[0].say(`Babui has ${n} of 3 strands`, 2.2); break; }
    case 'open': SND.bell(i, 0.8); SND.setMood('warn'); for (const k of solo ? [0] : [0, 1]) hud.p[k].say(solo && i === 0 ? 'You have all three strands!' : `${NAME[i]} has all three strands!`, 3.4, 'good'); break;
    case 'choose': SND.rush(0); SND.setMood('off'); layout(); chooser(true); break; case 'chose': SND.sfx.chose(); $(`#c${i}`).classList.add('done'); break; case 'reveal': chooser(false); reveal(e.choice); break;
    case 'duel': SND.setMood('fight'); layout(); big('Three steps to win', 2.6); break; case 'tick': SND.sfx.tick(); big(String(Math.ceil(M.duel.count)), 0.9); break; case 'fight': SND.sfx.go(); big('Fight!', 0.9); break;
    case 'clash': SND.sfx.clash(); room.fx.hitStar(e.x, 2, e.z, '#EFB437'); app.shake = 0.22; break; case 'duelHit': SND.sfx.hit(); SND.splash(0.7); room.fx.hitStar(e.x, 2, e.z); app.shake = 0.38; if (Math.abs(e.lead) < STEPS) big(e.lead === 0 ? 'Level' : `${NAME[e.lead > 0 ? 0 : 1]} leads by ${Math.abs(e.lead)}`, 1.3); break;
    case 'under': SND.sfx.under(); SND.setMood('off'); big(`${NAME[e.i]} goes under`, 2.4); { const x = e.i ? 6.5 : -6.5; room.fx.burst(x, 0.3, 0, '#FFF6E0', 22, 6, 0.18); room.fx.rings(x, 0.1, 0, 5, '#FFF6E0', 3); } break;
    case 'peace': SND.setMood('off'); layout(); big('', 0); app.endT = 7.5; break; case 'end': app.endT = 0.5; break;
  }
}
let bigT = 0; function big(t, s) { const b = $('#big'); b.classList.remove('on'); if (!t) return; void b.offsetWidth; b.textContent = t; b.classList.add('on'); bigT = s; }
function chooser(on_) { const c = $('#choose'); c.classList.toggle('on', on_); document.body.classList.toggle('choosing', on_); if (!on_) return; const L = app.players === 1 ? [IN.touch.on ? IN.LABEL.touch : IN.LABEL.solo] : [IN.LABEL.p1, IN.LABEL.p2]; for (const i of [0, 1]) { const e = $(`#c${i}`), k = L[i]; e.classList.remove('done'); e.classList.toggle('cpu', !k); if (k) { e.querySelectorAll('kbd')[0].textContent = k.swing; e.querySelectorAll('kbd')[1].textContent = k.use; } } }
function reveal([a, b]) { const w = (i, c) => `${NAME[i]} ${c === 'up' ? 'keeps' : 'puts'} ${i ? 'his' : 'her'} oar ${c}`; big(`${w(0, a)}\n${w(1, b)}`, REVEAL - 0.2); if (a === 'down' && b === 'down') SND.sfx.strand(); else SND.sfx.creak(); if (app.players === 1) store.set('trust', clamp(store.get('trust', 0) + (a === 'down' ? 1 : -1), -3, 3)); }
function finish() {
  const M = app.M, w = M.winner, solo = app.players === 1; $('#end h2').textContent = w === 2 ? 'You both win' : solo ? (w === 0 ? 'Your shore is saved' : "Babui's shore is saved") : `${NAME[w]} wins`; $('#end .why').textContent = w === 2 ? 'The bell is whole and the tide is fair again. One shalik is bad luck. Two are good luck.' : `${NAME[w]}'s village stays dry for good. ${NAME[1 - w]}'s moves onto its roofs. ${solo ? 'Babui will remember what you chose.' : 'Next time, somebody could put the oar down.'}`;
  const t = Math.round(M.time); $('#end .stat').innerHTML = [['Race', `${Math.floor(t / 60)} min ${t % 60} s`], ['Ghosts beaten', app.stats.down.map((n, i) => `${n} <small>${NAME[i]}</small>`).join(' ')], ['Bells rung', app.stats.ring.map((n, i) => `${n} <small>${NAME[i]}</small>`).join(' ')]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join(''); if (solo) store.set('easy', clamp(store.get('easy', 1.3) + (w === 0 ? -0.25 : w === 1 ? 0.2 : -0.1), 0, 1.5)); setMode('end');
}

// ---- one frame
function inputFor(i, raw) {
  if (inRoom()) return { x: raw.x, z: -raw.y, swing: raw.swing, use: raw.use, hold: raw.hold }; const y = stages[i].c.yaw, s = Math.sin(y), c = Math.cos(y); return { x: s * raw.y - c * raw.x, z: c * raw.y + s * raw.x, swing: raw.swing, use: raw.use, hold: raw.hold };
}
const SUB = 1 / 120, pend = [{ swing: false, use: false }, { swing: false, use: false }];
function simulate(dt, raws) {
  const M = app.M; app.acc = Math.min(app.acc + dt, 0.12); for (const i of [0, 1]) for (const k of ['swing', 'use']) if (raws[i][k]) pend[i][k] = true;   // a press waits here until a step uses it
  while (app.acc >= SUB) { app.acc -= SUB; const inp = [0, 1].map(i => app.bots[i] ? botInput(M, i, app.bots[i], SUB) : inputFor(i, { ...raws[i], ...pend[i] })); for (const q of pend) q.swing = q.use = false; const ph = M.phase; step(M, inp, SUB); if (M.phase !== ph) layout(); if (M.events.length) { const ev = M.events.splice(0); for (const e of ev) on(e); } }
}
const NONE = { x: 0, y: 0, lx: 0, dx: 0, dy: 0, swing: false, use: false, hold: false };
function tick(dt, raws) {
  app.t += dt; app.shake = Math.max(0, app.shake - dt * 0.9); const t = app.t, M = app.M; if (bigT > 0 && (bigT -= dt) <= 0) $('#big').classList.remove('on');
  if (['title', 'how', 'story', 'load'].includes(app.mode)) { const S = stages[0], wl = LOW + (HIGH - LOW) * (0.5 + 0.5 * Math.sin(t * 0.22 - 1.1)), a = 0.55 + Math.sin(t * 0.05) * 0.5; S.S.level(wl, 0, t); S.S.look(-6, -6); S.wl = wl; S.boats.forEach((m, k) => { const q = [[-10, 1.5, 0.6], [15, 5.5, 2.2]][k]; m.position.set(q[0], Math.max(ground(q[0], q[1]) + 0.16, wl) + Math.sin(t * 1.6 + k) * 0.05, q[1]); m.rotation.set(0, q[2], Math.sin(t + k) * 0.04); }); S.hero.pose({ x: -16.9, y: 3.75, z: -12.3, yaw: 0.75, speed: 0, swing: -1, mode: 'walk', inv: 0 }, dt); S.bird.fly(-15.4, 5.7, -11.2, -10, -4, dt, t); S.mark.visible = false; S.bell.bell.rotation.z = Math.sin(t * 1.1) * 0.05; S.fx.update(dt); const px = -2 + Math.sin(a) * 12, pz = 6 + Math.cos(a) * 9; S.cam.position.set(px, 7.2 + Math.sin(t * 0.13) * 0.7, pz); S.cam.lookAt(-11, 3.4, -9); S.S.sky.position.set(px, 0, pz); return; }
  if (app.mode === 'play') { app.stats.t += dt; simulate(dt, raws); if (app.endT > 0 && (app.endT -= dt) <= 0) { finish(); return; } }
  const still = app.mode !== 'play', d = still ? dt * 0.0001 : dt;
  if (inRoom()) { room.sync(M, still && app.mode === 'pause' ? d : dt, t); const D = M.duel, L = D ? D.tilt / STEPS : 0; hud.gauge(0.5 - L * 0.5, 0.5 + L * 0.5, 0, M.phase === 'duel' ? 'Three steps' : 'One tide'); const c = $('#choose i'); if (M.phase === 'choose') c.style.width = `${100 * (1 - M.t / CHOOSE)}%`; return; }
  const td = M.tide, f = v => clamp((v - LOW) / (HIGH - LOW), 0, 1); hud.gauge(f(level(td, 0)), f(level(td, 1)), td.slack, td.phase === 'warn' ? `Turning ${Math.ceil(T.warn - td.t)}` : td.phase === 'move' ? 'Turning' : '');
  for (const i of [0, 1]) { const S = stages[i], W = M.worlds[i], p = W.player, solo = app.players === 1, bot = !!app.bots[i], g = goal(M, i); S.sync(M, d, t, bot ? null : g); S.view(p, p.boat >= 0 ? W.boats[p.boat] : null, still ? NONE : raws[i] || NONE, d || 1e-4, td.phase === 'move', bot); if (!bot) { const lab = solo ? (IN.touch.on ? IN.LABEL.touch : performance.now() - IN.lastPad[0] < 4000 ? IN.LABEL.pad : IN.LABEL.solo) : i ? IN.LABEL.p2 : IN.LABEL.p1; hud.p[i].update(W, g, useHint(M, i), lab.use, rising(td, i) && td.phase === 'warn' && p.y < 3 && p.boat < 0 && p.out <= 0 ? String(Math.ceil(T.warn - td.t)) : '', dt); } }
  if (app.pip) { const s = M.worlds[1].strands.filter(Boolean).length; if (app.pipN !== s) { app.pipN = s; $('#pip b').textContent = `Babui's shore: ${s} of 3`; } }
}
function draw() {
  const H = innerHeight; R.setScissorTest(true); let n = 0; for (const v of app.views) { const st = v.k === 'room' ? room : v.k === 'title' ? stages[0] : stages[v.k], cam = st.cam, a = v.w / v.h, base = v.k === 'room' ? 46 : 54, hf = Math.tan(base * Math.PI / 360); cam.aspect = a; cam.fov = a >= 1.05 ? base : Math.min(80, 2 * Math.atan(hf * 1.05 / a) * 180 / Math.PI); cam.updateProjectionMatrix(); R.setViewport(v.x, H - v.y - v.h, v.w, v.h); R.setScissor(v.x, H - v.y - v.h, v.w, v.h); const inset = v === app.pip; R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = app.q < 3 && (inset ? app.frame % 8 === 0 : app.q < 2 || app.frame % 2 === 0) || app.frame < 3; R.render(st.S?.scene || st.r.scene, cam); n++; }
}
function quality(dt) {                                         // too slow? draw fewer dots before anything else
  app.slow = damp(app.slow || 0.016, dt, 1.2, dt); app.qT = (app.qT || 0) + dt; if (app.qT < 2.5) return; if (app.slow > 0.026 && app.q < 4) { app.q++; app.qT = 0; } else if (app.slow < 0.0125 && app.q > 0 && app.qT > 12) { app.q--; app.qT = 0; } else return; ratio();
}
const ratio = () => { const m = Math.min(devicePixelRatio || 1, coarse ? 1.75 : 2); R.setPixelRatio(m * [1, 0.8, 0.66, 0.55, 0.45][app.q]); layout(); };
let last = 0; app.frame = 0;
function loop(now) {
  requestAnimationFrame(loop); if (app.hold) return; const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000)); last = now; app.frame++;
  if (IN.pressed('Escape') || IN.pressed('KeyP')) { if (app.mode === 'play') setMode('pause'); else if (app.mode === 'pause') setMode('play'); else if (app.mode === 'how') setMode('title'); else if (app.mode === 'story') start(1); } if (IN.pressed('KeyM')) mute();
  const two = app.players === 2, raws = two ? [IN.read('p1', 1), IN.read('p2', 0)] : [IN.read('solo', 0), NONE]; raws.forEach((r, i) => { r.dx = !two && i === 0 ? IN.look.dx : 0; r.dy = !two && i === 0 ? IN.look.dy : 0; }); tick(dt, raws); draw(); IN.endFrame(); if (document.visibilityState === 'visible') quality(dt);
}
function mute() { SND.setMute(!SND.muted); document.querySelectorAll('.mute').forEach(b => { b.textContent = SND.muted ? 'Sound: off' : 'Sound: on'; }); }

// ---- the painted opening
let card = 0; const CARDS = ['Two sisters kept the bell that turned the tide.', 'In the worst flood, each pulled it toward her own shore. The bell broke, and so did the world.', "Moyna's village floods a little higher every year. Her father rowed out to the bell. Only his oar came back.", 'One shalik is bad luck, so everyone chased it away. Moyna let it stay. It knows where the bell hangs.'];
function story(n) { if (n >= CARDS.length) { store.set('seen', 1); start(1); return; } card = n; if (app.mode !== 'story') setMode('story'); $('#story .roll').style.transform = `translateX(${-100 * n}%)`; $('#story p').textContent = CARDS[n]; $('#story .dots').innerHTML = CARDS.map((_, k) => `<i class="${k === n ? 'on' : ''}"></i>`).join(''); $('#next').textContent = n === CARDS.length - 1 ? 'Begin' : 'Next'; if (n) SND.sfx.ui(); }

function wire() {
  const go = (s, f) => document.querySelectorAll(s).forEach(b => b.addEventListener('click', () => { SND.wake(); f(b); })); go('#solo', () => { SND.sfx.ui(); if (store.get('seen', 0)) start(1); else story(0); }); go('#duo', () => { SND.sfx.ui(); start(2); }); go('.how', () => { SND.sfx.ui(); setMode('how'); }); go('.home', () => { app.M = null; setMode('title'); }); go('#next', () => story(card + 1)); go('#skip', () => { store.set('seen', 1); start(1); }); go('#again', () => start(app.players)); go('#restart', () => start(app.players)); go('#resume', () => setMode('play')); go('.mute', mute); go('.full', () => { const d = document; try { (d.fullscreenElement ? d.exitFullscreen() : d.documentElement.requestFullscreen())?.catch?.(() => {}); } catch {} }); if (!document.fullscreenEnabled) document.querySelectorAll('.full').forEach(b => b.remove()); go('#menu', () => { if (app.mode === 'play') setMode('pause'); }); go('#watch', () => story(0));
  for (const b of document.querySelectorAll('#c0 button')) b.addEventListener('click', () => { if (app.players === 1) pend[0][b.dataset.k === 'up' ? 'swing' : 'use'] = true; b.blur(); });
  IN.bindLook(canvas, () => { if (app.mode === 'play') IN.tap.swing = true; }); IN.bindTouch($('#touch')); addEventListener('pointerdown', e => { SND.wake(); if (e.pointerType === 'touch' && !document.body.classList.contains('touch')) { document.body.classList.add('touch'); IN.touch.on = true; layout(); } }, true); addEventListener('keydown', () => SND.wake(), true);
  addEventListener('resize', layout); document.addEventListener('visibilitychange', () => { if (document.hidden && app.mode === 'play') setMode('pause'); }); if (coarse) { document.body.classList.add('touch'); IN.touch.on = true; } if (SND.muted) document.querySelectorAll('.mute').forEach(b => { b.textContent = 'Sound: off'; });
}
async function boot(saved) {
  const say = (t, k) => { $('#load span').textContent = t; $('#load i').style.width = k + '%'; return new Promise(r => setTimeout(r, 20)); };
  try { R = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch { document.body.classList.add('nogl'); $('#load span').textContent = 'This browser cannot draw 3D. Try Chrome or Safari on a newer device.'; return; }
  R.shadowMap.enabled = true; R.setPixelRatio(Math.min(devicePixelRatio || 1, coarse ? 1.75 : 2)); hud = new Hud(); await say('Painting her shore', 15); stages = [new Stage(0)]; await say('Painting his shore', 50); stages.push(new Stage(1)); await say('Hanging the bell', 85); room = new RoomStage(); app.players = 1; wire(); setMode('title'); tick(0.001, [NONE, NONE]); for (const S of stages) R.compile(S.S.scene, S.cam); R.compile(room.r.scene, room.cam); draw(); document.body.classList.add('ready');
  if (saved?.v === 1 && saved.M) { app.M = saved.M; app.bots = saved.bots; app.stats = saved.stats; start(saved.players, false); setMode('pause'); } last = performance.now(); requestAnimationFrame(loop);
}
globalThis.tidebell = { get R() { return R; }, app, tick, draw, start, story, setMode, layout, get stages() { return stages; }, get room() { return room; }, get hud() { return hud; } };
const hot = globalThis.claude?.hot; hot?.snapshot?.(() => (['play', 'pause'].includes(app.mode) && app.M ? { v: 1, M: app.M, bots: app.bots, players: app.players, stats: app.stats } : {})); if (hot?.ready) hot.ready(d => boot(d)); else boot(hot?.data);
