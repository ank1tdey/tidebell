// Time of day: where the sun is, what colour everything turns, and the painted sky itself.
import * as THREE from 'three';
import { G, clamp, lerp, ss } from './core.js';
import { mat } from './glsl.js';
//        hour  light          sky light      ground light   overhead   horizon    glow            cloud lit      cloud dark
const K = [
  [0, '#8fb0f0', 1.05, '#3a5698', 0.80, '#26345c', 0.62, '#071230', '#21386a', '#33508c', 0.25, '#5c74ad', 0.55, '#1a2750', 0.6],
  [4.7, '#8fb0f0', 0.75, '#3c5898', 0.80, '#28365c', 0.62, '#0c1b44', '#3c4c80', '#6a5a90', 0.4, '#6a7ab0', 0.6, '#222e58', 0.6],
  [5.6, '#ff9a66', 0.5, '#5d6ea6', 0.75, '#4a4450', 0.5, '#2a478c', '#e39a86', '#ff8a55', 0.9, '#f0a890', 0.9, '#54598c', 0.7],
  [6.5, '#ffb676', 1.95, '#8297cb', 0.8, '#6e5f54', 0.55, '#4579c0', '#ffcf9f', '#ff9d58', 1.3, '#ffd9b0', 1.25, '#8f8bb0', 0.8],
  [8.2, '#ffe2b2', 2.65, '#93b6e8', 0.9, '#8f8a62', 0.6, '#3a82d2', '#c9e4ee', '#ffdcae', 0.6, '#fff1dc', 1.35, '#a9bcd8', 0.85],
  [12, '#fff2d6', 2.85, '#9fc4f0', 0.95, '#989468', 0.62, '#2d78d4', '#b4dbf0', '#fff0d0', 0.35, '#ffffff', 1.42, '#b2c6e0', 0.9],
  [15.6, '#ffe9bd', 2.75, '#9abdec', 0.93, '#96905f', 0.62, '#3580d2', '#c8e2ea', '#ffe2ac', 0.55, '#fff6e2', 1.38, '#aabcd8', 0.88],
  [17.4, '#ffc078', 2.4, '#8fa5d2', 0.85, '#84705a', 0.58, '#467dc4', '#ffd8a4', '#ffac5c', 1.25, '#ffe0b4', 1.3, '#9390b6', 0.82],
  [18.4, '#ff9058', 1.3, '#7280b8', 0.75, '#5c4e58', 0.52, '#3a5a9e', '#ff9f7c', '#ff7848', 1.25, '#ffb294', 1.0, '#645f92', 0.7],
  [19.3, '#8fb0f0', 0.5, '#4a5fa6', 0.80, '#323a5e', 0.6, '#182c64', '#6a5c92', '#b05680', 0.5, '#8478aa', 0.65, '#2c3462', 0.6],
  [20.6, '#8fb0f0', 1.0, '#3b579a', 0.80, '#26345a', 0.62, '#091638', '#263e72', '#384f8a', 0.25, '#5c74ad', 0.55, '#1a2750', 0.6],
  [24, '#8fb0f0', 1.05, '#3a5698', 0.80, '#26345c', 0.62, '#071230', '#21386a', '#33508c', 0.25, '#5c74ad', 0.55, '#1a2750', 0.6],
].map(r => { const c = i => new THREE.Color(r[i]).multiplyScalar(r[i + 1]); return { h: r[0], uSunCol: c(1), uSkyCol: c(3), uGndCol: c(5), uZen: new THREE.Color(r[7]), uHor: new THREE.Color(r[8]), uGlow: c(9), uCloudLit: c(11), uCloudDark: c(13) }; });
const KEYS = ['uSunCol', 'uSkyCol', 'uGndCol', 'uZen', 'uHor', 'uGlow', 'uCloudLit', 'uCloudDark'], grey = new THREE.Color();
export const weather = { cloud: 0.42, rain: 0, fog: 0, wind: 0.5 };   // 0..1 each, eased by whoever sets them
export function setTime(h) {
  h = ((h % 24) + 24) % 24; let i = 0; while (i < K.length - 2 && h >= K[i + 1].h) i++; const a = K[i], b = K[i + 1], t = (h - a.h) / (b.h - a.h); for (const k of KEYS) G[k].value.copy(a[k]).lerp(b[k], t);
  const an = (h - 6) / 12 * Math.PI, sx = Math.cos(an), sy = Math.sin(an) * 0.93, sz = 0.36 + 0.1 * Math.sin(an), s = G.uSun.value.set(sx, sy, sz).normalize(), m = G.uMoon.value.set(-sx * 0.8, Math.max(0.35, -sy), -0.35).normalize(), day = h > 5.15 && h < 18.85; G.uKey.value.copy(day ? s : m); if (day) { G.uKey.value.y = Math.max(G.uKey.value.y, 0.10); G.uKey.value.normalize(); }
  G.uNight.value = Math.max(1 - ss(4.6, 6.2, h), ss(18.4, 19.9, h)); const w = weather, over = ss(0.55, 0.95, w.cloud), dim = 1 - 0.62 * over;
  G.uSunCol.value.multiplyScalar(dim * dim * 0.98 + 0.02 + G.uNight.value * over * 0.25); G.uSkyCol.value.multiplyScalar(1 + over * (0.12 + 1.25 * G.uNight.value)); G.uGndCol.value.multiplyScalar(1 + over * 1.1 * G.uNight.value); const L = c => c.r * 0.3 + c.g * 0.59 + c.b * 0.11; for (const k of ['uZen', 'uHor', 'uCloudLit', 'uCloudDark']) { const c = G[k].value, l = L(c); grey.setRGB(l * 0.72, l * 0.80, l * 0.90); c.lerp(grey, over * (k === 'uCloudLit' ? 0.85 : 0.75)); } G.uGlow.value.multiplyScalar(1 - over * 0.85);
  G.uCloud.value.z = lerp(0.28, 0.78, w.cloud); G.uCloud.value.w = 1 - over * 0.7; G.uFog.value.set(lerp(0.00105, 0.0032, Math.max(w.rain * 0.55, w.fog)), lerp(0.05, 0.02, w.fog), 0, 1); G.uWet.value = w.rain; G.uWind.value.z = lerp(0.45, 1.7, w.wind); return h;
}
export function makeSky() {
  const m = mat({ name: 'sky', side: THREE.BackSide, depthWrite: false, depthTest: true, vs: 'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}', fs: /* glsl */`
varying vec3 vD;
float cf(vec2 p){vec4 a=texture2D(tNoise,p),b=texture2D(tNoise,p*2.9+.37),c=texture2D(tNoise,p*8.3+.11);return a.r*.46+a.b*.24+b.b*.18+c.b*.12;}
vec4 heap(vec3 d,float az,float K,float seed,float T0,float base0,float cov){      // heaped summer clouds, built from round puffs
  float S=6.2832/K,u=az*K+uCloud.x*K*.22,e=asin(clamp(d.y,-1.,1.));vec2 q=vec2(u*S,e);vec4 n1=texture2D(tNoise,q*vec2(.34,.5)+seed),n2=texture2D(tNoise,q*vec2(1.15,1.4)+seed*3.),n3=texture2D(tNoise,q*vec2(3.1,3.6)+seed*7.);
  q+=(vec2(n1.b,n1.g)-.5)*.075+(vec2(n2.b,n2.r)-.5)*.052+(vec2(n3.b,n3.g)-.5)*.022;float best=0.,al=0.,tp=0.;vec3 N=vec3(0.,0.,1.);float c0=floor(u);
  for(int i=-1;i<=1;i++){float c=c0+float(i),w=mod(c,K);vec2 r=h22(vec2(w+seed*31.,seed*17.+2.));float r3=h21(vec2(w*3.1+seed,7.7));if(r.x>cov)continue;float W=S*mix(.20,.46,r.y),T=T0*mix(.45,1.,r3),cx=(c+.5+(r.y-.5)*.35)*S,by=base0*(.6+.8*r3);
    for(int j=0;j<7;j++){float f=float(j)/3.-1.,h=h21(vec2(w*7.+float(j),seed+9.)),R=T*(.30+.26*h)*(1.-.52*f*f);vec2 o=vec2(cx+f*W*.86+(h-.5)*W*.2,by+R*.35+T*(.55-.55*f*f)*(.35+.65*h));vec2 g=(q-o)/R;g.y*=1.12;float l=dot(g,g);if(l<1.){float z=sqrt(1.-l),zz=z*R+h*R*.35;al=max(al,smoothstep(.0,.42,z));if(zz>best){best=zz;N=vec3(g,z);tp=clamp((q.y-by)/T,0.,1.2);}}}
    al*=mix(1.,smoothstep(by-.012,by+.028,q.y+(n2.b-.5)*.03),step(abs(q.x-cx),W*1.6));}
  if(al<.003)return vec4(0.);vec2 v=normalize(d.xz+1e-4);vec3 L=vec3(dot(uSun.xz,vec2(-v.y,v.x)),uSun.y,-dot(uSun.xz,v));if(uNight>.5)L=vec3(dot(uMoon.xz,vec2(-v.y,v.x)),uMoon.y,-dot(uMoon.xz,v));float li=dot(normalize(N+vec3((n2.b-.5)*.9,(n2.r-.5)*.9,0.)+vec3((n3.b-.5)*.5,(n3.g-.5)*.5,0.)),normalize(L));
  li=smoothstep(-.55,.75,li)*.72+tp*.34;float edge=(1.-smoothstep(.0,.55,N.z))*max(0.,-L.z);vec3 k=mix(uCloudDark,uCloudLit,clamp(li,0.,1.));k+=uGlow*edge*.35;return vec4(k,al);}
void main(){vec3 d=normalize(vD);vec3 c=skyBase(d);
  float n=uNight; if(n>.01&&d.y>0.){vec3 g=d*140.;vec3 id=floor(g);float r=h21(id.xy+id.z*17.);vec3 f=fract(g)-.5;float tw=.6+.4*sin(uTime*2.+r*90.);c+=vec3(.75,.85,1.)*smoothstep(.985,1.,r)*smoothstep(.28,.0,length(f))*tw*n*smoothstep(0.,.25,d.y)*1.6;float mw=texture2D(tNoise,d.xz/(d.y+.6)*.5).r;c+=vec3(.10,.13,.24)*smoothstep(.5,.9,mw*(1.-abs(dot(d,normalize(vec3(.5,.2,.8))))*1.4)+.2)*n;}
  float s=dot(d,uSun);vec3 disc=uSunCol*1.6*smoothstep(.99935,.9996,s)*(1.-n); 
  float mo=dot(d,uMoon);if(n>.02){vec3 u=normalize(cross(uMoon,vec3(0.,1.,0.))),w=cross(u,uMoon);vec2 q=vec2(dot(d,u),dot(d,w))/.034;float r=length(q);float spot=texture2D(tNoise,q*.16+.4).r;c=mix(c,vec3(1.05,1.02,.92)*(.72+.4*smoothstep(.62,.42,spot)),smoothstep(1.,.95,r)*n);c+=vec3(.35,.45,.7)*pow(max(mo,0.),220.)*.5*n;}
  float az=atan(d.z,d.x)/6.2832,cov=uCloud.z; vec4 fa=heap(d,az,13.,.17,.13,.012,.30+cov*.75);vec4 ne=heap(d,az+.31,6.,.61,.27,.05,cov*1.05-.08);
  c+=disc*(1.-fa.a)*(1.-ne.a); 
  if(d.y>.012){vec2 q=d.xz/(d.y+.13)*.16+uCloud.xy*.9;float v=cf(q);float a=smoothstep(1.03-cov,1.22-cov,v)*smoothstep(.012,.16,d.y);vec2 l=normalize(uSun.xz+vec2(1e-3))*.022;float li=clamp(.62+(v-cf(q+l))*2.6-(v-1.05+cov)*.9,0.,1.);vec3 k=mix(uCloudDark,uCloudLit,li);k+=uGlow*pow(max(s,0.),10.)*.5;c=mix(c,k,a*.94);}
  c=mix(c,mix(fa.rgb,uHor,.46),fa.a*.95); c=mix(c,mix(ne.rgb,uHor,.12+.4*smoothstep(.16,.0,d.y)),ne.a*.98);
  float hz=smoothstep(.05,-.02,d.y);c=mix(c,skyBase(vec3(d.x,.02,d.z)),hz); gl_FragColor=vec4(c,1.);}` });
  const s = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 32), m); s.frustumCulled = false; s.renderOrder = 50; return s;       // drawn last among solid things, only where nothing else is
}
