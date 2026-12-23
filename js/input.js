// Keyboard, gamepad and touch, all turned into the same few numbers.
const down = new Set(), hit = new Set();
export const clearKeys = () => { down.clear(); hit.clear(); stick.x = stick.y = 0; touch.swing = touch.use = false; };
addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey) return; if (/^(Arrow|Space)/.test(e.code) && !/^(INPUT|BUTTON|A)$/.test(e.target.tagName)) e.preventDefault(); if (!e.repeat) { down.add(e.code); hit.add(e.code); } });
addEventListener('keyup', e => down.delete(e.code)); addEventListener('blur', clearKeys); document.addEventListener('visibilitychange', () => { if (document.hidden) clearKeys(); });
const K = {
  solo: { l: ['KeyA', 'ArrowLeft'], r: ['KeyD', 'ArrowRight'], u: ['KeyW', 'ArrowUp'], d: ['KeyS', 'ArrowDown'], swing: ['Space', 'KeyF', 'KeyJ'], use: ['KeyE', 'KeyG', 'KeyK'] },
  p1: { l: ['KeyA'], r: ['KeyD'], u: ['KeyW'], d: ['KeyS'], swing: ['KeyF'], use: ['KeyG'] },
  p2: { l: ['ArrowLeft'], r: ['ArrowRight'], u: ['ArrowUp'], d: ['ArrowDown'], swing: ['KeyK', 'Period'], use: ['KeyL', 'Slash'] },
};
export const LABEL = { solo: { swing: 'Space', use: 'E' }, p1: { swing: 'F', use: 'G' }, p2: { swing: 'K', use: 'L' }, pad: { swing: 'X', use: 'A' }, touch: { swing: 'Swing', use: 'Use' } };
export const tap = { swing: false }, stick = { x: 0, y: 0 }, touch = { swing: false, use: false, on: false }, look = { dx: 0, dy: 0 };
const any = a => a.some(k => down.has(k)), was = a => a.some(k => hit.has(k)); const padWas = [{}, {}]; export let lastPad = [-1e9, -1e9];
const pads = () => { try { return [...(navigator.getGamepads?.() || [])].filter(p => p && p.connected); } catch { return []; } };
export function read(map, pad = -1) {                          // {x,y: right/up on screen, swing,use: just pressed, hold: use held}
  const k = K[map], o = { x: (any(k.r) ? 1 : 0) - (any(k.l) ? 1 : 0), y: (any(k.u) ? 1 : 0) - (any(k.d) ? 1 : 0), swing: was(k.swing), use: was(k.use), hold: any(k.use), lx: 0 };
  if (map === 'solo' && touch.on) { if (Math.hypot(stick.x, stick.y) > 0.12) { o.x = stick.x; o.y = -stick.y; } if (touch.hitS) o.swing = true; if (touch.hitU) o.use = true; if (touch.use) o.hold = true; }
  if (map === 'solo' && tap.swing) o.swing = true;
  const g = pad >= 0 ? pads()[pad] : null;
  if (g) { const w = padWas[pad], b = n => !!g.buttons[n]?.pressed, ax = g.axes[0] || 0, ay = g.axes[1] || 0; if (Math.hypot(ax, ay) > 0.2) { o.x = ax; o.y = -ay; } if (b(14)) o.x = -1; if (b(15)) o.x = 1; if (b(12)) o.y = 1; if (b(13)) o.y = -1; const s = b(2) || b(7), u = b(0) || b(1); if (s && !w.s) o.swing = true; if (u && !w.u) o.use = true; if (u) o.hold = true; w.s = s; w.u = u; const rx = g.axes[2] || 0; if (Math.abs(rx) > 0.2) o.lx = rx; if (s || u || Math.hypot(ax, ay) > 0.3) lastPad[pad] = performance.now(); }
  const m = Math.hypot(o.x, o.y); if (m > 1) { o.x /= m; o.y /= m; } return o;
}
export const pressed = c => hit.has(c); export const endFrame = () => { hit.clear(); touch.hitS = touch.hitU = tap.swing = false; look.dx = look.dy = 0; };
export function bindLook(el, click) {                          // drag to look around; a plain click swings
  let id = null, x = 0, y = 0, far = 0; el.addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && id !== null) return; id = e.pointerId; x = e.clientX; y = e.clientY; far = 0; try { el.setPointerCapture(id); } catch {} });
  el.addEventListener('pointermove', e => { if (e.pointerId !== id) return; const dx = e.clientX - x, dy = e.clientY - y; far += Math.abs(dx) + Math.abs(dy); if (far > 5) { look.dx += dx; look.dy += dy; } x = e.clientX; y = e.clientY; }); const up = e => { if (e.pointerId !== id) return; id = null; if (far <= 5 && e.type === 'pointerup' && e.pointerType === 'mouse') click(); }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
}
export function bindTouch(root) {
  const pad = root.querySelector('.stick'), nub = pad.querySelector('i'); let id = null; const mv = e => { const r = pad.getBoundingClientRect(), q = r.width / 2; let dx = (e.clientX - r.left - q) / q, dy = (e.clientY - r.top - q) / q; const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; } stick.x = dx; stick.y = dy; nub.style.transform = `translate(${dx * q * 0.55}px,${dy * q * 0.55}px)`; };
  pad.addEventListener('pointerdown', e => { id = e.pointerId; pad.setPointerCapture(id); mv(e); }); pad.addEventListener('pointermove', e => { if (e.pointerId === id) mv(e); }); const end = e => { if (e.pointerId === id) { id = null; stick.x = stick.y = 0; nub.style.transform = ''; } }; pad.addEventListener('pointerup', end); pad.addEventListener('pointercancel', end);
  for (const [s, k, h] of [['.tswing', 'swing', 'hitS'], ['.tuse', 'use', 'hitU']]) { const b = root.querySelector(s); b.addEventListener('pointerdown', e => { e.preventDefault(); touch[k] = touch[h] = true; try { b.setPointerCapture(e.pointerId); } catch {} }); for (const t of ['pointerup', 'pointercancel']) b.addEventListener(t, () => { touch[k] = false; }); }
}
