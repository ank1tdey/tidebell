// Everyone and everything that moves: heroes, ghosts, boats, the shalik, the bell, the chest, the key, the rope.
import * as THREE from 'three';
import { PAL, INK, col, Paint, surf, canvasTex, blade } from './look.js';
import { BELL, CHEST, POLE, HOUSES, ROOF_KEY, roofY, ground } from './map.js';
import { P as PL, G as GH } from './sim.js';
const SKIN = '#C98A4E', lathe = (pts, seg = 18, a = 0, b = Math.PI * 2) => new THREE.LatheGeometry((pts[0][1] > pts.at(-1)[1] ? [...pts].reverse() : pts).map(p => new THREE.Vector2(p[0], p[1])), seg, a, b);
const lerp = (a, b, t) => a + (b - a) * t, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const wrapA = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const joint = (fn, S, x = 0, y = 0, z = 0) => { const p = new Paint(); fn(p); const g = p.build(S.mats, S.ink); g.position.set(x, y, z); return g; };

const faceTex = kind => canvasTex(512, 384, (g, w, h) => {                    // long painted eyes, like the scroll
  const eye = (cx, s) => { g.save(); g.translate(cx, 178); g.scale(s, 1); g.beginPath(); g.moveTo(-58, 4); g.quadraticCurveTo(-8, -52, 74, -10); g.quadraticCurveTo(10, 34, -58, 4); g.fillStyle = '#FFF8E8'; g.fill(); g.lineWidth = 9; g.strokeStyle = INK; g.stroke(); g.beginPath(); g.moveTo(74, -10); g.lineTo(98, -20); g.stroke(); g.beginPath(); g.arc(4, -10, 19, 0, 7); g.fillStyle = INK; g.fill(); g.beginPath(); g.arc(10, -17, 6, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = kind === 'girl' ? 9 : 12; g.beginPath(); g.moveTo(-52, -54); g.quadraticCurveTo(8, -98, 84, -56); g.stroke(); g.restore(); };
  eye(166, -1); eye(346, 1);
  g.fillStyle = '#A8231C'; g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.moveTo(220, 282); g.quadraticCurveTo(240, 268, 256, 276); g.quadraticCurveTo(272, 268, 292, 282); g.quadraticCurveTo(256, 312, 220, 282); g.fill(); g.stroke(); if (kind === 'girl') { g.fillStyle = '#A8231C'; g.beginPath(); g.arc(256, 104, 9, 0, 7); g.fill(); }
}, false);
function oarParts(p, blade_, at = [0, 0, 0], rot = [0, 0, 0]) { const m = new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(1, 1, 1)), o = { m }; p.add(new THREE.CylinderGeometry(0.03, 0.03, 1.35, 7), '#8A4F2A', o); const b = new THREE.SphereGeometry(0.2, 12, 10); b.scale(0.62, 1.35, 0.2); b.translate(0, 0.85, 0); p.add(b, blade_, o); const r = new THREE.CylinderGeometry(0.085, 0.07, 0.09, 8); r.translate(0, 0.6, 0); p.add(r, '#C4402A', o); }

