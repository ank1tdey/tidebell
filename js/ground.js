// The land: one small grid drawn many times, fine near you and coarse far away.
import * as THREE from 'three';
import { D, G, N, HALF, clamp } from './core.js';
import { mat, depthMat } from './glsl.js';
const Q = 32, MIN = 32, LV = 7, MAXI = 900;
export class Ground {
  constructor() {
    const g = new THREE.InstancedBufferGeometry(), v = [], f = []; for (let j = 0; j <= Q; j++) for (let i = 0; i <= Q; i++) v.push(i, 0, j); for (let j = 0; j < Q; j++) for (let i = 0; i < Q; i++) { const a = j * (Q + 1) + i, b = a + 1, c = a + Q + 1, d = c + 1; (i + j) & 1 ? f.push(a, c, b, b, c, d) : f.push(a, c, d, a, d, b); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(f); this.geo = g; this.range = 78; this.pyramid();
    const VS = /* glsl */`attribute vec4 aNode; varying vec3 vP; uniform vec3 uLod;
void main(){float s=aNode.z/${Q}.;vec2 gp=position.xz;vec2 p=aNode.xy+gp*s;vec3 w=vec3(p.x,landH(p),p.y);float d=distance(w,uLod);float k=clamp((d-aNode.w*.72)/(aNode.w*.24),0.,1.);vec2 o=fract(gp*.5)*2.;p-=o*s*k;w=vec3(p.x,landH(p),p.y);vP=w;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`;
    this.uLod = { value: new THREE.Vector3() };
    this.mat = mat({ name: 'ground', land: true, uniforms: { uLod: this.uLod }, vs: VS, fs: /* glsl */`varying vec3 vP; uniform highp sampler2DArray tG;
vec3 det(vec2 p,float k,float d){vec3 a=texture(tG,vec3(p*.21,k)).rgb,b=texture(tG,vec3(p*.047+.31,k)).rgb;float f=smoothstep(14.,90.,d);return mix(a,b,.35+f*.65);}
void main(){float d=distance(vP,uEye);vec2 uv=luv(vP.xz);vec4 nt=texture2D(tN,uv);vec3 n=landN(nt);vec4 A=texture2D(tA,uv),B=texture2D(tB,uv);vec3 al=texture2D(tC,uv).rgb;al=mix(vec3(dot(al,vec3(.30,.55,.15))),al,.82);
  float rk=A.r,sd=A.g,pa=A.b,sn=A.a,so=B.b;vec3 g=det(vP.xz,0.,d),e=det(vP.xz,1.,d),s=det(vP.xz*.8,3.,d);
  vec3 r=det(vec2(vP.x*sign(n.z+.001),-vP.y)*.34,2.,d)*smoothstep(.3,.7,abs(n.z)/(abs(n.x)+abs(n.z)+.01))+det(vec2(vP.z,-vP.y)*.34,2.,d)*(1.-smoothstep(.3,.7,abs(n.z)/(abs(n.x)+abs(n.z)+.01)));r=mix(r,det(vP.xz*.5,2.,d),smoothstep(.7,.95,n.y));
  float hs=g.r; vec3 t=g; float ks=smoothstep(.25,.6,max(pa,so)+(e.r-.5)*.5);t=mix(t,e,ks);t=mix(t,s,smoothstep(.3,.6,sd+(s.r-.5)*.3));float rr=smoothstep(.32,.62,rk+(r.r-.5)*.45);t=mix(t,r,rr);t=mix(t,s*.4+.32,sn);
  float con=mix(1.,.55,smoothstep(40.,320.,d));al*=mix(vec3(1.),t*2.,con*mix(.75,.72,rr));
  if(d<90.){vec2 q=vP.xz;float hl=.35*(1.-smoothstep(30.,90.,d));vec2 du=vec2(dFdx(t.g),dFdy(t.g));vec3 dx=dFdx(vP),dy=dFdy(vP);n=normalize(n-hl*(dx*du.x/max(dot(dx,dx),1e-5)+dy*du.y/max(dot(dy,dy),1e-5))*.06*(rr+ks*.4));}
  float wl=smoothstep(uSea+.9,uSea+.02,vP.y)*step(vP.y,uSea+1.2);float wet=max(wl*.75,uWet*.7*(1.-sn));al*=1.-wet*.42;
  float ao=1.-B.g*.34;float sh=shadowAt(vP,n)*cloudShade(vP);if(d>150.)sh*=mix(1.,1.-B.g*.55,smoothstep(150.,230.,d));
  vec3 c=lit(al,n,vP,sh,ao,mix(.42,.22,rr)); float bl=nt.b*smoothstep(110.,30.,d);c*=1.-bl*.30;
  vec3 v=normalize(uEye-vP);if(wet>.05){vec3 h=normalize(v+uKey);c+=uSunCol*pow(max(dot(n,h),0.),60.)*wet*.35*sh;c=mix(c,skyBase(reflect(-v,n)),wet*.22*pow(1.-max(dot(n,v),0.),3.));} c+=uSkyCol*sn*.05;c+=ringAt(vP);
  gl_FragColor=vec4(fogged(c,vP),1.);}` });
    this.dep = depthMat({ name: 'ground', land: true, uniforms: { uLod: this.uLod }, vs: VS, side: THREE.DoubleSide });
    this.mesh = this.inst(this.mat); this.shades = [0, 1, 2].map(() => this.inst(this.dep));
  }
  inst(m) { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', this.geo.attributes.position); g.setIndex(this.geo.index); const a = new THREE.InstancedBufferAttribute(new Float32Array(MAXI * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aNode', a); g.instanceCount = 0; const o = new THREE.Mesh(g, m); o.frustumCulled = false; return o; }
  pyramid() {                                                  // lowest and highest point of every square, for skipping what cannot be seen
    const P = this.P = [], H = D.H; let n = N / MIN, lo = new Float32Array(n * n).fill(1e9), hi = new Float32Array(n * n).fill(-1e9); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = (Math.min(j / MIN | 0, n - 1)) * n + (i / MIN | 0), h = H[j * N + i]; if (h < lo[k]) lo[k] = h; if (h > hi[k]) hi[k] = h; } P.push({ n, lo, hi });
    while (n > 1) { const m = n / 2, l2 = new Float32Array(m * m), h2 = new Float32Array(m * m); for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const a = 2 * j * n + 2 * i; l2[j * m + i] = Math.min(lo[a], lo[a + 1], lo[a + n], lo[a + n + 1]); h2[j * m + i] = Math.max(hi[a], hi[a + 1], hi[a + n], hi[a + n + 1]); } P.push({ n: m, lo: l2, hi: h2 }); n = m; lo = l2; hi = h2; }
  }
  select(mesh, eye, test, minLv = 0) {
    const a = mesh.geometry.attributes.aNode, o = a.array; let c = 0; const go = (lv, i, j) => {
      const s = MIN << lv, p = this.P[lv], k = j * p.n + i, x = i * s - HALF, z = j * s - HALF, lo = p.lo[k] - 1, hi = p.hi[k] + 1; if (!test(x, lo, z, x + s, hi, z + s)) return; const r = this.range * (1 << lv);
      if (lv > minLv) { const dx = Math.max(x - eye.x, 0, eye.x - x - s), dy = Math.max(lo - eye.y, 0, eye.y - hi), dz = Math.max(z - eye.z, 0, eye.z - z - s); if (dx * dx + dy * dy + dz * dz < (r * 0.5) ** 2) { go(lv - 1, 2 * i, 2 * j); go(lv - 1, 2 * i + 1, 2 * j); go(lv - 1, 2 * i, 2 * j + 1); go(lv - 1, 2 * i + 1, 2 * j + 1); return; } }
      if (c < MAXI) { o[c * 4] = x; o[c * 4 + 1] = z; o[c * 4 + 2] = s; o[c * 4 + 3] = r; c++; } }; go(LV - 1, 0, 0); mesh.geometry.instanceCount = c; a.clearUpdateRanges(); a.addUpdateRange(0, c * 4); a.needsUpdate = true; return c;
  }
}
const fr = new THREE.Frustum(), pm = new THREE.Matrix4(), bx = new THREE.Box3();
export function viewTest(cam) { pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); fr.setFromProjectionMatrix(pm, cam.coordinateSystem, cam.reversedDepth); return (a, b, c, d, e, f) => { bx.min.set(a, b, c); bx.max.set(d, e, f); return fr.intersectsBox(bx); }; }
