// Builds one shore from the shared map: land, water, sky, huts, trees, the bell and the things you collect.
import * as THREE from 'three';
import * as MAP from './map.js';
import { CROWNS, vanish, PAL, INK, col, toon, inkMat, makeTex, matsFor, Paint, blade, surf, canvasTex } from './look.js';
const { HOUSES, HUT, DECKS, RAMPS, PALMS, MANGROVES, COLUMNS, GATE, POLE, BELL, CHEST, EAVE, RIDGE, OVER, ground, ss } = MAP;
let sd = 11; const rr = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };

function roof(P, x, z, hw, hd, ov, eave, ridge, arch, c, trim) {
  const W = hw + ov, D = hd + ov, y = (u, v) => eave + (ridge - eave) * (1 - Math.abs(v)) + arch * (1 - u * u), T = 0.17;
  const top = surf(16, 12, (a, b) => { const u = a * 2 - 1, v = 1 - b * 2; return [x + u * W, y(u, v), z + v * D]; }), uv = top.attributes.uv; for (let i = 0; i < uv.count; i++) { const b = uv.getY(i); uv.setXY(i, uv.getX(i) * W * 0.62, Math.abs(b * 2 - 1) * D * 0.5); }
  P.add(top, c, { map: 'thatch' }); P.add(surf(16, 12, (a, b) => { const u = a * 2 - 1, v = b * 2 - 1; return [x + u * W, y(u, v) - T, z + v * D]; }), '#6b4020');
  const edge = []; for (const s of [1, -1]) { const q = []; for (let k = 0; k <= 10; k++) { const u = k / 5 - 1; q.push([x + u * W, y(u, 1) - T / 2, z + s * D]); } P.tube(q, 0.13, trim, { n: 20 }); }
  for (const s of [1, -1]) P.tube([[x + s * W, y(1, 1) - 0.08, z - D], [x + s * W, y(1, 0) - 0.02, z], [x + s * W, y(1, 1) - 0.08, z + D]].flatMap((q, i, A) => i < 2 ? [q, q.map((v, k) => (v * 0.02 + A[i + 1][k] * 0.98))] : [q]), 0.11, trim, { n: 24 });
  const r = []; for (let k = 0; k <= 8; k++) { const u = k / 4 - 1; r.push([x + u * (W + 0.12), y(u, 0) + 0.02, z]); } P.tube(r, 0.12, trim, { n: 18 });
  const g = new THREE.BufferGeometry(), a = [[-hw, eave - 0.12, -hd], [-hw, eave - 0.12, hd], [-hw, ridge - 0.16, 0], [hw, eave - 0.12, -hd], [hw, eave - 0.12, hd], [hw, ridge - 0.16, 0]].map(q => [q[0] + x, q[1], q[2] + z]), t = [0, 1, 2, 3, 5, 4]; g.setAttribute('position', new THREE.Float32BufferAttribute(t.flatMap(i => a[i]), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 1, 1, 0, 0, 1, 1, 2, 0], 2)); g.computeVertexNormals(); return g;
}
function door(P, x, y, z, w, h, c, s = 1) { const S = new THREE.Shape(); S.moveTo(-w / 2, 0); S.lineTo(w / 2, 0); S.lineTo(w / 2, h - w / 2); S.absarc(0, h - w / 2, w / 2, 0, Math.PI); S.lineTo(-w / 2, 0); P.add(new THREE.ExtrudeGeometry(S, { depth: 0.08, bevelEnabled: false, curveSegments: 8 }), c, { at: [x, y, z], rot: [0, s > 0 ? 0 : Math.PI, 0] }); }
function windowed(P, x, y, z, pal) { P.box(0.72, 0.72, 0.1, pal.dark, x, y, z); P.box(0.07, 0.72, 0.13, pal.wall, x, y, z, { ink: false }); P.box(0.72, 0.07, 0.13, pal.wall, x, y, z, { ink: false }); }
function pot(P, x, z, s, c, y) { const q = [[0, 0], [0.2, 0.01], [0.32, 0.16], [0.33, 0.3], [0.2, 0.46], [0.13, 0.52], [0.2, 0.6]].map(a => new THREE.Vector2(a[0], a[1])); P.add(new THREE.LatheGeometry(q, 12), c, { at: [x, y ?? ground(x, z) - 0.02, z], scale: s }); }

