import * as THREE from '/esploratori-lib/three/three.module.min.js';
// Uniform condivise e materiale unico: x = est, y = alto, z = sud, in metri.
const u = v => ({ value: v });
export const G = { time: u(0), cut: u(9999), sec: u(0), hor: u(new THREE.Color()), zen: u(new THREE.Color()), sunC: u(new THREE.Color()), sunD: u(new THREE.Vector3(0, 1, 0)), haze: u(1 / 3300), sky: u(new THREE.Color(1, 1, 1)), lamp: u(new THREE.Color(1, .62, .33)), lampK: u(1), snow: u(0), green: u(new THREE.Color(.3, .4, .15)), night: u(0), wind: u(1), flash: u(0) };
export const NOISE = `float h1(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return vn(p)*.5+vn(p*2.1+7.)*.27+vn(p*4.3+3.)*.15+vn(p*9.1)*.08;}`;
export const HAZE = `uniform vec3 hor,zen,sunC,sunD;uniform float haze;vec3 hazeC(vec3 v){float s=max(dot(v,sunD),0.);return hor*(1.-.12*max(v.y,0.))+sunC*(pow(s,6.)*.05+pow(s,60.)*.09);}
vec3 hazeMix(vec3 c,vec3 w){vec3 d=w-cameraPosition;float l=length(d);return mix(c,hazeC(d/l),1.-exp(-l*haze*exp(-max(w.y+20.,0.)*.004)));}`;
const DEC = `vec3 decL(vec2 e){float s=max(e.x,0.);s=s*s*s;float t=pow(max(e.y,0.),2.2);return vec3(s,.4*t/(1.02-t),0.);}`;
// materiale di tutto cio' che e' costruito: albedo per tipo, luce del cielo e delle lanterne precalcolate, sole in tempo reale
export function buildMat(T, lm) {
  const m = new THREE.MeshStandardMaterial({ roughness: .9, metalness: 0, shadowSide: THREE.DoubleSide }), A = !!lm; if (A) m.defines = { ...m.defines, LMAP: 1 };
  m.customProgramCacheKey = () => 'b' + A; m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uCut: G.cut, uSec: G.sec, hor: G.hor, zen: G.zen, sunC: G.sunC, sunD: G.sunD, haze: G.haze, uSky: G.sky, uLamp: G.lamp, uLK: G.lampK, uSnow: G.snow, uGreen: G.green, uT: G.time, uFl: G.flash, lmT: u(lm || null), wood: u(T.wood), woodN: u(T.wood_n), stone: u(T.stone), stoneN: u(T.stone_n), earth: u(T.earth), earthN: u(T.earth_n), fus: u(T.fusuma) });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec2 lk;attribute float mt;attribute float ti;varying vec3 vW,vNW;varying vec2 vU,vL;varying float vM,vT;`).replace('#include <project_vertex>', `#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;vNW=mat3(modelMatrix)*objectNormal;vU=uv;vL=lk;vM=mt;vT=ti*3.;`).replace('#include <uv_pars_vertex>', '#include <uv_pars_vertex>\n');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vW,vNW;varying vec2 vU,vL;varying float vM,vT;uniform float uCut,uSec,uLK,uSnow,uT,uFl;uniform vec3 uSky,uLamp,uGreen;uniform sampler2D lmT,wood,woodN,stone,stoneN,earth,earthN,fus;${HAZE}${NOISE}${DEC}
vec3 gE,gEm;float gR,gM;vec3 gN;
vec3 pert(vec3 N,vec2 q,vec2 n){vec3 a=dFdx(vW),b=dFdy(vW);vec2 c=dFdx(q),d=dFdy(q);float k=c.x*d.y-d.x*c.y;vec3 Tt=(a*d.y-b*c.y)*sign(k),B=(b*c.x-a*d.x)*sign(k);float l=max(max(dot(Tt,Tt),dot(B,B)),1e-12);l=inversesqrt(l);return normalize(N+Tt*l*n.x+B*l*n.y);}`)
      .replace('#include <color_fragment>', `
