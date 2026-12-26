import * as THREE from '/esploratori-lib/three/three.module.min.js';
// Uniform condivise e materiali. Metri: x = est, y = quota, z = sud.
const u = v => ({ value: v });
export const G = {
  time: u(0), now: u(0), dep: u(0), white: u(0), blast: u(0), wet: u(0), cert: u(0), hor: u(new THREE.Color()), zen: u(new THREE.Color()), sunC: u(new THREE.Color()), sunD: u(new THREE.Vector3(0, 1, 0)),
  haze: u(1 / 16000), night: u(0), dark: u(0), glow: u(0), left: u(1), pdc: u(-9), fogC: u(new THREE.Color(.1, .09, .085)), mask: u(null), mr: u(new THREE.Vector4()), tex: u(null), ell: u([new THREE.Vector4(), new THREE.Vector4()]), eld: u(new THREE.Vector2(1, 0))
};
export const NOISE = `float h1(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return vn(p)*.5+vn(p*2.1+7.)*.27+vn(p*4.3+3.)*.15+vn(p*9.1)*.08;}
vec2 vor(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.,id=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y);vec2 o=vec2(h1(i+g),h1(i+g+17.3))*.8+.1;float d=length(g+o-f);if(d<a){b=a;a=d;id=h1(i+g+5.1);}else if(d<b)b=d;}return vec2(b-a,id);}`;
// foschia e buio: comune a tutto cio' che sta nella scena
export const AIR = `uniform vec3 hor,zen,sunC,sunD,fogC;uniform float haze,dark,pdc,uNow;
vec3 air(vec3 c,vec3 w){vec3 v=w-cameraPosition;float d=length(v);v/=d;float s=max(dot(v,sunD),0.);vec3 h=mix(hor,zen,.16)*(1.+.05*v.y)+sunC*(pow(s,6.)*.05+pow(s,60.)*.09)*(1.-dark);
float k=1.-exp(-d*haze*exp(-max(w.y,0.)*.0016));c=mix(c,h,k);float kd=1.-exp(-d*(dark*dark*.0019+max(pdc,0.)*.075));return mix(c,fogC,kd);}`;
// deformazione condivisa fra colore e ombre: tetti che cedono, muri mozzati, stato di oggi
const DEF = `attribute vec4 aA;attribute vec4 aK;uniform float uT,uDep,uBlast,uNow;uniform sampler2D uMask;uniform vec4 uMr;
float hh(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float vv(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
vec3 defo(vec3 p){float k=aK.x,st=aK.w;if((st>.5&&st<1.5&&(uNow>.5||uBlast>.55))||(st>1.5&&uNow<.5))return vec3(0.,-9e3,0.);
if(k>1.5&&k<2.5){if(uNow>.5)return vec3(0.,-9e3,0.);float th=.42+aA.w*2.1;float f=smoothstep(th,th+.22,uDep);f=max(f,smoothstep(.0,.6,uBlast*1.4-aA.w*.5));p.y=mix(p.y,aA.x+.15+.9*hh(p.xz*3.1),f);return p;}
float v=aA.y;if(v>.01){float lim=99.;if(k<1.5||k>8.5&&k<9.5||k>10.5&&k<11.5){float r=1.5+2.9*vv(p.xz*.055+3.)+1.1*vv(p.xz*.33);if(k>8.5)r=k>10.5?99.:r+2.2;if(aK.z>.5)r=min(r,3.2);lim=uNow>.5?r:mix(99.,4.6+2.2*vv(p.xz*.09),step(.02,uBlast)*smoothstep(0.,1.,uBlast));}
else if(k>4.5&&k<5.5)lim=uNow>.5?(aA.w<.45?.7+aA.w*6.5:aA.w<.8?99.:2.6+aA.w):mix(99.,2.2+aA.w*5.,smoothstep(.2,1.,uBlast));
if(v>lim)p.y-=v-lim;}return p;}`;
const defU = () => ({ uDep: G.dep, uBlast: G.blast, uNow: G.now, uMask: G.mask, uMr: G.mr, uT: G.time });
export const CERT = [[.96, .66, .16], [.24, .52, 1], [1, .36, .20]];
export function cityMat() {
  const m = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide }); m.shadowSide = THREE.DoubleSide; m.customProgramCacheKey = () => 'city';
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, defU(), { hor: G.hor, zen: G.zen, sunC: G.sunC, sunD: G.sunD, fogC: G.fogC, haze: G.haze, dark: G.dark, pdc: G.pdc, uCert: G.cert, uWhite: G.white, uGlow: G.glow, uLeft: G.left, tD: G.tex });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${DEF}varying vec3 vW;varying vec3 vN2;varying vec4 vA,vK;varying float vH;`).replace('#include <begin_vertex>', 'vec3 transformed=defo(position);vW=transformed;vN2=normal;vA=aA;vK=aK;vH=transformed.y-aA.x;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;varying vec3 vN2;varying vec4 vA,vK;varying float vH;uniform float uDep,uBlast,uCert,uWhite,uGlow,uLeft,uT;uniform sampler2D tD;${AIR}${NOISE}
vec3 stone(vec2 p,float wa){vec2 q=vor(p*vec2(3.1,4.2));float j=smoothstep(.02,.02+.09*(1.+wa),q.x);vec3 c=mix(vec3(.42,.38,.32),mix(vec3(.56,.49,.38),vec3(.45,.36,.28),smoothstep(.5,.75,q.y))*(.82+.34*q.y),j);return c;}
vec3 bricks(vec2 p,vec2 s){float r=floor(p.y/s.y);vec2 f=vec2(fract(p.x/s.x+.5*mod(r,2.)),fract(p.y/s.y));vec2 a=fwidth(p)/s;float j=smoothstep(0.,.06+a.x,min(f.x,1.-f.x)*1.)*smoothstep(0.,.12+a.y,min(f.y,1.-f.y));return vec3(j,h1(vec2(floor(p.x/s.x+.5*mod(r,2.)),r)),0.);}
vec3 emis=vec3(0.);`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{int k=int(vK.x+.5);float r=vA.w,U=vA.z,V=vA.y;vec2 P=vec2(U,vH);vec3 n=normalize(vN2);float up=n.y;float D=length(vW-cameraPosition),far=smoothstep(60.,420.,D);vec3 c=vec3(.7);float g1=fb(vW.xz*.31+vW.y*.4),g2=vn(vW.xz*3.1+vW.yy*2.7);float now=step(.5,uNow);vec3 gt=texture2D(tD,(abs(n.y)>.6?vW.xz:abs(n.x)>abs(n.z)?vW.zy:vW.xy)*.37).rgb;float gr=mix(gt.g*1.9,1.,far*.7);
bool cap=abs(up)>.6;
if(k<=1){ // muri: 0 facciata su strada, 1 interni e divisori
 vec3 st=mix(stone(P*1.95,D*.05)*vec3(1.05,.98,.86),vec3(.47,.40,.31),smoothstep(25.,160.,D));
 if(cap){c=mix(vec3(.62,.55,.45),vec3(.47,.41,.32),now)*(.8+.4*g1);}
 else if(k==0){
  float cell=3.9,i=floor(U/cell),x=U-i*cell,q=h1(vec2(i+r*91.,r*37.)),qs=h1(vec2(i*3.1+r*51.,2.));
  vec3 lo=r<.55?vec3(.50,.10,.07):r<.72?vec3(.13,.12,.13):r<.86?vec3(.62,.42,.14):vec3(.74,.70,.62);vec3 hiC=mix(vec3(.86,.80,.69),vec3(.82,.72,.55),step(.6,fract(r*7.)));
  float zoc=1.25+.8*fract(r*13.);vec3 pl=mix(lo,hiC,smoothstep(-.02,.02,vH-zoc));pl*=.86+.26*g1;pl*=1.-.22*smoothstep(1.2,0.,vH)*g2;
  if(vH>zoc+.25&&vH<zoc+.75&&qs>.55&&V<4.){float w=step(.35,vn(vec2(U*9.+i*7.,floor(vH*4.)*5.)))*step(.2,fract(vH*4.))*step(fract(vH*4.),.85)*step(.4,x)*step(x,2.4);pl=mix(pl,vec3(.55,.10,.06),w*(1.-far)*.8);} // scritte elettorali
  float old=now*smoothstep(.25,.62,fb(vW.xz*.23+vH*.35+r*9.)+.12*vH);c=mix(pl*mix(1.,.80,now),st,old);
  bool shop=q<.52,door=q>=.52&&q<.72;float w=shop?2.7:1.25,hD=shop?2.75:2.6,x0=(cell-w)*.5;float in_=step(x0,x)*step(x,x0+w)*step(vH,hD);
  float fr=step(x0-.16,x)*step(x,x0+w+.16)*step(vH,hD+.22)*(1.-in_);if(shop||door){c=mix(c,(now>.5?vec3(.48,.42,.34):vec3(.55,.45,.33))*(.8+.4*g2),fr*.85);
   if(in_>.5){if(now>.5||(shop&&D<130.)){if(vH>.02)discard;}
    if(door){float pk=fract(x*4.);c=vec3(.20,.105,.05)*(.7+.5*gr)*(.55+.45*smoothstep(0.,.12,min(pk,1.-pk)));c*=.7+.5*step(.12,abs(x-cell*.5));}else c=vec3(.045,.035,.03);}}
  if(uGlow>.01&&qs*.5+h1(vec2(i,r*77.))*.5<.15+.62*uLeft&&(shop||door)){float fl=.85+.15*sin(uT*(6.+r*7.)+i*9.);vec2 q2=vec2(x-cell*.5,vH-2.15);float e=exp(-dot(q2,q2)*vec2(.42,.55).x);emis=vec3(1.,.46,.15)*pl*e*uGlow*fl*1.5;if(in_>.5&&shop)emis=vec3(1.,.42,.12)*uGlow*fl*(.10+.55*exp(-abs(x-cell*.5)*1.3)*smoothstep(3.2,.4,vH));}
  float wy=abs(vH-(V>4.6||q>.85?5.1:2.75)),wx=abs(x-cell*.5);if((q>.72||vH>4.)&&wx<.28&&wy<.42){c=vec3(.03,.025,.02);}
  if(wx<.36&&wy<.5&&wx>=.28&&q>.72)c*=.75;
 }else{ // interni affrescati: zoccolo, pannelli, fregio
  float pw=2.1,x=mod(U,pw);vec3 a=r<.34?vec3(.52,.085,.05):r<.6?vec3(.78,.55,.16):r<.74?vec3(.08,.075,.08):vec3(.84,.78,.67);vec3 b=r<.34?vec3(.80,.58,.2):vec3(.50,.09,.06);
  c=vH<.7?vec3(.10,.085,.085):vH>2.75?vec3(.86,.81,.71):a;float e=min(x,pw-x);if(vH>.7&&vH<2.75){c=mix(c,b,step(e,.10));c=mix(c,vec3(.9,.85,.72),step(abs(e-.2),.018)+step(abs(vH-.86),.018)+step(abs(vH-2.6),.018));}
  c*=.85+.3*g1;float old=now*smoothstep(.2,.5,fb(vW.xz*.31+vH*.45+r*5.)+.10*vH);c=mix(c*mix(1.,.72,now),st,old);if(vK.y>.5&&now<.5)c*=.58;
 }
}
else if(k==2){float rx=fract(U*2.6),ty=fract(V*2.3);float a2=fwidth(U*2.6);float rd=mix(.5+.5*cos((rx-.5)*6.283),.62,smoothstep(.25,.9,a2));vec3 t=mix(vec3(.50,.235,.135),vec3(.62,.36,.22),fract(r*17.));t=mix(t,vec3(.42,.27,.19),fract(r*5.)*.5);c=t*(.58+.52*rd)*(.80+.42*g1);float fl=smoothstep(.2,.8,fwidth(V*2.3));c*=mix(.82+.2*smoothstep(0.,.16,ty),.98,fl);c*=.82+.36*mix(h1(floor(vec2(U*2.6,V*2.3))),.5,fl);if(up<.3)c=vec3(.66,.58,.46)*(.8+.3*g1);if(!gl_FrontFacing)c=vec3(.16,.10,.06);}
else if(k==3){vec2 q=vW.xz;vec3 a=mix(vec3(.70,.65,.56),vec3(.47,.25,.18),step(.5,r));vec2 tq=fract(q*5.)-.5;float dt=step(max(abs(tq.x),abs(tq.y)),.10)*(1.-smoothstep(8.,22.,D));c=mix(a,r<.5?vec3(.12):vec3(.85,.8,.7),dt)*(.8+.3*g1)*(.93+.14*h1(floor(q*26.)));if(r>.7&&r<.85){vec2 z=fract(q*.8);c=mix(vec3(.74,.70,.62),vec3(.10),step(abs(abs(z.x-.5)+abs(z.y-.5)-.36),.06)*(1.-far));}
 vec3 gs=mix(vec3(.38,.37,.20),vec3(.56,.49,.37),smoothstep(.3,.6,g1));c=mix(c,gs*(.8+.4*g2),now*.85);if(vK.y>.5&&now<.5)c*=.6;}
else if(k==4){c=now>.5?mix(vec3(.45,.40,.32),vec3(.27,.30,.17),g1):vec3(.045,.085,.095)+.22*zen*pow(1.-abs(dot(normalize(cameraPosition-vW),vec3(0,1,0))),2.)+.05*vn(vW.xz*4.+uT*.5);}
else if(k==5){vec3 w=mix(vec3(.84,.80,.72),vec3(.80,.75,.65),r);if(r>.9)w=vec3(.86,.82,.74);float red=step(vH,V>4.4?1.6:1.1)*step(.25,fract(r*3.7));c=mix(w,vec3(.55,.12,.08),red*step(V,5.2)*(1.-now));c*=.88+.12*cos(U*40.)*(1.-far);c*=.82+.3*g1;c=mix(c,vec3(.52,.47,.39)*(.75+.5*g2),now*.85);}
else if(k==6){c=mix(vec3(.13,.20,.06),vec3(.24,.27,.09),g1)*(.65+.6*vn(vW.xz*2.3));float b=smoothstep(.42,.5,abs(fract(dot(vW.xz,vec2(.62,.78))*.42)-.5));c=mix(c,vec3(.36,.28,.18),b*.6);}
else if(k==7)c=vec3(.26,.15,.075)*(.6+.8*gr*.5)*(.8+.4*g2);
else if(k==8){c=vec3(.90,.86,.78)*(.84+.24*g1);c=mix(c,vec3(.52,.47,.39)*(.7+.6*g1),now*.85);}
else if(k==9){vec3 b=bricks(P,vec2(1.15,.52));c=mix(vec3(.42,.36,.29),vec3(.76,.67,.52)*(.78+.4*b.y),b.x)*(.78+.4*g1);if(cap)c=vec3(.60,.54,.44)*(.8+.3*g1);c=mix(c,vec3(.36,.38,.22),now*.35*g1);}
else if(k==10){float ro=fract(V*1.6);c=vec3(.70,.65,.56)*(.8+.3*g1);c*=.72+.3*smoothstep(0.,.25,ro);vec3 gs=mix(vec3(.24,.30,.10),vec3(.40,.38,.20),g1);c=mix(c,gs*(.7+.5*g2),now*smoothstep(.35,.45,g1+r*.1));}
else if(k==11){c=mix(vec3(.80,.70,.58),vec3(.72,.66,.60),r)*(.85+.2*g1);if(up>.5)c=mix(vec3(.55,.32,.24),vec3(.55,.54,.52),step(.4,r))*(.85+.25*g1);else{vec2 q=vec2(fract(U/3.2),fract(vH/3.1));if(abs(q.x-.5)<.17&&abs(q.y-.55)<.24)c*=.35;}}
else if(k==12){vec3 h=normalize(normalize(cameraPosition-vW)+sunD);c=mix(vec3(.23,.15,.06),vec3(.16,.22,.16),smoothstep(.45,.75,g2)*.55)*(.75+.5*g2)+sunC*.13*pow(max(dot(n,h),0.),30.);}
else if(k==14){c=mix(vec3(.60,.52,.39),vec3(.50,.42,.31),g2)*(.82+.3*gr*.6)*(.85+.25*g1);c=mix(c,mix(vec3(.34,.35,.15),vec3(.52,.45,.32),smoothstep(.4,.6,g1))*(.8+.4*g2),now*.8);}
else if(k==15){vec2 q=vec2(dot(vW.xz,vec2(.398,.917)),dot(vW.xz,vec2(-.917,.398)))/vec2(1.5,.95);float ro=floor(q.y);q.x+=.5*mod(ro,2.);vec2 e=min(fract(q),1.-fract(q))*vec2(1.5,.95);float j=smoothstep(.0,.025+fwidth(q.x)*.6,min(e.x,e.y)),id=h1(vec2(floor(q.x),ro));c=mix(vec3(.45,.40,.33),vec3(.80,.75,.66)*(.84+.2*id),mix(j,.9,far))*(.85+.22*g1);float mi=smoothstep(.52,.56,fb(vW.xz*.045)+.12*id);c=mix(c,mix(vec3(.55,.47,.35),vec3(.42,.41,.22),g2)*(.8+.3*gr*.6),mi*(now>.5?.95:.35));}
else if(k==13)c=vec3(.24,.055,.035)*(.7+.5*g1);
// cenere e pomici su tutto cio' che guarda in alto
if(uDep>.0&&uNow<.5){float s=smoothstep(.02,.18,uDep*(.7+.6*g1))*smoothstep(.25,.6,up);vec3 pm=mix(vec3(.62,.60,.56),vec3(.36,.35,.34),uWhite)*(.72+.5*vn(vW.xz*7.))*(.85+.3*g1);c=mix(c,pm,s);c=mix(c,c*vec3(.62,.60,.58),smoothstep(0.,2.,uDep)*.6);}
if(uDep>.0&&uNow<.5&&k!=2)c*=mix(.55,1.,smoothstep(uDep-.1,uDep+.7,vH+uDep*step(.6,abs(up))));
if(uCert>.01){vec3 cc=vK.y<.5?vec3(${CERT[0]}):vK.y<1.5?vec3(${CERT[1]}):vec3(${CERT[2]});float l=dot(c,vec3(.3,.5,.2));c=mix(c,cc*(.35+1.1*l),uCert*.86);}
if(!cap&&k!=2)c*=mix(.62,1.,smoothstep(0.,.8,vH));
diffuseColor.rgb=c;}`)
      .replace('#include <opaque_fragment>', 'outgoingLight+=emis;\n#include <opaque_fragment>\ngl_FragColor.rgb=air(gl_FragColor.rgb,vW);');
  };
  return m;
}
export function cityDepth() {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); m.customProgramCacheKey = () => 'cityD';
  m.onBeforeCompile = s => { Object.assign(s.uniforms, defU()); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + DEF).replace('#include <begin_vertex>', 'vec3 transformed=defo(position);'); }; return m;
}
// terreno: suolo, strade basolate, orti, deposito vulcanico, prati di oggi
export function groundMat(far) {
  const m = new THREE.MeshLambertMaterial({ color: 0xffffff }); m.customProgramCacheKey = () => 'ground' + far;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, defU(), { hor: G.hor, zen: G.zen, sunC: G.sunC, sunD: G.sunD, fogC: G.fogC, haze: G.haze, dark: G.dark, pdc: G.pdc, uCert: G.cert, uWhite: G.white, tD: G.tex, uEl: G.ell, uEd: G.eld, uGlow: G.glow });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform float uDep,uNow;uniform sampler2D uMask;uniform vec4 uMr;varying vec3 vW;varying float vU;attribute float aIn;varying float vIn;${NOISE}`)
      .replace('#include <begin_vertex>', `vec3 transformed=position;vec2 mu=(position.xz-uMr.xy)/uMr.zw;vIn=aIn;float inr=${far ? '0.' : 'step(0.,mu.x)*step(mu.x,1.)*step(0.,mu.y)*step(mu.y,1.)'};vU=inr*texture2D(uMask,vec2(mu.x,mu.y)).b;transformed.y+=uNow>.5?vU*4.8*(.9+.2*vn(position.xz*.03)):uDep*(.88+.24*vn(position.xz*.11));vW=transformed;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;varying float vU,vIn;uniform float uDep,uCert,uWhite,uT;uniform sampler2D uMask,tD;uniform vec4 uMr;uniform vec4 uEl[2];uniform vec2 uEd;uniform float uGlow;vec3 emG=vec3(0.);${AIR}${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{vec2 p=vW.xz;float D=length(vW-cameraPosition),far=smoothstep(60.,420.,D);${far ? '' : 'for(int i=0;i<2;i++){vec2 q=p-uEl[i].xy;q=vec2(dot(q,uEd),dot(q,vec2(-uEd.y,uEd.x)))/uEl[i].zw;if(uEl[i].z>0.&&dot(q,q)<1.)discard;}'}
float g1=fb(p*.021),g2=fb(p*.33),g3=vn(p*3.);float gr=mix(texture2D(tD,p*.31).g*1.9,1.,far*.8);vec2 mu=(p-uMr.xy)/uMr.zw;vec3 mk=${far ? 'vec3(0.)' : '(mu.x>0.&&mu.x<1.&&mu.y>0.&&mu.y<1.)?texture2D(uMask,mu).rgb:vec3(0.)'};float sd=(mk.r*255.-128.)/20.;
// campi attorno
vec2 fr=mat2(.86,.5,-.5,.86)*p;vec2 fi=floor(fr/vec2(92.,58.));float fh=h1(fi),fs=fract((fh<.5?fr.x:fr.y)*.36);vec3 fld=fh<.28?vec3(.36,.33,.14):fh<.55?vec3(.24,.27,.10):fh<.8?vec3(.44,.37,.18):vec3(.30,.23,.14);fld*=mix(.72+.4*smoothstep(.2,.5,abs(fs-.5)),.95,smoothstep(200.,900.,D));fld*=.75+.5*g1;fld=mix(fld,vec3(.17,.20,.08),smoothstep(.58,.7,fb(p*.006)));vec2 fe=abs(fract(fr/vec2(92.,58.))-.5);fld=mix(fld,vec3(.15,.18,.07),smoothstep(.478,.49,max(fe.x,fe.y))*.7);
${far ? `float hi=vW.y+260.*(fb(p*.0013)-.5);fld=mix(fld,vec3(.20,.24,.10)*(.7+.6*g1),smoothstep(180.,420.,hi));fld=mix(fld,vec3(.12,.165,.07)*(.65+.7*g1),smoothstep(430.,760.,hi));fld=mix(fld,uNow>.5?vec3(.33,.27,.22)*(.7+.6*g1):vec3(.30,.28,.17)*(.7+.6*g1),smoothstep(uNow>.5?880.:1080.,uNow>.5?1080.:1300.,hi));` : ''}
vec3 dirt=mix(vec3(.50,.42,.31),vec3(.40,.33,.24),g2)*(.8+.3*gr);vec3 c=mix(fld,dirt,vIn);
if(uNow>.5){vec3 lawn=mix(vec3(.25,.30,.10),vec3(.40,.38,.17),smoothstep(.3,.7,g1*.6+g2*.4))*(.7+.4*g3*(1.-far)+.2);c=mix(mix(c,lawn,.45),mix(dirt*1.05,lawn,smoothstep(.42,.62,g2)),vIn);c=mix(c,lawn,smoothstep(.1,.5,vU));c=mix(c,vec3(.50,.43,.33)*(.7+.4*g2),smoothstep(.12,.3,vU)*smoothstep(.85,.6,vU)*.8);}
else c=mix(c,mix(vec3(.17,.23,.07),vec3(.30,.30,.12),g2)*(.7+.5*mix(step(.5,fract(p.x*.31+p.y*.17)),.5,far)),mk.g);
float str=smoothstep(-.12,.12,sd)*(uNow>.5?1.-smoothstep(.15,.4,vU):1.);
if(str>.0){vec2 q=vor(p*.95);float j=smoothstep(.03,.13,q.x);vec3 b=mix(vec3(.13,.12,.115),vec3(.36,.35,.35)*(.72+.45*q.y),mix(j,.85,far))*(.85+.25*gr*.6);b=mix(b,b*vec3(1.25,1.18,1.05),uNow);float side=smoothstep(1.25,1.15,sd);vec3 sw=mix(vec3(.58,.51,.41),vec3(.50,.45,.38),g2)*(.8+.3*gr);b=mix(b,sw,side);b*=1.-.65*smoothstep(.09,.0,abs(sd-1.2))*(1.-far);c=mix(c,b,str);}
if(uDep>.0&&uNow<.5){vec3 pm=mix(vec3(.56,.54,.50),vec3(.30,.29,.28),uWhite);vec2 q=vor(p*23.);pm*=.72+.42*mix(q.y*smoothstep(.0,.25,q.x)+.12,.5,smoothstep(2.,13.,D));pm*=.78+.3*g2+.16*fb(p*2.7);c=mix(c,pm,smoothstep(.0,.42,uDep*(.55+.9*g2)));}
if(uGlow>.01)emG=vec3(1.,.44,.14)*uGlow*.34*smoothstep(.56,.9,vn(p*.17))*smoothstep(-1.4,.6,sd)*(uDep>2.?0.:1.);
if(uCert>.01){float l=dot(c,vec3(.3,.5,.2));vec3 cc=mix(vec3(${CERT[0]}),vec3(${CERT[2]}),smoothstep(.2,.6,mk.b));c=mix(c,mix(vec3(l)*.8,cc*(.35+1.1*l),max(str,vIn*.5)),uCert*.86);}
diffuseColor.rgb=c;}`)
      .replace('#include <opaque_fragment>', 'outgoingLight+=emG;\n#include <opaque_fragment>\ngl_FragColor.rgb=air(gl_FragColor.rgb,vW);');
  };
  return m;
}
// oggetti semplici (alberi, persone, modellini): colore pieno + aria
export function propMat(o = {}, extra = '', vert = '') {
  const m = new THREE.MeshLambertMaterial(o); m.customProgramCacheKey = () => 'prop' + extra + vert + (o.map ? 'm' : '');
  m.onBeforeCompile = s => { Object.assign(s.uniforms, defU(), { hor: G.hor, zen: G.zen, sunC: G.sunC, sunD: G.sunD, fogC: G.fogC, haze: G.haze, dark: G.dark, pdc: G.pdc, uCert: G.cert, uWhite: G.white });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;varying vec3 vL;uniform float uT,uDep,uNow,uBlast;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvL=position;${vert}`).replace('#include <project_vertex>', '#include <project_vertex>\n{vec4 w=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nw=instanceMatrix*w;\n#endif\nvW=(modelMatrix*w).xyz;}');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;varying vec3 vL;uniform float uDep,uCert,uWhite,uBlast,uT;${AIR}${NOISE}`).replace('#include <color_fragment>', `#include <color_fragment>\n${extra}`).replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb=air(gl_FragColor.rgb,vW);'); };
  return m;
}