export class Hero {
  constructor(S, kind) {
    this.kind = kind; const girl = kind === 'girl', cloth = girl ? '#EFB437' : '#FBF1DA', rim = girl ? '#C4402A' : '#24508F'; this.root = new THREE.Group(); this.body = new THREE.Group(); this.root.add(this.body); this.t = 0; this.yaw = 0; this.lean = 0;
    this.hips = joint(p => {
      if (girl) {
        p.add(lathe([[0.16, 0.66], [0.2, 0.58], [0.3, 0.4], [0.37, 0.27], [0.33, 0.27], [0.15, 0.55]]), cloth); p.add(lathe([[0.355, 0.33], [0.385, 0.265], [0.36, 0.25]]), rim);
        p.add(lathe([[0.155, 0.62], [0.19, 0.76], [0.2, 0.86], [0.13, 0.96], [0.06, 1.0]]), '#23563A'); const s = new THREE.TorusGeometry(0.2, 0.055, 7, 18); s.scale(1, 1.35, 0.9); p.add(s, cloth, { at: [0, 0.79, 0], rot: [1.57 - 0.25, 0.72, 0] });
      } else {
        p.add(lathe([[0.17, 0.62], [0.2, 0.55], [0.24, 0.42], [0.2, 0.36], [0.02, 0.44]]), cloth); for (const s of [-1, 1]) p.cyl(0.115, 0.13, 0.26, cloth, s * 0.115, 0.24, 0, { seg: 9 }); for (const s of [-1, 1]) p.cyl(0.137, 0.137, 0.045, rim, s * 0.115, 0.235, 0, { seg: 9 });
        p.add(lathe([[0.155, 0.6], [0.185, 0.76], [0.21, 0.88], [0.13, 0.97], [0.06, 1.0]]), SKIN); p.add(lathe([[0.17, 0.57], [0.2, 0.6], [0.18, 0.66]]), rim); const s = new THREE.TorusGeometry(0.205, 0.05, 7, 18); s.scale(1, 1.35, 0.9); p.add(s, '#C9E1DF', { at: [0, 0.8, 0], rot: [1.57 - 0.25, 0.72, 0] });
        for (let k = 0; k < 5; k++) { const a = k * 1.256; p.ball(0.035, rim, Math.sin(a) * 0.235, 0.8 + 0.13 * Math.sin(a + 0.9), Math.cos(a) * 0.21, { seg: 6, seg2: 5, ink: false }); }
      }
      p.cyl(0.055, 0.065, 0.12, SKIN, 0, 0.94, 0, { seg: 8 });
    }, S);
    this.head = joint(p => {
      p.ball(0.285, SKIN, 0, 0, 0, { seg: 22, seg2: 16 }); p.ball(0.302, INK, 0, 0.062, -0.052, { seg: 20, seg2: 14 }); p.ball(0.032, SKIN, 0, -0.045, 0.285, { seg: 7, seg2: 6 }); for (const s of [-1, 1]) p.ball(0.05, SKIN, s * 0.283, -0.05, 0.02, { seg: 7, seg2: 6 });
      if (girl) { for (const s of [-1, 1]) p.ball(0.036, '#EFB437', s * 0.3, -0.13, 0.03, { seg: 7, seg2: 6 }); p.add(new THREE.TorusGeometry(0.1, 0.035, 6, 12), '#C4402A', { at: [0, 0.02, -0.34], rot: [0.3, 0, 0] }); }
      else for (const [x, z, r] of [[-0.06, 0.14, 0.5], [0.05, 0.12, 0.2], [0, 0.02, -0.1]]) p.add(new THREE.ConeGeometry(0.06, 0.2, 6), INK, { at: [x, 0.38, z], rot: [r, 0, -x * 5] });
    }, S, 0, 1.24, 0);
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.2905, 28, 20, Math.PI / 2 - 1.12, 2.24, 0.86, 1.36), new THREE.MeshBasicMaterial({ map: faceTex(kind), transparent: true, depthWrite: false })); f.renderOrder = 1; this.head.add(f); this.face = f;
    if (girl) { this.braid = joint(p => { for (let k = 0; k < 6; k++) p.ball(0.075 - k * 0.005, INK, 0, -0.1 * k, -0.02 * k, { seg: 8, seg2: 6 }); p.ball(0.06, '#C4402A', 0, -0.6, -0.11, { seg: 8, seg2: 6 }); }, S, 0, -0.03, -0.34); this.head.add(this.braid); this.cloth = joint(p => { const s = surf(6, 3, (u, v) => { const w = 0.1 + 0.13 * u; return [(v - 0.5) * 2 * w, -0.62 * u, -0.2 * u * u]; }); p.add(s, cloth); const b = surf(6, 3, (u, v) => { const w = 0.1 + 0.13 * u; return [(0.5 - v) * 2 * w, -0.62 * u, -0.2 * u * u - 0.02]; }); p.add(b, cloth); p.box(0.47, 0.06, 0.04, rim, 0, -0.62, -0.21); }, S, 0.02, 0.92, -0.16); this.body.add(this.cloth); }
    const arm = s => joint(p => { p.tube([[0, 0, 0], [s * 0.05, -0.16, 0.0], [s * 0.05, -0.33, 0.06]], 0.052, SKIN, { n: 8, seg: 7 }); p.ball(0.062, SKIN, s * 0.05, -0.36, 0.075, { seg: 8, seg2: 6 }); p.ball(0.07, girl ? '#23563A' : SKIN, 0, 0, 0, { seg: 8, seg2: 6 }); p.add(new THREE.TorusGeometry(0.056, 0.016, 5, 10), girl ? '#FBF1DA' : rim, { at: [s * 0.05, -0.29, 0.045], rot: [1.4, 0, 0] }); }, S, s * 0.215, 0.89, 0);
    const leg = s => joint(p => { p.cyl(0.058, 0.066, 0.44, SKIN, 0, -0.44, 0, { seg: 8 }); const b = new THREE.SphereGeometry(0.08, 8, 6); b.scale(0.85, 0.55, 1.35); p.add(b, SKIN, { at: [0, -0.43, 0.045] }); p.add(new THREE.TorusGeometry(0.068, 0.014, 5, 10), rim, { at: [0, -0.36, 0], rot: [1.57, 0, 0] }); }, S, s * 0.105, 0.45, 0);
    this.aL = arm(1); this.aR = arm(-1); this.lL = leg(1); this.lR = leg(-1); this.rest = joint(p => oarParts(p, girl ? '#EFB437' : '#5C9CC0'), S, -0.26, 0.78, 0.1); this.rest.rotation.set(-0.5, 0, 0.12);
    this.whirl = new THREE.Group(); this.whirl.position.set(0, 0.78, 0); const o = joint(p => oarParts(p, girl ? '#EFB437' : '#5C9CC0'), S, 0, 0, 1.0); o.rotation.set(Math.PI / 2, 0, 0); this.whirl.add(o);
    this.arc = new THREE.Mesh(new THREE.RingGeometry(1.0, 2.15, 30, 1, 0, 2.1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#FFF6E0', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })); this.arc.renderOrder = 6; this.whirl.add(this.arc);
    this.head.position.y = 1.24; this.body.add(this.hips, this.head, this.aL, this.aR, this.lL, this.lR, this.rest, this.whirl); this.root.traverse(m => { m.frustumCulled = false; });
  }
  // s: {x,y,z,yaw,speed,swing(0..1 or -1),dash,mode:'walk'|'row'|'pull'|'reach'|'down',inv,air,hide}
  pose(s, dt) {
    this.t += dt * (0.6 + s.speed * 0.62); const r = this.root; r.position.set(s.x, s.y, s.z); this.yaw += wrapA(s.yaw - this.yaw) * (1 - Math.exp(-18 * dt)); r.rotation.y = this.yaw; r.visible = !s.hide && !(s.inv > 0.36 && s.inv < 1.2 && Math.floor(s.inv * 14) % 2 === 0);
    const k = Math.min(1, s.speed / 5), w = Math.sin(this.t * 3.1), on = s.swing >= 0; let aL = -w * 0.9 * k, aR = w * 0.35 * k - 0.35, lL = w * 0.95 * k, lR = -w * 0.95 * k, by = Math.abs(Math.cos(this.t * 3.1)) * 0.06 * k + Math.sin(this.t * 1.7) * 0.008, tw = 0, lean = 0.13 * k, zL = 0.12, zR = -0.12, rest = true;
    if (s.air) { lL = 0.7; lR = -0.4; aL = -2.2; } if (s.dash) { lean = 0.75; lL = 0.9; lR = -0.9; aL = 1.2; }
    if (s.mode === 'row') { const q = Math.sin(this.t * 1.5) * Math.min(1, 0.25 + s.speed / 6); lL = 0.18; lR = -0.18; aL = -0.9 + q * 0.5; aR = -1.0 + q * 0.5; by = 0; lean = 0.1 + q * 0.1; this.rest.position.set(-0.3, 0.62, 0.36); this.rest.rotation.set(Math.PI - 0.25 + q * 0.5, 0, -0.35); } else { this.rest.position.set(-0.26, 0.8 + by * 0.5, 0.12 + aR * 0.08); this.rest.rotation.set(-0.5 + aR * 0.12, 0, 0.12); }
    if (s.mode === 'pull') { const q = Math.sin(this.t * 9); aL = -2.7 + q * 0.5; aR = -2.7 - q * 0.5; lean = 0.05 + q * 0.12; by = -0.03 + q * 0.03; rest = false; } if (s.mode === 'reach') { aL = aR = -1.15 + Math.sin(this.t * 12) * 0.22; lean = 0.5; } if (s.mode === 'down') { aL = aR = -0.1; rest = false; }
    this.whirl.visible = on; if (on) { const u = s.swing, a = u < 0.2 ? 1.5 + u * 1.5 : lerp(1.8, -1.7, Math.min(1, (u - 0.2) / 0.42)); this.whirl.rotation.y = -a; tw = -a * 0.55; aL = aR = -1.5; zL = -0.35; zR = 0.35; rest = false; this.arc.material.opacity = u > 0.22 && u < 0.72 ? 0.62 * (1 - Math.max(0, (u - 0.55) / 0.17)) : 0; this.arc.rotation.y = -Math.PI / 2 - 0.05; }
    this.rest.visible = rest; const b = this.body; b.position.y = by; b.rotation.set(damp(b.rotation.x, lean, 12, dt), tw, 0); this.aL.rotation.set(aL, 0, zL); this.aR.rotation.set(aR, 0, zR); this.lL.rotation.x = lL; this.lR.rotation.x = lR; this.head.rotation.set(-lean * 0.6, -tw * 0.5, Math.sin(this.t * 1.1) * 0.02);
    if (this.braid) { this.braid.rotation.x = 0.12 + 0.55 * k + w * 0.1 * k; this.cloth.rotation.x = 0.2 + 0.75 * k + Math.sin(this.t * 5) * 0.12 * (0.3 + k); }
  }
}

