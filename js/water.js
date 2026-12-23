// Water: the sea, the lake, the river and the falls. Drawn after the land, so it can see what lies under it.
import * as THREE from 'three';
import { D, G, H, N, HALF, sea, pools } from './core.js';
import { mat } from './glsl.js';
export class Water {
  constructor() {
    this.group = new THREE.Group(); this.u = { tScene: { value: null }, tDepth: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uInv: { value: new THREE.Matrix4() }, uVP: { value: new THREE.Matrix4() }, uNoRef: { value: new THREE.Vector4(0, -999, 0, 0) }, tPal: { value: null }, uPal: { value: 0 }, uHole: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, 0, 0)) } };
    const FS = /* glsl */`varying vec3 vP; varying vec3 vF; varying vec2 vS; uniform sampler2D tScene; uniform highp sampler2D tDepth; uniform vec2 uRes; uniform mat4 uInv,uVP;
vec3 worldAt(vec2 uv,float z){vec4 h=uInv*vec4(uv*2.-1.,z*2.-1.,1.);return h.xyz/h.w;}
vec3 wn(vec2 p,float k){vec2 a=texture2D(tNoise,p*.045+uTime*vec2(.012,.008)).rg-.5,b=texture2D(tNoise,p*.11-uTime*vec2(.017,-.011)).gr-.5,c=texture2D(tNoise,p*.31+uTime*vec2(-.03,.024)).rg-.5;vec2 s=(a*.9+b*.7+c*.45)*k;return normalize(vec3(s.x,1.,s.y));}
uniform vec4 uHole[4];uniform vec4 uNoRef;uniform sampler2D tPal;uniform float uPal;void main(){
#ifdef SEA
 for(int i=0;i<4;i++)if(abs(vP.x-uHole[i].x)<uHole[i].z&&abs(vP.z-uHole[i].y)<uHole[i].w)discard;
#else
 if(vP.y<uSea-.03)discard;
#endif
 vec2 uv=gl_FragCoord.xy/uRes;float z=texture2D(tDepth,uv).r;if(gl_FragCoord.z>z+1e-7)discard;vec3 v=vP-uEye;float d=length(v);v/=d;
  vec3 g=worldAt(uv,z);float th=distance(g,vP);float dep=max(vP.y-g.y,0.);float fl=length(vF.xy);float fall=smoothstep(.35,.9,vF.z);
  vec2 q=vP.xz;vec3 n;if(fl>.01){vec2 dir=vF.xy/fl;vec2 s=vec2(vS.x,vS.y-uTime*(1.0+fl*2.4));vec3 m=wn(s*vec2(1.35,.75),.34+fl*.7);n=normalize(vec3(-dir.y*m.x+dir.x*m.z,m.y,dir.x*m.x+dir.y*m.z));}else n=wn(q,mix(.42,.16,smoothstep(20.,260.,d)));
  vec2 ru=uv+n.xz*.045*min(1.,th*.5)/(1.+d*.04);float rz=texture2D(tDepth,ru).r;vec3 rg=worldAt(ru,rz);if(rg.y>vP.y+.05){ru=uv;rg=g;}float rt=distance(rg,vP);vec3 under=texture2D(tScene,ru).rgb;
  vec3 light=uSunCol*.34*max(uKey.y,.12)+uSkyCol*.62;float sh=shadowAt(vP+vec3(0.,.05,0.),vec3(0.,1.,0.))*cloudShade(vP);
  vec3 sha=vec3(.16,.62,.60),deep=vec3(.018,.155,.235);float silt=uSilt*step(vP.y,uSea+.01)*smoothstep(260.,470.,vP.z);sha=mix(sha,vec3(.40,.33,.20),silt);deep=mix(deep,vec3(.125,.105,.065),silt);vec3 ab=exp(-rt*mix(vec3(.52,.17,.145)*.9,vec3(1.1,1.2,1.6),silt));vec3 body=mix(deep,sha,exp(-dep*.42))*light;vec3 c=under*ab+body*(1.-ab);
  float ca=texture2D(tNoise,q*.16+n.xz*.35+uTime*.02).b*texture2D(tNoise,q*.21-n.xz*.3-uTime*.017).b;c+=uSunCol*sh*smoothstep(.36,.62,ca)*.09*exp(-dep*.75)*smoothstep(.05,.5,dep)*(1.-smoothstep(30.,80.,d));
  vec3 r=reflect(v,n);r.y=abs(r.y);vec3 sk=skyBase(r);vec3 up=mix(sk,mix(uCloudDark,uCloudLit,.6),smoothstep(.5,.8,texture2D(tNoise,r.xz/(r.y+.2)*.16+uCloud.xy*.9).r*uCloud.z*1.7)*.35);
  vec3 P=vP+n*.05;float hit=0.;vec3 rc=vec3(0.);float st=.35+d*.02;vec3 R=reflect(v,normalize(mix(vec3(0.,1.,0.),n,.35)));for(int i=0;i<18;i++){P+=R*st;st*=1.33;vec4 h=uVP*vec4(P,1.);if(h.w<=0.)break;vec3 s=h.xyz/h.w*.5+.5;if(s.x<0.||s.x>1.||s.y<0.||s.y>1.)break;float sz=texture2D(tDepth,s.xy).r;vec3 w=worldAt(s.xy,sz);float df=distance(uEye,P)-distance(uEye,w);if(df>0.&&df<st*2.2&&sz<1.){vec2 e=smoothstep(vec2(0.),vec2(.12),s.xy)*smoothstep(vec2(0.),vec2(.08),1.-s.xy);hit=e.x*e.y;rc=texture2D(tScene,s.xy).rgb;if(uNoRef.w>0.&&length(w.xz-uNoRef.xz)<uNoRef.w&&w.y>uNoRef.y&&w.y<uNoRef.y+1.75){hit=1.;rc=sk;}break;}}
  up=mix(up,rc,hit*.85);
#ifdef LAKE
 if(uPal>0.){vec4 q=texture2D(tPal,vec2(uv.x,1.-uv.y)+n.xz*vec2(.030,.055));up=mix(up,q.rgb/max(q.a,.01),q.a*(1.-hit*.85));}
#endif
 float fr=.025+.975*pow(1.-max(dot(-v,n),0.),4.6);fr*=mix(1.,.35,fall);
#ifdef LAKE
 if(uPal>0.){vec4 q=texture2D(tPal,vec2(uv.x,1.-uv.y)+n.xz*vec2(.030,.055));fr=max(fr,q.a*.62*(1.-hit*.85)*uPal);}
#endif
 c=mix(c,up,clamp(fr,0.,.92));
  vec3 h=normalize(uKey-v);float sp=pow(max(dot(n,h),0.),420.)*2.6+pow(max(dot(n,h),0.),60.)*.10;c+=uSunCol*sp*sh;
  float ed=dep*mix(1.,2.2,smoothstep(0.,1.,abs(v.y)));float fn=texture2D(tNoise,q*.23+uTime*.03).b*.6+texture2D(tNoise,q*.61-uTime*.05).b*.4;float wv=.5+.5*sin(dep*9.-uTime*1.5+fn*5.);float fo=smoothstep(.15,.0,dep-fn*.17)*smoothstep(.30,.62,fn+.22*smoothstep(.07,.0,dep))*.85+smoothstep(.95,.2,dep)*smoothstep(.72,.95,wv)*smoothstep(.45,.6,fn)*.55*(1.-smoothstep(40.,140.,d));
  if(fl>.01||fall>0.){vec2 s=vS;float a=texture2D(tNoise,vec2(s.x*.24,s.y*.05-vP.y*.05-uTime*.16*(1.+fall*3.))).b,b=texture2D(tNoise,vec2(s.x*.7,s.y*.13-vP.y*.13-uTime*.33*(1.+fall*2.))).b;float st2=smoothstep(.95-fl*.3-fall*.62,1.25-fall*.5,a+b);fo=max(fo,st2*(.10+smoothstep(.25,.6,fl)*.4+fall*.6));}
  fo*=1.-.86*smoothstep(.12,.3,g.y-landH(g.xz))*(1.-fall);vec3 foc=vec3(.95,.985,1.)*(uSunCol*sh*.36+uSkyCol*.85);c=mix(c,foc,clamp(fo,0.,1.)*.88);c+=ringAt(vP)*.8;
  float a=smoothstep(.0,.07,dep+fall);gl_FragColor=vec4(mix(under,fogged(c,vP),a),1.);}`;
    this.sea = new THREE.Mesh(this.disc(), mat({ name: 'sea', land: true, defines: { SEA: 1 }, depthWrite: false, depthTest: false, uniforms: this.u, vs: `varying vec3 vP,vF;varying vec2 vS;void main(){vec3 p=position;p.xz+=floor(uEye.xz/8.)*8.;p.y=uSea;vP=p;vF=vec3(0.);vS=p.xz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`, fs: FS })); this.sea.frustumCulled = false;
    this.lake = new THREE.Mesh(new THREE.CircleGeometry(196, 48).rotateX(-Math.PI / 2), mat({ name: 'lake', land: true, defines: { LAKE: 1 }, depthWrite: false, depthTest: false, uniforms: this.u, vs: `varying vec3 vP,vF;varying vec2 vS;void main(){vec4 p=modelMatrix*vec4(position,1.);vP=p.xyz;vF=vec3(0.);vS=p.xz;gl_Position=projectionMatrix*viewMatrix*p;}`, fs: FS })); this.lake.position.set(D.places.lake[0], D.world.lake, D.places.lake[1]);
    this.river = new THREE.Mesh(this.ribbons(), mat({ name: 'river', land: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, uniforms: this.u, vs: `attribute vec3 aF;attribute vec2 aS;varying vec3 vP,vF;varying vec2 vS;void main(){vP=position;vF=aF;vS=aS;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`, fs: FS })); this.river.frustumCulled = false; this.group.add(this.sea, this.lake, this.river); this.FS = FS; this.pm = new Map(); { const m = this.lake.material; this.poolMat = new THREE.ShaderMaterial({ name: 'pool', uniforms: m.uniforms, vertexShader: m.vertexShader, fragmentShader: m.fragmentShader, depthWrite: false, depthTest: false }); }
  }
  sync() {                                                     // one flat surface for each pool
    let k = 0; for (const p of pools) { let m = this.pm.get(p); if (!m) { m = new THREE.Mesh(new THREE.PlaneGeometry(2 * p.hx, 2 * p.hz, 1, 1).rotateX(-Math.PI / 2), this.poolMat); m.frustumCulled = false; this.group.add(m); this.pm.set(p, m); } m.position.set(p.x, p.y, p.z); m.visible = p.y > p.bed + 0.03 && Math.hypot(p.x - G.uEye.value.x, p.z - G.uEye.value.z) < 500; if (p.sea && k < 4) this.u.uHole.value[k++].set(p.x, p.z, p.hx, p.hz); } while (k < 4) this.u.uHole.value[k++].set(0, 0, 0, 0);
  }
  disc() { const v = [0, 0, 0], f = [], n = 48, R = [6, 14, 30, 60, 120, 260, 600, 1400, 3200]; for (const r of R) for (let i = 0; i < n; i++) { const a = i / n * 6.28319; v.push(Math.cos(a) * r, 0, Math.sin(a) * r); } for (let i = 0; i < n; i++) f.push(0, 1 + (i + 1) % n, 1 + i); for (let k = 0; k < R.length - 1; k++) for (let i = 0; i < n; i++) { const a = 1 + k * n + i, b = 1 + k * n + (i + 1) % n, c = a + n, d = b + n; f.push(a, b, c, b, d, c); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(f); return g; }
  ribbons() {                                                  // the river, laid along its bed
    const v = [], F = [], S = [], f = []; for (const r of D.world.rivers) { const P = r.p, n = P.length / 4; let len = 0; for (let i = 0; i < n; i++) { const x = P[i * 4], z = P[i * 4 + 1], y = P[i * 4 + 2], w = P[i * 4 + 3], a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1); let dx = P[b * 4] - P[a * 4], dz = P[b * 4 + 1] - P[a * 4 + 1]; const l = Math.hypot(dx, dz) || 1, dr = (P[a * 4 + 2] - P[b * 4 + 2]) / l; dx /= l; dz /= l; if (i) len += Math.hypot(x - P[i * 4 - 4], z - P[i * 4 - 3], (y - P[i * 4 - 2])); const sp = Math.min(1, 0.22 + dr * 1.4), o = v.length / 3; for (const s of [-1, -0.5, 0, 0.5, 1]) { v.push(x - dz * w * s, y + (s ? 0 : 0.02), z + dx * w * s); F.push(dx * sp, dz * sp, Math.min(1, dr * 1.1)); S.push(w * s, len); } if (i) for (let k = 0; k < 4; k++) f.push(o - 5 + k, o - 4 + k, o + k, o - 4 + k, o + 1 + k, o + k); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('aF', new THREE.Float32BufferAttribute(F, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(S, 2)); g.setIndex(f); return g;
  }
  update() { G.uSea.value = sea.y; this.sync(); }
}