function statics(pal, i) {
  const P = new Paint(), R = pal.roof; P.crowns = [null]; P.crown = balls => P.crowns.push(balls) - 1;      // a crown = balls [x, y, z, r], known by its number
  HOUSES.forEach((H, k) => {
    P.box(H.hw * 2, EAVE + 0.4, H.hd * 2, pal.wall, H.x, (EAVE - 0.4) / 2, H.z, { map: 'mat', uv: 0.42 }); const g = roof(P, H.x, H.z, H.hw, H.hd, OVER, EAVE, RIDGE, 0.32, R[k % 4], pal.trim); P.add(g, pal.wall, { map: 'mat', ink: false });
    const s = H.z < 0 ? 1 : -1, f = H.z + s * H.hd, y = 1.2; door(P, H.x - 0.7, y, f, 0.95, 1.5, pal.dark, s); windowed(P, H.x + 1.2, 2.2, f, pal);
    P.box(H.hw * 2 + 0.5, 0.3, H.hd * 2 + 0.5, pal.stone, H.x, 1.18, H.z, {}); pot(P, H.x + H.hw + 0.55, f + s * 0.25, 1, k % 2 ? pal.trim : pal.stone); pot(P, H.x + H.hw + 0.2, f + s * 0.75, 0.7, pal.roof[0]);
  });
  { const { x, z, hw, hd, y } = HUT; P.box(hw * 2, 2.1, hd * 2, pal.wall, x, y + 1.05, z, { map: 'mat', uv: 0.42 }); P.add(roof(P, x, z, hw, hd, 0.55, y + 2.0, y + 3.5, 0.34, R[0], pal.trim), pal.wall, { map: 'mat', ink: false }); door(P, x + 0.3, y, z + hd, 0.95, 1.55, pal.dark); windowed(P, x - 1.2, y + 1.25, z + hd, pal); pot(P, x + 2.7, z + 1.3, 0.9, pal.trim, y); pot(P, x + 2.95, z + 0.6, 0.65, pal.stone, y); }
  for (const d of DECKS) {
    P.box(d.hw * 2, 0.24, d.hd * 2, pal.wood, d.x, d.y - 0.12, d.z, { map: 'wood', uv: 0.55 }); P.box(d.hw * 2 + 0.1, 0.2, 0.16, pal.dark, d.x, d.y - 0.3, d.z + d.hd - 0.1); P.box(d.hw * 2 + 0.1, 0.2, 0.16, pal.dark, d.x, d.y - 0.3, d.z - d.hd + 0.1);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const x = d.x + sx * (d.hw - 0.35), z = d.z + sz * (d.hd - 0.35), g = ground(x, z) - 0.4; P.cyl(0.19, 0.22, d.y - g, pal.wood, x, g, z, { seg: 8 }); }
    for (const sz of [-1, 1]) { const z = d.z + sz * (d.hd - 0.35), a = d.x - d.hw + 0.35, b = d.x + d.hw - 0.35, g = Math.max(ground(a, z), ground(b, z)) + 0.2; P.tube([[a, g, z], [b, d.y - 0.4, z]], 0.07, pal.dark, { n: 1 }); P.tube([[b, g, z], [a, d.y - 0.4, z]], 0.07, pal.dark, { n: 1 }); }
  }
  const rail = (x0, z0, x1, z1, y) => { const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.5)); for (let k = 0; k <= n; k++) P.cyl(0.07, 0.07, 0.86, pal.wood, x0 + (x1 - x0) * k / n, y, z0 + (z1 - z0) * k / n, { seg: 6 }); P.tube([[x0, y + 0.84, z0], [x1, y + 0.84, z1]], 0.07, pal.trim, { n: 1 }); P.tube([[x0, y + 0.45, z0], [x1, y + 0.45, z1]], 0.045, pal.dark, { n: 1 }); };
  { const [h, b] = DECKS, e = 0.12; rail(h.x - h.hw + e, h.z - h.hd + e, h.x + h.hw - e, h.z - h.hd + e, h.y); rail(h.x - h.hw + e, h.z - h.hd + e, h.x - h.hw + e, h.z + h.hd - e, h.y); rail(h.x + h.hw - e, h.z - h.hd + e, h.x + h.hw - e, -15.5, h.y); rail(h.x + h.hw - e, -12.5, h.x + h.hw - e, h.z + h.hd - e, h.y); rail(b.x - b.hw + e, b.z - b.hd + e, b.x + b.hw - e, b.z - b.hd + e, b.y); rail(b.x + b.hw - e, b.z - b.hd + e, b.x + b.hw - e, b.z + b.hd - e, b.y); rail(b.x - b.hw + e, b.z - b.hd + e, b.x - b.hw + e, -1.4, b.y); rail(b.x - b.hw + e, 1.4, b.x - b.hw + e, b.z + b.hd - e, b.y); }
  for (const r of RAMPS) { const L = Math.hypot(r.x1 - r.x0, r.y1 - r.y0), a = Math.atan2(r.y1 - r.y0, r.x1 - r.x0), cx = (r.x0 + r.x1) / 2, cy = (r.y0 + r.y1) / 2; P.box(L, 0.16, r.hd * 2, pal.wood, cx, cy - 0.08, r.z, { rot: [0, 0, r.x1 > r.x0 ? a : a + Math.PI], map: 'wood', uv: 0.55 }); for (let k = 1; k < 12; k++) { const t = k / 12; P.box(0.1, 0.09, r.hd * 2, pal.dark, r.x0 + (r.x1 - r.x0) * t, r.y0 + (r.y1 - r.y0) * t + 0.03, r.z); } for (const t of [0.3, 0.62]) for (const s of [-1, 1]) { const x = r.x0 + (r.x1 - r.x0) * t, z = r.z + s * (r.hd - 0.15), y = r.y0 + (r.y1 - r.y0) * t, g = ground(x, z) - 0.3; if (y - g > 0.5) P.cyl(0.11, 0.12, y - g - 0.1, pal.wood, x, g, z, { seg: 7 }); } }
  for (const [x, z, h] of PALMS) {
    const g = ground(x, z) - 0.3, lx = 0.7 * Math.sin(x), lz = 0.7 * Math.cos(z), pt = t => [x + lx * t * t, g + (h - g) * t, z + lz * t * t]; P.tube([0, 0.25, 0.5, 0.75, 1].map(pt), 0.24, pal.wood, { n: 14, seg: 8 }); for (let k = 1; k < 10; k++) { const q = pt(k / 10); P.add(new THREE.TorusGeometry(0.25, 0.035, 5, 10), pal.dark, { at: q, rot: [Math.PI / 2, 0, 0], ink: false }); }
    const T = pt(1), crown = P.crown([[T[0], T[1] - 0.45, T[2], 2.1]]); for (let k = 0; k < 10; k++) { const a = k * 0.6283 + x, L = 2.5 + rr() * 0.7; P.add(blade(L, 0.34, 0.05, 1.1 + rr() * 0.9), pal.leaf[k % 3], { at: T, rot: [-0.35 - rr() * 0.25, a, 0], crown }); } for (const a of [0, 2, 4]) P.ball(0.2, pal.roof[0], T[0] + 0.25 * Math.sin(a), T[1] - 0.2, T[2] + 0.25 * Math.cos(a), { seg: 8, seg2: 6, crown });
  }
  for (const [x, z, r] of MANGROVES) {
    const g = ground(x, z), base = Math.max(g, -0.4); P.tube([[x, base + 1.5, z], [x + 0.15, base + 2.9, z - 0.1], [x - 0.1, base + 4.3, z + 0.1]], 0.33, pal.root, { n: 8, seg: 8 });
    for (let k = 0; k < 8; k++) { const a = k * 0.785 + z, q = r * (1.0 + 0.5 * rr()), ex = x + Math.sin(a) * q, ez = z + Math.cos(a) * q; P.tube([[x + Math.sin(a) * 0.12, base + 1.9 + rr() * 0.5, z + Math.cos(a) * 0.12], [x + Math.sin(a) * q * 0.62, base + 1.95, z + Math.cos(a) * q * 0.62], [ex, base + 0.9, ez], [ex + Math.sin(a) * 0.12, ground(ex, ez) - 0.25, ez + Math.cos(a) * 0.12]], 0.12, pal.root, { n: 10 }); }
    const L = [[0, 5.0, 0, 1.75, 0], [1.3, 4.5, 0.5, 1.25, 1], [-1.2, 4.6, -0.6, 1.35, 2], [0.2, 4.4, 1.4, 1.1, 2], [-0.3, 5.9, -0.2, 1.15, 1]], crown = P.crown(L.map(([ox, oy, oz, s]) => [x + ox, base + oy, z + oz, s])); for (const [ox, oy, oz, s, c] of L) P.blob(s, pal.leaf[c], x + ox, base + oy, z + oz, { map: 'leafy', d: s > 1.3 ? 4 : 3, crown });
  }
  COLUMNS.forEach(([x, z, h], k) => { const g = ground(x, z) - 0.3; P.cyl(0.42, 0.5, h - g, pal.stone, x, g, z, { seg: 9 }); P.cyl(0.58, 0.58, 0.24, pal.stone, x, ground(x, z) - 0.05, z, { seg: 9 }); if (k % 2 === 0) P.cyl(0.56, 0.46, 0.26, pal.stone, x, h - 0.2, z, { seg: 9 }); });
  { const { x, z } = GATE, y = ground(x, z + 0.4) - 0.1; for (const s of [-1, 1]) P.box(0.55, 1.7, 1.0, pal.stone, x + s * 1.2, y + 0.8, z); const a = new THREE.TorusGeometry(1.2, 0.3, 6, 14, Math.PI); P.add(a, pal.stone, { at: [x, y + 1.6, z], scale: [1, 1, 1.6] }); P.box(1.95, 2.4, 0.3, pal.dark, x, y + 1.1, z - 0.1); P.add(new THREE.TorusGeometry(0.42, 0.07, 6, 18), pal.roof[0], { at: [x, y + 1.35, z + 0.12] }); P.box(0.08, 2.4, 0.36, pal.roof[0], x, y + 1.1, z - 0.1, { ink: false }); }
  { const y = BELL.y, x = BELL.x + 1.8; for (const s of [-1, 1]) { P.cyl(0.17, 0.2, 3.3, pal.wood, x, y, s * 1.75, { seg: 8 }); P.tube([[x, y + 2.3, s * 1.7], [x, y + 3.05, s * 1.0]], 0.09, pal.dark, { n: 1 }); } P.tube([[x, y + 3.55, -2.5], [x, y + 3.25, -1.4], [x, y + 3.2, 0], [x, y + 3.25, 1.4], [x, y + 3.55, 2.5]], 0.19, pal.trim, { n: 14, seg: 8 }); }
  { const { x, z, h } = POLE, g = ground(x, z) - 0.4; P.cyl(0.1, 0.13, h - g + 0.7, pal.leaf[2], x, g, z, { seg: 8 }); for (let k = 0; k < 9; k++) P.add(new THREE.TorusGeometry(0.125, 0.03, 5, 9), pal.leaf[1], { at: [x, g + 0.5 + k * 0.62, z], rot: [Math.PI / 2, 0, 0], ink: false }); P.blob(0.42, pal.stone, x + 0.42, ground(x, z) + 0.08, z + 0.15, { d: 1 }); P.blob(0.3, pal.stone, x - 0.35, ground(x, z) + 0.05, z + 0.32, { d: 1 }); const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1.3, -0.34, 0.12, 0, -0.68, 0, 0, 0, 0, 0, -0.68, 0, 1.3, -0.34, 0.12], 3)); f.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(12).fill(0), 2)); f.computeVertexNormals(); P.add(f, pal.wall, { at: [x, h + 0.9, z], ink: false }); }
  for (let k = 0; k < 150; k++) { const x = (rr() - 0.5) * 62, z = (rr() - 0.5) * 50, y = ground(x, z); if (y < 0.95 || HOUSES.some(H => Math.abs(x - H.x) < H.hw + 0.8 && Math.abs(z - H.z) < H.hd + 0.8)) continue; const c = pal.tuft[k % 4 ? 0 : 1]; for (const a of [-0.5, 0, 0.5]) P.add(blade(0.55 + rr() * 0.3, 0.06, 0.03, 0.06, 2), c, { at: [x + a * 0.16, y - 0.05, z], rot: [-1.35, a * 1.6 + k, 0] }); }
  for (let k = 0; k < 16; k++) { const a = rr() * 6.28, q = 5.2 + rr() * 3, x = 5 + Math.sin(a) * q, z = 3.5 + Math.cos(a) * q; if (z < 10) P.blob(0.2 + rr() * 0.3, pal.stone, x, ground(x, z) + 0.05, z, { d: 1 }); }
  for (let k = 0; k < 34; k++) { const e = k % 4, x = e < 2 ? (e ? 1 : -1) * (33 + rr() * 3) : (rr() - 0.5) * 70, z = e < 2 ? (rr() - 0.5) * 56 : (e === 2 ? 1 : -1) * (27 + rr() * 3), y = 2.6 + rr() * 1.6, s = 1.6 + rr() * 1.3; P.blob(s, pal.leaf[k % 3], x, y + 0.6, z, { map: 'leafy', crown: P.crown([[x, y + 0.6, z, s]]) }); P.tube([[x, 0.6, z], [x + 0.2, y, z]], 0.24, pal.root, { n: 2 }); }
  return P;
}