const GCOL = [{ body: '#FFF6E2', eye: '#F0B53A', mouth: '#B4281E' }, { body: '#E2492F', eye: '#FFF6E2', mouth: '#F0B53A' }, { body: '#3C6CBF', eye: '#FFF6E2', mouth: '#F0B53A' }];
export class Ghost {
  constructor(S, col_) {
    const c = GCOL[col_ === null ? 0 : col_ + 1], kit = (S.ghostKit ||= {}), key = String(col_); this.root = new THREE.Group(); this.in = new THREE.Group(); this.root.add(this.in); if (kit[key]) { [this.body, this.aL, this.aR] = kit[key].map(q => q.clone()); this.in.add(this.body, this.aL, this.aR); return; }
    this.body = joint(p => {
      const N = 40; p.add(surf(N, 18, (u, v) => { const a = u * Math.PI * 2, t = v, r = t < 0.55 ? lerp(0.5, 0.44, t / 0.55) : 0.44 * Math.sqrt(Math.max(0, 1 - Math.pow((t - 0.55) / 0.45, 2))), y = t * 1.32 + (1 - t) * (1 - t) * 0.1 * Math.sin(a * 6); return [Math.sin(a) * r, y, Math.cos(a) * r]; }), c.body); p.add(surf(N, 3, (u, v) => { const a = -u * Math.PI * 2, r = 0.49 * v; return [Math.sin(a) * r, -0.1 * Math.sin(u * Math.PI * 12) * v + 0.04, Math.cos(a) * r]; }), '#2A1610', { ink: false });
      for (const s of [-1, 1]) { const e = new THREE.SphereGeometry(0.125, 12, 9); e.scale(1.1, 1, 0.45); p.add(e, c.eye, { at: [s * 0.17, 0.92, 0.375], rot: [-0.12, s * 0.4, 0] }); p.ball(0.05, INK, s * 0.18, 0.92, 0.43, { seg: 8, seg2: 6, ink: false }); } const m = new THREE.SphereGeometry(0.13, 12, 8); m.scale(1.1, 0.62, 0.4); p.add(m, c.mouth, { at: [0, 0.68, 0.425] });
    }, S); const arm = s => joint(p => { p.tube([[0, 0, 0], [s * 0.2, 0.02, 0.05], [s * 0.3, 0.16, 0.08], [s * 0.3, 0.32, 0.08]], 0.085, c.body, { n: 10, seg: 7 }); p.ball(0.1, c.body, s * 0.3, 0.36, 0.08, { seg: 8, seg2: 6 }); }, S, s * 0.38, 0.6, 0.05); this.aL = arm(1); this.aR = arm(-1); kit[key] = [this.body, this.aL, this.aR].map(q => q.clone()); this.in.add(this.body, this.aL, this.aR);
  }
  see(S, on) {                                                 // see-through while it stands between you and the camera
    if (!this.parts) { this.parts = []; this.in.traverse(o => { if (o.isMesh) this.parts.push([o, o.material === S.ink ? 'ink' : 'plain']); }); this.thin = false; }
    if (on === this.thin) return; this.thin = on; for (const [o, k] of this.parts) o.material = on ? S.see[k] : k === 'ink' ? S.ink : S.mats.plain;
  }
  pose(g, dt, t) {
    const sc = this.sc = [0.95, 1.4, 2.0][g.size], u = this.in; this.root.position.set(g.x, g.y, g.z); this.root.rotation.y = g.yaw; let y = 0.12 + Math.sin(t * 2.4 + g.id) * 0.09, sx = 1, sy = 1, arms = 0.15 + Math.sin(t * 3 + g.id) * 0.2, lean = 0, spin = 0;
    if (g.st === 'rise') { const q = Math.min(1, g.t / GH.rise); y = -1.7 * (1 - q) * (1 - q) * sc; sy = 1 + 0.25 * Math.sin(q * 6) * (1 - q); } if (g.st === 'sink') { const q = Math.min(1, g.t / GH.sink); y = -2.0 * q * q * sc; spin = q * 9; sx = 1 - 0.3 * q; } if (g.st === 'wind') { const q = g.t / GH.wind[g.size]; arms = 1.1; sy = 1 + 0.18 * q; sx = 1 - 0.08 * q + 0.03 * Math.sin(t * 50); lean = -0.3 * q; } if (g.st === 'lunge') { arms = 1.3; lean = 0.65; sy = 0.9; } if (g.st === 'stun') { const q = 1 - g.t / 0.38; sy = 1 - 0.35 * q; sx = 1 + 0.3 * q; arms = -0.5; } if (g.st === 'tired') { sy = 0.92 + Math.sin(t * 10) * 0.04; arms = -0.6; }
    u.position.y = y; u.scale.set(sc * sx, sc * sy, sc * sx); u.rotation.set(lean, spin, 0); this.aL.rotation.z = arms * 0.8; this.aR.rotation.z = -arms * 0.8; this.aL.rotation.x = this.aR.rotation.x = -arms * 0.6;
  }
}

