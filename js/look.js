// The painted look: flat colour in two tones, thick ink outlines, textures drawn by hand-wobbled lines.
import * as THREE from 'three';
export const INK = '#1C110C';
export const col = h => new THREE.Color(h);
export const PAL = [
  { sky: ['#7E1F18', '#C9432A', '#F2A24A'], stroke: '#A8301F', fog: '#DE7A41', bank: '#C07A38', bed: '#8A4A28', face: '#6B3219', mark: '#43200F', tuft: ['#5E8F3E', '#EBAE34'], wall: '#F8E8BF', mat: '#C4402A', roof: ['#E09A32', '#7FA64A', '#E2B04A', '#D9803A'], trim: '#C4402A', wood: '#A2602F', dark: '#5B3119', stone: '#D9A56A', leaf: ['#4F8F44', '#2F6B40', '#7FAE4B'], root: '#A5663A', w1: '#57A6C4', w2: '#1F5F96', foam: '#FFF6E0', far: ['#8E2F22', '#6E2019'], sun: 'art/sun.png', amb: '#fff1df', key: '#ffe9c4' },
  { sky: ['#0F1B3C', '#2A5794', '#8FC3D6'], stroke: '#3D70AE', fog: '#6FA3C4', bank: '#5B7DAF', bed: '#3A4676', face: '#27315C', mark: '#111A3C', tuft: ['#7FB5A8', '#DCEBE6'], wall: '#E4F0EA', mat: '#24508F', roof: ['#E3ECE6', '#74B0CE', '#C8DDE2', '#8FA9D6'], trim: '#1E3F7A', wood: '#7E92AE', dark: '#35435F', stone: '#A9BFD0', leaf: ['#4B938A', '#2C6660', '#86BBAE'], root: '#7B8FA8', w1: '#3E7DB8', w2: '#152C62', foam: '#F2FAF6', far: ['#27477F', '#1B3365'], sun: 'art/moon.png', amb: '#e4efff', key: '#f3f7ff' },
];

const grad = (() => { const t = new THREE.DataTexture(new Uint8Array([70, 70, 190, 255]), 4, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
export const toon = o => new THREE.MeshToonMaterial({ gradientMap: grad, vertexColors: true, ...o });

// A tree crown that comes between you and the camera dissolves. Each crown has a number (aT); uFade says how far gone it is.
export const CROWNS = 64, HEAD = `attribute float aT;uniform float uFade[${CROWNS}];varying float vF;`, GONE = 'if(vF>.004&&fract(dot(floor(gl_FragCoord.xy*.5),vec2(.7548777,.5698403)))<vF)discard;';
export function vanish(m, fade) {
  m.onBeforeCompile = s => { s.uniforms.uFade = fade; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + HEAD).replace('#include <begin_vertex>', '#include <begin_vertex>\nvF=uFade[int(aT+.5)];'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vF;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + GONE); }; return m;
}
export function inkMat(fog, w = 0.0027, fade = { value: new Float32Array(CROWNS) }) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, uniforms: { uW: { value: w }, uInk: { value: col(INK) }, uFog: { value: col(fog) }, uFade: fade },
    vertexShader: HEAD + 'attribute vec3 aN;uniform float uW;varying float vD;void main(){vF=uFade[int(aT+.5)];vec4 mv=modelViewMatrix*vec4(position,1.);vD=-mv.z;mv.xyz+=normalize(normalMatrix*aN)*uW*clamp(vD,1.6,38.);gl_Position=projectionMatrix*mv;}',
    fragmentShader: 'uniform vec3 uInk,uFog;varying float vD,vF;void main(){' + GONE + 'gl_FragColor=vec4(mix(uInk,uFog,.9*smoothstep(30.,110.,vD)),1.);\n#include <colorspace_fragment>\n}',
  });
}

