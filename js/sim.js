// The whole game as plain data. No drawing in here, so matches can be run and tested at any speed.
import { surfaceAt, overhead, platforms, pushOut, ground, roofY, HOME, BELL, CHEST, ROOF_KEY, POLE, HOUSES, MOORINGS, GHOST_SPOTS, HOME_LIGHT, BOUNDS, LOW, DECKS } from './map.js';
import { T, newTide, stepTide, level, ring, canRing } from './tide.js';

export const P = { r: 0.4, tall: 1.55, run: 6.3, wade: 3.5, acc: 46, hp: 5, swing: 0.44, a: 0.1, b: 0.27, reach: 2.2, arc: 0.1, dash: 0.24, dashV: 14.5, dashCd: 0.8, inv: 1.1, deep: 1.12, step: 0.6, grav: 24, open: 1.3, out: 3, faint: 4 };
export const G = { hp: [2, 3, 4], r: [0.55, 0.8, 1.15], v: [2.8, 3.1, 3.2], see: [9, 11, 13], wind: [0.55, 0.55, 0.7], lunge: 0.28, lv: [8.5, 9.5, 10.5], reach: [1.7, 2.1, 2.7], rest: 0.95, sink: 1.2, rise: 0.9 };
export const B = { r: 0.95, v: 8.8, turn: 2.7, draft: 0.42 };
export const FELL = 8, CHOOSE = 5, REVEAL = 3, OPENING = 3.4, STEPS = 3, DISC = 7.4;
const hyp = Math.hypot, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const wrap = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
export const NOTHING = { x: 0, z: 0, swing: false, use: false, hold: false };
export function rnd(M) { M.rng = (M.rng + 0x6D2B79F5) | 0; let t = Math.imul(M.rng ^ M.rng >>> 15, 1 | M.rng); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
const ev = (M, type, o) => { M.events.push({ type, ...o }); };

function newPlayer() { return { x: HOME.x, z: HOME.z, y: 3.75, vx: 0, vz: 0, vy: 0, yaw: 0, hp: P.hp, inv: 0, swing: 0, hits: [], dash: 0, dashCd: 0, boat: -1, ring: 0, open: 0, out: 0, air: false, moving: 0 }; }
function newWorld(i) { return { i, player: newPlayer(), boats: MOORINGS.map(m => ({ x: m.x, z: m.z, yaw: m.yaw, v: 0, y: 1.3, idle: 0 })), ghosts: [], spawn: 4, strands: [false, false, false], key: false, knot: false, felled: 0 }; }
export function newMatch({ seed = 1, high = 0 } = {}) {
  const M = { rng: seed | 0, time: 0, phase: 'play', t: 0, tide: newTide(high), worlds: [newWorld(0), newWorld(1)], cross: [], opener: -1, choice: [null, null], duel: null, winner: null, nid: 1, events: [] };
  for (const W of M.worlds) { for (const b of W.boats) b.y = boatRest(b, level(M.tide, W.i)); addGhost(M, W, 0, null, GHOST_SPOTS[0]); addGhost(M, W, 0, null, GHOST_SPOTS[1]); }
  return M;
}
function addGhost(M, W, size, col, at) {
  const g = { id: M.nid++, x: at[0], z: at[1], y: 0, ax: at[0], az: at[1], size, col, hp: G.hp[size], st: 'rise', t: 0, yaw: 0, vx: 0, vz: 0, inv: 0, hit: false, w: rnd(M) * 6 };
  g.y = Math.max(ground(g.x, g.z), level(M.tide, W.i)); W.ghosts.push(g); ev(M, 'ghostUp', { i: W.i, id: g.id, x: g.x, z: g.z, y: g.y, size, col }); return g;
}
const inLight = (x, z) => hyp(x - DECKS[0].x, z - DECKS[0].z) < HOME_LIGHT;
function spotNear(M, p) {
  for (let k = 0; k < 24; k++) { const a = rnd(M) * 6.283, r = 7 + rnd(M) * 4, x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r; if (Math.abs(x) < BOUNDS.x - 1 && Math.abs(z) < BOUNDS.z - 1 && !inLight(x, z)) return [x, z]; }
  return GHOST_SPOTS[(rnd(M) * GHOST_SPOTS.length) | 0];
}

export function step(M, inp, dt) {
  M.t += dt;
  if (M.phase === 'play' || M.phase === 'opening') {
    M.time += dt;
    const c = stepTide(M.tide, dt); if (c) ev(M, c === 'move' ? 'tideMove' : 'tideStill', {});
    for (const W of M.worlds) stepWorld(M, W, M.phase === 'play' ? inp[W.i] || NOTHING : NOTHING, dt);
    for (let k = M.cross.length - 1; k >= 0; k--) { const x = M.cross[k]; if ((x.t -= dt) <= 0) { M.cross.splice(k, 1); const W = M.worlds[x.to]; addGhost(M, W, x.size, x.col, spotNear(M, W.player)); } }
    if (M.phase === 'play') for (const W of M.worlds) if (M.phase === 'play' && W.strands.every(Boolean)) { M.opener = W.i; go(M, 'opening'); ev(M, 'open', { i: W.i }); }
    if (M.phase === 'opening' && M.t >= OPENING) { go(M, 'choose'); ev(M, 'choose', {}); }
  } else if (M.phase === 'choose') {
    for (const i of [0, 1]) if (!M.choice[i] && M.t > 0.35) { const I = inp[i] || NOTHING; const c = I.swing ? 'up' : I.use ? 'down' : null; if (c) { M.choice[i] = c; ev(M, 'chose', { i }); } }
    if ((M.choice[0] && M.choice[1]) || M.t >= CHOOSE) { for (const i of [0, 1]) M.choice[i] ||= 'up'; go(M, 'reveal'); ev(M, 'reveal', { choice: [...M.choice] }); }
  } else if (M.phase === 'reveal') {
    if (M.t >= REVEAL) {
      if (M.choice[0] === 'down' && M.choice[1] === 'down') { M.winner = 2; go(M, 'peace'); ev(M, 'peace', {}); }
      else { M.duel = newDuel(M); go(M, 'duel'); ev(M, 'duel', { lead: M.duel.lead }); }
    }
  } else if (M.phase === 'duel') stepDuel(M, inp, dt);
}
function go(M, phase) { M.phase = phase; M.t = 0; }

function stepWorld(M, W, I, dt) {
  const p = W.player, wl = level(M.tide, W.i);
  p.inv = Math.max(0, p.inv - dt); p.dashCd = Math.max(0, p.dashCd - dt); if (p.swing > 0) p.swing = Math.max(0, p.swing - dt);
  if (p.out > 0) { p.out -= dt; if (p.out <= 0) comeHome(M, W); }
  else if (p.boat >= 0) stepRider(M, W, I, wl, dt); else stepWalker(M, W, I, wl, dt);
  W.boats.forEach((b, k) => stepBoat(M, W, b, k, wl, dt));
  fetch(M, W, p, wl, dt);
  if (p.boat >= 0 && p.out <= 0) { const b = W.boats[p.boat]; p.x = b.x; p.z = b.z; p.y = b.y + 0.3; }
  if (p.out <= 0) { if (p.swing > 0) strike(M, W, p); gather(M, W, p); }
  for (let k = W.ghosts.length - 1; k >= 0; k--) if (stepGhost(M, W, W.ghosts[k], wl, dt)) W.ghosts.splice(k, 1);
  if (M.phase === 'play' && (W.spawn -= dt) <= 0) {
    W.spawn = 7;
    if (W.ghosts.filter(g => g.size === 0).length < 2 && W.ghosts.length < 6) { const far = GHOST_SPOTS.filter(s => hyp(s[0] - p.x, s[1] - p.z) > 9); addGhost(M, W, 0, null, far[(rnd(M) * far.length) | 0]); }
  }
}
function comeHome(M, W) { const p = W.player, hp = p.hp <= 0 ? P.hp : p.hp; Object.assign(p, newPlayer(), { hp, inv: 1.6 }); ev(M, 'home', { i: W.i }); }
function sweep(M, W) { const p = W.player; ev(M, 'sweep', { i: W.i, x: p.x, z: p.z }); p.out = P.out; p.swing = 0; p.ring = p.open = 0; p.vx = p.vz = p.vy = 0; }
function hurt(M, W, dx, dz) {
  const p = W.player; if (p.inv > 0 || p.dash > 0 || p.out > 0) return false;
  p.hp--; p.inv = P.inv; p.ring = p.open = 0; if (p.boat < 0) { p.vx = dx * 9; p.vz = dz * 9; } ev(M, 'hurt', { i: W.i, x: p.x, y: p.y, z: p.z });
  if (p.hp <= 0) { p.out = P.faint; if (p.boat >= 0) { W.boats[p.boat].idle = 0; p.boat = -1; } ev(M, 'faint', { i: W.i }); }
  return true;
}
function gather(M, W, p) {
  if (!W.key) { const H = HOUSES[ROOF_KEY.house]; if (p.boat < 0 && hyp(p.x - H.x, p.z - H.z) < 1.35 && Math.abs(p.y - roofY(H, H.x, H.z)) < 1.3) { W.key = true; ev(M, 'key', { i: W.i, x: p.x, y: p.y, z: p.z }); } }
  if (W.knot && !W.strands[1] && Math.abs(p.y + 0.6 - POLE.h) < 1.7 && hyp(p.x - POLE.x, p.z - POLE.z) < 2.7) strand(M, W, 1);
  if (!W.strands[2] && W.felled >= FELL) strand(M, W, 2);
}
function strand(M, W, k) { W.strands[k] = true; ev(M, 'strand', { i: W.i, k, x: W.player.x, y: W.player.y, z: W.player.z }); }
export const atBell = p => p.boat < 0 && p.y > 3 && hyp(p.x - BELL.x, p.z - BELL.z) < 1.75;
export const atKnot = (W, wl) => !W.knot && W.player.boat < 0 && W.player.y < 1.6 && hyp(W.player.x - POLE.x, W.player.z - POLE.z) < 1.8 && wl < ground(POLE.x, POLE.z) + 0.8;
export const atChest = (W, wl) => !W.strands[0] && W.player.boat < 0 && hyp(W.player.x - CHEST.x, W.player.z - CHEST.z) < 2 && wl < LOW + 0.9;
export function nearBoat(W) { const p = W.player; let best = -1, d = 2.7; if (p.boat < 0) W.boats.forEach((b, k) => { const e = hyp(b.x - p.x, b.z - p.z); if (e < d && Math.abs(b.y - p.y) < 2.3) { d = e; best = k; } }); return best; }

function stepWalker(M, W, I, wl, dt) {
  const p = W.player; let mx = I.x, mz = I.z; const m = hyp(mx, mz); if (m > 1) { mx /= m; mz /= m; }
  const bell = atBell(p), locked = atChest(W, wl) && !W.key, chest = atChest(W, wl) && W.key, knot = atKnot(W, wl); let busy = false;
  if (locked && I.use) ev(M, 'locked', { i: W.i });
  if (bell && I.hold && canRing(M.tide) && p.swing <= 0) { busy = true; p.ring += dt; p.yaw = Math.PI / 2; if (p.ring >= T.hold) { p.ring = 0; if (ring(M.tide, W.i)) ev(M, 'ring', { i: W.i }); } }
  else p.ring = Math.max(0, p.ring - dt * 2);
  if (chest && I.hold && p.swing <= 0) { busy = true; p.open += dt; p.yaw = Math.atan2(CHEST.x - p.x, CHEST.z - p.z); if (p.open >= P.open) { p.open = 0; strand(M, W, 0); } }
  else if (knot && I.hold && p.swing <= 0) { busy = true; p.open += dt; p.yaw = Math.atan2(POLE.x - p.x, POLE.z - p.z); if (p.open >= P.open) { p.open = 0; W.knot = true; ev(M, 'knot', { i: W.i }); } } else p.open = Math.max(0, p.open - dt * 2);
  if (I.use && !busy && !(bell && canRing(M.tide)) && !chest && !knot && !locked) {
    const b = nearBoat(W);
    if (b >= 0 && p.dash <= 0) { p.boat = b; W.boats[b].idle = 0; p.vx = p.vz = 0; p.dash = 0; ev(M, 'board', { i: W.i }); return; }
    if (p.dashCd <= 0 && p.dash <= 0) { p.dash = P.dash; p.dashCd = P.dashCd; if (m > 0.2) p.yaw = Math.atan2(mx, mz); ev(M, 'dash', { i: W.i }); }
  }
  if (I.swing && p.swing <= 0 && p.dash <= 0 && !busy) { p.swing = P.swing; p.hits = []; ev(M, 'swing', { i: W.i }); if (m > 0.2) p.yaw = Math.atan2(mx, mz); aim(W, p); }
  if (busy) mx = mz = 0;
  const depth = Math.max(0, wl - p.y), sp = (P.run + (P.wade - P.run) * clamp((depth - 0.25) / 0.6, 0, 1)) * (p.swing > 0 ? 0.55 : 1);
  if (p.dash > 0) { p.dash -= dt; p.vx = Math.sin(p.yaw) * P.dashV; p.vz = Math.cos(p.yaw) * P.dashV; if (p.dash <= 0) { p.vx *= 0.35; p.vz *= 0.35; } }
  else { const ex = mx * sp - p.vx, ez = mz * sp - p.vz, e = hyp(ex, ez), k = e > 0 ? Math.min(1, P.acc * dt / e) : 0; p.vx += ex * k; p.vz += ez * k; }
  if (m > 0.15 && !busy && p.dash <= 0) p.yaw += wrap(Math.atan2(mx, mz) - p.yaw) * Math.min(1, dt * 16);
  p.moving = hyp(p.vx, p.vz);
  const o = { x: p.x + p.vx * dt, z: p.z + p.vz * dt }; pushOut(o, P.r, p.y + 0.3, p.y + P.tall);
  if (!open(p, o.x, o.z, wl)) { if (open(p, o.x, p.z, wl)) o.z = p.z; else if (open(p, p.x, o.z, wl)) o.x = p.x; else { o.x = p.x; o.z = p.z; } }
  p.x = o.x; p.z = o.z;
  const s = surfaceAt(p.x, p.z, p.y + P.step);
  if (p.y <= s + 0.02 || (!p.air && p.y - s < 0.4)) { p.y += (s - p.y) * Math.min(1, dt * 24); p.vy = 0; p.air = false; }
  else { p.vy -= P.grav * dt; p.y += p.vy * dt; p.air = true; if (p.y <= s) { p.y = s; p.vy = 0; p.air = false; ev(M, 'land', { i: W.i }); } }
  if (wl - p.y > P.deep) sweep(M, W);
}
function aim(W, p) {                                          // a little help: turn to the nearest ghost roughly in front of you
  let best = null, d = 3.9; for (const g of W.ghosts) { if (g.st === 'sink' || g.st === 'rise') continue; const e = hyp(g.x - p.x, g.z - p.z) - G.r[g.size] * 0.6; if (e < d && Math.abs(g.y - p.y) < 2 && Math.abs(wrap(Math.atan2(g.x - p.x, g.z - p.z) - p.yaw)) < 1.75) { d = e; best = g; } }
  if (best) { p.yaw = Math.atan2(best.x - p.x, best.z - p.z); if (p.boat < 0 && d > 1.5) { p.vx = Math.sin(p.yaw) * 6.5; p.vz = Math.cos(p.yaw) * 6.5; } }
}
function open(p, x, z, wl) {                                 // may I walk there? (never by accident into deep water)
  if (overhead(x, z, p.y, P.step, P.tall + 0.15)) return false;
  const s = surfaceAt(x, z, p.y + P.step); return !(wl - s > P.deep && wl - surfaceAt(p.x, p.z, p.y + P.step) <= P.deep);
}

const boatRest = (b, wl) => Math.max(ground(b.x, b.z) + 0.16, wl - 0.02), tmp = [];
function boatOpen(x, z, wl) { if (wl - ground(x, z) < B.draft) return false; for (const y of platforms(x, z, tmp)) if (y > wl - 0.45 && y < wl + 2.4) return false; return true; }
function boatFits(b, x, z, wl) { const s = Math.sin(b.yaw) * 1.25, c = Math.cos(b.yaw) * 1.25; return boatOpen(x, z, wl) && boatOpen(x + s, z + c, wl) && boatOpen(x - s, z - c, wl); }
export const afloat = (b, wl) => wl - ground(b.x, b.z) > B.draft;
function stepRider(M, W, I, wl, dt) {
  const p = W.player, b = W.boats[p.boat]; let mx = I.x, mz = I.z; const m = Math.min(1, hyp(mx, mz));
  p.ring = p.open = 0; p.dash = 0; p.air = false; p.vx = p.vz = p.vy = 0; b.idle = 0;
  if (I.swing && p.swing <= 0) { p.swing = P.swing; p.hits = []; ev(M, 'swing', { i: W.i }); aim(W, p); p.aim = p.yaw; }
  if (I.use) { const s = landing(b, wl, m > 0.2 ? Math.atan2(mx, mz) : b.yaw); if (s) { p.boat = -1; p.x = s.x; p.z = s.z; p.y = s.y; p.inv = Math.max(p.inv, 0.3); ev(M, 'step', { i: W.i }); return; } ev(M, 'nowhere', { i: W.i }); }
  const wet = afloat(b, wl);
  if (wet && m > 0.12) { const d = wrap(Math.atan2(mx, mz) - b.yaw); b.yaw = wrap(b.yaw + clamp(d, -B.turn * dt, B.turn * dt)); b.v += (B.v * m * Math.max(0.12, Math.cos(d)) - b.v) * Math.min(1, dt * 1.7); }
  else b.v *= Math.exp(-dt * (wet ? 1.1 : 9));
  if (!wet) b.v = 0;
  const o = { x: b.x + Math.sin(b.yaw) * b.v * dt, z: b.z + Math.cos(b.yaw) * b.v * dt }; if (pushOut(o, B.r, wl - 0.3, wl + 1.5)) b.v *= 0.97;
  if (!boatFits(b, o.x, o.z, wl)) { if (boatFits(b, o.x, b.z, wl)) o.z = b.z; else if (boatFits(b, b.x, o.z, wl)) o.x = b.x; else { o.x = b.x; o.z = b.z; } b.v *= 0.94; }
  b.x = o.x; b.z = o.z; p.yaw = p.swing > 0 ? p.aim ?? b.yaw : b.yaw; p.moving = Math.abs(b.v);
}
export function landing(b, wl, dir) {                          // the best place to step off
  let best = null, top = -1e9;
  for (const r of [1.5, 2.0, 2.6]) for (let k = 0; k < 16; k++) {
    const a = dir + k * Math.PI / 8, o = { x: b.x + Math.sin(a) * r, z: b.z + Math.cos(a) * r }, s = surfaceAt(o.x, o.z, b.y + 1.5);
    if (wl - s > 0.85) continue; const q = { ...o }; if (pushOut(q, P.r, s + 0.3, s + P.tall) || overhead(o.x, o.z, s, P.step, P.tall + 0.1)) continue;
    const v = Math.cos(a - dir) * 1.4 - r * 0.5 + clamp(s - wl, -1, 0.6); if (v > top) { top = v; best = { ...o, y: s }; }
  }
  return best;
}
function stepBoat(M, W, b, k, wl, dt) {
  b.y += (boatRest(b, wl) - b.y) * Math.min(1, dt * 7);
  if (W.player.boat === k) return; b.v = 0; b.idle = W.player.out <= 0 && hyp(b.x - W.player.x, b.z - W.player.z) < 13 ? 0 : b.idle + dt; const m = MOORINGS[k];   // it waits while you are near
  if (b.idle > 6 && afloat(b, wl) && hyp(b.x - m.x, b.z - m.z) > 2.2) { ev(M, 'boatHome', { i: W.i, k, x: b.x, z: b.z }); b.x = m.x; b.z = m.z; b.yaw = m.yaw; b.y = boatRest(b, wl); b.idle = 0; }
}

function fetch(M, W, p, wl, dt) {                               // marooned on a roof at high water: the shalik brings a boat
  const deck = DECKS.some(d => Math.abs(p.x - d.x) <= d.hw + 0.3 && Math.abs(p.z - d.z) <= d.hd + 0.3), lost = p.boat < 0 && p.out <= 0 && !deck && wl > 2.4 && p.y > 2.4 && !W.boats.some(b => hyp(b.x - p.x, b.z - p.z) < 7);
  W.alone = lost ? (W.alone || 0) + dt : 0; if (W.alone < 2) return; W.alone = 0; const b = W.boats.map(q => ({ q, d: hyp(q.x - p.x, q.z - p.z) })).sort((a, c) => a.d - c.d)[0].q;
  for (const r of [2.6, 3.2, 3.8, 4.6, 5.4]) for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r; if (Math.abs(x) > BOUNDS.x || Math.abs(z) > BOUNDS.z) continue; const o = { x, z }; b.yaw = a + Math.PI / 2; if (pushOut(o, B.r, wl - 0.3, wl + 1.5) || !boatFits(b, x, z, wl)) continue; b.x = x; b.z = z; b.y = boatRest(b, wl); b.idle = 0; ev(M, 'boatHome', { i: W.i, x, z }); ev(M, 'fetched', { i: W.i }); return; }
}
function strike(M, W, p) {
  const t = P.swing - p.swing; if (t < P.a || t > P.b) return; const sx = Math.sin(p.yaw), sz = Math.cos(p.yaw);
  for (const g of W.ghosts) {
    if (g.st === 'sink' || g.st === 'rise' || p.hits.includes(g.id)) continue; const dx = g.x - p.x, dz = g.z - p.z, d = hyp(dx, dz);
    if (d > P.reach + G.r[g.size] * 0.8 || Math.abs(g.y - p.y) > 1.9 || (d > 0.7 && (dx * sx + dz * sz) / d < P.arc)) continue;
    p.hits.push(g.id); g.hp--; const k = d > 0.01 ? 1 / d : 0; g.vx = dx * k * 8; g.vz = dz * k * 8; g.st = 'stun'; g.t = 0; ev(M, 'ghostHit', { i: W.i, x: g.x, y: g.y, z: g.z, size: g.size });
    if (g.hp <= 0) {
      g.st = 'sink'; g.t = 0; const rests = g.size >= 2; W.felled += g.size + 1; ev(M, 'ghostDown', { i: W.i, x: g.x, y: g.y, z: g.z, size: g.size, rests });
      if (rests) p.hp = Math.min(P.hp, p.hp + 1); else M.cross.push({ to: 1 - W.i, size: g.size + 1, col: W.i, t: 2.4 });
    }
  }
}
function stepGhost(M, W, g, wl, dt) {                         // true = gone
  const p = W.player, dx = p.x - g.x, dz = p.z - g.z, d = hyp(dx, dz) || 1e-4, s = g.size; g.t += dt; g.w += dt;
  const alive = p.out <= 0 && !inLight(p.x, p.z), base = Math.max(ground(g.x, g.z), wl) + 0.12, aim = alive && d < 7 && g.st !== 'sink' ? clamp(p.y, base, base + 3.2) : base;
  if (g.st !== 'sink') g.y += (aim - g.y) * Math.min(1, dt * 3.2);
  const face = () => { g.yaw += wrap(Math.atan2(dx, dz) - g.yaw) * Math.min(1, dt * 8); };
  if (g.st === 'sink') return g.t > G.sink;
  if (g.st === 'rise') { face(); if (g.t > G.rise) { g.st = 'idle'; g.t = 0; } return false; }
  if (g.st === 'idle') {
    const a = g.w * 0.5, tx = g.ax + Math.sin(a) * 2.2, tz = g.az + Math.cos(a * 0.8) * 2.2; g.vx = (tx - g.x) * 0.6; g.vz = (tz - g.z) * 0.6; g.yaw += wrap(Math.atan2(g.vx, g.vz) - g.yaw) * Math.min(1, dt * 3);
    if (alive && d < G.see[s]) { g.st = 'chase'; g.t = 0; }
  } else if (g.st === 'chase') {
    face(); let vx = dx / d * G.v[s], vz = dz / d * G.v[s]; if (d < G.reach[s] * 0.7) { vx = vz = 0; }
    for (const h of W.ghosts) if (h !== g) { const ex = g.x - h.x, ez = g.z - h.z, e = hyp(ex, ez) || 1e-3, r = G.r[s] + G.r[h.size] + 0.5; if (e < r) { vx += ex / e * 2.4; vz += ez / e * 2.4; } }
    g.vx += (vx - g.vx) * Math.min(1, dt * 5); g.vz += (vz - g.vz) * Math.min(1, dt * 5);
    if (!alive || d > G.see[s] * 1.7) { g.st = 'idle'; g.t = 0; g.ax = g.x; g.az = g.z; } else if (d < G.reach[s] && Math.abs(p.y - g.y) < 1.5 && g.t > 0.35) { g.st = 'wind'; g.t = 0; ev(M, 'ghostWind', { i: W.i, id: g.id, x: g.x, z: g.z }); }
  } else if (g.st === 'wind') { face(); g.vx *= 0.8; g.vz *= 0.8; if (g.t > G.wind[s]) { g.st = 'lunge'; g.t = 0; g.hit = false; g.vx = dx / d * G.lv[s]; g.vz = dz / d * G.lv[s]; } }
  else if (g.st === 'lunge') { if (!g.hit && d < G.r[s] + 0.55 && Math.abs(p.y - g.y) < 1.6) { g.hit = true; hurt(M, W, dx / d, dz / d); } if (g.t > G.lunge) { g.st = 'tired'; g.t = 0; } }
  else if (g.st === 'tired') { g.vx *= 0.86; g.vz *= 0.86; if (g.t > G.rest) { g.st = 'chase'; g.t = 0; } }
  else if (g.st === 'stun') { g.vx *= 0.9; g.vz *= 0.9; if (g.t > 0.38) { g.st = 'chase'; g.t = 0; } }
  g.x = clamp(g.x + g.vx * dt, -BOUNDS.x, BOUNDS.x); g.z = clamp(g.z + g.vz * dt, -BOUNDS.z, BOUNDS.z);
  const hx = g.x - DECKS[0].x, hz = g.z - DECKS[0].z, h = hyp(hx, hz); if (h < HOME_LIGHT) { const k = HOME_LIGHT / (h || 1); g.x = DECKS[0].x + hx * k; g.z = DECKS[0].z + hz * k; }
  return false;
}

