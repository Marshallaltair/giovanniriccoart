import * as THREE from '/esploratori-lib/three/three.module.min.js';
// Uniform condivise e materiali. Tutto e' in metri: x = est, y = alto, z = sud.
const u = v => ({ value: v });
export const G = {
  time: u(0), cut: u(9999), epoch: u(0), top: u(999), hor: u(new THREE.Color()), zen: u(new THREE.Color()), sunC: u(new THREE.Color()), sunD: u(new THREE.Vector3(0, 1, 0)), haze: u(1 / 8200),
  lampK: u(1), torch: u(0), torchP: u(new THREE.Vector3()), torchD: u(new THREE.Vector3(0, 0, -1)), gain: u(1), far: u(0),
  L: u(Array.from({ length: 8 }, () => new THREE.Vector4())), lc: u(Array.from({ length: 8 }, () => new THREE.Vector3())), night: u(0)
};
const NOISE = `float h1(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return vn(p)*.5+vn(p*2.1+7.)*.27+vn(p*4.3+3.)*.15+vn(p*9.1)*.08;}`;
// giunti fra i conci: ritorna (tono, buio del giunto, bordo)
const BLOCKS = `vec3 blk(vec2 p,float h,float l,float w){float r=floor(p.y/h);float fy=p.y-r*h;float o=h1(vec2(r,3.7))*l;float c=floor((p.x+o)/l);float j0=(h1(vec2(c,r))-.5)*.45*l,j1=(h1(vec2(c+1.,r))-.5)*.45*l;float x=p.x+o-c*l;if(x<j0){c-=1.;j1=j0;x+=l;j0=(h1(vec2(c,r))-.5)*.45*l;j1+=l;}else if(x>l+j1){c+=1.;x-=l;j0=j1;j1=(h1(vec2(c+1.,r))-.5)*.45*l;}
float dx=min(x-j0,l+j1-x),dy=min(fy,h-fy);vec2 fw=fwidth(p)+1e-5;float a=max(fw.x,fw.y);float ww=w*(.6+.9*vn(p*2.3));float k=1.-smoothstep(ww,ww+a*1.2,min(dx,dy));k*=min(1.,ww*2.6/(ww+a));return vec3(h1(vec2(c*1.7+.3,r*2.3)),k,min(dx,dy));}`;
export const HAZE = `uniform vec3 hor,zen,sunC,sunD;uniform float haze;vec3 hazeC(vec3 v){float s=max(dot(v,sunD),0.);return hor*(1.+.05*v.y)+sunC*(pow(s,6.)*.055+pow(s,60.)*.10);}`;