export function makeBoat(S, i) {
  const pal = PAL[i], g = joint(p => {
    const w = u => 0.66 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 2.5)), 0.75), sheer = u => 0.3 + 0.62 * Math.pow(Math.abs(u), 3.2), deep = u => 0.42 * (1 - 0.55 * u * u), hull = (k, o) => (a, b) => { const u = a * 2 - 1, f = b * Math.PI; return [Math.cos(f) * w(u) * k, sheer(u) - Math.sin(f) * deep(u) * k + o, u * 1.95]; };
    p.add(surf(22, 12, hull(1, 0)), pal.dark); p.add(surf(22, 12, (a, b) => hull(0.88, 0.02)(a, 1 - b)), pal.wood, { ink: false }); for (const s of [0, 1]) { const q = []; for (let k = 0; k <= 12; k++) q.push(hull(1, 0.01)(k / 12, s)); p.tube(q, 0.05, i ? '#F2FAF6' : '#EBAE34', { n: 26 }); } p.box(1.0, 0.05, 1.9, pal.wood, 0, 0.18, 0.1, { map: 'wood', uv: 0.8, ink: false });
    const h = surf(8, 10, (a, b) => { const f = b * Math.PI; return [Math.cos(f) * 0.56, 0.3 + Math.sin(f) * 0.66, -1.25 + a * 0.95]; }); { const u = h.attributes.uv; for (let k = 0; k < u.count; k++) u.setXY(k, u.getX(k) * 0.9, u.getY(k) * 1.6); } p.add(h, pal.roof[0], { map: 'thatch' }); p.add(surf(8, 10, (a, b) => { const f = (1 - b) * Math.PI; return [Math.cos(f) * 0.52, 0.3 + Math.sin(f) * 0.62, -1.25 + a * 0.95]; }), '#5a3318', { ink: false });
    for (const s of [-1, 1]) { const e = new THREE.SphereGeometry(0.12, 10, 8); e.scale(0.35, 0.8, 1.3); p.add(e, '#FBF1DA', { at: [s * 0.36, 0.5, 1.42], rot: [0, s * 0.35, 0] }); p.ball(0.045, INK, s * 0.4, 0.5, 1.43, { seg: 7, seg2: 6, ink: false }); }
  }, S); return g;
}