// The last fight: one floating floor, no health bars. Every clean hit tips it one step toward the loser.
function newDuel(M) {
  const s = i => (i === 0 ? 1 : -1), [a, b] = M.choice; let lead = s(M.opener); if (a === 'up' && b === 'down') lead += 1; if (b === 'up' && a === 'down') lead -= 1;
  const f = i => ({ x: i ? 4 : -4, z: 0, vx: 0, vz: 0, yaw: i ? -Math.PI / 2 : Math.PI / 2, swing: 0, hit: false, dash: 0, dashCd: 0, inv: 0, moving: 0 });
  return { lead, tilt: 0, count: 3, time: 0, over: 0, f: [f(0), f(1)] };
}
function stepDuel(M, inp, dt) {
  const D = M.duel; D.tilt += (D.lead - D.tilt) * Math.min(1, dt * 3.2);
  if (D.over > 0) { D.over += dt; const L = D.f[M.winner === 0 ? 1 : 0]; L.vx = (M.winner === 0 ? 1 : -1) * 6; L.x += L.vx * dt; if (D.over > 3) { go(M, 'end'); ev(M, 'end', { winner: M.winner }); } return; }
  if (D.count > 0) { const c = Math.ceil(D.count); D.count -= dt; if (Math.ceil(D.count) !== c) ev(M, D.count > 0 ? 'tick' : 'fight', {}); return; }
  D.time += dt; const want = [false, false];
  for (const i of [0, 1]) {
    const f = D.f[i], e = D.f[1 - i], I = inp[i] || NOTHING, dx = e.x - f.x, dz = e.z - f.z, d = hyp(dx, dz) || 1e-4; let mx = I.x, mz = I.z; const m = hyp(mx, mz); if (m > 1) { mx /= m; mz /= m; }
    f.inv = Math.max(0, f.inv - dt); f.dashCd = Math.max(0, f.dashCd - dt); f.swing = Math.max(0, f.swing - dt);
    if (I.swing && f.swing <= 0 && f.dash <= 0) { f.swing = P.swing + 0.08; f.hit = false; ev(M, 'swing', { i, duel: 1 }); }
    if (I.use && f.dashCd <= 0 && f.dash <= 0) { f.dash = P.dash; f.dashCd = 0.95; const a = m > 0.2 ? Math.atan2(mx, mz) : Math.atan2(-dx, -dz); f.dx = Math.sin(a); f.dz = Math.cos(a); ev(M, 'dash', { i, duel: 1 }); }
    if (f.dash > 0) { f.dash -= dt; f.vx = f.dx * 13; f.vz = f.dz * 13; if (f.dash <= 0) { f.vx *= 0.3; f.vz *= 0.3; } }
    else { const sp = f.swing > 0 ? 2.6 : 5.6, k = Math.min(1, dt * (f.inv > 0.8 ? 3 : 11)); f.vx += (mx * sp - f.vx) * k; f.vz += (mz * sp - f.vz) * k; }
    f.yaw += wrap(Math.atan2(dx, dz) - f.yaw) * Math.min(1, dt * 12); f.moving = hyp(f.vx, f.vz);
    f.x += f.vx * dt; f.z += f.vz * dt; const r = hyp(f.x, f.z); if (r > DISC - 0.5) { f.x *= (DISC - 0.5) / r; f.z *= (DISC - 0.5) / r; }
    const t = P.swing + 0.08 - f.swing; if (f.swing > 0 && t > 0.12 && t < 0.29 && !f.hit && d < 2.35 && e.inv <= 0 && e.dash <= 0) want[i] = true;
  }
  const [a, b] = D.f, dx = b.x - a.x, dz = b.z - a.z, d = hyp(dx, dz) || 1e-4;
  if (d < 0.9) { const k = (0.9 - d) / 2 / d; a.x -= dx * k; a.z -= dz * k; b.x += dx * k; b.z += dz * k; }
  const late = f => f.swing > 0 && P.swing + 0.08 - f.swing < 0.3 && !f.hit;       // both blades moving: they meet
  if (want[0] && late(b) || want[1] && late(a)) { if (a.swing > 0 && b.swing > 0) { for (const [f, s] of [[a, -1], [b, 1]]) { f.vx = dx / d * s * 9; f.vz = dz / d * s * 9; f.hit = true; f.swing = Math.min(f.swing, 0.12); f.inv = 0.35; } ev(M, 'clash', { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }); return; } }
  for (const i of [0, 1]) if (want[i]) {
    const f = D.f[i], e = D.f[1 - i], s = i === 0 ? 1 : -1; f.hit = true; e.inv = 1.25; e.vx = dx / d * s * 12; e.vz = dz / d * s * 12; e.swing = 0; D.lead += s * (D.time > 60 ? 2 : 1); D.lead = clamp(D.lead, -STEPS, STEPS);
    ev(M, 'duelHit', { i, lead: D.lead, x: e.x, z: e.z }); if (Math.abs(D.lead) >= STEPS) { M.winner = D.lead > 0 ? 0 : 1; D.over = 0.001; ev(M, 'under', { i: 1 - M.winner }); } return;
  }
}
