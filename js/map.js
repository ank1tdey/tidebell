// The village both shores share. Pure numbers: heights, platforms and things that block the way.
export const LOW = -1.7, HIGH = 3.0;            // the two tides (metres)
export const BOUNDS = { x: 30.5, z: 24.5 };
export const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hyp = Math.hypot;

export const POND = { x: 5, z: 3.5, r0: 2.8, r1: 7.4, y: -2.3 };
export const HOME = { x: -17.1, z: -12.9 };                 // where the tide washes you up
export const BELL = { x: 22.3, z: 0, y: 3.75 };             // where you pull the rope
export const CHEST = { x: 5, z: 3.5 };
export const ROOF_KEY = { house: 2 };                       // the chest's key lies on the roof across the river
export const POLE = { x: -8.6, z: -1.4, h: 4.7 };           // tall bamboo: knot at its foot, rope at its top
export const MOORINGS = [{ x: -18.6, z: -9.5, yaw: Math.PI / 2 }, { x: 22.4, z: 4.9, yaw: Math.PI / 2 }];

export const DECKS = [
  { id: 'home', x: -20, z: -15, hw: 4, hd: 3.5, y: 3.75 },
  { id: 'bell', x: 23, z: 0, hw: 3, hd: 3, y: 3.75 },
];
export const RAMPS = [                                       // slope along x, from (x0,y0) to (x1,y1)
  { x0: -16, x1: -8.4, z: -14, hd: 1.2, y0: 3.75, y1: 1.24 },
  { x0: 20, x1: 11.0, z: 0, hd: 1.2, y0: 3.75, y1: -0.02 },
];
export const HOUSES = [
  { x: -3.6, z: -17.2, hw: 2.7, hd: 2.0 }, { x: 9.2, z: -18, hw: 2.5, hd: 1.9 },
  { x: -21, z: 18.4, hw: 2.9, hd: 2.2 }, { x: 12.4, z: 18.6, hw: 2.5, hd: 1.9 },
];
export const EAVE = 2.85, RIDGE = 4.45, OVER = 0.62;
export const HUT = { x: -21.4, z: -16.3, hw: 2.1, hd: 1.75, y: 3.75, h: 2.2 };   // your own hut, up on the home deck
export const PALMS = [[-28, -8, 6.6], [-10.6, -20.6, 7.2], [3.2, -12.6, 6.4], [16, -14.4, 7.4], [27, -13, 6.6], [-13.6, 18.6, 7.2], [2.6, 17.4, 6.4], [21.4, 15.2, 7.2], [-28.4, 12, 6.8], [28.6, 9.6, 6.4], [-14.4, -21.6, 6.2], [19.4, -21, 6.6]];
export const MANGROVES = [[-27, 1.6, 1.25], [-13.6, 4.6, 1.2], [15.6, 9.4, 1.3], [-4.6, 12.6, 1.1], [27.6, -6.4, 1.2], [-14.4, 12.4, 1.1], [8.6, -7.6, 1.0]];
export const COLUMNS = [[10.4, 7.4, 2.3], [-1.6, 8.0, 1.7], [11.8, 3.6, 1.3], [-2.4, 0.4, 2.1]];
export const GATE = { x: -1.2, z: -7.7 };                   // sunken door: layer 2 will open here
export const GHOST_SPOTS = [[-4, 4], [13, -5], [1, -10.6], [-23, 5], [9, 12.4], [24.6, -11], [-12, 11.6], [18, 12], [-26, -2]];
export const HOME_LIGHT = 7.5;                              // ghosts keep out of this circle round the home hut

export function ground(x, z) {
  let h = 0.1 * Math.sin(x * 0.35 + 1) + 0.08 * Math.cos(z * 0.42 + x * 0.1);
  const cz = 7.8 + 2.0 * Math.sin(x * 0.14 + 0.6);           // the stream left at low tide
  h -= (1 - ss(0.6, 3.2, Math.abs(z - cz))) * 1.86;
  const b = Math.max(ss(-6.2, -9.4, z), ss(11.6, 14.8, z), 1 - ss(5.4, 9.6, hyp(x - 24, z)));
  h = h * (1 - b) + (1.25 + 0.05 * Math.sin(x * 0.5) * Math.cos(z * 0.4)) * b;
  const p = 1 - ss(POND.r0, POND.r1, hyp(x - POND.x, z - POND.z));
  h = h * (1 - p) + POND.y * p;
  const e = Math.max(ss(30, 35, Math.abs(x)), ss(24, 28, Math.abs(z)));
  return h + (1.9 - h) * e * 0.9;
}