function terrain(pal, tex, U) {
  const nx = 150, nz = 126, g = surf(nx, nz, (u, v) => { const x = (u - 0.5) * 76, z = (v - 0.5) * 64; return [x, ground(x, z), z]; }), idx = g.index.array; for (let k = 0; k < idx.length; k += 3) { const t = idx[k + 1]; idx[k + 1] = idx[k + 2]; idx[k + 2] = t; } g.computeVertexNormals();
  const m = toon({ vertexColors: false }); m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uMarks: { value: tex.marks }, uBank: { value: col(pal.bank) }, uBed: { value: col(pal.bed) }, uFace: { value: col(pal.face) }, uMark: { value: col(pal.mark) }, uWl: U.wl });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;varying float vNy;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP=(modelMatrix*vec4(position,1.)).xyz;vNy=normal.y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;varying float vNy;uniform sampler2D uMarks;uniform vec3 uBank,uBed,uFace,uMark;uniform float uWl;').replace('#include <color_fragment>', `
      vec3 mk=texture2D(uMarks,vWP.xz*.075).rgb; float soft=texture2D(uMarks,vWP.xz*.021).b; float hh=vWP.y+(soft-.4)*.16;
      float bank=smoothstep(.8,.9,hh), steep=smoothstep(.95,.86,vNy);
      vec3 c=mix(uBed,uBank,bank); c=mix(c,uFace,steep*.8*(1.-bank*.4)); c*=.93+.16*soft;
      float hat=texture2D(uMarks,vec2((vWP.x+vWP.z)*.13,vWP.y*.32)).g; c=mix(c,uMark,hat*steep*.62); c=mix(c,uMark,mk.r*(1.-steep)*mix(.66,.24,bank));
      float ln=1.-smoothstep(.0,.028+fwidth(hh)*.9,abs(hh-.86)); c=mix(c,vec3(.012,.006,.004),ln*.85);
      float wet=1.-smoothstep(uWl+.02,uWl+.4,vWP.y); c*=mix(1.,.66,wet);
      diffuseColor.rgb=c;`);
  };
  const t = new THREE.Mesh(g, m); t.receiveShadow = true;
  const o = new THREE.Mesh(new THREE.RingGeometry(30, 190, 40, 1).rotateX(-Math.PI / 2), toon({ vertexColors: false, color: pal.bank })); o.position.y = 1.5; o.receiveShadow = false; const G = new THREE.Group(); G.add(t, o); return G;
}

function water(pal, U) {
  const W = 192, H = 160, d = new Uint16Array(W * H * 4), hf = THREE.DataUtils.toHalfFloat, sx = 76, sz = 64;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = (i / (W - 1) - 0.5) * sx, z = (j / (H - 1) - 0.5) * sz, o = (j * W + i) * 4; let s = 9, r = 9, low = 9; for (const c of MAP.CYLS) if (c.y0 < 0) { const e = Math.hypot(x - c.x, z - c.z) - c.r; if (c.y1 < 3) low = Math.min(low, e); else s = Math.min(s, e); } for (const b of MAP.BOXES) if (b.y0 < 0) { const e = Math.hypot(Math.max(0, Math.abs(x - b.x) - b.hw), Math.max(0, Math.abs(z - b.z) - b.hd)); if (b.y1 < 2.5) low = Math.min(low, e); else s = Math.min(s, e); }
    for (const h of HOUSES) r = Math.min(r, Math.hypot(Math.max(0, Math.abs(x - h.x) - h.hw - OVER), Math.max(0, Math.abs(z - h.z) - h.hd - OVER))); d[o] = hf(ground(x, z)); d[o + 1] = hf(s); d[o + 2] = hf(r); d[o + 3] = hf(low);
  }
  const t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: U.t, uWl: U.wl, uH: { value: t }, a1: { value: col(pal.w1) }, a2: { value: col(pal.w2) }, uF: { value: col(pal.foam) }, uFog: { value: col(pal.fog) }, uRush: U.rush },
    vertexShader: 'uniform float uT,uRush;varying vec3 vP;varying float vD;void main(){vec4 w=modelMatrix*vec4(position,1.);w.y+=.05*sin(w.x*.7+uT*1.3)*cos(w.z*.6+uT)*(1.+uRush*2.);vP=w.xyz;vec4 mv=viewMatrix*w;vD=-mv.z;gl_Position=projectionMatrix*mv;}',
    fragmentShader: `uniform float uT,uWl,uRush;uniform sampler2D uH;uniform vec3 a1,a2,uF,uFog;varying vec3 vP;varying float vD;
      float seg(float x,float r){return smoothstep(.12,.2,fract(x*.055+r*.371))*smoothstep(.98,.9,fract(x*.055+r*.371));}
      void main(){vec2 uv=vP.xz/vec2(${sx}.,${sz}.)+.5;vec4 h=texture2D(uH,uv);bool in_=uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.;float gh=in_?h.r:1.6;float dp=uWl-gh; vec2 e=vec2(.6/76.,0.),q=vec2(0.,.6/64.); float gr=length(vec2(texture2D(uH,uv+e).r-texture2D(uH,uv-e).r,texture2D(uH,uv+q).r-texture2D(uH,uv-q).r))/1.2; float ds=dp/max(gr,.1);
      float sw=.05*sin(uT*1.5+vP.x*.9+vP.z*.7); vec3 c=mix(a1,a2,smoothstep(.15,2.9,dp));
      float z=vP.z*.92+vP.x*.06,r=floor(z/1.45+.5),zc=r*1.45+.17*sin(vP.x*2.05+r*3.14159+uT*.55),aa=fwidth(z)*1.1;
      float ln=(1.-smoothstep(.035,.035+aa,abs(z-zc)))*seg(vP.x+uT*.25*(mod(r,2.)*2.-1.),r)*smoothstep(75.,18.,vD)*smoothstep(.18,.6,dp);
      float fo=1.-smoothstep(.1,.16+sw,ds); fo=max(fo,(1.-smoothstep(.0,.05,abs(ds-.52-sw*2.)))*.8); fo*=in_?smoothstep(.008,.04,gr):0.;
      if(in_){float s=h.g; if(uWl>2.6)s=min(s,h.b); if(uWl<1.7)s=min(s,h.a); fo=max(fo,(1.-smoothstep(.06,.11+sw*.3,s))*smoothstep(-.2,-.06,s)); fo=max(fo,(1.-smoothstep(.0,.045,abs(s-.36-sw)))*.75);}
      fo=max(fo,uRush*(1.-smoothstep(.02,.02+aa,abs(fract(z*.42+.09*sin(vP.x*1.3+uT*3.)-uT*1.1)-.5)))*.5*smoothstep(60.,10.,vD));
      c=mix(c,uF,clamp(ln*.8+fo,0.,1.)); float a=mix(.74,.92,smoothstep(.1,2.2,dp)); a=max(a,clamp(fo+ln*.7,0.,1.));
      c=mix(c,uFog,.92*smoothstep(40.,150.,vD)); a=mix(a,1.,smoothstep(40.,90.,vD)); if(dp<-.02)a=0.; gl_FragColor=vec4(c,a);
      #include <colorspace_fragment>
      }` });
  const w = new THREE.Mesh(new THREE.PlaneGeometry(380, 380, 90, 90).rotateX(-Math.PI / 2), m); w.renderOrder = 5; w.frustumCulled = false; return w;
}

function sky(pal, i) {
  const G = new THREE.Group(), s = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { a: { value: col(pal.sky[0]) }, b: { value: col(pal.sky[1]) }, c: { value: col(pal.sky[2]) }, k: { value: col(pal.stroke) }, f: { value: col(pal.fog) } }, vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 v;uniform vec3 a,b,c,k,f;void main(){float y=v.y,t=atan(v.x,v.z);vec3 q=mix(c,b,smoothstep(.02,.26,y));q=mix(q,a,smoothstep(.24,.85,y));q=mix(f,q,smoothstep(-.02,.07,y));
      for(int n=0;n<6;n++){float fn=float(n),yy=.13+fn*.075+.012*sin(t*(7.+fn)+fn*2.),w=smoothstep(.45,.95,.5+.5*sin(t*(2.+mod(fn,3.))+fn*2.4));float l=1.-smoothstep(.0035*w,.0035*w+.0022,abs(y-yy));q=mix(q,k,l*step(.02,w)*.7);}
      gl_FragColor=vec4(q,1.);
      #include <colorspace_fragment>
      }` })); s.renderOrder = -10; s.frustumCulled = false; G.add(s);
  const tx = new THREE.TextureLoader().load(pal.sun); tx.colorSpace = THREE.SRGBColorSpace; const b = new THREE.Mesh(new THREE.PlaneGeometry(i ? 34 : 46, i ? 34 : 46), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, fog: false })); b.position.set(i ? -70 : 78, 47, -190); b.lookAt(0, 8, 0); b.renderOrder = -9; G.add(b);
  const far = canvasTex(2048, 256, (g, w, h) => { for (const [k, c] of [[0, pal.far[0]], [1, pal.far[1]]]) { g.fillStyle = c; g.strokeStyle = INK; g.lineWidth = 4; for (let n = 0; n < 60; n++) { const x = rr() * w, r = 26 + rr() * 34, y = h - 20 - rr() * 44 + k * 26; if (n % 9 === 0 && !k && x > 90 && x < w - 90) { g.lineWidth = 8; g.beginPath(); g.moveTo(x, h); g.quadraticCurveTo(x + 16, h - 100, x + 6, h - 150); g.stroke(); g.lineWidth = 4; for (let q = 0; q < 9; q++) { const a = -3.3 + q * 0.42; g.beginPath(); g.moveTo(x + 6, h - 150); g.quadraticCurveTo(x + 6 + Math.cos(a) * 34, h - 172 + Math.sin(a) * 24, x + 6 + Math.cos(a) * 56, h - 138 + Math.sin(a) * 34); g.quadraticCurveTo(x + 6 + Math.cos(a) * 28, h - 156 + Math.sin(a) * 18, x + 6, h - 150); g.fill(); g.stroke(); } } for (const ox of [-w, 0, w]) { g.beginPath(); g.ellipse(x + ox, y, r * 1.5, r, 0, 0, 7); g.fill(); g.stroke(); } } g.fillRect(0, h - 34 + k * 14, w, 60); } }); far.repeat.set(3, 1); far.wrapT = THREE.ClampToEdgeWrapping;
  const cy = new THREE.Mesh(new THREE.CylinderGeometry(150, 150, 34, 48, 1, true), new THREE.MeshBasicMaterial({ map: far, transparent: true, side: THREE.BackSide, depthWrite: false, fog: false })); cy.position.y = 16; cy.renderOrder = -8; G.add(cy); return G;
}

