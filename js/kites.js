// Kites, their strings, and the oldest argument in Bengal: who cuts whose.
import * as THREE from 'three';
import { G, H, clamp, damp, lerp, ss, hyp } from './core.js';
import { mat } from './glsl.js';
const S = Math.sin, C = Math.cos, v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), N = 22; let M = null;
export class Thread {                                           // one line of string, always turned to the eye
  constructor(V, col, w = 0.0030) { this.V = V; this.w = w; this.p = new Float32Array((N + 1) * 6); const g = this.g = new THREE.BufferGeometry(), c = new Float32Array((N + 1) * 6), k = new THREE.Color(col), f = []; for (let i = 0; i <= N; i++) { for (let j = 0; j < 2; j++) c.set([k.r, k.g, k.b], i * 6 + j * 3); if (i) f.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2); } g.setAttribute('position', new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aK', new THREE.BufferAttribute(c, 3)); g.setIndex(f); M = M || mat({ name: 'thread', side: THREE.DoubleSide, vs: 'attribute vec3 aK;varying vec3 vP,vK;void main(){vP=position;vK=aK;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fs: 'varying vec3 vP,vK;void main(){gl_FragColor=vec4(fogged(vK*(uSkyCol*.85+uSunCol*.30),vP),1.);}' }); this.o = new THREE.Mesh(g, M); this.o.frustumCulled = false; V.scene.add(this.o); }
  set(a, b, sag = 0, wob = 0, t = 0) { const e = this.V.cam.position, A = this.p, d = v2.subVectors(b, a); let px = a.x, py = a.y, pz = a.z; for (let i = 0; i <= N; i++) { const u = i / N, s = 4 * u * (1 - u), x = a.x + d.x * u + S(t * 2.1 + u * 7) * wob * s, y = a.y + d.y * u - sag * s, z = a.z + d.z * u + C(t * 1.7 + u * 6) * wob * s; v0.set(x - px + 1e-5, y - py + 1e-5, z - pz + 1e-5); v1.set(e.x - x, e.y - y, e.z - z); const l = v1.length(); v0.cross(v1).normalize().multiplyScalar(this.w * Math.max(3, l) * 0.5); A.set([x + v0.x, y + v0.y, z + v0.z, x - v0.x, y - v0.y, z - v0.z], i * 6); px = x; py = y; pz = z; } this.g.attributes.position.needsUpdate = true; }
  show(v) { this.o.visible = v; }
  free() { this.o.removeFromParent(); this.g.dispose(); }
}
class Kite {
  constructor(w, model, col) { this.w = w; this.it = w.props.make(model); this.it.obj.scale.setScalar(4.7); this.it.noShadow = true; this.line = new Thread(w.view, col); this.p = new THREE.Vector3(); this.q = new THREE.Vector3(); this.roll = 0; this.t = Math.random() * 9; this.up = true; }
  pose(dt, hand, sag) { const o = this.it.obj; this.t += dt; o.position.copy(this.p); const e = this.w.view.cam.position; o.rotation.set(-0.35 + 0.08 * S(this.t * 2.2), Math.atan2(hand.x - this.p.x, hand.z - this.p.z), this.roll + 0.10 * S(this.t * 3.1), 'YXZ'); if (this.line.o.visible) this.line.set(hand, this.p, sag, 0.12, this.t); }
  show(v) { this.it.show(v); this.line.show(v); }
}
// Bishu's red kite is up over the hill every dry day, and can be seen from half the country
export class HillSky {
  constructor(w, n) { this.w = w; this.n = n; this.a = new Kite(w, 'kiteR', '#f08a6a'); this.b = new Kite(w, 'kiteB', '#cfe6ff'); this.b.show(false); this.t = 0; this.duel = null; this.hand = new THREE.Vector3(); this.x = 0; this.on = true; }
  update(dt) {
    const w = this.w, n = this.n, day = G.uNight.value < 0.5 && w.rain() < 0.4; if (this.duel) return; const e = w.view.cam.position, vis = this.on && day && n.on !== false && hyp(e.x - n.pos.x, e.z - n.pos.z) < 700; this.a.show(vis); if (!vis) return; this.t += dt; const u = G.uWind.value; this.hand.set(n.pos.x + S(n.yaw) * 0.35, n.pos.y + 1.15, n.pos.z + C(n.yaw) * 0.35); const a = this.t * 0.32; this.a.p.set(n.pos.x + u.x * 26 + S(a) * 9, n.pos.y + 25 + S(a * 2.3) * 4.5, n.pos.z + u.y * 26 + C(a * 0.8) * 7); this.a.roll = 0.35 * C(a) ; this.a.pose(dt, this.hand, 2.2);
  }
}
const D = { x: 0.22, z: -0.975 }, X = { x: 0.975, z: 0.22 }, R = 30;
const cross = (ax, ay, bx, by, cx, cy, dx, dy) => { const r = bx - ax, s = by - ay, p = dx - cx, q = dy - cy, k = r * q - s * p; if (Math.abs(k) < 1e-5) return null; const u = ((cx - ax) * q - (cy - ay) * p) / k, v = ((cx - ax) * s - (cy - ay) * r) / k; return u > 0.03 && u < 0.99 && v > 0.03 && v < 0.99 ? { u, v } : null; };
// one round. me and him: x, y in the wall of sky in front of the two of them. The string that moves faster cuts the other
export async function round(t, sky, at, lv) {
  const w = t.w, h = w.hero, ui = w.ui, me = { x: 7, y: 9, vx: 0, vy: 0, k: 1 }, he = { x: -7, y: 13, vx: 0, vy: 0, k: 1, tx: -7, ty: 15, t: 0 }, P = (o, q) => o.set(at.x + D.x * R + X.x * q.x, at.y + q.y, at.z + D.z * R + X.z * q.x), hm = new THREE.Vector3(), hh = new THREE.Vector3(), A = sky.a, B = sky.b; sky.duel = 1; A.show(true); B.show(true); let T = 0, saw = 0, over = 0, cutT = 0, lose = null, hint = 0; const wind = q => 0.7 * S(T * 1.3 + q) + 0.4 * S(T * 2.9 + q * 2);
  ui.duel(1, 1); const cam = [at.x - D.x * 8.2 + X.x * 0.4, at.y + 2.1, at.z - D.z * 8.2 + X.z * 0.4]; const lk = { x: 0, y: 12 }; t.shot(cam, () => [at.x + D.x * R + X.x * lk.x, at.y + lk.y, at.z + D.z * R + X.z * lk.x], { dur: 999, fov: 60 });
  await t.until((dt, inp) => {
    T += dt; if (T > 11) w.ui.tip(''); hm.set(h.pos.x + D.x * 0.35, h.pos.y + 1.12, h.pos.z + D.z * 0.35); hh.set(sky.n.pos.x + D.x * 0.35, sky.n.pos.y + 1.15, sky.n.pos.z + D.z * 0.35); if (!over) {
      const pull = (inp.run || inp.hold.jump || inp.hold.hit || inp.hold.run) && !h.tired && hyp(inp.x, inp.y) > 0.2, m = pull ? 1.85 : 1; if (pull) h.use(21 * dt); me.vx = damp(me.vx, inp.x * 8.4 * m + wind(0), 3.4, dt); me.vy = damp(me.vy, inp.y * 8.0 * m + wind(4), 3.4, dt); const c = cross(1.3, 1.2, me.x, me.y, -1.3, 1.2, he.x, he.y);
      he.t -= dt; const sp = [5.6, 8.2, 10.6][lv]; if (he.t < 0) { if (c) { he.ty = he.y < me.y ? R0(19, 25) : R0(7, 11); he.tx = he.x + R0(-3, 3); he.t = R0(0.5, 1.1) * [1.5, 1.1, 0.8][lv]; if (he.k < 0.35 && Math.random() < 0.3) { he.tx = -11; he.t = 1.4; } } else { he.tx = me.x + R0(2.5, 7); he.ty = me.y + R0(-3, 5); he.t = R0(0.7, 1.6) * [1.6, 1.1, 0.8][lv]; } if (T < 2.5) { he.tx = -7; he.ty = 15; he.t = 0.5; } } const dx = clamp(he.tx, -16, 16) - he.x, dy = clamp(he.ty, 6, 26) - he.y, d = hyp(dx, dy) || 1, s = Math.min(1, d / 2.5) * sp; he.vx = damp(he.vx, dx / d * s + wind(9), 3, dt); he.vy = damp(he.vy, dy / d * s + wind(13), 3, dt);
      for (const q of [me, he]) { q.x = clamp(q.x + q.vx * dt, -17, 17); q.y = clamp(q.y + q.vy * dt, 4.5, 27); }
      if (c) { const a = hyp(me.vx, me.vy), b = hyp(he.vx, he.vy); he.k -= dt * 0.030 * Math.max(0, a - 1.5); me.k -= dt * 0.030 * Math.max(0, b - 1.5) * [0.55, 0.8, 1][lv]; saw -= dt; const x = lerp(1.3, me.x, c.u), y = lerp(1.2, me.y, c.u), r = R * c.u; v0.set(at.x + D.x * r + X.x * x, at.y + y, at.z + D.z * r + X.z * x); if (saw < 0) { saw = 0.05; const k = a > b ? [1.0, 1.6, 2.2] : [2.2, 0.9, 0.5]; w.fx.add(4, v0.x, v0.y, v0.z, R0(-2, 2), R0(-2, 1), R0(-2, 2), 0.05 + 0.012 * r, R0(0.2, 0.5), k, { glow: 1, g: 4 }); if (Math.random() < 0.3) w.snd('saw', clamp(Math.max(a, b) / 14, 0.2, 1)); } hint = 0; } else { hint += dt; me.k = Math.min(1, me.k + dt * 0.02); he.k = Math.min(1, he.k + dt * 0.02); }
      ui.duel(me.k, he.k); if (me.k <= 0 || he.k <= 0) { over = 1; lose = he.k <= 0 ? he : me; w.snd('snap'); (lose === he ? A : B).line.show(false); } if (hint > 7 && lv === 0) { hint = -99; t.bark('ekla', 'Fly across him. The strings have to touch.'); }
    } else { cutT += dt; lose.x += (4 + cutT * 3) * dt; lose.y -= (1.2 + cutT * 1.4) * dt; const k = lose === he ? A : B; k.roll += dt * 3.2 * S(cutT * 2.2); const q = lose === he ? me : he; q.x = damp(q.x, 0, 0.6, dt); q.y = damp(q.y, 17, 0.6, dt); }
    P(A.p, he); P(B.p, me); if (!over) { A.roll = damp(A.roll, clamp(-he.vx * 0.07, -0.9, 0.9), 6, dt); B.roll = damp(B.roll, clamp(-me.vx * 0.07, -0.9, 0.9), 6, dt); } A.pose(dt, hh, 0.7); B.pose(dt, hm, inp.run ? 0.2 : 1.1); lk.x = damp(lk.x, (me.x + he.x) * 0.22, 2, dt); lk.y = damp(lk.y, 7.4 + (me.y + he.y) * 0.17, 2, dt); h.yaw = Math.atan2(D.x, D.z); return cutT > 2.6;
  }); ui.duel(null); return lose === he;
}
const R0 = (a, b) => a + (b - a) * Math.random(); export { D as DIR, X as SIDE };
