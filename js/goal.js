// What should this player do next? Used by the words on screen, the marker and the shalik.
import { BELL, CHEST, POLE, HOUSES, ROOF_KEY, DECKS, HOME, roofY, ground } from './map.js';
import { level, canRing, rising } from './tide.js';
import { FELL } from './sim.js';
const hyp = Math.hypot;
export function goal(M, i) {
  if (M.phase !== 'play') return null; const W = M.worlds[i], p = W.player, td = M.tide, low = td.high !== i, [chest, top] = W.strands; if (p.out > 0) return null;
  if (rising(td, i) && p.boat < 0 && p.y < 3) { const d = [[HOME.x + 1, HOME.z], [BELL.x - 1.5, BELL.z]], n = hyp(p.x + 8, p.z + 13.4) < hyp(p.x - 10.4, p.z) ? 0 : 1; return { text: 'Water is coming. Get up high!', x: d[n][0], y: DECKS[n].y + 1.6, z: d[n][1], alarm: true }; }
  const left = Math.max(0, FELL - W.felled), near = W.ghosts.filter(g => g.st !== 'sink').sort((a, b) => hyp(a.x - p.x, a.z - p.z) - hyp(b.x - p.x, b.z - p.z))[0];
  const hunt = lead => near ? { text: `${lead}Beat ghosts for the third strand: ${left} to go`, x: near.x, y: near.y + [2.1, 3, 4.1][near.size], z: near.z, hunt: true } : { text: `${lead}More ghosts will rise soon` };
  const bell = why => canRing(td) ? { text: why, x: BELL.x + 0.4, y: BELL.y + 4.9, z: 0, bell: true } : td.phase !== 'still' ? { text: rising(td, i) ? 'The water is coming in' : 'The water is going out' } : left ? hunt('') : { text: 'Wait by the bell until its rope pulls tight', x: BELL.x + 0.4, y: BELL.y + 4.9, z: 0 };
  if (low) {
    if (!W.knot) return { text: 'Untie the rope at the foot of the tall pole', x: POLE.x, y: 2.4, z: POLE.z };
    if (W.key && !chest) return { text: 'Open the chest in the pond', x: CHEST.x, y: ground(CHEST.x, CHEST.z) + 2, z: CHEST.z };
    if (!W.key) return bell('Ring the bell. You need high water to reach the far roof');
    if (!top) return bell("Ring the bell. At high water you can reach the pole's top");
  } else {
    const H = HOUSES[ROOF_KEY.house]; if (!W.key) return { text: 'Row to the far roof. A key lies on it', x: H.x, y: roofY(H, H.x, H.z) + 2.3, z: H.z };
    if (W.knot && !top) return { text: "Row to the pole and take the rope from its top", x: POLE.x, y: POLE.h + 2.1, z: POLE.z };
    if (!W.knot || !chest) return bell('Ring the bell to send the water away');
  }
  return hunt('');
}
