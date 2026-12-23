// Reads the packed models back into geometry.
import * as THREE from 'three';
import { bytes } from './core.js';
export async function loadModels(name) {
  const h = await (await fetch(`models/${name}.json`)).json(), b = (await bytes(`models/${name}.png`, h.bytes)).buffer, out = {};
  for (const k in h.m) { const m = h.m[k], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b, m.p, m.v * 3), 3)); const nn = new Int8Array(b, m.n, m.v * 4); for (let i = 0; i < nn.length; i += 4) if (!nn[i] && !nn[i + 1] && !nn[i + 2]) nn[i + 1] = 127; g.setAttribute('normal', new THREE.BufferAttribute(nn, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(b, m.u, m.v * 2), 2)); g.setAttribute('aC', new THREE.BufferAttribute(new Uint8Array(b, m.c, m.v * 4), 4, true)); if (m.j !== undefined) { g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(b, m.j, m.v * 4), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(b, m.w, m.v * 4), 4, true)); } g.setIndex(new THREE.BufferAttribute(m.big ? new Uint32Array(b, m.f, m.i) : new Uint16Array(b, m.f, m.i), 1)); g.computeBoundingSphere(); g.computeBoundingBox(); out[k] = g; } return out;
}