export class Shalik {
  constructor(S) { this.root = new THREE.Group(); const b = joint(p => { const o = new THREE.SphereGeometry(0.15, 12, 9); o.scale(0.85, 0.8, 1.35); p.add(o, '#8B5533', { at: [0, 0, 0], rot: [-0.25, 0, 0] }); p.ball(0.105, INK, 0, 0.13, 0.17, { seg: 10, seg2: 8 }); p.add(new THREE.ConeGeometry(0.04, 0.15, 6), '#F0B53A', { at: [0, 0.12, 0.32], rot: [1.57, 0, 0] }); for (const s of [-1, 1]) { p.ball(0.035, '#F0B53A', s * 0.085, 0.145, 0.215, { seg: 6, seg2: 5 }); p.ball(0.016, INK, s * 0.112, 0.15, 0.232, { seg: 5, seg2: 4, ink: false }); } p.box(0.12, 0.03, 0.26, INK, 0, 0.02, -0.28, { rot: [0.25, 0, 0] }); }, S); const wing = s => joint(p => { const w = new THREE.SphereGeometry(0.2, 10, 6); w.scale(1.05, 0.14, 0.6); p.add(w, '#4A2A1A', { at: [s * 0.18, 0, -0.02] }); const q = new THREE.SphereGeometry(0.09, 8, 5); q.scale(1.1, 0.3, 0.6); p.add(q, '#FFF6E0', { at: [s * 0.24, 0.015, -0.03], ink: false }); }, S, s * 0.08, 0.05, 0); this.L = wing(1); this.R = wing(-1); this.root.add(b, this.L, this.R); this.v = new THREE.Vector3(); this.yaw = 0; }
  fly(tx, ty, tz, lx, lz, dt, t) { const p = this.root.position; this.v.set(damp(p.x, tx, 2.6, dt), damp(p.y, ty + Math.sin(t * 3) * 0.12, 3, dt), damp(p.z, tz, 2.6, dt)); const sp = this.v.distanceTo(p) / Math.max(dt, 1e-3); if (Math.hypot(lx - p.x, lz - p.z) > 0.4) this.yaw += wrapA(Math.atan2(lx - p.x, lz - p.z) - this.yaw) * Math.min(1, dt * 6); p.copy(this.v); this.root.rotation.y = this.yaw; const f = Math.sin(t * (13 + Math.min(8, sp))) * 0.85; this.L.rotation.z = f; this.R.rotation.z = -f; }
}