// ---- textures drawn on a canvas, in ink on white, tinted by the colour of whatever they cover
let seed = 7; const rr = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
export function canvasTex(w, h, draw, rep = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.lineCap = g.lineJoin = 'round'; draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
export function wob(g, x0, y0, x1, y1, a = 2, n = 6) { g.beginPath(); for (let k = 0; k <= n; k++) { const t = k / n; const j = k === 0 || k === n ? 0 : (rr() - 0.5) * a; const x = x0 + (x1 - x0) * t + (y1 === y0 ? 0 : j), y = y0 + (y1 - y0) * t + (x1 === x0 ? 0 : j); k ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
export const makeTex = pal => ({
  thatch: canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(40,20,8,.78)'; for (let i = 0; i < 9; i++) { g.lineWidth = 3 + rr() * 2.4; wob(g, (i + 0.5) * w / 9, -4, (i + 0.5) * w / 9, h + 4, 7, 5); } g.strokeStyle = 'rgba(90,40,10,.3)'; g.lineWidth = 2; for (let i = 0; i < 46; i++) { const x = rr() * w, y = rr() * h; wob(g, x, y, x, y + 16 + rr() * 26, 3, 2); } }),
  mat: canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.strokeStyle = pal.mat; g.globalAlpha = 0.85; g.lineWidth = 5; for (let i = 0; i < 4; i++) { const p = (i + 0.5) * w / 4; wob(g, p, 0, p, h, 5); wob(g, 0, p, w, p, 5); } g.globalAlpha = 0.35; g.lineWidth = 3; for (let i = 0; i < 4; i++) { const p = i * w / 4 + 2; wob(g, p, 0, p, h, 4); wob(g, 0, p, w, p, 4); } }),
  wood: canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(40,18,8,.85)'; g.lineWidth = 4.5; for (let i = 0; i < 4; i++) wob(g, 0, (i + 0.5) * h / 4, w, (i + 0.5) * h / 4, 4); g.strokeStyle = 'rgba(60,25,8,.4)'; g.lineWidth = 2.4; for (let i = 0; i < 22; i++) { const x = rr() * w, y = rr() * h; wob(g, x, y, x + 26 + rr() * 50, y, 4, 3); } }),
  leafy: canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); for (let i = 0; i < 74; i++) { const x = rr() * w, y = rr() * h, a = rr() * 6.28, L = 30 + rr() * 16; for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) { g.save(); g.translate(x + ox, y + oy); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(L * 0.4, -L * 0.36, L, 0); g.quadraticCurveTo(L * 0.4, L * 0.36, 0, 0); g.fillStyle = ['#fff', '#fff', '#dfe8bd', '#c4d49a'][i % 4]; g.fill(); g.strokeStyle = 'rgba(20,28,12,.9)'; g.lineWidth = 3; g.stroke(); g.lineWidth = 1.6; g.beginPath(); g.moveTo(3, 0); g.lineTo(L * 0.8, 0); g.stroke(); g.restore(); } } }),
  marks: (() => { const t = canvasTex(512, 512, (g, w, h) => {                  // r = cracks, g = hatching, b = soft blotches
    g.globalCompositeOperation = 'lighter'; g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#f00'; for (let i = 0; i < 46; i++) { const x = rr() * w, y = rr() * h; g.lineWidth = 3 + rr() * 2; for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) { g.beginPath(); g.moveTo(x + ox - 15, y + oy + 7); g.lineTo(x + ox, y + oy); g.lineTo(x + ox + 15, y + oy + 6); g.moveTo(x + ox, y + oy); g.lineTo(x + ox + 3, y + oy - 12); g.stroke(); } }
    g.strokeStyle = '#0f0'; for (let i = 0; i < 20; i++) { g.lineWidth = 5; const x = (i + 0.5) * w / 20 + (rr() - 0.5) * 8; g.beginPath(); g.moveTo(x, rr() * 90); g.lineTo(x + 6, h * 0.45 + rr() * 60); g.stroke(); g.beginPath(); g.moveTo(x + 9, h * 0.55 + rr() * 40); g.lineTo(x + 5, h - rr() * 50); g.stroke(); }
    for (let i = 0; i < 70; i++) { const x = rr() * w, y = rr() * h, r = 30 + rr() * 60; for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) { const q = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r); q.addColorStop(0, 'rgba(0,0,90,.55)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x + ox - r, y + oy - r, 2 * r, 2 * r); } }
  }); t.colorSpace = THREE.NoColorSpace; return t; })(),
});

