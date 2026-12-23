// Puts the picture together each frame.
import * as THREE from 'three';
import { D, G, H, share, sea, clamp } from './core.js';
import { setTime, makeSky, weather } from './sky.js';
import { Ground, viewTest } from './ground.js';
import { Grass } from './grass.js';
import { Water } from './water.js';
import { Shadows } from './shadow.js';
import { Post } from './post.js';
export class View {
  constructor(canvas, o = {}) {
    const R = this.R = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false, stencil: false, depth: false }); R.autoClear = false; R.outputColorSpace = THREE.LinearSRGBColorSpace; R.toneMapping = THREE.NoToneMapping; R.info.autoReset = false; share();
    this.cam = new THREE.PerspectiveCamera(52, 1.6, 0.16, 4200); this.scene = new THREE.Scene(); this.wet = new THREE.Scene(); this.low = !!o.low; this.sh = new Shadows(o.low ? 1024 : 2048); this.ground = new Ground(); this.grass = new Grass(); this.water = new Water(); this.sky = makeSky(); this.scene.add(this.ground.mesh, this.grass.group, this.sky); for (const m of this.ground.shades) this.sh.scene.add(m); this.wet.add(this.water.group); this.post = new Post(R); this.hour = 9; this.f = 0; this.scale = 1; this.ms = o.low ? 0 : 4; this.parts = []; this.focus = new THREE.Vector3(); this.black = new THREE.Color(0); this.white = new THREE.Color(1, 1, 1);
  }
  size(w, h, dpr) { this.R.setPixelRatio(1); const a = Math.round(w * dpr), b = Math.round(h * dpr); this.R.setSize(a, b, false); const s = this.scale; this.post.size(Math.max(2, Math.round(a * s)), Math.max(2, Math.round(b * s)), this.ms); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
  add(part) { this.parts.push(part); if (part.group) this.scene.add(part.group); if (part.shade) this.sh.scene.add(part.shade); if (part.glow) this.wet.add(part.glow); return part; }   // a part may have group, shade, glow and update(view, test)
  draw(focus, dt) {
    const c = this.cam, R = this.R, P = this.post; this.f++; R.info.reset(); G.uTime.value += dt; G.uCloud.value.x += dt * 0.0011 * (0.5 + weather.wind); G.uCloud.value.y += dt * 0.0006 * (0.5 + weather.wind); setTime(this.hour); c.updateMatrixWorld(); G.uEye.value.copy(c.position); this.focus.copy(focus); this.ground.uLod.value.copy(c.position); this.water.update();
    const test = this.test = viewTest(c); this.ground.select(this.ground.mesh, c.position, test); this.grass.update(c.position, test, this.low ? 0.45 : 1); for (const p of this.parts) p.update?.(this, test, dt);
    for (let i = 0; i < 3; i++) { if (i === 2 && this.f % 6 !== 1 && this.f > 3) continue; if (this.low && i === 0 && 0) continue; const at = i === 2 ? c.position.clone().lerp(focus, 0.4).addScaledVector(c.getWorldDirection(new THREE.Vector3()).setY(0).normalize(), 105) : i === 1 ? focus.clone().addScaledVector(c.getWorldDirection(new THREE.Vector3()).setY(0).normalize(), 20) : focus; const s = this.sh.aim(i, at, G.uKey.value), t = viewTest(s); this.ground.shades.forEach((m, k) => { m.visible = k === i; }); this.ground.select(this.ground.shades[i], c.position, t, i === 2 ? 1 : 0); for (const p of this.parts) p.shadow?.(this, i, t); R.setRenderTarget(this.sh.rts[i]); R.clear(true, true, false); R.render(this.sh.scene, s); }
    R.setRenderTarget(P.A); R.setClearColor(this.black, 1); R.clear(true, true, false); R.render(this.scene, c); P.mid(); const u = this.water.u; u.tScene.value = P.A.texture; u.tDepth.value = P.A.depthTexture; u.uRes.value.set(P.w, P.h); u.uVP.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); u.uInv.value.copy(u.uVP.value).invert(); R.setRenderTarget(P.B); R.render(this.wet, c);
    const F = P.final.uniforms, s = new THREE.Vector3().copy(G.uSun.value).multiplyScalar(1000).add(c.position).project(c), vis = G.uSun.value.y > -0.05 && G.uSun.value.dot(c.getWorldDirection(new THREE.Vector3())) > 0.2; F.uSp.value.set(s.x * 0.5 + 0.5, s.y * 0.5 + 0.5); F.uShaft.value = vis ? 0.22 * clamp(1.4 - Math.hypot(s.x, s.y), 0, 1) * (1 - G.uCloud.value.z * 0.5) : 0; F.uTint.value.copy(G.uGlow.value).lerp(this.white, 0.3); F.uT.value = this.f % 97; P.finish(null);
  }
}
