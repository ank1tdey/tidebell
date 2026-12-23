// Where everything stands. One function for each part of the country.
import { H, W, D, rng, hyp, clamp } from './core.js';
import { lands } from './place2.js';
const PI = Math.PI, HP = PI / 2;
export const SPOT = {};                                         // named places other files ask for: { x, y, z, yaw }
const mark = (n, x, z, yaw = 0, y) => { SPOT[n] = { x, z, y: y ?? H(x, z), yaw }; };
export function village(P) {
  const G0 = 1.32, X = -110, put = (k, x, z, a = 0, o = {}) => P.put(k, x, z, a, { y: G0, ...o }), F = 2.5 + G0, on = (k, x, z, a = 0, o = {}) => P.put(k, x, z, a, { y: F, ...o });
  // the street on stilts, from the landing in the north to Moyna's door in the south
  for (let z = 622; z <= 702; z += 4) if (!(z > 656 && z < 672)) put('walk', X, z, HP); for (const z of [657.3, 670.7]) put('walk', X, z, HP, { y: G0 - 0.035 }); for (const [x, z] of [[-2.7, 661.3], [2.7, 661.3], [-2.7, 666.7], [2.7, 666.7]]) put('plat', X + x, z); put('plat', X - 2.7, 617.3); put('plat', X + 2.7, 617.3); put('plat', X + 8.1, 617.3); put('plat', X - 2.7, 611.9); put('plat', X + 2.7, 611.9);
  const S = {}; let i = 0; for (const [k, side, z, n, t] of [['hutA', -1, 631, 'nobin', 0.3], ['hutC', 1, 630, 'jamini', 0.7], ['hutB', -1, 640.5, 'rahima', 0.9], ['hutA', 1, 641, 'kanai0', 0.1], ['hutC', -1, 650.3, 'e1', 0.4], ['hutB', 1, 651, 'e2', 0.55], ['hutA', -1, 678, 'boatmaker', 0.8], ['hutB', 1, 677.6, 'potterwife', 0.25], ['hutC', -1, 687.5, 'e3', 0.15], ['hutA', 1, 688, 'e4', 0.95]]) { const d = k === 'hutB' ? 3.55 : k === 'hutA' ? 3.35 : 3.15; S[n] = put(k, X + side * (0.82 + d), z, side < 0 ? HP : -HP, { t }); i++; }
  const home = S.home = put('hutB', X, 707.5, PI, { t: 0.62 }); mark('home', X + 0.2, 703.4, 0, F); mark('thakuma', X + 1.75, 705.0, PI - 0.5, F); mark('homeboat', X - 3.6, 698.5, HP, 3); mark('schooldock', X - 11.2, 656.6, 0, 3); mark('homebed', ...(p => [p.x, p.z, p.yaw, p.y])(P.at(home, 'bed'))); mark('homein', X + 0.4, 707.6, PI, F); mark('homedoor', X + 0.4, 703.0, PI, F);
  put('school', X - 15.5, 664, HP, { s: 1 }); put('walk', X - 7.4, 664, 0); put('walk', X - 11.4, 664, 0); mark('school', X - 15.5, 664, HP, G0 + 1.9); mark('schoolwall', X - 13.6, 664, HP, G0 + 1.9);
  // ways down
  put('stairs', X + 5.4, 664, HP); put('stairs', X - 2, 672.0 + 0, 0, { y: G0 }); put('ladder', X + 2.6, 609.2, PI); put('stairs', X - 5.4, 612, -HP); put('ladder', X - 0.95, 698, -HP); mark('square', X, 664, 0, F); mark('down', X + 10.5, 664, HP, G0);
  // the landing
  const st = S.stall = on('stall', X + 8.2, 615.4, 0); mark('tea', X + 8.2, 618.4, PI, F); mark('teakeeper', X + 8.2, 614.9, 0, F); on('bench', X + 6.4, 618.7, 0.15); on('bench', X + 10.0, 618.8, -0.1); mark('landing', X, 612.5, PI, F); on('lamppost', X + 0.2, 609.6, 0.6); on('lamppost', X - 5.0, 609.6, 2.2); on('crate', X - 4.6, 616.2, 0.3); on('basket', X - 4.4, 617.4, 1); on('sacks', X - 3.6, 619.2, 0.4); on('pots', X - 4.6, 613.8, 1.1); put('netframe', X - 14, 606, PI + 0.2, { y: 0.2, s: 1.15 }); put('netframe', X + 26, 604, PI - 0.3, { y: 0.0, s: 1.1 });
  on('lamppost', X + 4.6, 658.9, 0.6); on('lamppost', X - 4.6, 668.9, 3.6); on('board', X - 3.9, 659.6, 0.6); on('basket', X + 4.4, 668.6, 2); on('pots', X - 4.6, 660.8, 0.4); on('woodpile', X + 4.3, 659.9, HP); on('bench', X - 1.8, 668.7, PI); on('drum', X + 3.0, 668.8, 0.4, { dy: 0 }); on('fishrack', X + 1.5, 659.1, 0.0, { s: 0.8 });
  put('clothesline', X + 8.8, 696.5, 0.15, { y: G0 + 0.1 }); put('clothesline', X - 9.5, 696, -0.2, { y: G0 + 0.1 });
  // what the flood had been hiding: things on the ground nobody had seen for three years
  put('well', X + 17, 668, 0.3); mark('well', X + 17, 669.6, 0, G0); put('altar', X + 14, 657, 0.2); put('cart', X + 24, 676, 2.1, { dy: -0.18 }); put('haystack', X - 27, 682, 0, { t: 0.2, s: 0.9 }); put('fence', X + 20, 652, 0.1); put('fence', X + 23.2, 652.4, 0.14); put('fence', X + 26, 654, 1.1); put('potbig', X + 12.4, 672, 0); put('potbig', X + 13.5, 672.8, 1, { s: 0.8 }); put('sign', X + 13, 690, 2.6); put('bench', X + 19.6, 670.6, 1.8, { dy: -0.06 }); put('crate', X - 21, 672, 0.6, { dy: -0.2 }); put('woodpile', X - 24, 655, 0.5); put('lamppost', X + 11.5, 664, -HP, { dy: 1.4 });
  // the bamboo bridge: under water at high tide, and the way home at low tide
  for (let i = 0; i < 13; i++) put('shanko', -27 + i * 3, 749, HP, { y: 0.45 + Math.sin(i / 12 * PI) * 1.0 }); mark('bridge', 13.5, 749, -HP); mark('bridgew', -31, 749, -HP); put('lamppost', 11.2, 751.2, 0.4, { y: H(11.2, 751.2) }); put('lamppost', -29.4, 746.9, 2.6, { y: H(-29.4, 746.9) });
  mark('feast', X + 24, 662, 0, G0); S.feast = [put('feast', X + 24, 660.6, 0), put('feast', X + 24, 663.4, PI), put('cauldron', X + 18.4, 658.6, 0), put('cauldron', X + 16.8, 659.8, 0.9, { s: 0.85 }), put('drum', X + 29.4, 659, 1.2, { dy: 0.24 }), put('basket', X + 19.6, 660.2, 0.4), put('pots', X + 17.6, 657.2, 2)]; for (const p of S.feast) P.show(p, false);
  put('bigboat', X + 15.0, 609, HP + 0.25, { y: 0, ghost: true }); S.bigboat = P.list[P.list.length - 1]; P.show(S.bigboat, false); mark('boat0', X + 1.0, 605.4, HP, 0); mark('boat1', X - 9, 606, HP + 0.3, 0); mark('boat2', X + 24, 607, HP - 0.2, 0); S.st = st; return S;
}
export function firstbell(P) { const x = 60, z = 812, y = 1.5; const p = P.put('rootarch', x, z, 0.4, { y, s: 1.0 }); mark('bell1', x, z, 0.4, y + 0.24); P.put('vines', x, z, 0.4, { y: y + 0.2 }); const v = P.list[P.list.length - 1]; P.show(v, false); return { arch: p, vine: v }; }
export function placeAll(P) { const L = { village: village(P), first: firstbell(P) }; Object.assign(L, lands(P, mark, SPOT)); mow(P, L); return L; }
// no grass through floors, steps and platforms
function mow(P, L) {
  const A = D.nm, cut = (x, z, k) => { const i = Math.round(x + 1023.5), j = Math.round(z + 1023.5); if (i < 0 || j < 0 || i > 2047 || j > 2047) return; const o = (j * 2048 + i) * 4 + 2; A[o] = Math.min(A[o], A[o] * k); }, area = (x, z, r, f) => { for (let a = Math.floor(x - r); a <= x + r; a++) for (let b = Math.floor(z - r); b <= z + r; b++) { const k = f(a, b); if (k < 1) cut(a, b, k); } };
  for (const c of P.phys.all) { if (c.tree || c.t === 'd') continue; const g = H(c.x, c.z), hi = c.t === 'r' ? Math.max(c.ya, c.yb) : c.y1; if (c.y0 > g + 1.0 || hi < g + 0.02) continue; area(c.x, c.z, Math.max(c.bx, c.bz) + 1, (x, z) => P.phys.inside(c, x, z, 0.55) ? 0 : 1); }
  for (const [x, z, r] of L.mow || []) area(x, z, r, (a, b) => clamp((hyp(a - x, b - z) - r * 0.7) / (r * 0.3), 0, 1)); for (const q of L.lilies || []) area(q.x, q.z, 2.6, (x, z) => hyp(x - q.x, z - q.z) < 2.1 ? 0 : 1); for (const [x, z] of L.rail || []) area(x, z, 2.4, (a, b) => hyp(a - x, b - z) < 1.7 ? 0 : 1); D.tN.needsUpdate = true;
}