export function ext({ map, nor, scale = .5, bump = 1, color = 0xffffff, vc = false, clipTop = 0, side = THREE.FrontSide, std = 0, alb = '', extra = '', flat = false, night = '' }) {
  const m = std ? new THREE.MeshStandardMaterial({ color, vertexColors: vc, side, roughness: std, metalness: 0 }) : new THREE.MeshLambertMaterial({ color, vertexColors: vc, side, flatShading: flat });
  const key = [!!map, !!nor, scale, bump, clipTop, std, alb, extra, night].join('|'); m.customProgramCacheKey = () => key;   // senza questa chiave three.js riusa lo shader di un altro materiale
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uCut: G.cut, uE: G.epoch, uTop: G.top, hor: G.hor, zen: G.zen, sunC: G.sunC, sunD: G.sunD, haze: G.haze, uT: G.time, uNight: G.night, tM: { value: map }, tN: { value: nor } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;varying vec3 vNW;').replace('#include <project_vertex>', `#include <project_vertex>\nvec4 wq=vec4(transformed,1.);vec3 nq=objectNormal;\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;nq=mat3(instanceMatrix)*nq;\n#endif\nvW=(modelMatrix*wq).xyz;vNW=mat3(modelMatrix)*nq;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;varying vec3 vNW;uniform float uCut,uE,uTop,uT,uNight;uniform sampler2D tM,tN;${HAZE}${NOISE}${BLOCKS}\nvec3 bN;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
if(vW.x>uCut)discard;${clipTop == 1 ? 'if(vW.y>uTop)discard;' : clipTop == 2 ? 'if(vW.y>uE*147.||uTop<900.)discard;' : clipTop == 3 ? 'if(vW.y>mix(150.,-45.,uE))discard;' : ''}
vec3 nw=normalize(vNW);vec3 an=abs(nw);vec2 q=an.y>.62?vW.xz:an.x>an.z?vW.zy:vW.xy;vec2 st=q*${scale.toFixed(3)};bN=vec3(0.);
${map ? `vec3 tc=texture2D(tM,st).rgb;float dl=length(vW-cameraPosition);vec3 tf=texture2D(tM,st*.093+.3).rgb;tc=mix(tc,tc*tf*1.35,.45);tc=mix(vec3(dot(tc,vec3(.33,.5,.17)))*vec3(1.05,.99,.88),tc,.55);diffuseColor.rgb*=tc;` : ''}
${nor ? `vec3 tn=texture2D(tN,st).xyz*2.-1.;tn.xy*=${bump.toFixed(2)};bN=an.y>.62?vec3(tn.x,0.,-tn.y):an.x>an.z?vec3(0.,tn.y,tn.x):vec3(tn.x,tn.y,0.);` : ''}
${alb}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${nor ? 'normal=normalize(normal+(viewMatrix*vec4(bN,0.)).xyz);' : ''}`)
      .replace('#include <opaque_fragment>', `${extra}\n#include <opaque_fragment>\n{vec3 vd=vW-cameraPosition;float d=length(vd);vd/=d;float k=1.-exp(-d*haze*exp(-max(vW.y,0.)*.0035));gl_FragColor.rgb=mix(gl_FragColor.rgb,hazeC(vd),k);${night}}`);
  };
  return m;
}
export const blkGL = BLOCKS, noiseGL = NOISE;

