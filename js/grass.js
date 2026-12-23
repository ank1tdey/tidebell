// Grass: three rings of blades around you, rooted in the real ground, moved by the wind and by whoever walks through.
import * as THREE from 'three';
import { D, G, H, HALF, rng } from './core.js';
import { mat } from './glsl.js';
const RINGS = [{ tile: 8, n: 2500, seg: 3, near: 0, far: 25, w: 0.036 }, { tile: 16, n: 3300, seg: 2, near: 22, far: 62, w: 0.075 }, { tile: 32, n: 3300, seg: 1, near: 57, far: 150, w: 0.17 }], MAXT = 90;
export class Grass {
  constructor() {
    this.group = new THREE.Group(); this.amount = 1; this.hero = { value: new THREE.Vector3(0, -999, 0) }; const VS = /* glsl */`attribute vec4 aB; attribute vec3 aT; varying vec3 vP,vC,vN; varying vec4 vI; uniform vec4 uR; uniform float uBw; uniform vec3 uHero;
void main(){vec2 sh=h22(aT.xy*.37+7.);vec2 p=aT.xy+fract(aB.xy+sh)*aT.z;float d=distance(p,uEye.xz);float r1=aB.z,r2=aB.w,r3=fract(r1*17.3+r2*5.7);vec2 uv=luv(p);vec4 nt=textureLod(tN,uv,0.);vec4 B=textureLod(tB,uv,0.);
  float fin=smoothstep(uR.x,uR.x+4.,d)+step(uR.x,.5);float fout=1.-smoothstep(uR.y-uR.y*.16,uR.y,d+r3*uR.y*.06);float den=nt.b;float kash=step(r3,B.r*.62)*step(.25,B.r);
  float ok=step(r1,den)*min(1.,fin)*fout; if(ok<.02){gl_Position=vec4(2.,2.,2.,0.);return;}
  float y=landH(p);float big=textureLod(tNoise,p*.013,0.).g;float h=mix(.24,.56,r2)*mix(.65,1.35,big)*(.6+.4*den);h=mix(h,1.05+.75*r2,kash);h*=ok;h*=mix(.16,1.,smoothstep(.5,2.5,distance(vec3(p.x,y+h*.5,p.y),uEye)));vec2 hb=uHero.xz-uEye.xz;float hl=dot(hb,hb);if(hl<400.&&hl>.01){float ht=clamp(dot(p-uEye.xz,hb)/hl,0.,1.),hq=distance(p,uEye.xz+hb*ht),lim=max(.15,(mix(uEye.y,uHero.y-.5,ht)-y)*.72);h=mix(min(h,lim),h,smoothstep(.5+.2*ht,1.35,hq));}float w=uBw*mix(.75,1.3,r3)*mix(1.,.8,kash);
  float t=position.y;float a=r1*41.+r2*13.;vec2 f=vec2(cos(a),sin(a));vec2 tc=normalize(uEye.xz-p+1e-3);vec2 side=normalize(mix(f,vec2(-tc.y,tc.x),.55));
  vec3 root=vec3(p.x,y,p.y);float lean=(.16+.5*r3)*h;vec3 q=root+vec3(f.y*lean*t*t,h*t*(1.-.12*t),-f.x*lean*t*t);vec3 sw=sway(q,root,h*t*t*1.15,r1*30.);q+=sw;
  for(int i=0;i<6;i++){vec3 k=q-uPush[i].xyz;float l=length(k.xz);float R=uPush[i].w;float z=(1.-smoothstep(R*.25,R,l))*(1.-smoothstep(.0,1.6,abs(root.y-uPush[i].y)));q.xz+=k.xz/max(l,.05)*z*t*h*.85;q.y-=z*t*h*.55;}
  float shape=mix(1.-t*t,1.-t,.35);shape=mix(shape,mix(.5,2.6,smoothstep(.45,.75,t))*(1.-smoothstep(.86,1.,t)*.8),kash);q.xz+=side*position.x*w*shape;
  vec3 gc=textureLod(tC,uv,0.).rgb;gc=mix(vec3(dot(gc,vec3(.30,.55,.15))),gc,.82);vec3 tip=gc*mix(vec3(.94,1.0,.92),vec3(1.16,1.08,.90),r3)*.98+vec3(.010,.011,.008);vec3 c=mix(gc*.55,tip,smoothstep(.0,.95,t));c*=mix(.86,1.14,r2);float pl=kash*smoothstep(.42,.72,t);c=mix(c,vec3(.82,.78,.67)*mix(.82,1.06,r2),pl);c=mix(c,gc,smoothstep(70.,150.,d)*.5*(1.-pl));
  vP=q;vC=c;vec3 up=landN(nt);vN=normalize(up*1.5+vec3(-side.y,0.,side.x)*(r3-.5)*1.1+vec3(sw.x,0.,sw.z)*.5);vI=vec4(t,pl,B.g,r2);gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}`, FS = /* glsl */`varying vec3 vP,vC,vN; varying vec4 vI;
void main(){vec3 n=normalize(vN);float sh=shadowAt(vP,vec3(0.,1.,0.))*cloudShade(vP);float ao=mix(.52,1.,vI.x)*(1.-vI.z*.3);vec3 c=lit(vC,n,vP,sh,ao,.5);vec3 v=normalize(vP-uEye);float tr=pow(max(dot(v,uKey),0.),3.);c+=vC*uSunCol*sh*(tr*.55*vI.x+.02*vI.x);float gl=pow(max(dot(reflect(v,n),uKey),0.),12.);c+=uSunCol*gl*.055*sh*vI.x;
  c+=ringAt(vP)*(.4+vI.x);gl_FragColor=vec4(fogged(c,vP),1.);}`;
    this.rings = RINGS.map((r, k) => {
      const g = new THREE.InstancedBufferGeometry(), v = [], b = [], f = [], R = rng(40 + k); for (let i = 0; i < r.n; i++) { const o = v.length / 3, q = [R(), R(), R(), R()]; for (let s = 0; s < r.seg; s++) { v.push(-1, s / r.seg, 0, 1, s / r.seg, 0); b.push(...q, ...q); if (s) f.push(o + 2 * s - 2, o + 2 * s - 1, o + 2 * s, o + 2 * s - 1, o + 2 * s + 1, o + 2 * s); } v.push(0, 1, 0); b.push(...q); const e = o + 2 * r.seg; f.push(e - 2, e - 1, e); }
      g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('aB', new THREE.Float32BufferAttribute(b, 4)); g.setIndex(f); r.per = (r.seg * 2 - 1) * 3; const a = new THREE.InstancedBufferAttribute(new Float32Array(MAXT * 3), 3); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aT', a); g.instanceCount = 0;
      const m = new THREE.Mesh(g, mat({ name: 'grass' + k, land: true, wind: true, side: THREE.DoubleSide, uniforms: { uR: { value: new THREE.Vector4(r.near, r.far, 0, 0) }, uBw: { value: r.w }, uHero: this.hero }, vs: VS, fs: FS })); m.frustumCulled = false; m.renderOrder = 10 + k; this.group.add(m); return { ...r, m, a };
    });
    this.has = new Map();
  }
  any(x, z, s) { const k = x * 4096 + z + s * 1e8; let v = this.has.get(k); if (v === undefined) { v = false; const n = 5; for (let j = 0; j <= n && !v; j++) for (let i = 0; i <= n; i++) { const a = Math.min(2047, Math.max(0, Math.round(x + s * i / n + HALF))), b = Math.min(2047, Math.max(0, Math.round(z + s * j / n + HALF))); if (D.nm[(b * 2048 + a) * 4 + 2] > 12) { v = true; break; } } this.has.set(k, v); } return v; }
  update(eye, test, q = 1) {
    for (const r of this.rings) { const s = r.tile, R = r.far * (r.near ? 1 : 1) * 1, x0 = Math.floor((eye.x - R) / s), x1 = Math.floor((eye.x + R) / s), z0 = Math.floor((eye.z - R) / s), z1 = Math.floor((eye.z + R) / s), o = r.a.array; let c = 0; const L = [];
      for (let j = z0; j <= z1; j++) for (let i = x0; i <= x1; i++) { const x = i * s, z = j * s, dx = Math.max(x - eye.x, 0, eye.x - x - s), dz = Math.max(z - eye.z, 0, eye.z - z - s), d = Math.hypot(dx, dz); if (d > R) continue; const fx = Math.max(Math.abs(x - eye.x), Math.abs(x + s - eye.x)), fz = Math.max(Math.abs(z - eye.z), Math.abs(z + s - eye.z)); if (Math.hypot(fx, fz) < r.near) continue; const h = H(x + s / 2, z + s / 2), e = s * 0.7 + 1; if (!test(x - 1, h - e, z - 1, x + s + 1, h + e, z + s + 1) || !this.any(x, z, s)) continue; L.push([d, x, z]); }
      L.sort((a, b) => a[0] - b[0]); for (const [, x, z] of L) { if (c >= MAXT) break; o[c * 3] = x; o[c * 3 + 1] = z; o[c * 3 + 2] = s; c++; } r.m.geometry.instanceCount = c; r.m.geometry.setDrawRange(0, Math.floor(r.n * q * this.amount) * r.per); r.a.clearUpdateRanges(); r.a.addUpdateRange(0, c * 3); r.a.needsUpdate = true; r.m.visible = c > 0; }
  }
}