export const BELL_PROFILE = [[0.0, 0.0], [0.09, -0.01], [0.12, -0.08], [0.2, -0.15], [0.29, -0.3], [0.335, -0.52], [0.36, -0.72], [0.42, -0.88], [0.52, -0.98], [0.5, -1.02], [0.4, -0.93], [0.31, -0.72], [0.27, -0.45], [0.18, -0.25], [0, -0.2]];
export function bellParts(p, band, s = 1, a = 0, b = Math.PI * 2, gold = '#EFB437') { const k = q => q.map(v => [v[0] * s, v[1] * s]); p.add(lathe(k(BELL_PROFILE), 24, a, b), gold); p.add(lathe(k([[0.342, -0.5], [0.372, -0.51], [0.392, -0.66], [0.366, -0.67]]), 24, a, b), band); p.add(lathe(k([[0.235, -0.18], [0.262, -0.19], [0.285, -0.235], [0.262, -0.24]]), 24, a, b), band); const n = b > 4 ? 12 : 6; for (let i = 0; i < n; i++) { const q = a + (i + 0.5) * b / n; p.ball(0.032 * s, '#FFF6E0', Math.sin(q) * 0.392 * s, -0.585 * s, Math.cos(q) * 0.392 * s, { seg: 7, seg2: 5 }); } }
export function makeBell(S, i) {
  const top = new THREE.Group(); top.position.set(BELL.x + 1.8, BELL.y + 3.1, 0); const g = joint(p => { p.cyl(0.05, 0.05, 0.3, '#5B3119', 0, 0, 0, { seg: 7 }); bellParts(p, i ? '#24508F' : '#C4402A', 1.45); }, S); const clap = joint(p => { p.cyl(0.03, 0.03, 1.2, '#5B3119', 0, -1.45, 0, { seg: 6 }); p.ball(0.12, '#D98E2B', 0, -1.5, 0, { seg: 10, seg2: 8 }); }, S); g.add(clap);
  const rope = joint(p => { p.tube([[0, -1.55, 0], [-0.6, -1.75, 0], [-1.35, -1.85, 0.02], [-1.42, -2.5, 0]], 0.045, '#EBCB84', { n: 18 }); p.ball(0.085, '#C4402A', -1.42, -2.55, 0, { seg: 8, seg2: 6 }); }, S); top.add(g, rope); return { root: top, bell: g, clap, rope };
}
export function makeChest(S, i) { const pal = PAL[i], y = ground(CHEST.x, CHEST.z) - 0.02, root = new THREE.Group(); root.position.set(CHEST.x, y, CHEST.z); root.add(joint(p => { p.box(1.15, 0.5, 0.8, pal.wood, 0, 0.25, 0, { map: 'wood', uv: 1.1 }); for (const x of [-0.5, 0.5]) p.box(0.1, 0.52, 0.84, '#EFB437', x, 0.26, 0); p.box(0.24, 0.26, 0.08, '#EFB437', 0, 0.38, 0.42); p.box(0.06, 0.1, 0.1, INK, 0, 0.36, 0.43, { ink: false }); }, S)); const lid = joint(p => { p.add(new THREE.CylinderGeometry(0.4, 0.4, 1.15, 14, 1, false, 0, Math.PI), pal.wood, { at: [0, 0, 0.4], rot: [0, 0, Math.PI / 2], map: 'wood' }); for (const x of [-0.5, 0.5]) p.add(new THREE.CylinderGeometry(0.42, 0.42, 0.1, 14, 1, false, 0, Math.PI), '#EFB437', { at: [x, 0, 0.4], rot: [0, 0, Math.PI / 2] }); }, S, 0, 0.5, -0.4); root.add(lid); return { root, lid }; }
export function rays(n = 10, r0 = 0.5, r1 = 0.85, c = '#FFF6E0') { const g = new THREE.Group(); for (let k = 0; k < n; k++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.05, r1 - r0), new THREE.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false, side: THREE.DoubleSide })); const a = k * Math.PI * 2 / n; m.position.set(Math.sin(a) * (r0 + r1) / 2, Math.cos(a) * (r0 + r1) / 2, 0); m.rotation.z = -a; g.add(m); } return g; }
export function hank(S) { return joint(p => { for (const s of [-1, 1]) { const t = new THREE.TorusGeometry(0.17, 0.05, 7, 18); t.scale(0.62, 1.45, 1); p.add(t, '#EBCB84', { at: [s * 0.09, 0, 0] }); } p.box(0.34, 0.15, 0.16, '#C4402A', 0, 0, 0); }, S); }
export function makeKey(S) { const root = new THREE.Group(), g = joint(p => { p.add(new THREE.TorusGeometry(0.15, 0.045, 7, 16), '#EFB437', { at: [0, 0.3, 0] }); p.cyl(0.035, 0.035, 0.42, '#EFB437', 0, -0.26, 0, { seg: 7 }); p.box(0.16, 0.06, 0.05, '#EFB437', 0.08, -0.22, 0); p.box(0.12, 0.06, 0.05, '#EFB437', 0.07, -0.1, 0); }, S), h = HOUSES[ROOF_KEY.house]; root.position.set(h.x, roofY(h, h.x, h.z) + 0.75, h.z); const r = rays(); root.add(g, r); return { root, g, r }; }
export function makePole(S) {
  const { x, z, h } = POLE, g = ground(x, z), helix = (y0, y1, turns, r) => { const q = []; const n = turns * 10; for (let k = 0; k <= n; k++) { const t = k / n, a = t * turns * Math.PI * 2; q.push([Math.sin(a) * r, y0 + (y1 - y0) * t, Math.cos(a) * r]); } return q; }; const root = new THREE.Group(); root.position.set(x, 0, z);
  const top = joint(p => { p.tube(helix(h - 1.0, h + 0.15, 7, 0.2), 0.05, '#EBCB84', { n: 120, seg: 5 }); }, S), run = joint(p => { p.tube(helix(g + 0.35, h - 1.0, 5, 0.16), 0.035, '#EBCB84', { n: 80, seg: 5 }); const k = new THREE.TorusKnotGeometry(0.17, 0.06, 40, 6); p.add(k, '#EBCB84', { at: [0.05, g + 0.34, 0.12] }); p.ball(0.07, '#C4402A', 0.05, g + 0.34, 0.33, { seg: 7, seg2: 5 }); }, S), loose = joint(p => p.tube([[0.18, h - 1.0, 0], [0.3, h - 1.6, 0.05], [0.22, h - 2.1, -0.04]], 0.04, '#EBCB84', { n: 12, seg: 5 }), S); root.add(top, run, loose); return { root, top, run, loose };
}
export function makeMark(S) { const root = new THREE.Group(), g = joint(p => { p.add(new THREE.ConeGeometry(0.34, 0.6, 4), '#EFB437', { rot: [Math.PI, 0, 0] }); p.add(new THREE.ConeGeometry(0.34, 0.26, 4), '#EFB437', { at: [0, 0.43, 0] }); p.box(0.52, 0.07, 0.52, '#C4402A', 0, 0.3, 0, { rot: [0, Math.PI / 4, 0] }); }, S); root.add(g); root.g = g; return root; }