if(vW.z>uCut)discard;
int m=int(vM+.5);vec3 N=normalize(vNW)*(gl_FrontFacing?1.:-1.);vec2 q=vU;float dist=length(vW-cameraPosition);vec3 c=vec3(.5);gR=.92;gM=0.;gEm=vec3(0.);vec2 nn=vec2(0.);vec2 nq=q;
vec3 L=decL(${A ? 'texture2D(lmT,vL).rg' : 'vL'});
float nf=1./(1.+dist*.05);
if(m==0){c=vec3(.84,.83,.80);float a=fb(vW.xz*.8+vW.y*.6),b=vn(vec2((abs(N.x)>.5?vW.z:vW.x)*1.7,vW.y*.22));c*=.93+.08*a;c*=1.-.13*smoothstep(.5,.95,b)*step(abs(N.y),.6);nn=(vec2(vn(q*9.),vn(q*9.+5.))-.5)*.10*nf;}
else if(m==1||m==2){vec2 w=q*vec2(.5,1.9);float tn=1.;if(m==2){float bw=.27,r=floor(q.y/bw);float o=h1(vec2(r,2.))*4.;float k=floor((q.x+o)/3.9);tn=.80+.34*h1(vec2(r,k));w=vec2(q.x*.5+h1(vec2(r,k))*7.,q.y*1.9);float fy=abs(fract(q.y/bw)-.5)*2.;float fx=abs(fract((q.x+o)/3.9)-.5)*2.;float aw=fwidth(q.y)/bw*2.;float g=max(smoothstep(.965-aw,.985,fy),smoothstep(.997,.999,fx));tn*=1.-.62*g/(1.+aw*6.);gR=.40;}
vec3 t=texture2D(wood,w).rgb;c=t*t*1.6*mix(vec3(.385,.275,.185),vec3(.44,.32,.22),float(m==2))*tn*vT;nn=(texture2D(woodN,w).xy*2.-1.)*.55*nf;nq=w;if(m==1)gR=.74;}
else if(m==3){vec2 w=q/6.2;vec3 t=texture2D(stone,w).rgb;float b=fb(q*.05+3.);c=t*vec3(.72,.70,.66)*(.80+.45*b)*min(vT,1.35);c=mix(c,c*vec3(.78,.86,.66),smoothstep(.55,.8,fb(q*.13+9.))*.6);nn=(texture2D(stoneN,w).xy*2.-1.)*1.15;nq=w;}
else if(m==4||m==18){float d=fract(q.y/.31),aw=fwidth(q.y)/.31;float lit=step(.9,vT)*step(vT,1.4),pan=step(.6,vT)*step(vT,.9);c=vec3(.235,.245,.262)*vT*(.86+.28*h1(floor(vec2(q.x*2.4,q.y/.31))));float mo=mix(smoothstep(.74,.82,d)*(1.-smoothstep(.95,1.,d)),.20,clamp(aw*1.2,0.,1.));c=mix(c,vec3(.70,.70,.69),mo*.62*lit+pan*.10);c*=1.-.25*(1.-clamp(aw*2.,0.,1.))*smoothstep(.93,1.,d);if(m==18)lit=0.;c*=.9+.2*fb(vW.xz*.6);gR=.55;if(m==18){float f=fract(q.x/.34)-.5;float k=clamp(fwidth(q.x)/.34*1.6,0.,1.);nn=vec2(mix(-f*2.6*step(abs(f),.30),0.,k),0.);c*=mix(.55+.45*smoothstep(.30,.36,abs(abs(f)-.40)+.27),.82,k);}}
else if(m==5){float l=1./(1.+dist*.5);c=vec3(.56,.53,.31)*vT;float s=sin(q.y*2.*PI/.0125+.0)*.5+.5;c*=1.-.22*l*s;c*=.88+.2*vn(q*vec2(1.2,34.));gR=.66;}
else if(m==6){vec2 p=vU/100.;float a=smoothstep(.022,.012,abs(fract(p.x*3.)-.5)*.0+min(fract(p.x*3.),1.-fract(p.x*3.))),b=smoothstep(.016,.008,min(fract(p.y*6.),1.-fract(p.y*6.)));float k=max(a,b);c=mix(vec3(.86,.83,.75),vec3(.13,.08,.05),k);gEm=c*(1.-k*.9)*(uSky*L.x*.5+uLamp*uLK*L.y*.45)+vec3(1.,.72,.42)*uFl*.0;}
else if(m==7){vec2 p=vU/100.;float k=mod(floor(dot(vW.xz,vec2(1.))/.95),4.);c=texture2D(fus,vec2((k+p.x)*.25,p.y)).rgb;c=c*c*1.05+c*.08;gR=.42;gM=.35*smoothstep(.45,.75,c.r);}
else if(m==8){c=vec3(.045,.045,.05)*vT;gR=.45;gM=.5;}
else if(m==9){vec2 w=vW.xz/4.3;vec3 t=texture2D(earth,w).rgb*.62+texture2D(earth,w*.17+.3).rgb*.38;c=t*t*vec3(1.42,1.30,1.10);float g=smoothstep(.40,.62,fb(vW.xz*.045)+.22*(vn(vW.xz*.6)-.5)+smoothstep(-26.5,-28.,vW.y)*.10+step(.5,1.-N.y+.5)*0.);g*=step(1.,L.x+.75);g=max(g,smoothstep(.93,.80,N.y));c=mix(c,uGreen*(.55+.9*vn(vW.xz*2.3)*fb(vW.xz*.3)),g*smoothstep(.25,.5,L.x));nn=(texture2D(earthN,w).xy*2.-1.)*.5*nf;nq=w;}
else if(m==10){c=vec3(.75,.62,.42);gEm=vec3(1.,.55,.20)*(1.6*uLK+.02)*(.75+.5*smoothstep(.0,.3,vn(vW.xz*3.+vW.y)))+uSky*L.x*.3;}
else if(m==11){c=vec3(.50,.40,.24)*vT*(.7+.5*vn(q*vec2(60.,60.)));}
else if(m==12){float lit=step(.6,vT);c=mix(vec3(.24,.25,.265)*vT,vec3(.70,.70,.69)*min(vT,1.05),lit);float d=fract(q.x/.33);c*=mix(1.,.62+.38*smoothstep(.05,.12,d),lit*(1.-clamp(fwidth(q.x)*4.,0.,1.)));gR=.6;}
else if(m==14){float f=abs(fract(q.x/.44)-.5)*2.,k=clamp(fwidth(q.x)/.44*1.5,0.,1.);c=vec3(.80,.79,.76)*mix(.56+.44*smoothstep(.34,.48,f),.80,k);}
else if(m==16||m==17){c=m==16?vec3(.95,.66,.26):vec3(.72,.54,.26);c*=vT;gR=.32;gM=.85;}
else if(m==19){c=vec3(.40,.095,.065)*(.86+.24*fb(q*2.));nn=(vec2(vn(q*14.),vn(q*14.+5.))-.5)*.12*nf;}
else if(m==20){c=vec3(.075,.125,.30)*(.86+.24*fb(q*2.));nn=(vec2(vn(q*14.),vn(q*14.+5.))-.5)*.12*nf;}
else if(m==21){c=vec3(.60,.47,.285)*vT*(.86+.20*fb(q*1.6));nn=(vec2(vn(q*14.),vn(q*14.+5.))-.5)*.14*nf;}
if(uSnow>.01&&m!=10){float k=smoothstep(.45,.80,N.y+.25*(fb(vW.xz*.9)-.5))*smoothstep(.42,.72,L.x)*uSnow;c=mix(c,vec3(.86,.89,.94),k);gR=mix(gR,.8,k);nn*=1.-k;}
if(!gl_FrontFacing){c=vec3(.085,.06,.042);L*=vec3(.10,.5,0.);nn*=0.;}gN=pert(N,nq,nn);gE=uSky*L.x+uLamp*uLK*L.y;if(uSec>.5)gE=gE*mix(1.,4.2,smoothstep(.42,.08,L.x))+vec3(.030,.027,.024)*smoothstep(.30,.05,L.x);diffuseColor.rgb=c;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gR;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gM;')
      .replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(gN,0.)).xyz);')
      .replace('#include <lights_fragment_maps>', `
irradiance=PI*gE*(1.+.35*dot(gN-N,vec3(0.,1.,0.)));if(gM>.2)irradiance*=1.+2.2*gM;
// riflesso morbido del pavimento lucidato
{vec3 V=normalize(cameraPosition-vW);float fr=pow(1.-max(dot(gN,V),0.),4.);if(gR<.5&&gM<.2)totalEmissiveRadiance+=gE*fr*.55;}
`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gEm;')
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>
if(!gl_FrontFacing&&uSec>.5)gl_FragColor=vec4(.055,.060,.075,1.);else gl_FragColor.rgb=hazeMix(gl_FragColor.rgb,vW);`);
  };
  return m;
}
export function depthMat() { const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); d.onBeforeCompile = s => { s.uniforms.uCut = G.cut; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vQ;').replace('#include <project_vertex>', '#include <project_vertex>\nvQ=(modelMatrix*vec4(transformed,1.)).z;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vQ;uniform float uCut;').replace('void main() {', 'void main() {\nif(vQ>uCut)discard;'); }; return d; }
// vegetazione: carte con alfa, tinta per stagione
export function leafMat(map) {
  const m = new THREE.MeshLambertMaterial({ map, alphaTest: .42, side: THREE.DoubleSide, vertexColors: true }); m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uCut: G.cut, hor: G.hor, zen: G.zen, sunC: G.sunC, sunD: G.sunD, haze: G.haze, uSky: G.sky, uT: G.time, uW: G.wind, uSnow: G.snow });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;varying float vY;uniform float uT,uW;').replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\nvec3 wo=instanceMatrix[3].xyz;float sw=smoothstep(1.5,7.,position.y);transformed.x+=sw*uW*(.06*sin(uT*1.3+wo.x+position.y)+.03*sin(uT*3.1+position.x*3.+wo.z));transformed.z+=sw*uW*.05*sin(uT*1.1+wo.z+position.x);\n#endif').replace('#include <project_vertex>', '#include <project_vertex>\nvec4 wq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;\n#endif\nvW=(modelMatrix*wq).xyz;vY=normal.y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;varying float vY;uniform float uCut,uSnow;uniform vec3 uSky;${HAZE}`).replace('#include <color_fragment>', 'if(vW.z>uCut)discard;\n#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.89,.94),uSnow*smoothstep(.1,.7,vY)*.8);')
      .replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;').replace('#include <lights_fragment_maps>', 'irradiance=PI*uSky*(.52+.30*vY);').replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb=hazeMix(gl_FragColor.rgb,vW);');
  }; return m;
}
export function plainMat(o = {}) { // colori per vertice/istanza con luce del cielo e foschia
  const m = new THREE.MeshLambertMaterial({ vertexColors: !!o.vc, color: o.color ?? 0xffffff, side: o.side ?? THREE.FrontSide }); m.customProgramCacheKey = () => 'p' + !!o.vc + !!o.tile; m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uCut: G.cut, hor: G.hor, zen: G.zen, sunC: G.sunC, sunD: G.sunD, haze: G.haze, uSky: G.sky, uSnow: G.snow }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW,vNW;').replace('#include <project_vertex>', '#include <project_vertex>\nvec4 wq=vec4(transformed,1.);vec3 nq=objectNormal;\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;nq=mat3(instanceMatrix)*nq;\n#endif\nvW=(modelMatrix*wq).xyz;vNW=normalize(nq);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW,vNW;uniform float uCut,uSnow;uniform vec3 uSky;${HAZE}`).replace('#include <color_fragment>', 'if(vW.z>uCut)discard;\n#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.89,.94),uSnow*smoothstep(.35,.8,vNW.y));').replace('#include <lights_fragment_maps>', 'irradiance=PI*uSky*(.62+.30*vNW.y);').replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb=hazeMix(gl_FragColor.rgb,vW);');
  }; return m;
}
// taglio del terreno: un piano verticale riempito di terra sotto la quota del suolo, meno i vuoti
export function capMat(tex, sec, voids) {
  const M = 10, a = Array.from({ length: M }, (_, i) => new THREE.Vector4()), b = Array.from({ length: M }, () => new THREE.Vector2(9e3, -9e3)); voids.forEach((v, i) => { a[i].set(v[0], v[2], v[3], v[5]); b[i].set(v[1], v[4]); });   // x0,z0,x1,z1 | y0,y1
  let hT = null; if (sec) { hT = new THREE.DataTexture(new Float32Array(sec.h), sec.nx, sec.nz, THREE.RedFormat, THREE.FloatType); hT.needsUpdate = true; hT.minFilter = hT.magFilter = THREE.NearestFilter; }
  return new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uCut: G.cut, st: u(tex), hT: u(hT), box: u(sec ? new THREE.Vector4(sec.x0, sec.z0, sec.dx, sec.nx) : new THREE.Vector4()), nz: u(sec ? sec.nz : 0), va: u(a), vb: u(b), uSky: G.sky }, vertexShader: 'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}', fragmentShader: `varying vec3 w;uniform float uCut,nz;uniform vec4 box;uniform sampler2D st,hT;uniform vec4 va[${M}];uniform vec2 vb[${M}];uniform vec3 uSky;${NOISE}
float hs(float i,float j){return texture2D(hT,(vec2(clamp(i,0.,box.w-1.),j)+.5)/vec2(box.w,nz)).r;}
void main(){float H=0.;${sec ? 'float i=(w.x-box.x)/box.z,j=clamp(floor((uCut-box.y)/box.z+.5),0.,nz-1.);float k=floor(i),f=i-k;float a=hs(k,j),b=hs(k+1.,j);H=abs(a-b)>4.?(f<.5?a:b):mix(a,b,f);' : ''}
if(w.y>H)discard;for(int q=0;q<${M};q++){if(w.x>va[q].x&&w.x<va[q].z&&uCut>va[q].y&&uCut<va[q].w&&w.y>vb[q].x&&w.y<vb[q].y){if(va[q].z-va[q].x>30.){gl_FragColor=vec4(.012,.012,.016,1.);return;}discard;}}
float d=H-w.y;vec3 r=texture2D(st,w.xy/7.).rgb;float e=smoothstep(1.4,.9,d);vec3 c=vec3(.16,.125,.095)*(.65+.6*fb(w.xy*.35))+.05*r;c=mix(c,c*1.35,smoothstep(.45,.8,vn(w.xy*1.9))*.5);c*=.55+.45*exp(-d*.05);c=mix(c,vec3(.22,.18,.13),e*.5);gl_FragColor=vec4(c*(.35+.65*clamp(uSky,0.,1.)),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
}