// ---- interni: luce calcolata + torcia + rilievo dei conci
export function insideMat(T, lm, cart) {
  return new THREE.ShaderMaterial({
    uniforms: { uCut: G.cut, lm: u(lm), lime: u(T.lime), gran: u(T.gran), rock: u(T.rock), wood: u(T.wood), nl: u(T.lime_n), ng: u(T.gran_n), nr: u(T.rock_n), cart: u(cart), lampK: G.lampK, torch: G.torch, tP: G.torchP, tD: G.torchD, gain: G.gain, far: G.far, L: G.L, lc: G.lc, sunC: G.sunC, uT: G.time },
    vertexShader: `attribute vec2 lmuv;attribute vec2 bk;attribute float mt;varying vec3 vP,vN;varying vec2 vU,vL,vB;varying float vM;void main(){vP=position;vN=normal;vU=uv;vL=lmuv;vB=bk;vM=mt;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 vP,vN;varying vec2 vU,vL,vB;varying float vM;uniform sampler2D lm,lime,gran,rock,wood,nl,ng,nr,cart;uniform float uCut,lampK,torch,gain,far,uT;uniform vec3 tP,tD,sunC;uniform vec4 L[8];uniform vec3 lc[8];${NOISE}${BLOCKS}
void main(){if(vP.x>uCut)discard;vec3 N=normalize(vN),V=cameraPosition-vP;float dist=length(V);V/=dist;int m=int(vM+.5);
if(m==4){vec3 c=vec3(1.,.80,.52)*(.25+2.6*lampK);gl_FragColor=vec4(c*mix(1.,.5,far),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
return;}
if(m==6){if(far>.5)discard;float s=clamp(length(sunC)*.4,0.,1.);gl_FragColor=vec4(vec3(1.,.95,.86)*(.05+2.4*s),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
return;}
vec2 U=vU;if(m==2||m==5||m==1&&vB.x<=0.){vec3 an=abs(N);U=an.y>.6?vP.xz:an.x>an.z?vP.zy:vP.xy;}vec2 st=U*.55+float(m)*.37;vec3 a,n;float gloss=0.,j=0.,tone=.5,rim=9.;float sc=1.;
if(vB.x>0.){vec3 b=blk(vU,vB.x,vB.y,m==1?.0022:.0045);tone=b.x;j=b.y;rim=b.z;st+=vec2(b.x*7.3,b.x*3.1);}
if(m==1){a=texture2D(gran,st*.9).rgb;vec3 w=texture2D(gran,st*.13+.2).rgb;a=mix(a,a*(.55+w*1.3),.5);a=mix(vec3(dot(a,vec3(.35,.5,.15)))*vec3(1.03,1.,.95),a,.50);a*=.86+.34*tone;n=texture2D(ng,st*.9).xyz*2.-1.;n.xy*=.45;gloss=.35;}
else if(m==2||m==5){a=texture2D(rock,st*.62).rgb;a*=.62+.8*fb(vP.zy*.7+vP.x*.6);a=mix(a,a*vec3(1.05,.97,.86),.6);n=texture2D(nr,st*.62).xyz*2.-1.;n.xy*=1.0;}
else if(m==3){a=texture2D(wood,vU.yx*vec2(1.,.30)).rgb;a*=1.-.75*smoothstep(.012,.0,abs(fract(vU.y/.17)-.5)*.17-.0)*.0;n=vec3(0,0,1);gloss=.08;}
else{a=texture2D(lime,st*.62).rgb;vec3 w=texture2D(lime,st*.11+tone).rgb;a*=.55+w*.55;a*=mix(vec3(.80,.78,.74),vec3(1.08,1.04,1.),tone);a*=vec3(1.02,.95,.84);n=texture2D(nl,st*.62).xyz*2.-1.;n.xy*=.42;}
float e=exp(-rim*rim*900.);a*=1.-j*.72;a*=1.-.16*e*step(.001,vB.x);
// sali e fuliggine lungo le parti basse e gli spigoli
a*=.80+.32*fb(vU*.9+vM*3.);
vec3 dp1=dFdx(vP),dp2=dFdy(vP);vec2 d1=dFdx(U),d2=dFdy(U);float dt=d1.x*d2.y-d1.y*d2.x;vec3 Tt=normalize((dp1*d2.y-dp2*d1.y)*sign(dt)+1e-7),B=normalize(cross(N,Tt));if(dot(B,(dp2*d1.x-dp1*d2.x)*sign(dt))<0.)B=-B;float nk=clamp(1.5-dist*.06,0.,1.)*(1.-far);n.xy*=nk;n.xy*=1.-j;vec3 Np=normalize(N+Tt*n.x+B*n.y);
vec3 t=pow(texture2D(lm,vL).rgb,vec3(2.2));vec3 E=t/(1.02-t);E*=vec3(.90,1.03,1.46);if(m==1)E*=vec3(.96,1.,.90);
vec3 D=vec3(0.),S=vec3(0.);vec3 Rr=reflect(-V,Np);for(int i=0;i<8;i++){vec3 l=L[i].xyz-vP;float q=dot(l,l)+.05;float f=L[i].w/q;l/=sqrt(q);D+=l*f;S+=lc[i]*f*pow(max(dot(Rr,l),0.),24.);}
float Dl=length(D)+1e-5;D/=Dl;float c0=max(dot(N,D),.0),c1=max(dot(Np,D),0.);float mod_=mix(1.,(c1+.35)/(c0+.35),.95);E*=clamp(mod_,.25,2.2);
vec3 c=a*E*lampK;c+=S*gloss*.25*lampK*min(vec3(1.),E*2.);
vec3 l=tP-vP;float r=length(l);l/=r;float cone=smoothstep(.80,.985,dot(-l,tD));float at=1./(1.+r*r*.10);vec3 tc=vec3(1.,.93,.80)*torch*at*(cone*2.3+.10);c+=a*tc*max(dot(Np,l),0.);c+=gloss*.5*tc*pow(max(dot(Rr,l),0.),18.);c+=a*vec3(.9,.95,1.)*.006*(1.-lampK);
// graffiti delle squadre: cartiglio di Cheope nella camera di Campbell
if(vP.y>62.5&&vP.y<64.3&&vP.z>11.03&&m==0){vec2 g=vec2((vP.x-4.05)/.74,(vP.y-62.62)/1.20);if(g.x>0.&&g.x<1.&&g.y>0.&&g.y<1.){vec4 k=texture2D(cart,g);c=mix(c,c*vec3(1.25,.20,.10),k.a);}}
c*=gain;gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
}