// ---- geometry: collect many small parts, hand back one mesh per texture plus one ink outline
const M4 = new THREE.Matrix4(), V = new THREE.Vector3(), E = new THREE.Euler(), QQ = new THREE.Quaternion(), ONE = new THREE.Vector3(1, 1, 1);
export function smooth(g) {                                    // outline direction: the average of all normals at a point
  const p = g.attributes.position, n = g.attributes.normal, m = new Map(), a = new Float32Array(p.count * 3), key = i => `${Math.round(p.getX(i) * 500)},${Math.round(p.getY(i) * 500)},${Math.round(p.getZ(i) * 500)}`;
  for (let i = 0; i < p.count; i++) { const k = key(i); let v = m.get(k); if (!v) m.set(k, v = [0, 0, 0, new Set()]); const s = `${n.getX(i).toFixed(1)},${n.getY(i).toFixed(1)},${n.getZ(i).toFixed(1)}`; if (!v[3].has(s)) { v[3].add(s); v[0] += n.getX(i); v[1] += n.getY(i); v[2] += n.getZ(i); } }
  for (let i = 0; i < p.count; i++) { const v = m.get(key(i)), l = Math.hypot(v[0], v[1], v[2]) || 1; a[i * 3] = v[0] / l; a[i * 3 + 1] = v[1] / l; a[i * 3 + 2] = v[2] / l; }
  g.setAttribute('aN', new THREE.BufferAttribute(a, 3)); return g;
}
export class Paint {
  constructor() { this.p = []; }
  add(geo, color, { map = 'plain', at = null, rot = null, scale = null, ink = true, m = null, crown = 0 } = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); if (scale) g.scale(...(Array.isArray(scale) ? scale : [scale, scale, scale]));
    if (rot || at) g.applyMatrix4(M4.compose(V.set(...(at || [0, 0, 0])), QQ.setFromEuler(E.set(...(rot || [0, 0, 0]))), ONE)); if (m) g.applyMatrix4(m);
    if (!g.attributes.normal) g.computeVertexNormals(); smooth(g); const c = col(color); this.p.push({ g, c, map, ink, crown }); return this;
  }
  box(w, h, d, color, x, y, z, o = {}) {                        // uv in metres so patterns keep their size
    const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, s = o.uv || 0.7, D = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * D[f][0] * s, uv.getY(i) * D[f][1] * s); }
    return this.add(g, color, { at: [x, y, z], ...o });
  }
  cyl(r1, r0, h, color, x, y, z, o = {}) { return this.add(new THREE.CylinderGeometry(r1, r0, h, o.seg || 10), color, { at: [x, y + h / 2, z], ...o }); }   // y = its foot
  ball(r, color, x, y, z, o = {}) { return this.add(new THREE.SphereGeometry(r, o.seg || 14, o.seg2 || 10), color, { at: [x, y, z], ...o }); }
  tube(pts, r, color, o = {}) { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(q => new THREE.Vector3(...q))), o.n || pts.length * 4, r, o.seg || 6, false), color, o); }
  blob(r, color, x, y, z, o = {}) { const g = new THREE.IcosahedronGeometry(r, o.d ?? 2), q = g.attributes.position; for (let i = 0; i < q.count; i++) { V.fromBufferAttribute(q, i); const k = 1 + 0.09 * Math.sin(V.x * 5 / r + x) * Math.sin(V.y * 6 / r + z) * Math.cos(V.z * 5 / r); q.setXYZ(i, V.x * k, V.y * k, V.z * k); } g.computeVertexNormals(); sm(g); { const n = g.attributes.normal, u = g.attributes.uv, k = o.leaf || 0.36; for (let i = 0; i < q.count; i += 3) { const ax = Math.abs(n.getX(i) + n.getX(i + 1) + n.getX(i + 2)), ay = Math.abs(n.getY(i) + n.getY(i + 1) + n.getY(i + 2)), az = Math.abs(n.getZ(i) + n.getZ(i + 1) + n.getZ(i + 2)); for (let j = i; j < i + 3; j++) { const X = q.getX(j) + x, Y = q.getY(j) + y, Z = q.getZ(j) + z; ax > ay && ax > az ? u.setXY(j, Z * k, Y * k) : ay > az ? u.setXY(j, X * k, Z * k) : u.setXY(j, X * k, Y * k); } } } return this.add(g, color, { at: [x, y, z], ...o }); }
  merge(list) {
    let n = 0; for (const q of list) n += q.g.attributes.position.count; const out = new THREE.BufferGeometry(), A = { position: 3, normal: 3, aN: 3, uv: 2 };
    for (const k in A) { const a = new Float32Array(n * A[k]); let o = 0; for (const q of list) { const s = q.g.attributes[k]; if (s) a.set(s.array, o); o += q.g.attributes.position.count * A[k]; } out.setAttribute(k, new THREE.BufferAttribute(a, A[k])); }
    const c = new Float32Array(n * 3); let o = 0; for (const q of list) { const m = q.g.attributes.position.count; for (let i = 0; i < m; i++) { c[o++] = q.c.r; c[o++] = q.c.g; c[o++] = q.c.b; } } out.setAttribute('color', new THREE.BufferAttribute(c, 3)); if (list.some(q => q.crown)) { const t = new Float32Array(n); let o = 0; for (const q of list) { const m = q.g.attributes.position.count; if (q.crown) t.fill(q.crown, o, o + m); o += m; } out.setAttribute('aT', new THREE.BufferAttribute(t, 1)); } return out;
  }
  build(mats, ink, { shadow = true, receive = true } = {}) {
    const G = new THREE.Group(), maps = [...new Set(this.p.map(q => q.map))];
    for (const k of maps) { const m = new THREE.Mesh(this.merge(this.p.filter(q => q.map === k)), mats[k] || mats.plain); m.castShadow = shadow; m.receiveShadow = receive; G.add(m); }
    if (ink) { const L = this.p.filter(q => q.ink); if (L.length) { const m = new THREE.Mesh(this.merge(L), ink); G.add(m); G.ink = m; } } this.p = []; return G;
  }
}
function sm(g) { const p = g.attributes.position, n = g.attributes.normal, m = new Map(); const k = i => `${Math.round(p.getX(i) * 300)},${Math.round(p.getY(i) * 300)},${Math.round(p.getZ(i) * 300)}`; for (let i = 0; i < p.count; i++) { const v = m.get(k(i)) || [0, 0, 0]; v[0] += n.getX(i); v[1] += n.getY(i); v[2] += n.getZ(i); m.set(k(i), v); } for (let i = 0; i < p.count; i++) { const v = m.get(k(i)), l = Math.hypot(...v) || 1; n.setXYZ(i, v[0] / l, v[1] / l, v[2] / l); } }
export const matsFor = (pal, tex) => ({ plain: toon({}), thatch: toon({ map: tex.thatch }), mat: toon({ map: tex.mat }), wood: toon({ map: tex.wood }), leafy: toon({ map: tex.leafy }) });

