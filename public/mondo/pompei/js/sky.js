import * as THREE from '/esploratori-lib/three/three.module.min.js';
import { G, NOISE } from './mat.js';
export const SK = { act: { value: 0 }, H: { value: 0 }, umb: { value: 0 }, ves: { value: new THREE.Vector2(-5144, -7884) }, flash: { value: 0 }, white: G.white, base: { value: 1100 } };
// Cielo, colonna eruttiva e nube a ombrello. La colonna sta a 9,4 km: altezze in km reali.
export function makeSky() {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: { ...SK, hor: G.hor, zen: G.zen, sunC: G.sunC, sunD: G.sunD, night: G.night, dark: G.dark, fogC: G.fogC, uT: G.time, pdc: G.pdc },
    vertexShader: 'varying vec3 v;void main(){v=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader: `varying vec3 v;uniform vec3 hor,zen,sunC,sunD,fogC;uniform float night,dark,uT,act,H,umb,flash,white,pdc,base;uniform vec2 ves;${NOISE}
float f5(vec2 p){float a=0.,w=.5;for(int i=0;i<6;i++){a+=w*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;w*=.52;}return a;}
float bil(vec2 p){float a=0.,w=.55;for(int i=0;i<5;i++){a+=w*(1.-abs(vn(p)*2.-1.));p=mat2(1.55,1.15,-1.15,1.55)*p+5.3;w*=.5;}return a;}
void main(){vec3 d=normalize(v);float y=max(d.y,0.);vec3 c=mix(hor,zen,pow(clamp(y*1.7+.02,0.,1.),.55));float s=max(dot(d,sunD),0.);c+=sunC*(pow(s,8.)*.06+pow(s,90.)*.22)*(1.-dark);c+=sunC*smoothstep(.99985,.99995,s)*6.*(1.-dark);
if(night>.02&&d.y>0.){vec2 q=floor(vec2(atan(d.z,d.x)*210.,d.y*260.));float st=step(.9965,h1(q));c+=night*st*vec3(.8,.88,1.)*h1(q+3.)*(1.-dark);}
// cirri leggeri
if(act<.02&&d.y>.02){vec2 q=d.xz/(d.y+.12);float k=smoothstep(.52,.85,f5(q*vec2(.8,1.7)+uT*.002))*smoothstep(.02,.25,d.y);c=mix(c,hor*1.15+sunC*.05,k*.5*(1.-night*.8));}
if(act>.001){vec3 cam=cameraPosition;vec2 to=ves-cam.xz;float L=length(to)*.001;vec2 a=normalize(to);float fw=dot(d.xz,a),sd=dot(d.xz,vec2(-a.y,a.x));float al=0.;vec3 cc=vec3(0.);vec3 lit=(sunC*.36+zen*.7+hor*.35)*mix(1.,.42,dark);vec3 lo=mix(vec3(.50,.475,.45),vec3(.31,.295,.285),white);
 // ombrello: piano alla quota della nube, allungato dal vento verso sud-est
 if(d.y>.03){float h=H*.60;vec2 P=(d.xz/d.y)*h;vec2 q=P+(cam.xz-ves)*.001;float al2=dot(q,normalize(vec2(.60,.80))),ac=dot(q,normalize(vec2(-.80,.60)));float R=umb;float e=length(vec2(al2>0.?al2*.5:al2*.92,ac));vec2 n=q*.16+vec2(-uT*.004,uT*.003);float b=bil(n),b2=bil(n+normalize(sunD.xz+.001)*.07);float k=smoothstep(R*1.02,R*.62,e+(b-.5)*R*.55);k*=smoothstep(.03,.12,d.y);vec3 u=lo*lit*(.42+.75*b)*(1.+1.2*(b-b2));u*=mix(1.,.5,smoothstep(0.,R*.7,R-e));cc=mix(cc,u,k);al=max(al,k*.985);}
 if(fw>0.){float X=sd/fw*L,Y=d.y/fw*L-(base-cam.y)*.001;float t=uT*.05;float w=.62+Y*.17+smoothstep(H*.42,H*.72,Y)*H*.34;float sc=1./(.75+Y*.10);vec2 n=vec2(X*sc,Y*.62*sc-t*1.2);float b=bil(n);float ed=(b-.52)*(.75+Y*.24);float k=smoothstep(w*1.04,w*.80,abs(X+sin(Y*.5+t)*.06*Y)+ed)*smoothstep(-.12,.0,Y)*smoothstep(H,H*.86,Y+(b-.5)*3.);
  float b2=bil(n+vec2(.13*sign(dot(sunD.xz,vec2(-a.y,a.x))+.01),.05)+vec2(0.,b_()));vec3 u=lo*lit*(.16+1.25*b*b)*(1.+2.6*(b-b2));u*=1.-.45*smoothstep(.2,1.,abs(X)/w)*step(0.,-X*sign(dot(sunD.xz,vec2(-a.y,a.x))));u=mix(u,u*vec3(1.5,.75,.45)+vec3(.55,.13,.03)*b*b,smoothstep(3.2,.0,Y)*(.10+.85*max(night,dark)));u+=vec3(.55,.62,1.)*flash*pow(b,5.)*5.*smoothstep(1.5,.0,abs(X-.2));cc=mix(cc,u,k*(1.-al*.55));al=max(al,k);}
 c=mix(c,cc,al*act);}
 c+=vec3(.5,.55,.8)*flash*.05*act;
 vec2 vv=normalize(ves-cameraPosition.xz);float tow=max(dot(normalize(d.xz+1e-4),vv),0.);float kd=dark*dark*(.90-.62*pow(tow,7.)*smoothstep(1.05,.05,d.y));c=mix(c,fogC*(1.+flash*.8),clamp(kd+pdc,0.,1.));if(d.y<0.)c=mix(c,mix(hor,fogC,clamp(kd+pdc,0.,1.)),smoothstep(0.,-.02,d.y));
 gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`.replaceAll('b_()', '0.') });
  const s = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), m); s.frustumCulled = false; s.renderOrder = -10; return s;
}
// mare
export function makeSea() { const m = new THREE.ShaderMaterial({ uniforms: { hor: G.hor, zen: G.zen, sunC: G.sunC, sunD: G.sunD, dark: G.dark, fogC: G.fogC, haze: G.haze, uT: G.time }, vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: `varying vec3 w;uniform vec3 hor,zen,sunC,sunD,fogC;uniform float dark,haze,uT;${NOISE}void main(){vec3 v=w-cameraPosition;float d=length(v);v/=d;vec2 p=w.xz*.02;float e=1./(1.+d*.0006);vec3 n=normalize(vec3((vn(p*3.+uT*.3)-.5)*.35*e,1.,(vn(p*3.3-uT*.25+9.)-.5)*.35*e));vec3 r=reflect(v,n);float f=.03+.97*pow(1.-max(dot(-v,n),0.),5.);vec3 c=mix(vec3(.02,.075,.10)*(.3+length(zen)),mix(hor,zen,clamp(r.y*1.6,0.,1.)),f);c+=sunC*pow(max(dot(r,sunD),0.),90.)*.9*(1.-dark);c=mix(c,hor,1.-exp(-d*haze*.8));c=mix(c,fogC,1.-exp(-d*dark*dark*.0019));gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }); const g = new THREE.PlaneGeometry(56000, 56000); g.rotateX(-Math.PI / 2); const s = new THREE.Mesh(g, m); s.position.y = 0; s.frustumCulled = false; return s; }
// pomici che cadono attorno alla camera
export function makeRain(n) { const p = new Float32Array(n * 3), r = new Float32Array(n); for (let i = 0; i < n; i++) { p[i * 3] = Math.random(); p[i * 3 + 1] = Math.random(); p[i * 3 + 2] = Math.random(); r[i] = Math.random(); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('r', new THREE.BufferAttribute(r, 1)); const U = { uT: G.time, k: { value: 0 }, box: { value: 32 }, white: G.white, px: { value: 1 }, amb: { value: .5 } }; const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U, vertexShader: `attribute float r;varying float vr,vd;uniform float uT,box,px,k;void main(){vec3 p=position;p.y=fract(p.y-uT*(.20+.16*r));p.x=fract(p.x+uT*.02);vec3 c=cameraPosition/box;p=(fract(p-c)-.5)*box+cameraPosition;vec4 q=viewMatrix*vec4(p,1.);vr=r;vd=-q.z;gl_Position=projectionMatrix*q;gl_PointSize=r<k?min(26.,px*(.030+.055*r*r)/max(vd,.4)):0.;}`, fragmentShader: `varying float vr,vd;uniform float white,amb;void main(){vec2 q=gl_PointCoord-.5;float d=length(q*vec2(1.5+vr,.85));if(d>.45)discard;vec3 c=mix(vec3(.80,.78,.74),vec3(.40,.39,.38),white)*(.65+.6*(.5-q.y))*amb;gl_FragColor=vec4(c,smoothstep(16.,10.,vd)*.95);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }); const o = new THREE.Points(g, m); o.frustumCulled = false; o.U = U; return o; }
// fronte della corrente piroclastica: sbuffi che avanzano radenti da nord-ovest
export function makeFront(terr) { const n = 420, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const a = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const q = i / n; a[i * 4] = -(q ** 1.4) * 760; a[i * 4 + 1] = (Math.random() - .5) * 1900; a[i * 4 + 2] = Math.random(); a[i * 4 + 3] = Math.random(); } g.setAttribute('a', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n; const U = { s: { value: -2000 }, uT: G.time, hor: G.hor, sunC: G.sunC, k: { value: 1 }, dark: G.dark }; const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U, vertexShader: `attribute vec4 a;uniform float s,uT;varying vec2 q;varying vec4 va;varying float vy;void main(){float back=-a.x;float sz=38.+back*.20+60.*a.z;vec2 dir=normalize(vec2(.55,.835));vec2 p=dir*(s+a.x+26.*sin(a.y*.012+a.w*6.))+vec2(-dir.y,dir.x)*a.y;float y=24.+back*.24*a.w+sz*.28+6.*sin(uT*1.3+a.w*20.);vec4 c=viewMatrix*vec4(p.x,y+8.,p.y,1.);c.xy+=position.xy*sz;vy=y+8.+position.y*sz;q=position.xy;va=a;gl_Position=projectionMatrix*c;}`, fragmentShader: `varying vec2 q;varying vec4 va;varying float vy;uniform float uT,k,dark;uniform vec3 hor,sunC;${NOISE}void main(){float r=length(q);vec2 p=q*1.7+va.zw*31.;float n=0.,w=.55;for(int i=0;i<4;i++){n+=w*(1.-abs(vn(p+vec2(0.,-uT*.5))*2.-1.));p=p*2.1+4.;w*=.5;}float a=smoothstep(1.,.35,r+(.55-n)*.75);a*=smoothstep(12.,46.,vy+n*14.);if(a<.01)discard;vec3 c=mix(vec3(.05,.043,.038),vec3(.40,.35,.30),clamp(n*1.5-.52+q.y*.42,0.,1.))*(hor*.42+sunC*.10+.14);gl_FragColor=vec4(c,a*.9*k);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }); const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 6; o.U = U; return o; }
