// The land as numbers, shared by everything: heights, water levels, masks, and the small maths used all over.
import * as THREE from 'three';
export const N = 2048, HALF = 1024, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, hyp = Math.hypot, wrap = a => { a = (a + Math.PI) % (Math.PI * 2); return a < 0 ? a + Math.PI : a - Math.PI; };
export const turn = (a, b, k, dt) => a + wrap(b - a) * (1 - Math.exp(-k * dt));
export function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const col = c => new THREE.Color(c);
export const D = {};                                            // filled by load(): H, W, mask bytes, plants, world

async function pixels(url) {                                    // exact bytes of a PNG
  const r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`); const b = await createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), c = document.createElement('canvas'); c.width = b.width; c.height = b.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(b, 0, 0); const d = g.getImageData(0, 0, b.width, b.height).data; b.close?.(); return { d, w: c.width, h: c.height };
}
export async function bytes(url, n) { const { d } = await pixels(url), o = new Uint8Array(n); for (let i = 0, k = 0; k < n; i += 4) { o[k++] = d[i]; if (k < n) o[k++] = d[i + 1]; if (k < n) o[k++] = d[i + 2]; } return o; }
export function image(url, o = {}) { return new Promise((y, n) => new THREE.TextureLoader().load(url, t => { t.colorSpace = o.srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.flipY = false; if (o.repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = o.aniso || 1; t.generateMipmaps = o.mip !== false; t.minFilter = o.mip === false ? THREE.LinearFilter : THREE.LinearMipmapLinearFilter; t.premultiplyAlpha = false; y(t); }, undefined, () => n(new Error(url)))); }

export async function load(say = () => {}) {
  D.world = await (await fetch('data/world.json')).json(); D.places = D.world.places; say(0.05);
  const land = await pixels('data/land.png'); say(0.4); const H = D.H = new Float32Array(N * N), nm = new Uint8Array(N * N * 4), L = land.d; for (let i = 0; i < N * N; i++) H[i] = (L[i * 4] * 256 + L[i * 4 + 1]) / 65535 * 576 - 32;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i, x0 = H[i ? k - 1 : k], x1 = H[i < N - 1 ? k + 1 : k], z0 = H[j ? k - N : k], z1 = H[j < N - 1 ? k + N : k], nx = x0 - x1, nz = z0 - z1, l = 1 / Math.sqrt(nx * nx + nz * nz + 4), o = k * 4; nm[o] = nx * l * 127.5 + 127.5; nm[o + 1] = nz * l * 127.5 + 127.5; nm[o + 2] = L[o + 2]; nm[o + 3] = 255; }
  const tex = (d, w, h, f, t, o = {}) => { const x = new THREE.DataTexture(d, w, h, f, t); x.magFilter = o.near ? THREE.NearestFilter : THREE.LinearFilter; x.minFilter = o.near ? THREE.NearestFilter : THREE.LinearMipmapLinearFilter; x.generateMipmaps = !o.near; x.anisotropy = o.near ? 1 : 4; x.needsUpdate = true; return x; };
  D.tH = tex(H, N, N, THREE.RedFormat, THREE.FloatType, { near: true }); D.tN = tex(nm, N, N, THREE.RGBAFormat, THREE.UnsignedByteType); D.nm = nm; say(0.55);
  const [m1, m2, m3] = await Promise.all(['mask1', 'mask2', 'mask3'].map(k => pixels(`data/${k}.png`))), M = 1024, W = D.W = new Float32Array(M * M), a = new Uint8Array(M * M * 4), b = new Uint8Array(M * M * 4);
  for (let i = 0; i < M * M; i++) { const o = i * 4, w = m3.d[o + 1] * 256 + m3.d[o + 2]; W[i] = w ? w / 65535 * 576 - 32 : -99; a[o] = m1.d[o]; a[o + 1] = m1.d[o + 1]; a[o + 2] = m1.d[o + 2]; a[o + 3] = m3.d[o]; b[o] = m2.d[o]; b[o + 1] = m2.d[o + 1]; b[o + 2] = m2.d[o + 2]; b[o + 3] = 255; }
  D.mA = a; D.mB = b; D.tA = tex(a, M, M, THREE.RGBAFormat, THREE.UnsignedByteType); D.tB = tex(b, M, M, THREE.RGBAFormat, THREE.UnsignedByteType); say(0.7);   // A: rock, sand, path, snow   B: tall kash, tree cover, bare soil
  const pb = await bytes('data/plants.png', D.world.plantBytes), u = new Uint16Array(pb.buffer, 0, pb.length >> 1); D.plants = {}; let o = 0; for (const [k, n] of D.world.plants) { const q = []; for (let i = 0; i < n; i++) { const x = u[o + i] / 31.99 - HALF, z = u[o + n + i] / 31.99 - HALF; q.push({ x, z, s: u[o + 2 * n + i] / 20000, r: u[o + 3 * n + i] / 65535 }); } D.plants[k] = q; o += n * 4; }
  [D.tC, D.tNoise, D.tLeaf, D.ground] = await Promise.all([image('data/colour.webp', { srgb: true, aniso: 4 }), image('tex/noise.png', { repeat: true }), image('tex/leaves.png', { aniso: 4 }), pixels('tex/ground.webp')]); say(0.9);
  { const g = D.ground, S = g.w, t = new THREE.DataArrayTexture(new Uint8Array(g.d.buffer), S, S, g.h / S); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; D.tG = t; } say(1); return D;
}
export function H(x, z) { const H_ = D.H, u = clamp(x + HALF, 0, N - 1.001), v = clamp(z + HALF, 0, N - 1.001), i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * N + i; return (H_[k] * (1 - f) + H_[k + 1] * f) * (1 - g) + (H_[k + N] * (1 - f) + H_[k + N + 1] * f) * g; }
export function normal(x, z, o = { x: 0, y: 1, z: 0 }, e = 0.7) { const a = H(x - e, z) - H(x + e, z), b = H(x, z - e) - H(x, z + e), l = 1 / Math.sqrt(a * a + b * b + 4 * e * e); o.x = a * l; o.y = 2 * e * l; o.z = b * l; return o; }
export const sea = { y: 0 };                                    // the tide moves this
export const pools = [];                                       // small waters with a level of their own: { x, z, hx, hz, y, bed, on }
export function W(x, z) { for (const p of pools) if (Math.abs(x - p.x) < p.hx && Math.abs(z - p.z) < p.hz) return p.y < H(x, z) - 0.01 ? -99 : p.sea ? p.y : Math.max(p.y, sea.y); const i = clamp((x + HALF) >> 1, 0, 1023), j = clamp((z + HALF) >> 1, 0, 1023), w = D.W[j * 1024 + i]; return w > 0.4 ? Math.max(w, sea.y) : H(x, z) < sea.y ? sea.y : -99; }   // water level here, or -99
export const mask = (t, c, x, z) => t[(clamp((z + HALF) >> 1, 0, 1023) * 1024 + clamp((x + HALF) >> 1, 0, 1023)) * 4 + c] / 255;

// ---- values every shader reads
const v3 = (x = 0, y = 0, z = 0) => ({ value: new THREE.Vector3(x, y, z) }), c3 = () => ({ value: new THREE.Color() });
export const G = {
  uTime: { value: 0 }, uWind: { value: new THREE.Vector4(0.8, 0.6, 0.5, 0) }, uSun: v3(0.4, 0.7, 0.4), uKey: v3(0.4, 0.7, 0.4), uSunCol: c3(), uSkyCol: c3(), uGndCol: c3(), uZen: c3(), uHor: c3(), uGlow: c3(), uCloudLit: c3(), uCloudDark: c3(), uFog: { value: new THREE.Vector4(0.0011, 0.012, 0, 1) }, uCloud: { value: new THREE.Vector4(0, 0, 0.45, 1) }, uNight: { value: 0 }, uWet: { value: 0 }, uMoon: v3(0, 1, 0), uEye: v3(), uSea: { value: 0 }, uSilt: { value: 0 },
  tH: { value: null }, tN: { value: null }, tA: { value: null }, tB: { value: null }, tC: { value: null }, tNoise: { value: null }, tG: { value: null }, tLeaf: { value: null },
  tSh0: { value: null }, tSh1: { value: null }, tSh2: { value: null }, uSh0: { value: new THREE.Matrix4() }, uSh1: { value: new THREE.Matrix4() }, uSh2: { value: new THREE.Matrix4() }, uLamp: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, -999, 0, 0)) }, uLampC: { value: Array.from({ length: 6 }, () => new THREE.Color(1, 0.62, 0.28)) }, uRing: { value: [new THREE.Vector4(), new THREE.Vector4()] }, uRingC: { value: [new THREE.Vector4(0, 0, 0, 0), new THREE.Vector4(0, 0, 0, 0)] }, uPush: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, -999, 0, 1)) },
};
export function share() { for (const k of ['tH', 'tN', 'tA', 'tB', 'tC', 'tNoise', 'tG', 'tLeaf']) G[k].value = D[k]; }
