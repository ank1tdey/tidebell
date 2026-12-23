// Three shadow maps: close around you, the near fields, and the wide view.
import * as THREE from 'three';
import { G } from './core.js';
const Z = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), BIAS = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
export class Shadows {
  constructor(size = 2048) {
    this.half = [13, 46, 210]; this.scene = new THREE.Scene(); this.cams = []; this.rts = []; this.tick = 0;
    for (let i = 0; i < 3; i++) { const t = new THREE.DepthTexture(size, size, THREE.UnsignedIntType); t.compareFunction = THREE.LessEqualCompare; t.magFilter = t.minFilter = THREE.LinearFilter; const r = new THREE.WebGLRenderTarget(size, size, { depthTexture: t, depthBuffer: true, magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter }); this.rts.push(r); G['tSh' + i].value = t; const h = this.half[i], c = new THREE.OrthographicCamera(-h, h, h, -h, 1, 700); c.matrixAutoUpdate = false; this.cams.push(c); } this.size = size;
  }
  aim(i, at, key) {                                            // follow the player in whole texels, so edges do not crawl
    const c = this.cams[i], h = this.half[i], back = 340; Z.copy(key).normalize(); const m = new THREE.Matrix4().lookAt(Z, new THREE.Vector3(), UP), inv = m.clone().transpose(), p = at.clone().applyMatrix4(inv), t = 2 * h / this.size; p.x = Math.round(p.x / t) * t; p.y = Math.round(p.y / t) * t; p.applyMatrix4(m); c.position.copy(p).addScaledVector(Z, back); c.quaternion.setFromRotationMatrix(m); c.updateMatrix(); c.updateMatrixWorld(true); c.updateProjectionMatrix(); c.matrixWorldInverse.copy(c.matrixWorld).invert(); G['uSh' + i].value.multiplyMatrices(BIAS, c.projectionMatrix).multiply(c.matrixWorldInverse); return c;
  }
}
