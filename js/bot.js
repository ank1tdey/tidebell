// The computer's Babui. It sees the same game you do and presses the same buttons.
import { BELL, CHEST, HOUSES, ROOF_KEY, POLE, DECKS, RAMPS, HOME, MOORINGS, roofY, ground, LOW } from './map.js';
import { level, canRing, rising } from './tide.js';
import { FELL, G, P, nearBoat, atBell, atChest, atKnot, rnd, landing, afloat } from './sim.js';
const hyp = Math.hypot;
const steps = W => (W.key ? 1 : 0) + (W.knot ? 1 : 0) + W.strands.filter((s, k) => s && k < 2).length + Math.min(1, W.felled / FELL);
export const newBot = (skill = 0.8, easy = 0) => ({ skill, easy, seen: 0, rest: 4 * easy, swingCd: 0, useCd: 0, stuck: 0, lx: 0, lz: 0, side: 1, dodge: 0, wait: 1.5, think: 0, choice: null });
const HT = [-16.2, -14], HB = [-7.6, -13.4], BB = [10.2, 0.2], BT = [20.6, 0];
const onDeck = (p, k) => p.y > 3.2 && Math.abs(p.x - DECKS[k].x) < DECKS[k].hw + 0.6 && Math.abs(p.z - DECKS[k].z) < DECKS[k].hd + 0.6;
const onRamp = (p, k) => { const r = RAMPS[k]; return p.x > Math.min(r.x0, r.x1) - 0.3 && p.x < Math.max(r.x0, r.x1) + 0.3 && Math.abs(p.z - r.z) < r.hd + 0.1 && Math.abs(p.y - (r.y0 + (r.y1 - r.y0) * (p.x - r.x0) / (r.x1 - r.x0))) < 0.6; };
function walkTo(p, tx, tz, up) {                                // next point on foot; up = which deck the target stands on (-1 none)
  const here = onDeck(p, 0) ? 0 : onDeck(p, 1) ? 1 : -1, ramp = onRamp(p, 0) ? 0 : onRamp(p, 1) ? 1 : -1;
  if (here === up && up >= 0) return [tx, tz];
  if (here === 0 || ramp === 0 && up !== 0) return p.x < HT[0] - 0.3 ? HT : HB;
  if (here === 1 || ramp === 1 && up !== 1) return p.x > BT[0] + 0.3 ? BT : BB;
  if (up === 1) return ramp === 1 || hyp(p.x - BB[0], p.z - BB[1]) < 1.1 ? BT : BB;
  if (up === 0) return ramp === 0 || hyp(p.x - HB[0], p.z - HB[1]) < 1.1 ? HT : HB;
  return [tx, tz];
}
export function botInput(M, i, b, dt) {
  const I = { x: 0, z: 0, swing: false, use: false, hold: false };
  b.swingCd -= dt; b.useCd -= dt; b.wait -= dt;
  if (M.phase === 'choose') { if (!b.choice) b.choice = rnd(M) < (b.trust ?? 0.5) ? 'down' : 'up'; if (M.t > 1.2 + b.skill) I[b.choice === 'up' ? 'swing' : 'use'] = true; return I; }
  if (M.phase === 'duel') return duelInput(M, i, b, dt, I);
  if (M.phase !== 'play') return I;
  const W = M.worlds[i], p = W.player, wl = level(M.tide, i), low = M.tide.high !== i, td = M.tide; if (p.out > 0 || b.wait > 0) return I;
  const calm = td.phase === 'still', flood = rising(td, i), need = W.strands.map(s => !s);
  const prey = W.ghosts.filter(g => g.st !== 'sink' && g.st !== 'rise').map(g => ({ g, d: hyp(g.x - p.x, g.z - p.z) })).sort((a, c) => a.d - c.d)[0];
  const mine = steps(W), lead = mine - steps(M.worlds[1 - i]); if (mine > b.seen + 0.5) { b.seen = mine; b.rest = b.easy * (5 + 16 * Math.max(0, lead)); } b.rest -= dt; const idle = b.rest > 0 && !(flood && p.y < 3);   // an easy opponent takes a breather, longer when it is ahead
  let go = null, boat = p.boat >= 0;
  const ringNow = () => { if (atBell(p)) { if (canRing(td)) I.hold = true; return null; } return boat ? [MOORINGS[1].x, MOORINGS[1].z, 1] : walkTo(p, BELL.x - 0.4, BELL.z, 1); };
  if (idle) { if (prey && prey.d < 9 && !boat && low && p.y < 3) go = [prey.g.x, prey.g.z]; }
  else if (flood && !boat && p.y < 3) {                                // run for the nearest deck
    const a = hyp(p.x - HB[0], p.z - HB[1]) + 9, c = hyp(p.x - BB[0], p.z - BB[1]) + 10; go = a < c ? walkTo(p, HOME.x, HOME.z, 0) : walkTo(p, BELL.x - 0.4, BELL.z, 1);
  } else if (low && !flood) {
    if (boat) { if (b.useCd <= 0) { I.use = true; b.useCd = 0.6; } }
    else if (!W.knot) { if (atKnot(W, wl)) { if (!prey || prey.d > 3) I.hold = true; } else go = walkTo(p, POLE.x, POLE.z, -1); }
    else if (need[0] && W.key) { if (atChest(W, wl)) { if (!prey || prey.d > 3) I.hold = true; } else go = walkTo(p, CHEST.x, CHEST.z, -1); }
    else if (need[2] && prey && !(canRing(td) && (need[0] || need[1]))) go = walkTo(p, prey.g.x, prey.g.z, -1);
    else if (need[0] || need[1]) go = ringNow();
    else if (need[2] && prey) go = walkTo(p, prey.g.x, prey.g.z, -1);
    else go = ringNow();
  } else {                                                        // high water: think in boats
    const H = HOUSES[ROOF_KEY.house];
    const onRoof = !boat && p.y < 6 && roofY(H, p.x, p.z) !== null && p.y > 2.6;
    if (!W.key) {
      if (onRoof) go = [H.x, H.z];
      else if (boat) { const s = landing(W.boats[p.boat], wl, Math.atan2(H.x - p.x, H.z - p.z)); if (hyp(H.x - p.x, H.z - p.z) < 5.2 && s && roofY(H, s.x, s.z) !== null) { if (b.useCd <= 0) { I.x = Math.sign(H.x - p.x) * 0.3; I.z = Math.sign(H.z - p.z); I.use = true; b.useCd = 0.6; return I; } } go = [H.x, H.z - 4.3]; }
      else go = toBoat();
    } else if (need[1] && W.knot) go = boat ? [POLE.x, POLE.z] : toBoat();
    else if (calm && (need[0] || !W.knot) && td.slack < 7) { if (boat && hyp(BELL.x - p.x, BELL.z - p.z) < 7.2) { const s = landing(W.boats[p.boat], wl, Math.atan2(BELL.x - p.x, BELL.z - p.z)); if (s && s.y > 3.5 && b.useCd <= 0) { I.z = BELL.z - p.z; I.x = BELL.x - p.x; I.use = true; b.useCd = 0.6; return I; } } go = onDeck(p, 1) || boat ? ringNow() : toBoat(); }
    else if (need[2] && prey) go = boat ? [prey.g.x, prey.g.z] : toBoat();
    else go = onDeck(p, 1) || boat ? ringNow() : toBoat();
    function toBoat() {
      const k = nearBoat(W); if (k >= 0) { if (b.useCd <= 0) { I.use = true; b.useCd = 0.6; } return null; }
      const d = onDeck(p, 1) ? 1 : 0; if (onDeck(p, 0) || onDeck(p, 1)) return [MOORINGS[d].x, DECKS[d].z + DECKS[d].hd - 0.3];
      const near = W.boats.map(q => ({ q, d: hyp(q.x - p.x, q.z - p.z) })).sort((a, c) => a.d - c.d)[0]; return [near.q.x, near.q.z];
    }
  }
  if (prey && prey.d < P.reach + G.r[prey.g.size] * 0.5 && Math.abs(prey.g.y - p.y) < 1.8) {
    if (b.swingCd <= 0 && p.swing <= 0) { I.x = (prey.g.x - p.x) / prey.d; I.z = (prey.g.z - p.z) / prey.d; I.swing = Math.cos(Math.atan2(I.x, I.z) - p.yaw) > 0.4; I.hold = false; if (I.swing) b.swingCd = 0.55 + (1 - b.skill) * 1.3; return I; }
  }
  if (go) {
    let dx = go[0] - p.x, dz = go[1] - p.z; const d = hyp(dx, dz);
    if (d > 0.25) { dx /= d; dz /= d; const s = boat ? Math.min(1, d / 5 + 0.25) : 1; I.x = dx * s * (0.82 + b.skill * 0.18); I.z = dz * s * (0.82 + b.skill * 0.18); }
    b.stuck += dt; if (b.stuck > 1) { if (hyp(p.x - b.lx, p.z - b.lz) < 0.6 && d > 0.8) { b.dodge = 0.9; b.side = -b.side; } b.lx = p.x; b.lz = p.z; b.stuck = 0; }
    if (b.dodge > 0) { b.dodge -= dt; const x = I.x; I.x = I.x * 0.25 + I.z * b.side; I.z = I.z * 0.25 - x * b.side; }
  } else b.stuck = 0;
  return I;
}
function duelInput(M, i, b, dt, I) {
  const f = M.duel.f[i], e = M.duel.f[1 - i], dx = e.x - f.x, dz = e.z - f.z, d = hyp(dx, dz) || 1; if (M.duel.count > 0) return I;
  b.think -= dt; if (b.think <= 0) { b.think = 0.25 + rnd(M) * 0.5; b.mood = rnd(M) < 0.35 + b.skill * 0.35 ? 1 : rnd(M) < 0.5 ? 0 : -1; b.side = rnd(M) < 0.5 ? 1 : -1; }
  const k = d > 3.4 ? 1 : d < 1.4 ? -0.6 : b.mood; I.x = dx / d * k - dz / d * b.side * 0.6; I.z = dz / d * k + dx / d * b.side * 0.6;
  if (d < 2.3 && b.swingCd <= 0 && e.inv <= 0) { if (rnd(M) < dt * (3 + b.skill * 6)) { I.swing = true; b.swingCd = 0.7 + (1 - b.skill); } }
  if (e.swing > 0.2 && d < 2.8 && f.dashCd <= 0 && rnd(M) < dt * b.skill * 5) I.use = true;
  return I;
}