export function roofY(H, x, z) {                             // walkable thatch, or null when off the roof
  const dx = Math.abs(x - H.x) / (H.hw + OVER), dz = Math.abs(z - H.z) / (H.hd + OVER);
  if (dx > 1 || dz > 1) return null;
  return EAVE + (RIDGE - EAVE) * (1 - dz) + 0.32 * (1 - dx * dx);
}
export function platforms(x, z, out) {                       // every built surface above this spot
  out.length = 0;
  for (const d of DECKS) if (Math.abs(x - d.x) <= d.hw && Math.abs(z - d.z) <= d.hd) out.push(d.y);
  for (const r of RAMPS) { const a = Math.min(r.x0, r.x1), b = Math.max(r.x0, r.x1); if (x >= a && x <= b && Math.abs(z - r.z) <= r.hd) out.push(r.y0 + (r.y1 - r.y0) * (x - r.x0) / (r.x1 - r.x0)); }
  for (const H of HOUSES) { const y = roofY(H, x, z); if (y !== null) out.push(y); }
  return out;
}
const tmp = [];
export function surfaceAt(x, z, yMax) {                      // highest thing you could stand on, no higher than yMax
  let y = ground(x, z);
  for (const p of platforms(x, z, tmp)) if (p <= yMax && p > y) y = p;
  return y;
}
export function overhead(x, z, y, step, tall) {              // a platform edge in your face?
  for (const p of platforms(x, z, tmp)) if (p > y + step && p - y < tall) return true;
  return false;
}

// Things that block. y0..y1 is the height range they block in.
export const CYLS = [];
for (const [x, z, h] of PALMS) CYLS.push({ x, z, r: 0.34, y0: -3, y1: h + 1 });
for (const [x, z, r] of MANGROVES) CYLS.push({ x, z, r, y0: -3, y1: 7 });
for (const [x, z, h] of COLUMNS) CYLS.push({ x, z, r: 0.5, y0: -3, y1: h });
for (const d of DECKS) for (const sx of [-1, 1]) for (const sz of [-1, 1]) CYLS.push({ x: d.x + sx * (d.hw - 0.35), z: d.z + sz * (d.hd - 0.35), r: 0.2, y0: -3, y1: 3.5 });
CYLS.push({ x: POLE.x, z: POLE.z, r: 0.18, y0: -3, y1: POLE.h });
for (const s of [-1, 1]) CYLS.push({ x: 24.1, z: s * 1.75, r: 0.22, y0: 3.7, y1: 7 });
export const BOXES = [];
for (const H of HOUSES) BOXES.push({ x: H.x, z: H.z, hw: H.hw, hd: H.hd, y0: -3, y1: EAVE - 0.1 });
BOXES.push({ x: HUT.x, z: HUT.z, hw: HUT.hw, hd: HUT.hd, y0: HUT.y - 0.1, y1: HUT.y + 3 });
BOXES.push({ x: GATE.x, z: GATE.z - 0.5, hw: 1.5, hd: 0.7, y0: -3, y1: 2.2 });

export function pushOut(o, r, y0, y1) {                      // slide a circle out of everything solid; true if it touched
  let hit = false;
  for (const c of CYLS) {
    if (y1 < c.y0 || y0 > c.y1) continue;
    const dx = o.x - c.x, dz = o.z - c.z, d = hyp(dx, dz), m = r + c.r;
    if (d < m) { const k = d > 1e-4 ? m / d : 0; if (k) { o.x = c.x + dx * k; o.z = c.z + dz * k; } else o.x = c.x + m; hit = true; }
  }
  for (const b of BOXES) {
    if (y1 < b.y0 || y0 > b.y1) continue;
    const dx = o.x - b.x, dz = o.z - b.z, ax = Math.abs(dx), az = Math.abs(dz);
    if (ax >= b.hw + r || az >= b.hd + r) continue;
    if (ax <= b.hw && az <= b.hd) {                          // centre is inside: leave by the nearest face
      if (b.hw - ax < b.hd - az) o.x = b.x + Math.sign(dx || 1) * (b.hw + r); else o.z = b.z + Math.sign(dz || 1) * (b.hd + r);
      hit = true; continue;
    }
    const px = b.x + Math.max(-b.hw, Math.min(b.hw, dx)), pz = b.z + Math.max(-b.hd, Math.min(b.hd, dz)), ex = o.x - px, ez = o.z - pz, d = hyp(ex, ez);
    if (d < r) { const k = d > 1e-4 ? r / d : 1; o.x = px + ex * k; o.z = pz + ez * k; hit = true; }
  }
  const X = BOUNDS.x, Z = BOUNDS.z;
  if (o.x > X) { o.x = X; hit = true; } if (o.x < -X) { o.x = -X; hit = true; }
  if (o.z > Z) { o.z = Z; hit = true; } if (o.z < -Z) { o.z = -Z; hit = true; }
  return hit;
}
