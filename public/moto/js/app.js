import {THREE,V,setCut,uCutOn,uGh,clamp,lerp,sstep,TAU,allMats,curve,mesh,M,tube,extr} from './kit.js';
import {B,DUO,ORDER} from './bikes.js';
import {buildEngine,DEG} from './engine.js';
import {buildChassis} from './chassis.js';
import {buildBody} from './body.js';
import {buildOval} from './extras.js';
import {CH,LAB,SYS,SC,KN,P4,P2,NUMS,RIT,REG} from './data.js';
const $=i=>document.getElementById(i),doc=document,mob=matchMedia('(pointer:coarse)').matches,RED=matchMedia('(prefers-reduced-motion:reduce)').matches;
const tick=()=>new Promise(r=>setTimeout(r,0)),prog=(p,t)=>{$('bar').style.width=p+'%';$('pct').textContent=t;return tick();};

/* ================= scena ================= */
const R=new THREE.WebGLRenderer({canvas:$('gl'),antialias:true,powerPreference:'high-performance'});
let dpr=Math.min(devicePixelRatio||1,mob?1.75:2);R.setPixelRatio(dpr);R.localClippingEnabled=true;R.toneMapping=THREE.ACESFilmicToneMapping;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
const BG=0x1c2b30,sc=new THREE.Scene();sc.background=new THREE.Color(BG);const cam=new THREE.PerspectiveCamera(26,1,.05,80);
function studio(){const s=new THREE.Scene();const bx=(c,i,w,h,d,x,y,z)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(i)}));m.position.set(x,y,z);s.add(m);};
  s.add(new THREE.Mesh(new THREE.SphereGeometry(20,24,12),new THREE.MeshBasicMaterial({color:0x35403f,side:THREE.BackSide})));bx(0x26282a,1,40,.1,40,0,-3,0);
  bx(0xffffff,5.5,9,.1,2.4,0,8,0);bx(0xfff1de,4.2,8,1.6,.1,2,4.5,11);bx(0xdce9ff,3.4,10,1.1,.1,-1,4,-11);bx(0xffffff,3,.1,2.2,7,13,4,1);bx(0xffffff,2.2,.1,2.5,6,-13,4,-1);return s;}
{const p=new THREE.PMREMGenerator(R);sc.environment=p.fromScene(studio(),.02).texture;sc.environmentIntensity=.85;}
const key=new THREE.DirectionalLight(0xfff3e4,2.5);key.position.set(1.7,4.2,3.4);key.castShadow=true;key.shadow.mapSize.set(mob?1536:2048,mob?1536:2048);{const c=key.shadow.camera;c.left=-1.7;c.right=1.7;c.top=1.7;c.bottom=-1.5;c.near=1;c.far=10;}key.shadow.bias=-.0003;key.shadow.normalBias=.006;key.shadow.radius=3;sc.add(key);
const rim=new THREE.DirectionalLight(0xcfe0ff,1.1);rim.position.set(-4,3.5,-5);sc.add(rim);const front=new THREE.DirectionalLight(0xffffff,.7);front.position.set(-1,1.2,7);sc.add(front);
const G={dist:{value:0},bg:{value:new THREE.Color(BG)},on:{value:1}};
const ground=new THREE.Mesh(new THREE.PlaneGeometry(60,60).rotateX(-Math.PI/2),new THREE.ShaderMaterial({uniforms:G,vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 p;uniform float dist,on;uniform vec3 bg;float aa(float d){float f=fwidth(d);return 1.-smoothstep(-f,f,d);}
 void main(){float r=length(p.xz*vec2(.8,1.1));float x=p.x+dist;vec3 c=vec3(.060,.068,.072);
 float grain=fract(sin(dot(floor(vec2(x,p.z)*110.),vec2(12.98,78.2)))*43758.5);c*=.93+.14*grain*smoothstep(7.,1.5,r);
 float k=aa(abs(p.z+1.62)-.24)*on;float s=mod(floor(x/.55),2.);vec3 kc=mix(vec3(.50,.035,.03),vec3(.60,.61,.60),s);c=mix(c,kc,k*.75);c=mix(c,vec3(.50),aa(abs(p.z+1.26)-.055)*.8*on);
 c=mix(c,vec3(.030,.066,.052),smoothstep(-1.87,-1.89,p.z)*on);
 gl_FragColor=vec4(mix(c,bg,smoothstep(1.4,6.5,r)),1.);
 #include <colorspace_fragment>
 }`}));ground.position.y=-.001;sc.add(ground);
const shp=new THREE.Mesh(new THREE.PlaneGeometry(9,7).rotateX(-Math.PI/2),new THREE.ShadowMaterial({opacity:.5}));shp.receiveShadow=true;shp.renderOrder=-1;sc.add(shp);
// dossi della prova sospensioni
const BUMP=2.6,bH=.034,bL=.46,bProf=x=>{const d=((x+BUMP/2)%BUMP+BUMP)%BUMP-BUMP/2;return Math.abs(d)<bL/2?bH*Math.cos(Math.PI*d/bL)**2:0;};
const dossi=[0,1,2].map(()=>{const s=new THREE.Shape();s.moveTo(-bL/2,-.01);for(let i=0;i<=20;i++){const x=lerp(-bL/2,bL/2,i/20);s.lineTo(x,bH*Math.cos(Math.PI*x/bL)**2);}s.lineTo(bL/2,-.01);const g=extr(s,1.1,0);g.translate(0,0,-.55);const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:0x9a3a2c,roughness:.8,transparent:true}));m.receiveShadow=true;sc.add(m);return m;});

/* ================= flussi ================= */
class Flows{constructor(l,parent){this.l=l;let n=0;for(const f of l){f.i=n;n+=f.n;f.o=Math.random();f.a=0;const L=120;f.lut=new Float32Array((L+1)*3);f.c.getSpacedPoints(L).forEach((p,i)=>p.toArray(f.lut,i*3));f.len=f.c.getLength();f.C=new THREE.Color(f.col);f.C2=f.col2!=null?new THREE.Color(f.col2):null;f.j=[...Array(f.n)].map(()=>[(Math.random()-.5)*2,(Math.random()-.5)*2,(Math.random()-.5)*2]);}
  this.n=n;const g=this.g=new THREE.BufferGeometry();for(const[k,s]of[['position',3],['color',4],['size',1]])g.setAttribute(k,new THREE.BufferAttribute(new Float32Array(n*s),s).setUsage(THREE.DynamicDrawUsage));
  this.m=new THREE.ShaderMaterial({uniforms:{h:{value:1}},transparent:true,depthWrite:false,vertexShader:'attribute vec4 color;attribute float size;varying vec4 c;uniform float h;void main(){c=color;vec4 q=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*q;gl_PointSize=color.a<.01?0.:max(2.2,size*h/-q.z);}',
   fragmentShader:'varying vec4 c;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.||c.a<.01)discard;float k=smoothstep(1.,.55,r);gl_FragColor=vec4(mix(c.rgb,vec3(1.),smoothstep(.6,.0,r)*.55),c.a*k);\n#include <colorspace_fragment>\n}'});
  this.p=new THREE.Points(g,this.m);this.p.frustumCulled=false;this.p.renderOrder=10;parent.add(this.p);}
 update(S,dt,lev){const P=this.g.attributes.position.array,C=this.g.attributes.color.array,Z=this.g.attributes.size.array;
  for(const f of this.l){const on=clamp(f.on(S))*lev(f.sys);f.a+=(on-f.a)*Math.min(1,dt*(f.n<30?14:6));f.o=(f.o+f.v(S)*dt*.42/f.len)%1;const L=f.lut,N=120;
   for(let k=0;k<f.n;k++){const q=f.i+k;let u=(k/f.n+f.o)%1;if(u<0)u+=1;if(f.rev)u=1-u;const x=u*N,i=Math.min(N-1,x|0),t=x-i,a=i*3,j=f.j[k],s=(f.spread||0)*(f.grow?u*f.grow+1:1);P[q*3]=L[a]+(L[a+3]-L[a])*t+j[0]*s*.6;P[q*3+1]=L[a+1]+(L[a+4]-L[a+1])*t+j[1]*s;P[q*3+2]=L[a+2]+(L[a+5]-L[a+2])*t+j[2]*s;
    const c=f.C,d=f.C2||c,w=f.C2?u:0;C[q*4]=lerp(c.r,d.r,w);C[q*4+1]=lerp(c.g,d.g,w);C[q*4+2]=lerp(c.b,d.b,w);C[q*4+3]=f.a*Math.min(1,u*14,(1-u)*(f.grow?1.6:14))*(f.al||.95);Z[q]=f.size*(f.grow?1+u*f.grow:1);}}
  for(const k in this.g.attributes)this.g.attributes[k].needsUpdate=true;}}

/* ================= costruzione su richiesta ================= */
const bikes={};
const arrow=(r,col,dir,par,z)=>{const m=new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:0,depthTest:false});const g=new THREE.Group();const a=[];for(let i=0;i<=30;i++){const t=(.3+i/30*4.4)*-dir;a.push([r*Math.cos(t),r*Math.sin(t),0]);}const T=new THREE.Mesh(tube(a,r*.045+.002,50,8),m);const e=(.3+4.4+.10)*-dir;const c=new THREE.Mesh(new THREE.ConeGeometry(r*.13+.006,r*.34+.012,16),m);c.position.set(r*Math.cos(e),r*Math.sin(e),0);c.rotation.z=e+(dir>0?Math.PI:0);g.add(T,c);g.position.z=z;T.renderOrder=c.renderOrder=14;par.add(g);return{g,m,dir};};
function getBike(k){if(bikes[k])return bikes[k];const b=B[k],rig=new THREE.Group(),bk=new THREE.Group(),eg=new THREE.Group(),cg=new THREE.Group(),fl=[];rig.add(bk);bk.add(eg,cg);
  const en=buildEngine(eg,fl,b.en),ch=buildChassis(cg,b,en,fl),bo=buildBody(cg,b);bo.fend.done(ch.slide).position.x=b.ch.off;bo.hug.done(ch.swing).position.copy(ch.RA);
  if(k==='26'){const air=(z,y0,y1,dz,col)=>fl.push({c:curve([[1.35,y0,z],[.95,y0+.01,z],[.70,y1,z+dz*.3],[.40,y1+.05,z+dz],[-.10,y1+.10,z+dz*1.2],[-.75,y1+.16,z+dz]]),col,n:34,size:.012,sys:'aero',v:s=>3.2,on:s=>s.wind,spread:.006});for(const s of[-1,1]){air(s*.12,.80,.885,s*.03,0xbfe6ff);air(s*.20,.78,.835,s*.03,0xbfe6ff);air(s*.17,.70,.715,s*.05,0x5fc0ff);fl.push({c:curve([[1.35,.36,s*.20],[.80,.36,s*.22],[.45,.38,s*.262],[.22,.33,s*.300],[-.05,.25,s*.262],[-.55,.22,s*.25]]),col:0x5fc0ff,n:34,size:.012,sys:'aero',v:s=>3.8,on:s=>s.wind,spread:.008});}}
  if(k==='92')for(const[x,y,z]of[[-.76,.300,-.172],[-.78,.895,-.060],[-.76,.375,.178],[-.78,.905,.056]])fl.push({c:curve([[x,y,z],[x-.25,y+.02,z],[x-.6,y+.07,z*1.1],[x-1.1,y+.16,z*1.2]]),col:0xb9cbd6,n:26,size:.030,sys:'scarico',v:s=>1.6,on:s=>s.smoke,spread:.010,grow:5,al:.28});
  rig.visible=false;sc.add(rig);const o={k,b,rig,bk,eg,cg,en,ch,bo,F:new Flows(fl,bk),prim:en.gb.rk/en.gb.rp,arr:[]};
  if(k==='26'){o.arr=[arrow(.115,0xffb52e,1,ch.fw,.14),arrow(.115,0xffb52e,1,ch.rw,.19)];const h=new THREE.Group();h.position.set(b.en.P[0],b.en.P[1],0);eg.add(h);o.arr.push(arrow(.085,0x59c8ff,-1,h,.20));}
  return bikes[k]=o;}
let duo=null,ova=null;
function getDuo(){if(!duo){const g=new THREE.Group();const fl=[];const e=DUO.map(c=>buildEngine(g,fl,c));sc.add(g);duo={g,e,F:new Flows(fl,g)};}return duo;}
function getOva(){if(!ova){const g=new THREE.Group();ova={g,o:buildOval(g)};sc.add(g);}return ova;}
await prog(20,'Motore e cambio');getBike('26');await prog(80,'Livrea e luci');

/* ================= stato e simulazione ================= */
const S={v:0,rpm:0,gear:1,pre:0,cut:0,thr:0,brk:0,steer:0,lean:0,on:0,crank:0,dcrank:0,dang:0,dout:0,dmain:0,gR:1,clutch:0,soc:.86,pump:0,air:0,hl:1,wave:0,wind:0,smoke:0,rhd:0,cf:.02,cr:.02,bump:0,dist:0,t:0,arr:0,a:0};
let kind='26',cur='26',scene='26',mode='video',ci=0,ct=0,playing=!RED,pedal={t:0,b:0,s:0},hand=false,slowU=1,sel=null,forced=0,sh=0,nx=0,bangM='bang',listen=null,sweepT=0;
const chap=()=>CH[kind][ci];
function sim(dt){S.t+=dt;const c=chap(),bk=bikes[cur],b=bk.b,vid=mode==='video';let vt=0,acc=null,lean=0,rh=0,bT=0,wT=0,smT=0,waT=0,arT=0;
  if(vid){const t=ct;vt=(c.v||0)/3.6;S.on=lerp(S.on,c.on===0?0:1,Math.min(1,dt*4));if(c.on===0&&S.on<.01)S.on=0;
    if(c.gears){const z=(t+3)%22,vm=b.vmax*.93;vt=z<16?lerp(12,vm,z/16):lerp(vm,12,(z-16)/6);acc=z<16?6:-14;if(forced)vt=b.vmax*b.gr.at(-1)/b.gr[forced-1]*.72;}
    if(c.brakes){const z=t%9;vt=z<4.2?80:22;acc=z<4.2?16:-12;}
    if(c.puls||c.rhd){const z=t%8;vt=z<4.6?70:26;acc=z<4.6?9:-10;rh=c.rhd&&z<4.6?1:0;}
    if(c.sweep){vt=b.vmax*(.30+.45*(.5-.5*Math.cos(t*.7)));acc=12;}
    if(c.weave)lean=Math.sin(t*.9)*34*c.weave;if(c.lean)lean=c.lean*sstep(1.2,4.2,t%14)*(1-sstep(11,13.6,t%14));if(c.bump)bT=c.bump;if(c.wind)wT=1;if(c.smoke)smT=1;if(c.wave)waT=1;if(c.ex==='versi')arT=1;
  }else{S.on=1;lean=pedal.s*58*clamp(S.v/14);waT=cur==='92'&&sel==='scarico'?1:0;wT=sel==='aero'?clamp(S.v/30):0;}
  let a;if(vid){const lim=acc!=null?Math.abs(acc):5;a=clamp((vt-S.v)*1.7,-lim,lim);const load=(a+.00125*S.v*S.v)/11;S.thr=lerp(S.thr,a>-.3&&S.on>.5?clamp(load+.05*(S.v>1)):0,Math.min(1,dt*7));S.brk=lerp(S.brk,a<-1.5?clamp(-a/11):0,Math.min(1,dt*8));if(vt===0&&S.v<.1)S.thr=S.brk=0;}
  else{S.thr=lerp(S.thr,pedal.t,Math.min(1,dt*8));S.brk=lerp(S.brk,pedal.b,Math.min(1,dt*10));const am=Math.min(cur==='66'?7:10.5,b.pmax*1000/b.mass/Math.max(S.v,3));const drag=b.pmax*1000/b.mass/b.vmax**3*.97*S.v*S.v;a=S.thr*am-S.brk*(cur==='66'?8:11.5)-drag-(S.thr<.05?(cur==='92'?.35:1.3)*(S.v>.4):0);}
  S.v=Math.max(0,S.v+a*dt);if(!vid&&!pedal.t&&S.v<.15)S.v=0;S.a=lerp(S.a,S.v>.05||a>0?a:0,Math.min(1,dt*6));
  const k3=Math.min(1,dt*3);S.lean=lerp(S.lean,lean,Math.min(1,dt*(vid?3:3.4)));S.rhd=lerp(S.rhd,rh,Math.min(1,dt*3.5));S.bump=lerp(S.bump,bT,k3);S.wind=lerp(S.wind,wT,k3);S.smoke=lerp(S.smoke,smT,k3);S.wave=lerp(S.wave,waT,k3);S.arr=lerp(S.arr,arT,k3);S.steer=-S.lean*DEG*.05;
  // cambio
  const ng=b.gr.length,vg=g=>b.vmax*b.gr[ng-1]/b.gr[g-1],rg=S.v/vg(S.gear)*b.rmax;S.cut=Math.max(0,S.cut-dt);
  if(sh<=0){let n=S.gear;if(rg>b.rmax*(.80+.16*S.thr)&&S.gear<ng)n++;else if(S.gear>1&&S.v/vg(S.gear-1)<.70-.12*S.brk)n--;if(forced&&vid)n=S.gear+Math.sign(forced-S.gear);if(n!==S.gear){nx=n;sh=vid&&c.gears?1.1:.32;S.pre=cur==='26'?n:0;}}
  else{sh-=dt;if(cur!=='26'&&sh<.22)S.cut=.12;if(sh<(cur==='26'?.05:.10)&&nx){S.gear=nx;nx=0;S.pre=0;}}
  const slip=S.v<4;S.clutch=lerp(S.clutch,S.v<.3?1:slip?.5:0,Math.min(1,dt*10));let tg=S.on<.02?0:Math.max(b.idle*(1+(slip?S.thr*1.6:0)),rg);if(kind==='x'&&vid)tg=scene==='fila'?0:11000;
  if(listen){sweepT+=dt;tg=listen.r*(.34+.58*(.5-.5*Math.cos(sweepT*.9)));}
  S.rpm=lerp(S.rpm,Math.min(tg,b.rmax*1.02),Math.min(1,dt*(slip?6:14)));if(!tg&&S.rpm<30)S.rpm=0;
  const sl=1/(S.slow*slowU);S.dcrank=hand?0:S.rpm/9.549*dt*sl;S.crank+=S.dcrank;const pr=bk.en.gb.pr[S.gear-1];S.gR=1/pr.r;const fin=bk.ch.rs/bk.en.gb.rS;
  S.dang=S.v<.05?0:slip?S.v/b.ch.rr*dt*sl:S.dcrank/(bk.prim*S.gR*fin);S.dout=S.dang*fin;S.dmain=S.dout*S.gR;const gs=clamp(S.v/30)*dt*1.15*slowG();const ds=Math.max(S.dang*b.ch.rr,0);S.dist+=ds;G.dist.value=S.dist%1100;
  S.air=S.on*(.25+S.rpm/14000*(.45+S.thr))*Math.min(1.6,Math.max(.16,130/S.slow));S.pump=S.rpm/9000;
  // assetto
  const bF=S.bump*bProf(S.dist+bk.ch.xf),bR=S.bump*bProf(S.dist+bk.ch.xr),aB=clamp(S.a,-11,10);
  const cf=.018+bF*.86+clamp(-aB*.0046,-.014,.055)+Math.abs(S.lean)*.0004,cr=.016+bR*.86+clamp(aB*.0022,-.016,.022)+S.rhd*.050+Math.abs(S.lean)*.0004;S.cf=lerp(S.cf,cf,Math.min(1,dt*13));S.cr=lerp(S.cr,cr,Math.min(1,dt*13));S.bF=bF;S.bR=bR;
}
const slowG=()=>1;
function pose(o){const c=o.b.ch,f=S.cf-S.bF,r=S.cr-S.bR;o.bk.position.y=-(f+r)/2;o.bk.rotation.z=(r-f)/c.wb;const L=S.lean*DEG;o.rig.rotation.x=L;o.rig.position.y=c.wr*.42*(1-Math.cos(L));}

/* ================= regia e camera ================= */
const C={t:V(0,.58,0),az:.5,el:.2,w:2.6,h:1.1},U={az:0,el:0,z:1,px:0,py:0};const lev={};let cutV=1.2,cutT=1.2,foc=null;
const levOf=s=>lev[s]??1;let casters=[];
function levels(dt){uGh.value+=((foc?1:0)-uGh.value)*Math.min(1,dt*5);const cutOn=cutV<.9;for(const m of allMats){const s=m.userData.sys;if(s&&!(s in lev))lev[s]=1;}
  for(const s in lev){let t=1;if(foc)t=foc.includes(s)?1:s==='carena'||s==='sella'||s==='aero'?.055:.06;if(!foc&&cutOn&&(s==='friz'||(s==='distr'&&cur==='66')))t=0;if(scene==='motori'||scene==='duello')t=scene==='duello'?1:(s==='mov'?1:0);lev[s]+=(t-lev[s])*Math.min(1,dt*5);if(Math.abs(t-lev[s])<.004)lev[s]=t;}
  for(const m of allMats){const u=m.userData;if(u.fixed){u.vis=levOf(u.sys);continue;}const o=u.base*levOf(u.sys),tr=o<.995;if(m.transparent!==tr){m.transparent=tr;m.needsUpdate=true;}m.opacity=o;m.visible=o>.004;if(u.gh)u.gh.value=clamp(1.15-levOf(u.sys)*1.3);m.depthWrite=u.base>=1&&levOf(u.sys)>.6;}
  for(const o of casters)o.castShadow=levOf(o.material.userData.sys)>.5;}
const flowLev=s=>levOf(s)>.5?levOf(s):0;
let pTop=0,W=0,H=0,free={l:0,t:0,r:0,b:0};
function layout(){W=innerWidth;H=innerHeight;R.setSize(W,H,false);const b=$('panel').getBoundingClientRect(),h=$('top').getBoundingClientRect();const wide=W>=900;pTop=b.top;free=wide?{l:b.right-10,t:80,r:0,b:20}:{l:0,t:h.bottom+(mode==='free'||chap().v?44:4),r:0,b:H-b.top};cam.aspect=W/H;$('hud').style.top=h.bottom+8+'px';}
const smoothE=x=>x*x*(3-2*x);
function camera(dt,snap){const k=snap?1:1-Math.exp(-dt*2.6);let q;if(mode==='video')q=chap().cam;else if(sel){const a=SC[sel];q={t:a[0],az:a[1],el:a[2],w:a[3],h:a[4]};}else q={t:[0,.55,0],az:24,el:10,w:2.5};
  C.t.lerp(V(...q.t),k);const dz=((q.az*DEG-C.az+Math.PI*3)%TAU)-Math.PI;C.az+=dz*k;C.el+=(q.el*DEG-C.el)*k;C.w=Math.exp(lerp(Math.log(C.w),Math.log(q.w),k));C.h=lerp(C.h,q.h??q.w*.46,k);
  const fw=Math.max(120,W-free.l-free.r),fh=Math.max(110,H-free.t-free.b),tv=Math.tan(cam.fov*Math.PI/360),th=tv*cam.aspect,port=fw<600?.92:.97;
  const d=Math.max(C.w*port/(2*th*fw/W),C.h/(2*tv*fh/H))*U.z,az=C.az+U.az+(RED?0:Math.sin(S.t*.22)*.03),el=clamp(C.el+U.el,-.12,1.45),dir=V(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)),T=C.t.clone(),rt=V(Math.cos(az),0,-Math.sin(az));T.addScaledVector(rt,-U.px*d).addScaledVector(V(0,1,0),U.py*d);
  cam.position.copy(T).addScaledVector(dir,d);if(cam.position.y<.05)cam.position.y=.05;cam.near=Math.max(.02,d*.10);cam.far=d+40;cam.lookAt(T);
  cam.setViewOffset(W,H,W/2-(free.l+fw/2),H/2-(free.t+fh/2),W,H);cam.updateProjectionMatrix();const h=H*dpr/(2*tv);for(const i in bikes)bikes[i].F.m.uniforms.h.value=h;if(duo)duo.F.m.uniforms.h.value=h;}
/* quali oggetti sono in scena */
function setScene(s){scene=s;for(const i in bikes){const o=bikes[i];o.rig.visible=false;o.eg.visible=o.cg.visible=o.F.p.visible=true;o.rig.position.set(0,0,0);o.rig.rotation.set(0,0,0);}if(duo)duo.g.visible=false;if(ova)ova.g.visible=false;
  if(s==='fila')ORDER.forEach((k,i)=>{const o=getBike(k);o.rig.visible=true;o.rig.position.set((i-1.5)*.10,0,(i-1.5)*.92);o.F.p.visible=false;o.eg.visible=k==='66';});
  else if(s==='motori')ORDER.forEach((k,i)=>{const o=getBike(k);o.rig.visible=true;o.rig.position.set((i-1.5)*.37-.10,.07,0);o.cg.visible=false;o.F.p.visible=false;});
  else if(s==='duello')getDuo().g.visible=true;else if(s==='ovale')getOva().g.visible=true;else{cur=s;getBike(s).rig.visible=true;}
  G.on.value=s==='motori'||s==='duello'||s==='ovale'?0:1;shp.material.opacity=G.on.value?.5:.25;casters=[];sc.traverse(o=>{if(!o.isMesh||!o.material.userData.sys)return;o.userData.cs??=o.castShadow;if(o.userData.cs)casters.push(o);});}

/* ================= etichette ================= */
const tags=$('tags');let TL=[];const lp=L=>Array.isArray(L[1])?L[1]:L[1][cur];
function setTags(ids){tags.innerHTML='';TL=ids.filter(id=>LAB[id]&&(scene==='ovale'||lp(LAB[id]))).map(id=>{const L=LAB[id],b=doc.createElement('button');b.innerHTML='<i></i><span></span>';b.lastChild.textContent=L[2];b.onclick=e=>{e.stopPropagation();openCard(id);};tags.append(b);return{b,s:b.lastChild,p:V(...lp(L)),id,w:0};});requestAnimationFrame(()=>TL.forEach(t=>t.w=t.s.offsetWidth));}
const tv=V(0,0,0);
function placeTags(){const pl=[],mx=scene==='ovale'?null:bikes[cur].bk.matrixWorld;for(const t of TL){tv.copy(t.p);if(mx)tv.applyMatrix4(mx);tv.project(cam);t.x=(tv.x*.5+.5)*W;t.Y=(-tv.y*.5+.5)*H;t.vis=tv.z<1&&t.x>8&&t.x<W-8&&t.Y>free.t-10&&t.Y<H-free.b+4&&!(free.l>0&&t.x<free.l+4);}
  for(const t of[...TL].sort((a,b)=>a.Y-b.Y)){t.b.style.visibility=t.vis?'visible':'hidden';if(!t.vis)continue;const w=t.w||90,h=28;let lx=clamp(t.x+12,8+free.l,W-w-8),ly=t.Y-34;if(t.x+12+w>W+30||LAB[t.id][5])lx=clamp(t.x-12-w,8+free.l,W-w-8);ly=Math.max(ly,free.t+2);for(let g=0;g<8;g++){const c=pl.find(o=>lx<o.x+o.w+4&&lx+w+4>o.x&&ly<o.y+h&&ly+h>o.y);if(!c)break;ly=c.y+h+1;}
   ly=Math.min(ly,H-free.b-h);pl.push({x:lx,y:ly,w});t.b.style.transform=`translate(${t.x.toFixed(1)}px,${t.Y.toFixed(1)}px)`;t.s.style.transform=`translate(${(lx-t.x).toFixed(1)}px,${(ly-t.Y).toFixed(1)}px)`;}}
function openCard(id){const L=LAB[id];$('card').hidden=false;$('cardt').textContent=L[2];$('cardp').textContent=L[3];TL.forEach(t=>t.b.classList.toggle('on',t.id===id));if(mode==='video')setPlay(false);}
function closeCard(){$('card').hidden=true;TL.forEach(t=>t.b.classList.remove('on'));}
$('cardx').onclick=closeCard;

/* ================= riquadri ================= */
const X=$('extra');let exU=null;const q=s=>[...X.querySelectorAll(s)];
const FIR={26:[[0,90,180,270],0,18000],'02':[[0,75.5,180,360,435.5],0,15500],92:[[0,0,66,66,360,360,426,426],1,12600],'92s':[[0,0,180,180,360,360,540,540],1,12600],66:[[0,120,240,360,480,600],0,18000]};
const line=f=>`<i class="fr">${[...new Set(f)].map(a=>`<u style="left:${a/7.2}%" class="${f.filter(x=>x===a).length>1?'dd':''}"></u>`).join('')}<s></s></i>`;
const head=()=>((S.crank/TAU*50)%100+100)%100+'%';
function hear(k){const same=listen&&listen.k===k;listen=same?null:{k,f:FIR[k][0],two:FIR[k][1],r:FIR[k][2]};sweepT=0;if(listen){setSnd(true);if(!playing)setPlay(true);}q('[data-h]').forEach(b=>b.setAttribute('aria-pressed',!!listen&&b.dataset.h===k));}
const EX={
 fasi(){const two=cur==='92',P=two?P2:P4,mx=two?360:720;X.innerHTML='<div class="ph">'+P.map(p=>`<b>${p}</b>`).join('')+'</div><label class="crk">Gira tu l’albero motore<input id="crk" type="range" min="0" max="'+mx+'" step="1"></label>';const r=$('crk'),b=q('b'),f0=()=>bikes[cur].en.cy[2].f;r.oninput=()=>{hand=true;setPlay(false);hand=true;const n=mx*DEG;S.crank=r.value*DEG+f0()+Math.floor((S.crank-f0())/n)*n;};return()=>{const n=mx*DEG,p=(((S.crank-f0())%n)+n)%n,d=p/DEG,k=two?(d<88?0:d<116?1:d<244?2:3):Math.floor(d/180);b.forEach((e,i)=>e.classList.toggle('on',i===k));if(!hand)r.value=d;};},
 versi(){X.innerHTML='<div class="gr two"><div class="ch" style="--c:#ffb52e">Ruote<b>in avanti</b></div><div class="ch" style="--c:#59c8ff">Albero motore<b>all’indietro</b></div></div>';return null;},
 scoppi(){const k=cur;X.innerHTML=line(FIR[k][0])+`<div class="ax"><span>0°</span><span>360°</span><span>720°</span></div><button class="ear" data-h="${k}">Ascolta il motore</button>`;q('[data-h]')[0].onclick=()=>hear(k);const s=q('s')[0];return()=>{s.style.left=head();};},
 bang(){const dr=()=>{X.innerHTML='<div class="gr two"><button data-b="scream">Urlatore<b>180° + 180°</b></button><button data-b="bang">Big bang<b>tutti in 66°</b></button></div>'+line(FIR[bangM==='bang'?'92':'92s'][0])+`<button class="ear" data-h="${bangM==='bang'?'92':'92s'}">Ascolta il motore</button>`;q('[data-b]').forEach(b=>{b.classList.toggle('on',b.dataset.b===bangM);b.onclick=()=>{bangM=b.dataset.b;const L=!!listen;setBang();listen=null;dr();if(L)hear(bangM==='bang'?'92':'92s');layout();};});const h=q('[data-h]')[0];h.onclick=()=>hear(h.dataset.h);};dr();return()=>{q('s')[0].style.left=head();};},
 marce(){const g=bikes[cur].b.gr;X.innerHTML='<div class="gr m7">'+g.map((r,i)=>`<button data-g="${i+1}"><b>${i+1}ª</b></button>`).join('')+'<button data-g="0">Auto</button></div>';const b=q('button');b.forEach(e=>e.onclick=()=>{forced=+e.dataset.g;if(!playing)setPlay(true);});return()=>b.forEach(e=>{const g=+e.dataset.g;e.classList.toggle('on',g?S.gear===g:!forced);e.classList.toggle('pre',!!g&&S.pre===g);});},
 abb(){X.innerHTML='<div class="gr two"><div class="ch">Abbassatore<b></b></div><div class="ch">Retrotreno<b></b></div></div>';const b=q('b');return()=>{b[0].textContent=S.rhd>.5?'inserito':'libero';b[1].textContent=(S.rhd>.05?'−':'')+Math.round(S.rhd*50)+' mm';};},
 piega(){X.innerHTML='<div class="gr two"><div class="ch">Inclinazione<b></b></div><div class="ch">Forza laterale<b></b></div></div>';const b=q('b');return()=>{const L=Math.abs(S.lean);b[0].textContent=Math.round(L)+'°';b[1].textContent=Math.tan(L*DEG).toFixed(1).replace('.',',')+' volte il peso';};},
 duello(){X.innerHTML='<div class="du">'+[['Due tempi',P2],['Quattro tempi',P4]].map(([n,p])=>`<div><span>${n}</span><b></b><em>0 scoppi</em></div>`).join('')+'</div><label class="crk">Gira tu gli alberi<input id="crk" type="range" min="0" max="1440" step="1"></label>';const r=$('crk'),b=q('.du b'),e=q('em'),bx=q('.du div');const c0=Math.ceil(S.crank/(2*TAU))*2*TAU;S.crank=c0;r.oninput=()=>{setPlay(false);hand=true;S.crank=c0+r.value*DEG;};
  return()=>{const d=(S.crank-c0)/DEG,m2=((d%360)+360)%360,m4=((d%720)+720)%720,k2=m2<88?0:m2<116?1:m2<244?2:3,k4=Math.floor(m4/180);b[0].textContent=P2[k2];b[1].textContent=P4[k4];const n=[Math.floor(d/360)+1,Math.floor(d/720)+1];n.forEach((v,i)=>e[i].textContent=v+(v===1?' scoppio':' scoppi'));bx[0].classList.toggle('on',k2===0);bx[1].classList.toggle('on',k4===0);if(!hand)r.value=d%1440;};},
 ritmi(){X.innerHTML='<div class="rt">'+RIT.map(([k,n,t,f])=>`<button data-h="${k}" aria-pressed="false"><span><b>${n}</b> ${t}</span>${line(f)}</button>`).join('')+'</div>';q('[data-h]').forEach(b=>b.onclick=()=>hear(b.dataset.h));const s=q('s');return()=>s.forEach(e=>e.style.left=head());},
 numeri(){const T=[['CV/litro',r=>r[4]/r[3]*1000,v=>Math.round(v)],['Potenza',r=>r[4],(v,r)=>r[6]+' CV'],['Peso',r=>r[5],v=>v+' kg'],['CV/kg',r=>r[4]/r[5],v=>v.toFixed(2).replace('.',',')]];const dr=i=>{const t=T[i],m=Math.max(...NUMS.map(t[1]));X.innerHTML='<div class="gr four">'+T.map((x,j)=>`<button data-i="${j}" class="${i===j?'on':''}">${x[0]}</button>`).join('')+'</div><div class="nu">'+NUMS.map(r=>`<div><span><b>${r[1]}</b> ${r[2]}</span><i><u style="width:${t[1](r)/m*100}%"></u></i><em>${t[2](t[1](r),r)}</em></div>`).join('')+'</div><p class="src">Potenze dichiarate. Per RC211V e RC213V Honda indica solo un minimo.</p>';q('[data-i]').forEach(b=>b.onclick=()=>{setPlay(false);dr(+b.dataset.i);layout();});};dr(0);return null;},
 regole(){X.innerHTML='<div class="rg"><div><span></span><em>2026</em><b>2027</b></div>'+REG.map(r=>`<div><span>${r[0]}</span><em>${r[1]}</em><b>${r[2]}</b></div>`).join('')+'</div>';return null;}
};
function setBang(){if(bikes['92'])bikes['92'].en.setF(bangM==='bang'?[0,66,0,66]:[0,180,180,0]);}

/* ================= interfaccia ================= */
const ic={play:'<path d="M7 5l12 7-12 7z" fill="currentColor"/>',pause:'<path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor"/>'};
let voice=false,speaking=false;const vOK='speechSynthesis'in window;if(!vOK)$('voc').hidden=true;
function setPlay(p){playing=p;if(p)hand=false;$('play').innerHTML=`<svg viewBox="0 0 24 24">${p?ic.pause:ic.play}</svg>`;$('play').setAttribute('aria-label',p?'Pausa':'Riproduci');if(!p&&voice)speechSynthesis.cancel();}
function say(){if(!voice||!vOK)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(chap().ti+'. '+chap().tx);u.lang='it-IT';const v=speechSynthesis.getVoices().filter(v=>v.lang.startsWith('it'));if(v[0])u.voice=v.find(x=>/natural|premium|enhanced|google/i.test(x.name))||v[0];u.rate=1.02;speaking=true;const my=ci+kind;u.onend=u.onerror=()=>{if(my===ci+kind)speaking=false;};speechSynthesis.speak(u);}
const dur=c=>Math.max(c.dur||0,3.5+c.tx.split(' ').length/2.7);
let busy=false;
async function goto(i,k=kind){if(busy)return;const n=CH[k].length;i=(i+n)%n;const s=CH[k][i].scene||(k==='x'?'26':k),need=(s==='fila'||s==='motori'?ORDER:B[s]?[s]:[]).filter(x=>!bikes[x]);
  if(need.length){busy=true;$('wait').hidden=false;for(const x of need){$('wait').textContent='Preparo la '+KN[x][1]+' del '+KN[x][0];await new Promise(r=>setTimeout(r,30));getBike(x);}$('wait').hidden=true;busy=false;last=performance.now();}
  if(k!==kind){S.v=0;S.gear=1;S.rpm=0;sh=0;nx=0;S.lean=0;}kind=k;ci=i;ct=0;forced=0;hand=false;mode='video';const old=scene;setScene(s);listen=null;if(k==='92'){bangM='bang';setBang();}const J=old!==s;if(J){S.brk=0;for(const i in bikes)bikes[i].ch.cool();}apply();if(J){camera(0,true);cutV=chap().cut||chap().full||s==='fila'?1.02:0;}say();}
function apply(){doc.body.dataset.mode=mode;const c=chap();for(const b of doc.querySelectorAll('#kind button'))b.setAttribute('aria-pressed',b.dataset.k===(mode==='free'?cur:kind));$('mvid').setAttribute('aria-pressed',mode==='video');$('mdrv').setAttribute('aria-pressed',mode==='free');closeCard();U.az=U.el=U.px=U.py=0;U.z=1;
  if(mode==='video'){$('ti').textContent=c.ti;$('tx').textContent=c.tx;$('n').textContent=`${ci+1} di ${CH[kind].length}`;foc=c.foc?[...c.foc]:null;setTags(c.lab||[]);S.slow=c.slow||30;X.innerHTML='';exU=c.ex?EX[c.ex]():null;X.hidden=!c.ex;$('hud').hidden=!c.v||kind==='x';
    const sg=$('seg');if(sg.k!==kind){sg.k=kind;sg.innerHTML=CH[kind].map(q=>`<button aria-label="${q.ti}" title="${q.ti}"><i><u></u></i></button>`).join('');[...sg.children].forEach((b,i)=>b.onclick=()=>{goto(i);setPlay(true);});}
  }else{X.hidden=true;exU=null;$('hud').hidden=false;chips();pick(sel);}layout();}
function chips(){$('sys').innerHTML='<button data-s="">Tutto</button>'+SYS[cur].map(([k,n])=>`<button data-s="${k}">${n}</button>`).join('');for(const b of $('sys').children)b.onclick=()=>{U.az=U.el=U.px=U.py=0;U.z=1;pick(b.dataset.s||null);b.scrollIntoView({inline:'center',block:'nearest',behavior:'smooth'});};}
function pick(s){const r=s&&SYS[cur].find(q=>q[0]===s);sel=r?s:null;for(const b of $('sys').children)b.setAttribute('aria-pressed',(b.dataset.s||null)===sel);closeCard();foc=r?r[2]:null;setTags(r?r[3]:[]);S.slow=sel==='motore'?320:sel==='cambio'?120:sel==='scarico'?200:26;}
function free_(){if(busy)return;mode='free';if(vOK)speechSynthesis.cancel();listen=null;if(kind==='x'||!B[scene]){kind=B[scene]?scene:'26';ci=0;setScene(kind);}sel=null;hand=false;$('seg').k=0;apply();}
$('kind').innerHTML=[...ORDER,'x'].map(k=>`<button data-k="${k}" aria-pressed="false"><b>${KN[k][0]}</b>${KN[k][1]}</button>`).join('');
for(const b of doc.querySelectorAll('#kind button'))b.onclick=async()=>{const k=b.dataset.k,f=mode==='free';if(k===kind&&!f){goto(0);return;}await goto(0,k);if(f&&k!=='x')free_();else setPlay(true);};
$('mvid').onclick=()=>{goto(ci);setPlay(true);};$('mdrv').onclick=free_;
$('play').onclick=()=>{const p=!playing;setPlay(p);if(p){say();closeCard();}};$('prev').onclick=()=>goto(ci-1);$('next').onclick=()=>goto(ci+1);
$('voc').onclick=()=>{voice=!voice;$('voc').setAttribute('aria-pressed',voice);if(voice){setPlay(true);say();}else speechSynthesis.cancel();};
const SL=[[1,'1×'],[.5,'2×'],[3,'⅓×']];let si=0;$('slow').onclick=()=>{si=(si+1)%3;slowU=SL[si][0];$('slow').firstChild.textContent=SL[si][1];};
const hold=(id,k)=>{const b=$(id);const on=e=>{e.preventDefault();pedal[k]=1;b.classList.add('on');try{b.setPointerCapture(e.pointerId)}catch{}},off=()=>{pedal[k]=0;b.classList.remove('on')};b.addEventListener('pointerdown',on);for(const v of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(v,off);b.addEventListener('contextmenu',e=>e.preventDefault());};hold('gas','t');hold('brk','b');
const st=$('str');st.oninput=()=>pedal.s=st.value/100;for(const v of['pointerup','change','touchend'])st.addEventListener(v,()=>{st.value=0;pedal.s=0;});
const KM={ArrowUp:['t',1],w:['t',1],ArrowDown:['b',1],s:['b',1],ArrowLeft:['s',-1],a:['s',-1],ArrowRight:['s',1],d:['s',1]};
addEventListener('keydown',e=>{if(e.target.matches('input'))return;if(mode==='free'&&KM[e.key]){pedal[KM[e.key][0]]=KM[e.key][1];e.preventDefault();}else if(mode==='video'){if(e.key===' '&&e.target.tagName!=='BUTTON'){$('play').click();e.preventDefault();}if(e.key==='ArrowRight')$('next').click();if(e.key==='ArrowLeft')$('prev').click();}});addEventListener('keyup',e=>{if(KM[e.key])pedal[KM[e.key][0]]=0;});
{const cv=$('gl'),pt=new Map();let pd=0,mx=0,my=0;cv.addEventListener('pointerdown',e=>{pt.set(e.pointerId,[e.clientX,e.clientY]);cv.setPointerCapture(e.pointerId);pd=0;});
 cv.addEventListener('pointermove',e=>{const p=pt.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];p[0]=e.clientX;p[1]=e.clientY;if(pt.size===1){if(e.shiftKey||e.buttons===2){U.px+=dx/H*.5;U.py+=dy/H*.5;}else{U.az-=dx*.0062;U.el=clamp(U.el+dy*.005,-C.el-.12,1.45-C.el);}}else if(pt.size===2){const[a,b]=[...pt.values()];const d=Math.hypot(a[0]-b[0],a[1]-b[1]),x=(a[0]+b[0])/2,y=(a[1]+b[1])/2;if(pd){U.z=clamp(U.z*pd/d,.18,2.6);U.px=clamp(U.px+(x-mx)/H*.45,-.6,.6);U.py=clamp(U.py+(y-my)/H*.45,-.5,.5);}pd=d;mx=x;my=y;}});
 for(const v of['pointerup','pointercancel'])cv.addEventListener(v,e=>{pt.delete(e.pointerId);pd=0;});cv.addEventListener('wheel',e=>{e.preventDefault();U.z=clamp(U.z*Math.exp(e.deltaY*.0011),.18,2.6);},{passive:false});cv.addEventListener('contextmenu',e=>e.preventDefault());cv.addEventListener('dblclick',()=>{U.az=U.el=U.px=U.py=0;U.z=1;});}

/* ================= suono: un ciclo di 720° con un colpo per ogni scoppio ================= */
let au=null;function setSnd(on){if(!au){try{au=mkAudio();}catch{return;}}au.on=on;au.c.resume();$('snd').setAttribute('aria-pressed',on);}
$('snd').onclick=()=>setSnd(!(au&&au.on));
function mkAudio(){const c=new(window.AudioContext||webkitAudioContext)(),m=c.createGain();m.gain.value=0;const cp=c.createDynamicsCompressor();cp.threshold.value=-16;m.connect(cp).connect(c.destination);const lp=c.createBiquadFilter();lp.type='lowpass';lp.Q.value=.9;const pk=c.createBiquadFilter();pk.type='peaking';pk.gain.value=7;pk.Q.value=1.1;const hp=c.createBiquadFilter();hp.type='highpass';hp.frequency.value=45;pk.connect(lp).connect(hp).connect(m);
 const T=.04;let src=null,key='';const build=(f,two)=>{const N=Math.round(c.sampleRate*T),b=c.createBuffer(1,N,c.sampleRate),d=b.getChannelData(0),am=[1,.84,.95,.78,.9,.8,.97,.85];f.forEach((a,i)=>{const s=Math.round(a/720*N),tau=N*(two?.026:.040),w=TAU/(N*(two?.040:.062));for(let j=0;j<N*.5;j++){const e=Math.exp(-j/tau)*(1-Math.exp(-j/6));d[(s+j)%N]+=am[i%8]*e*(Math.sin(w*j)*.9+Math.sin(w*2.7*j)*.35+(two?.30:.16)*(((Math.sin(j*127.1+i*31.7)*43758.5)%1)));}});let M=0,q=0;for(const x of d)q+=x/N;for(let i=0;i<N;i++){d[i]-=q;M=Math.max(M,Math.abs(d[i]));}for(let i=0;i<N;i++)d[i]/=M*1.6;return b;};
 return{c,on:false,up(){const k=listen?listen.k:cur==='92'&&bangM!=='bang'?'92s':cur;if(k!==key){key=k;if(src){src.stop();src.disconnect();}src=c.createBufferSource();src.buffer=build(FIR[k][0],FIR[k][1]);src.loop=true;src.connect(pk);src.start();}
  const t=c.currentTime,s=(p,v)=>p.setTargetAtTime(v,t,.03);const live=this.on&&S.rpm>50&&(playing||mode==='free')&&!doc.hidden&&scene!=='fila'&&scene!=='ovale'&&(scene!=='motori'||listen);s(m.gain,live?(listen?.42:.22+.24*S.thr)*(S.cut>0?.35:1):0);s(src.playbackRate,Math.max(.2,S.rpm/3000));s(lp.frequency,700+S.rpm*.26+(listen?1500:S.thr*2200));s(pk.frequency,260+S.rpm*(FIR[k][1]?.11:.07));}};}

/* ================= ciclo ================= */
let hT=0;function hud(dt){hT-=dt;if(hT>0)return;hT=.1;$('hv').textContent=Math.round(S.v*3.6);$('h1').textContent=(Math.round(S.rpm/100)*100).toLocaleString('it-IT',{useGrouping:'always'});$('h2').textContent=S.v<.3?'N':S.gear;$('h3').textContent=Math.round(Math.abs(S.lean))+'°';$('hs').textContent=Math.round(S.slow)+'×';}
const I4=new THREE.Matrix4();
function step(dt,snap){const vid=mode==='video',run=playing||!vid;if(vid&&run&&!busy){ct+=dt;if(ct>dur(chap())&&!(voice&&speaking&&ct<90)&&!listen){if(ci<CH[kind].length-1)goto(ci+1);else setPlay(false);}}
  const rd=playing||mode!=='video'?dt:0;sim(rd);const c=chap(),one=!!B[scene];
  if(vid&&(c.full||scene==='fila'))cutT=1.02;else if(vid&&c.cut)cutT=lerp(1.02,0,smoothE(clamp((ct-1.4)/3.2)));else cutT=!vid&&(!sel||['telaio','aero','sosp','freni','scarico'].includes(sel))?1.02:0;if(RED&&vid&&c.cut)cutT=0;cutV=snap||(c.cut&&vid)?cutT:lerp(cutV,cutT,Math.min(1,dt*4));if(Math.abs(cutV-cutT)<.002)cutV=cutT;
  const cv=cutV>.95?3:cutV*.30;uCutOn.value=cutV>.95?0:1;S.hl=foc&&foc.includes('cambio')?1:.0;
  const act=scene==='fila'||scene==='motori'?ORDER.map(k=>bikes[k]):one?[bikes[cur]]:[];
  if(one)pose(bikes[cur]);else if(scene==='fila')for(const o of act){o.bk.position.y=-.018;o.bk.rotation.z=0;}
  for(const o of act){o.rig.updateMatrixWorld(true);if(o.eg.visible)o.en.update(S,rd);if(scene!=='motori'){o.ch.update(S,rd);}for(const a of o.arr){a.m.opacity=S.arr*.95;a.g.visible=S.arr>.02;}}
  setCut(cv,one?bikes[cur].bk.matrixWorld:I4);if(one||scene==='fila')for(const o of act){o.bo.update(S,o.bk.matrixWorld);}
  if(scene==='duello')for(const e of duo.e)e.update(S,rd);if(scene==='ovale')ova.o.update(S);
  levels(snap?1:dt);if(one)bikes[cur].F.update(S,rd,flowLev);if(scene==='duello')duo.F.update(S,rd,flowLev);
  dossi.forEach((m,i)=>{m.visible=S.bump>.02&&one;m.material.opacity=S.bump;m.scale.y=Math.max(.01,S.bump);m.position.x=(((-S.dist)%BUMP)+BUMP)%BUMP+(i-1.5)*BUMP;});
  camera(dt,snap);hud(dt);if(exU)exU();if(vid)[...$('seg').children].forEach((b,i)=>{b.firstChild.firstChild.style.width=i<ci?'100%':i>ci?'0':clamp(ct/dur(chap()))*100+'%';b.classList.toggle('cur',i===ci);});if(au)au.up();}
let last=performance.now();setScene('26');layout();addEventListener('resize',layout);new ResizeObserver(layout).observe($('panel'));
apply();setPlay(playing);step(.016,true);R.shadowMap.needsUpdate=true;R.compile(sc,cam);R.render(sc,cam);placeTags();await prog(100,'Pronta');$('load').classList.add('done');setTimeout(()=>$('load').remove(),900);
let slowF=0,nF=0,run=true;function loop(t){requestAnimationFrame(loop);if(!run)return;const raw=(t-last)/1000;last=t;if(doc.hidden)return;const dt=Math.min(.05,Math.max(.001,raw));{const f=scene==='fila'?8:mob?2:1;R.shadowMap.autoUpdate=false;R.shadowMap.needsUpdate=nF%f===0;}step(dt);R.render(sc,cam);placeTags();
  if(++nF>40&&raw<.5){slowF=slowF*.95+raw*.05;if(slowF>.034&&dpr>1&&nF%50===0){dpr=Math.max(1,dpr-.25);R.setPixelRatio(dpr);layout();}}}
requestAnimationFrame(loop);
