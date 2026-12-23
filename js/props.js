// Everything people have built or left lying about.
import * as THREE from 'three';
import { G, H, HALF, col, image, clamp } from './core.js';
import { mat, depthMat } from './glsl.js';
import { loadModels } from './models.js';
const SETS = ['village', 'lands', 'towns'], info = {}, geo = {}; let pal = [], tB = null;
export const INFO = info;
//            planks timber thatch mat mud lime brick terra tin cloth stone metal clay tile quilt glow
const SCALE = [0.9, 0.55, 0.62, 0.9, 0.42, 0.26, 0.55, 0.62, 0.5, 0.8, 0.42, 0.6, 1.3, 0.75, 1.6, 1];
const VS = /* glsl */`attribute vec4 aC;
#ifndef DYN
attribute vec4 iA,iB;
#else
uniform vec4 uDyn;
#endif
varying vec3 vP,vN,vL; varying vec2 vU; varying vec4 vC; varying vec2 vI;
void main(){
#ifdef DYN
 vec4 w4=modelMatrix*vec4(position,1.);vec3 w=w4.xyz;vN=normalize(mat3(modelMatrix)*normal);vI=uDyn.xy;vec3 rt=modelMatrix[3].xyz;
#else
 float cr=cos(iB.x),sr=sin(iB.x);mat2 m=mat2(cr,-sr,sr,cr);vec3 w=position*iA.w;vec3 n=normal;if(iB.w!=0.){float cp=cos(iB.w),sp=sin(iB.w);w=vec3(w.x,w.y*cp-w.z*sp,w.y*sp+w.z*cp);n=vec3(n.x,n.y*cp-n.z*sp,n.y*sp+n.z*cp);}w.xz=m*w.xz;w+=iA.xyz;n.xz=m*n.xz;vN=n;vI=iB.yz;vec3 rt=iA.xyz;
#endif
 if(aC.a>.01){float t=uTime*2.3+dot(position,vec3(2.1,.7,1.9))+rt.x;float g=gust(rt.xz);vec2 d=uWind.xy*((g*1.7-.45)*uWind.z*.55+sin(t)*.10*uWind.z)+vec2(cos(t*.7),sin(t*.9))*.03;w.xz+=d*aC.a;w.y+=(length(d)*.25+sin(t*1.7)*.02)*aC.a*.5;}
 vP=w;vL=position;vU=uv;vC=aC;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`;
const FS = /* glsl */`varying vec3 vP,vN,vL; varying vec2 vU; varying vec4 vC; varying vec2 vI; uniform highp sampler2DArray tB; uniform vec3 uPal[64]; uniform float uSc[16]; uniform vec3 uHero; uniform vec4 uFx;
void main(){int ly=int(vC.g*255./8.+.5),pi=int(vC.b*255./4.+.5);vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;float d=distance(vP,uEye);vec3 base=uPal[pi];
 #ifdef HOLE
 {vec3 a=uHero-uEye;float L=dot(a,a);if(L<200.){float t=clamp(dot(vP-uEye,a)/L,0.,.86);float q=distance(vP,uEye+a*t);float k=smoothstep(.5*(.35+.65*t),.8*(.35+.65*t),q);if(t>.8)k=1.;if(k<1.&&fract(dot(floor(gl_FragCoord.xy),vec2(.7548777,.5698403)))>k)discard;}}
 #endif
 vec3 t=texture(tB,vec3(vU*uSc[ly],float(ly))).rgb;float con=mix(1.,.6,smoothstep(50.,260.,d));vec3 c=base*mix(vec3(1.),t*2.,con);
 float tn=vI.x;c*=1.+(tn-.5)*.22;c.r*=1.+(fract(tn*7.3)-.5)*.10;c.b*=1.-(fract(tn*7.3)-.5)*.12;c=mix(vec3(dot(c,vec3(.30,.55,.15))),c,.88);
 if(ly==15){float fl=.92+.08*sin(uTime*9.+vP.x*7.)+.05*sin(uTime*23.+vP.z*5.);vec3 g=base*(.55+uNight*2.4)*fl;gl_FragColor=vec4(fogged(g*1.25,vP),1.);return;}
 if(d<70.){vec2 du=vec2(dFdx(t.g),dFdy(t.g));vec3 dx=dFdx(vP),dy=dFdy(vP);float hl=(1.-smoothstep(20.,70.,d))*.020;n=normalize(n-hl*(dx*du.x/max(dot(dx,dx),1e-6)+dy*du.y/max(dot(dy,dy),1e-6)));}
 float st=smoothstep(3.25,2.9,vP.y+(texture2D(tNoise,vP.xz*.3).r-.5)*.5)*smoothstep(430.,480.,vP.z)*step(.2,vP.y+9.);if(ly!=9&&ly!=11)c=mix(c,c*vec3(.60,.64,.50),st*.75);
 float mo=smoothstep(.62,.95,n.y+(texture2D(tNoise,vP.xz*.21).g-.5)*.9)*(ly==10||ly==6||ly==5||ly==13?1.:.0);c=mix(c,vec3(.17,.23,.07),mo*.42);if(vP.y>250.)c=mix(c,vec3(.80,.86,.94),smoothstep(.55,.85,n.y));
 c*=1.-uWet*.28;float sh=shadowAt(vP,n)*cloudShade(vP);float ao=mix(.42,1.06,vC.r);float soft=ly==2||ly==9||ly==14?.5:.24;vec3 o=lit(c,n,vP,sh*mix(.75,1.,smoothstep(.2,.5,vC.r)),ao,soft);
 vec3 v=normalize(uEye-vP);if(ly==9||ly==14){float tr=max(dot(-n,uKey),0.);o+=c*uSunCol*tr*.35*sh;}
 if(ly==11){vec3 r=reflect(-v,n);vec3 env=mix(uGndCol*.8,skyBase(vec3(r.x,abs(r.y),r.z)),smoothstep(-.25,.35,r.y));o=o*.55+c*env*1.5*ao+c*uSunCol*pow(max(dot(normalize(v+uKey),n),0.),44.)*2.6*sh;}
 if(ly==12||uWet>.1){o+=uSunCol*pow(max(dot(normalize(v+uKey),n),0.),30.)*.10*sh*(ly==12?1.:uWet);}
 o+=rim(n,vP,.16*ao);o+=ringAt(vP)*.5;o+=vec3(1.,.72,.25)*uFx.x*(.4+.6*pow(1.-max(dot(n,v),0.),2.));gl_FragColor=vec4(fogged(o,vP),1.);}`;
