// The look of the world: one lighting model, soft and painterly, used by every surface.
import * as THREE from 'three';
import { G } from './core.js';
export const COMMON = /* glsl */`
uniform float uTime,uNight,uWet,uSea,uSilt; uniform vec4 uWind,uFog,uCloud; uniform vec3 uSun,uKey,uSunCol,uSkyCol,uGndCol,uZen,uHor,uGlow,uCloudLit,uCloudDark,uMoon,uEye; uniform sampler2D tNoise;
uniform vec4 uRing[2],uRingC[2];
vec3 ringAt(vec3 p){vec3 o=vec3(0.);for(int i=0;i<2;i++){float k=uRingC[i].w;if(k<.004)continue;float d=distance(p,uRing[i].xyz)-uRing[i].w;o+=uRingC[i].rgb*k*(exp(-min(d*d,30.)*2.2)*.42+exp(min(d,0.)*.5)*step(d,0.)*.07);}return o;}
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} vec2 h22(vec2 p){float n=h21(p);return vec2(n,h21(p+n*17.+3.1));}
`;
export const LAND = /* glsl */`
uniform highp sampler2D tH; uniform sampler2D tN,tA,tB,tC;
float landH(vec2 p){vec2 q=clamp(p+1024.,vec2(0.),vec2(2046.99));ivec2 i=ivec2(q);vec2 f=q-vec2(i);float a=texelFetch(tH,i,0).r,b=texelFetch(tH,i+ivec2(1,0),0).r,c=texelFetch(tH,i+ivec2(0,1),0).r,d=texelFetch(tH,i+ivec2(1,1),0).r;return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
vec2 luv(vec2 p){return (p+1024.5)/2048.;} vec3 landN(vec4 t){vec2 n=t.xy*2.-1.;return vec3(n.x,sqrt(max(.02,1.-dot(n,n))),n.y);}
`;
// wind: big slow gusts that travel, small quick flutter
export const WIND = /* glsl */`
uniform vec4 uPush[6];
float gust(vec2 p){return texture2D(tNoise,p*.006-uWind.xy*uTime*.022).r*.65+texture2D(tNoise,p*.021-uWind.xy*uTime*.05).r*.5;}
vec3 sway(vec3 p,vec3 root,float amt,float ph){float g=gust(root.xz);float a=(g*1.7-.55)*uWind.z;vec2 d=uWind.xy*a+.12*vec2(sin(uTime*1.7+ph),cos(uTime*1.3+ph*1.7))*uWind.z;return vec3(d.x,-.35*dot(d,d),d.y)*amt;}
`;
export const LIGHT = /* glsl */`
uniform vec4 uLamp[6]; uniform vec3 uLampC[6]; uniform highp sampler2DShadow tSh0,tSh1,tSh2; uniform mat4 uSh0,uSh1,uSh2;
float tap(highp sampler2DShadow t,vec3 c,float r,int n){float s=0.;float a=h21(gl_FragCoord.xy)*6.2832;mat2 m=mat2(cos(a),sin(a),-sin(a),cos(a));vec2 o[5];o[0]=vec2(0.);o[1]=vec2(.9,.2);o[2]=vec2(-.25,.85);o[3]=vec2(-.8,-.35);o[4]=vec2(.3,-.9);for(int i=0;i<5;i++)s+=texture(t,vec3(c.xy+m*o[i]*r,c.z));return s*.2;}
float cloudShade(vec3 p){vec2 q=p.xz-uKey.xz/max(uKey.y,.25)*(420.-p.y);float c=texture2D(tNoise,q*.00042+uCloud.xy).r*.62+texture2D(tNoise,q*.0013+uCloud.xy*2.1).b*.38;return 1.-smoothstep(1.02-uCloud.z,1.2-uCloud.z,c)*.62*uCloud.w;}
float shadowAt(vec3 p,vec3 n){float d=distance(p,uEye);vec3 q=p+n*.05;vec3 a=(uSh0*vec4(q,1.)).xyz;float s=1.;
 if(all(lessThan(abs(a.xy-.5),vec2(.485)))&&a.z<1.)s=tap(tSh0,a-vec3(0.,0.,.0009),.0009,5);
 else{q=p+n*.16;a=(uSh1*vec4(q,1.)).xyz;if(all(lessThan(abs(a.xy-.5),vec2(.488)))&&a.z<1.)s=tap(tSh1,a-vec3(0.,0.,.0012),.0008,5);
 else{q=p+n*.7;a=(uSh2*vec4(q,1.)).xyz;if(all(lessThan(abs(a.xy-.5),vec2(.49)))&&a.z<1.)s=mix(1.,tap(tSh2,a-vec3(0.,0.,.0016),.0007,5),1.-smoothstep(.40,.49,max(abs(a.x-.5),abs(a.y-.5))));}}
 return s;}
vec3 skyBase(vec3 d){float y=max(d.y,0.);vec3 c=mix(uHor,uZen,1.-exp(-y*3.1));float s=max(dot(d,uSun),0.);c+=uGlow*(pow(s,5.)*.22+pow(s,42.)*.42)*(1.-uNight*.8);return c;}
vec3 fogged(vec3 c,vec3 p){vec3 v=p-uEye;float d=length(v);vec3 r=v/max(d,.001);float hf=exp(-max(p.y,0.)*uFog.y*.25);float f=1.-exp(-pow(d*uFog.x*mix(.55,1.,hf),1.25));f=min(f,uFog.w);vec3 k=skyBase(normalize(vec3(r.x,max(r.y,.015)*.6+.02,r.z)));return mix(c,k,f);}
// albedo, normal, place, shadow, openness to the sky, softness of the light edge
vec3 lit(vec3 al,vec3 n,vec3 p,float sh,float ao,float soft){float nl=dot(n,uKey);float l=smoothstep(-.06,soft,nl);vec3 amb=mix(uGndCol,uSkyCol,n.y*.5+.5)*ao*1.42;vec3 lp=vec3(0.);for(int i=0;i<6;i++){vec4 L=uLamp[i];if(L.w<.004)continue;vec3 v=L.xyz-p;float d2=dot(v,v);if(d2>196.)continue;float k=1./(1.+d2*.55)*(1.-smoothstep(90.,196.,d2));lp+=uLampC[i]*L.w*k*(max(dot(n,v)*inversesqrt(d2+.01),0.)*.8+.2);}return al*(uSunCol*l*sh*.95+amb+lp*(.45+.55*ao));}
vec3 rim(vec3 n,vec3 p,float k){vec3 v=normalize(uEye-p);float f=pow(1.-max(dot(n,v),0.),3.5);return (uSkyCol*.5+uSunCol*.18*max(0.,dot(n,uKey)*.5+.5))*f*k;}
`;
const all = (extra) => { const u = {}; for (const k in G) u[k] = G[k]; return Object.assign(u, extra); };
export function mat(o) {                                       // a surface: vertex and fragment bodies plus the shared parts
  return new THREE.ShaderMaterial({ name: o.name || '', defines: { ...(o.defines || {}) }, uniforms: all(o.uniforms || {}), vertexShader: COMMON + (o.land ? LAND : '') + (o.wind ? WIND : '') + (o.vs || ''), fragmentShader: COMMON + LIGHT + (o.land ? LAND : '') + (o.fs || ''), side: o.side ?? THREE.FrontSide, transparent: !!o.transparent, depthWrite: o.depthWrite ?? true, depthTest: o.depthTest ?? true, alphaToCoverage: !!o.a2c, blending: o.blending ?? THREE.NormalBlending, polygonOffset: !!o.offset, polygonOffsetFactor: o.offset || 0, polygonOffsetUnits: o.offset || 0 });
}
export function depthMat(o) { return new THREE.ShaderMaterial({ name: (o.name || '') + '-shadow', defines: { SHADOW: 1, ...(o.defines || {}) }, uniforms: all(o.uniforms || {}), vertexShader: COMMON + (o.land ? LAND : '') + (o.wind ? WIND : '') + o.vs, fragmentShader: COMMON + (o.dfs || 'void main(){gl_FragColor=vec4(1.);}'), side: o.shadowSide ?? o.side ?? THREE.FrontSide }); }