export function blade(L, w, th, droop, n = 7) {                 // a closed leaf: pointed, bending down
  const v = [], f = [], uv = []; for (let k = 0; k <= n; k++) { const t = k / n, a = Math.sin(Math.PI * Math.pow(t, 0.72)) * w + 0.012, y = -droop * t * t + 0.1 * Math.sin(t * 3), z = L * t * (1 - 0.12 * t); v.push([-a, y, z], [0, y + th, z], [a, y, z], [0, y - th * 0.6, z]); uv.push([0, t], [0.5, t], [1, t], [0.5, t]); }
  for (let k = 0; k < n; k++) for (let s = 0; s < 4; s++) { const a = k * 4 + s, b = k * 4 + (s + 1) % 4, c = a + 4, d = b + 4; f.push(a, c, b, b, c, d); } f.push(0, 1, 2, 0, 2, 3); const e = n * 4; f.push(e, e + 2, e + 1, e, e + 3, e + 2);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v.flat(), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv.flat(), 2)); g.setIndex(f); const o = g.toNonIndexed(); o.computeVertexNormals(); return o;
}
export function surf(nu, nv, fn, close = false) {                // a sheet from a formula; fn(u,v) -> [x,y,z], u and v from 0 to 1
  const v = [], uv = [], f = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { v.push(...fn(i / nu, j / nv)); uv.push(i / nu, j / nv); }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; f.push(a, b, a + 1, b, b + 1, a + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(f); g.computeVertexNormals(); return g;
}