export function buildShore(i, { shadow = 2048 } = {}) {
  const pal = PAL[i], scene = new THREE.Scene(), tex = makeTex(pal), mats = matsFor(pal, tex), fade = { value: new Float32Array(CROWNS) }, half = { value: new Float32Array(CROWNS).fill(0.62) }, ink = inkMat(pal.fog, undefined, fade), U = { wl: { value: MAP.LOW }, t: { value: 0 }, rush: { value: 0 } }; sd = 11;
  scene.fog = new THREE.Fog(col(pal.fog), 42, 170); scene.background = col(pal.fog);
  scene.add(new THREE.AmbientLight(pal.amb, 1.95)); const sunL = new THREE.DirectionalLight(pal.key, 1.5); sunL.position.set(14, 26, 12); sunL.castShadow = true; sunL.shadow.mapSize.set(shadow, shadow); Object.assign(sunL.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 80 }); sunL.shadow.bias = -0.0008; sunL.shadow.normalBias = 0.05; scene.add(sunL, sunL.target);
  vanish(mats.plain, fade); vanish(mats.leafy, fade); const still = statics(pal, i), crowns = still.crowns, land = terrain(pal, tex, U), st = still.build(mats, ink), w = water(pal, U), sk = sky(pal, i); scene.add(sk, land, st, w);
  return { i, pal, scene, mats, ink, tex, water: w, sky: sk, U, crowns, fade: fade.value, see: { plain: vanish(toon({}), half), ink: inkMat(pal.fog, undefined, half) },
    level(wl, rush, t) { U.wl.value = wl; U.rush.value = rush; U.t.value = t; w.position.y = wl; w.visible = true; },
    look(x, z) { const s = 48 / shadow; x = Math.round(x / s) * s; z = Math.round(z / s) * s; sunL.target.position.set(x, 0, z); sunL.position.set(x + 14, 26, z + 12); } };
}