export class Fx {                                               // splashes, rings, puffs and flying rope
  constructor(S) { this.S = S; this.live = []; this.ring = new THREE.RingGeometry(0.82, 1, 40).rotateX(-Math.PI / 2); this.drop = new THREE.IcosahedronGeometry(1, 0); this.star = new THREE.OctahedronGeometry(1, 0); }
  add(m, life, up) { m.renderOrder = 7; this.S.scene.add(m); this.live.push({ m, t: 0, life, up }); return m; }
  mesh(geo, c) { return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false, side: THREE.DoubleSide })); }
  rings(x, y, z, r = 1.6, c = '#FFF6E0', n = 2) { for (let k = 0; k < n; k++) { const m = this.mesh(this.ring, c); m.position.set(x, y + 0.04, z); m.scale.setScalar(0.01); this.add(m, 0.75 + k * 0.25, (q, u) => { q.scale.setScalar(0.2 + r * (1 - Math.pow(1 - u, 2))); q.material.opacity = 1 - u; }); } }
  burst(x, y, z, c = '#FFF6E0', n = 9, v = 4.5, s = 0.1, g = 12, geo = this.drop) { for (let k = 0; k < n; k++) { const a = k / n * 6.283 + Math.random(), h = 0.5 + Math.random(), m = this.mesh(geo, c), vx = Math.sin(a) * v * (0.5 + Math.random() * 0.5), vz = Math.cos(a) * v * (0.5 + Math.random() * 0.5), vy = v * h; m.position.set(x, y, z); const z0 = s * (0.7 + Math.random() * 0.8); this.add(m, 0.55 + Math.random() * 0.3, (q, u, dt, t) => { q.position.set(x + vx * t, y + vy * t - g * t * t / 2, z + vz * t); q.scale.setScalar(z0 * (1 - u * 0.7)); q.material.opacity = 1 - u * u; q.rotation.x = t * 8; }); } }
  hitStar(x, y, z, c = '#FFF6E0') { const g = rays(9, 0.25, 0.85, c); g.position.set(x, y, z); this.add(g, 0.24, (q, u) => { q.scale.setScalar(0.6 + u * 1.1); q.children.forEach(m => { m.material.opacity = 1 - u; }); q.lookAt(this.eye || q.position); }); }
  update(dt) { for (let k = this.live.length - 1; k >= 0; k--) { const f = this.live[k]; f.t += dt; const u = f.t / f.life; if (u >= 1) { this.S.scene.remove(f.m); f.m.traverse(q => q.material?.dispose()); this.live.splice(k, 1); } else f.up(f.m, u, dt, f.t); } }
}
