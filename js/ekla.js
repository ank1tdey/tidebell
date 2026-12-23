// Ekla, the lone shalik. He follows, perches, complains, and knows more than he says.
import * as THREE from 'three';
import { person } from './folk.js';
import { bird, COAT } from './beast.js';
import { H, clamp, damp, turn, wrap, hyp, lerp, ss } from './core.js';
const S = Math.sin, C = Math.cos;
export class Ekla {
  constructor(w) { this.w = w; this.P = person('shalik', { pal: COAT.shalik }); w.view.scene.add(this.P.root); w.view.sh.scene.add(this.P.shade); this.pos = new THREE.Vector3(); this.v = new THREE.Vector3(); this.yaw = 0; this.o = { fly: 1, ph: 0, peck: 0, look: 0, hop: 0, tilt: 0 }; this.t = 0; this.mode = 'follow'; this.perch = null; this.k = 1.55; this.P.root.scale.setScalar(this.k); this.on = false; this.idle = 0; this.spot = null; this.side = 1; }
  show(on) { this.on = on; this.P.root.visible = this.P.shade.visible = on; }
  put(x, y, z) { this.pos.set(x, y, z); this.v.set(0, 0, 0); }
  goTo(p, o = {}) { this.mode = 'spot'; this.spot = { x: p.x, y: p.y, z: p.z, yaw: p.yaw, then: o.then }; this.landed = false; }
  follow() { this.mode = 'follow'; this.spot = null; }
  target(o) {
    const h = this.w.hero; if (this.mode === 'spot') return o.set(this.spot.x, this.spot.y, this.spot.z); const s = S(h.yaw), c = C(h.yaw), still = hyp(h.vel.x, h.vel.z) < 0.4 && h.ground; if (h.state === 'boat' && h.ride) { const b = h.ride; return o.set(b.pos.x + S(b.yaw) * 2.05, b.pos.y + 0.80, b.pos.z + C(b.yaw) * 2.05); } if (still && h.state === 'ground' && !h.fight) return o.set(h.pos.x + c * 0.150 * this.side + s * -0.02, h.pos.y + 1.135 + h.hipdrop, h.pos.z - s * 0.150 * this.side - c * 0.02); return o.set(h.pos.x - s * 0.5 + c * 1.1 * this.side, h.pos.y + 2.05 + 0.25 * S(this.t * 1.3), h.pos.z - c * 0.5 - s * 1.1 * this.side);
  }
  update(dt) {
    if (!this.on) return; this.t += dt; const h = this.w.hero, T = this._t || (this._t = new THREE.Vector3()), o = this.o; this.target(T); const d = this.pos.distanceTo(T), perching = this.mode === 'spot' || (h.state === 'boat') || (hyp(h.vel.x, h.vel.z) < 0.4 && h.state === 'ground' && !h.fight); if (d > 60 && this.mode === 'follow') this.pos.copy(T).y += 3;
    if (perching && d < 0.12) { this.landed = true; this.pos.copy(T); this.v.set(0, 0, 0); if (this.spot?.then) { const f = this.spot.then; this.spot.then = null; f(); } } else if (d > 0.45 || !perching) this.landed = false;
    if (!this.landed) { const sp = clamp(d * 2.6, 0.8, perching ? 7 : 11), vx = (T.x - this.pos.x) / (d || 1) * sp, vy = (T.y - this.pos.y) / (d || 1) * sp + (perching && d > 1 ? 0.5 : 0), vz = (T.z - this.pos.z) / (d || 1) * sp, k = d < 1 ? 9 : 4; this.v.x = damp(this.v.x, vx, k, dt); this.v.y = damp(this.v.y, vy, k, dt); this.v.z = damp(this.v.z, vz, k, dt); this.pos.addScaledVector(this.v, dt); const g = H(this.pos.x, this.pos.z) + 0.1; if (this.pos.y < g) this.pos.y = g; if (hyp(this.v.x, this.v.z) > 0.5) this.yaw = turn(this.yaw, Math.atan2(this.v.x, this.v.z), 9, dt); }
    else { const want = this.spot?.yaw ?? (h.state === 'boat' ? h.ride.yaw : h.yaw); this.yaw = turn(this.yaw, want + (this.turnA || 0), 7, dt); this.idle -= dt; if (this.idle < 0) { this.idle = 0.6 + Math.random() * 2.2; this.want = Math.random() < 0.16 && this.mode === 'spot' ? 'peck' : 'look'; this.lk = (Math.random() - 0.5) * 2.2; this.tl = (Math.random() - 0.5) * 0.7; } }
    o.fly = damp(o.fly, this.landed ? 0 : 1, 12, dt); o.ph += dt * (this.landed ? 0 : 7.5 + clamp(this.v.y, -2, 3)); o.glide = damp(o.glide || 0, !this.landed && this.v.y < -0.8 ? 0.8 : 0, 5, dt); o.look = damp(o.look, this.landed ? (this.lookAt !== undefined ? this.lookAt : this.lk || 0) : 0, 13, dt); o.tilt = damp(o.tilt, this.landed ? this.tl || 0 : 0, 12, dt); o.peck = damp(o.peck, this.landed && this.want === 'peck' && this.mode === 'spot' ? 0.5 + 0.5 * S(this.t * 14) : 0, 14, dt); o.nod = this.talk > 0 ? 0.25 * S(this.t * 21) : 0; this.talk = Math.max(0, (this.talk || 0) - dt); o.tail = this.landed ? 0.1 * S(this.t * 2.2) : 0; bird(this.P, o); const r = this.P.root; r.position.copy(this.pos); r.position.y -= 0.0; r.rotation.set(0, this.yaw, 0); r.updateMatrixWorld(true); this.P.sync();
  }
}
