// One tide, two shores. When one is low the other is high, always.
import { LOW, HIGH, ss } from './map.js';
export const T = { hold: 3, warn: 5, move: 4.6, slack: 20 };
export const newTide = (high = 0) => ({ high, phase: 'still', t: 0, slack: 0, by: -1 });
export function level(td, i) {                                // water height on shore i
  const a = i === td.high ? HIGH : LOW;
  if (td.phase !== 'move') return a;
  const b = i === td.high ? LOW : HIGH, k = ss(0, 1, td.t / T.move);
  return a + (b - a) * k;
}
export const canRing = td => td.phase === 'still' && td.slack <= 0;
export function ring(td, by) { if (!canRing(td)) return false; td.phase = 'warn'; td.t = 0; td.by = by; return true; }
export const rising = (td, i) => (td.phase === 'warn' || td.phase === 'move') && td.high !== i;   // is the flood on its way to me?
export function stepTide(td, dt) {                            // returns 'move' | 'still' on a change
  if (td.phase === 'still') { if (td.slack > 0) td.slack = Math.max(0, td.slack - dt); return null; }
  td.t += dt;
  if (td.phase === 'warn' && td.t >= T.warn) { td.phase = 'move'; td.t = 0; return 'move'; }
  if (td.phase === 'move' && td.t >= T.move) { td.phase = 'still'; td.t = 0; td.high = 1 - td.high; td.slack = T.slack; return 'still'; }
  return null;
}