const DVS = VS.replace(/varying vec3 vP,vN,vL;/, 'varying vec3 vP,vN,vL;'), DFS = 'void main(){gl_FragColor=vec4(1.);}';
export class Props {
  async load(names = SETS) {
    tB = await layers('tex/built.webp'); for (const n of names) { let m; try { m = await loadModels(n); } catch (e) { if (/404|JSON|not valid/i.test(e.message)) continue; throw e; } const h = await (await fetch(`models/${n}.json`)).json(); pal = h.pal; Object.assign(info, h.info); Object.assign(geo, m); }
    this.u = { tB: { value: tB }, uPal: { value: Array.from({ length: 64 }, (_, i) => col(pal[i] || '#888')) }, uSc: { value: SCALE }, uHero: { value: new THREE.Vector3(0, -999, 0) }, uFx: { value: new THREE.Vector4() }, uDyn: { value: new THREE.Vector4(0.5, 0, 0, 0) } }; const base = { side: THREE.DoubleSide, wind: true, uniforms: this.u, vs: VS, fs: FS };
    this.m = mat({ ...base, name: 'built', defines: { HOLE: 1 } }); this.dm = depthMat({ name: 'built', wind: true, side: THREE.DoubleSide, uniforms: this.u, vs: DVS, dfs: DFS }); this.ddm = depthMat({ name: 'builtd', wind: true, side: THREE.DoubleSide, uniforms: this.u, vs: DVS, dfs: DFS, defines: { DYN: 1 } }); this.base = base;
    this.group = new THREE.Group(); this.shade = new THREE.Group(); this.sets = {}; this.list = []; return this;
  }
  put(k, x, z, yaw = 0, o = {}) {                               // stand something in the world
    if (!info[k]) { console.warn('no model ' + k); return null; } const s = o.s || 1, y = o.y ?? H(x, z) + (o.dy || 0), p = { k, x, y, z, a: yaw, s, t: o.t ?? ((x * 12.9898 + z * 78.233) % 1 + 1) % 1, on: true, pt: o.pt || 0, keep: o.keep }; let S = this.sets[k]; if (!S) { const g = geo[k + '0']; S = this.sets[k] = { k, L: [], r: g.boundingSphere.radius, two: !!geo[k + '1'], dirty: true }; } S.L.push(p); p.r = S.r * s; this.list.push(p); p.cols = [];
    if (this.phys && !o.ghost) { const c = Math.cos(yaw), n = Math.sin(yaw); for (const q of info[k].c) p.cols.push(this.phys.add({ ...q, x: x + (q.x * c + q.z * n) * s, z: z + (-q.x * n + q.z * c) * s, y0: y + q.y0 * s, y1: y + q.y1 * s, hx: q.hx * s, hz: q.hz * s, r: q.r * s, yaw: q.yaw + yaw, ...(q.ya !== undefined ? { ya: y + q.ya * s, yb: y + q.yb * s } : {}), of: p })); } return p;
  }
  at(p, name) { const q = info[p.k].p[name]; if (!q) return null; const c = Math.cos(p.a), n = Math.sin(p.a); return { x: p.x + (q[0] * c + q[2] * n) * p.s, y: p.y + q[1] * p.s, z: p.z + (-q[0] * n + q[2] * c) * p.s, yaw: p.a + q[3] }; }
  show(p, on) { p.on = on; for (const c of p.cols) c.on = on; }
  inst(g0, m, n, to) { const g = new THREE.InstancedBufferGeometry(); for (const k in g0.attributes) g.setAttribute(k, g0.attributes[k]); g.setIndex(g0.index); const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), b = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(THREE.DynamicDrawUsage); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iA', a); g.setAttribute('iB', b); g.instanceCount = 0; const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.visible = false; to.add(o); return { o, a, b, n, c: 0 }; }
  add(t, p) { if (t.c >= t.n) return; const i = t.c++ * 4, a = t.a.array, b = t.b.array; a[i] = p.x; a[i + 1] = p.y; a[i + 2] = p.z; a[i + 3] = p.s; b[i] = p.a; b[i + 1] = p.t; b[i + 2] = 0; b[i + 3] = p.pt || 0; }
  end(t) { t.o.geometry.instanceCount = t.c; t.o.visible = t.c > 0; if (t.c) { for (const q of [t.a, t.b]) { q.clearUpdateRanges(); q.addUpdateRange(0, t.c * 4); q.needsUpdate = true; } } t.c = 0; }
  ready(S) { if (S.n >= S.L.length) return; for (const t of S.all || []) { t.o.removeFromParent(); t.o.geometry.dispose(); } const n = S.n = Math.ceil(S.L.length * 1.2) + 2, g0 = geo[S.k + '0'], g1 = geo[S.k + '1'] || g0; S.near = this.inst(g0, this.m, n, this.group); S.far = S.two ? this.inst(g1, this.m, n, this.group) : null; S.sh = [this.inst(g0, this.dm, n, this.shade), this.inst(g1, this.dm, n, this.shade), this.inst(g1, this.dm, n, this.shade)]; S.all = [S.near, S.far, ...S.sh].filter(Boolean); }
  update(V, test) { const e = V.cam.position, z = V.low ? 0.7 : 1; for (const k in this.sets) { const S = this.sets[k]; this.ready(S); const end = clamp(S.r * 95, 55, 2200) * z, sw = (S.r * 7 + 26) * z; for (const p of S.L) { if (!p.on) continue; const d = Math.hypot(p.x - e.x, p.y - e.y, p.z - e.z); if (d > end * Math.max(1, p.s) || !test(p.x - p.r, p.y - p.r, p.z - p.r, p.x + p.r, p.y + p.r, p.z + p.r)) continue; this.add(S.far && d > sw * p.s ? S.far : S.near, p); } this.end(S.near); if (S.far) this.end(S.far); } }
  shadow(V, k, test) { const e = V.focus; for (const n in this.sets) { const S = this.sets[n]; if (!S.sh) continue; const t = S.sh[k]; S.sh.forEach((q, i) => { if (i !== k) q.o.visible = false; }); if (k === 2 && S.r < 1.6) { t.c = 0; this.end(t); continue; } for (const p of S.L) if (p.on && Math.abs(p.x - e.x) < 260 && test(p.x - p.r, p.y - p.r, p.z - p.r, p.x + p.r, p.y + p.r, p.z + p.r)) this.add(t, p); this.end(t); } }
  // one thing that moves by itself: has its own transform
  make(k, o = {}) { const u = { ...this.u, uFx: { value: new THREE.Vector4() }, uDyn: { value: new THREE.Vector4(o.t ?? 0.5, 0, 0, 0) } }, g = geo[k + (o.lod || 0)]; if (!g) throw new Error('no model ' + k); const obj = new THREE.Mesh(g, mat({ ...this.base, name: 'one', uniforms: u, defines: { DYN: 1 } })), sh = new THREE.Mesh(g, this.ddm); sh.matrixAutoUpdate = false; sh.matrixWorldAutoUpdate = false; sh.frustumCulled = obj.frustumCulled = false; const it = { obj, sh, u, k, info: info[k], show(v) { obj.visible = sh.visible = v; return it; }, sync() { sh.matrixWorld.copy(obj.matrixWorld); }, free() { obj.removeFromParent(); sh.removeFromParent(); } }; obj.onBeforeRender = () => {}; this.dyn = this.dyn || []; this.dyn.push(it); (o.to || this.V.scene).add(obj); this.V.sh.scene.add(sh); return it; }
  sync() { for (const d of this.dyn || []) { d.obj.updateWorldMatrix(true, false); d.sync(); let v = d.obj.visible, q = d.obj.parent; while (v && q) { v = q.visible; q = q.parent; } d.sh.visible = v && !d.noShadow; } }
}
export async function layers(url) { const r = await fetch(url), b = await createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), c = document.createElement('canvas'); c.width = b.width; c.height = b.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(b, 0, 0); const d = g.getImageData(0, 0, b.width, b.height).data, t = new THREE.DataArrayTexture(new Uint8Array(d.buffer), b.width, b.width, b.height / b.width); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; }
export async function install(V, phys, names) { const p = new Props(); p.V = V; p.phys = phys; await p.load(names); V.props = V.add(p); return p; }
