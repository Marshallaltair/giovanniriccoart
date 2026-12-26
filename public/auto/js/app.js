import {THREE,V,cutPlane,uCutOn,clamp,lerp,sstep,TAU,allMats,curve,mesh,reg} from './kit.js';
import {buildBody,buildFloor,AXF,WR} from './body.js';
import {buildChassis} from './chassis.js';
import {buildGas} from './gas.js';
import {buildEv} from './ev.js';
import {buildMetano,buildH2} from './extra.js';
import {buildF1,F1G,F1FD} from './f1.js';
import {SYS,LAB,CH,PHN} from './data.js';
const $=i=>document.getElementById(i),doc=document,mob=matchMedia('(pointer:coarse)').matches,RED=matchMedia('(prefers-reduced-motion:reduce)').matches;
const tick=()=>new Promise(r=>setTimeout(r,0)),prog=(p,t)=>{$('bar').style.width=p+'%';$('pct').textContent=t;return tick();};

/* ================= scena ================= */
const R=new THREE.WebGLRenderer({canvas:$('gl'),antialias:true,powerPreference:'high-performance'});
let dpr=Math.min(devicePixelRatio||1,mob?1.75:2);R.setPixelRatio(dpr);R.localClippingEnabled=true;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.0;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
const BG=0x202326,sc=new THREE.Scene();sc.background=new THREE.Color(BG);const cam=new THREE.PerspectiveCamera(26,1,.05,80);
function studio(){const s=new THREE.Scene();const bx=(c,i,w,h,d,x,y,z)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(i)}));m.position.set(x,y,z);s.add(m);};
  s.add(new THREE.Mesh(new THREE.SphereGeometry(20,24,12),new THREE.MeshBasicMaterial({color:0x33383c,side:THREE.BackSide})));bx(0x26282a,1,40,.1,40,0,-3,0);
  bx(0xffffff,5.5,9,.1,2.4,0,8,0);bx(0xfff1de,4.2,8,1.6,.1,2,4.5,11);bx(0xdce9ff,3.4,10,1.1,.1,-1,4,-11);bx(0xffffff,3,.1,2.2,7,13,4,1);bx(0xffffff,2.2,.1,2.5,6,-13,4,-1);return s;}
{const p=new THREE.PMREMGenerator(R);sc.environment=p.fromScene(studio(),.02).texture;sc.environmentIntensity=.82;}
const key=new THREE.DirectionalLight(0xfff3e4,2.5);key.position.set(2.6,5.4,4.6);key.castShadow=true;key.shadow.mapSize.set(mob?1536:2048,mob?1536:2048);{const c=key.shadow.camera;c.left=-3.4;c.right=3.4;c.top=2.6;c.bottom=-2.4;c.near=2;c.far=13;}key.shadow.bias=-.0004;key.shadow.normalBias=.012;key.shadow.radius=3;sc.add(key);
const rim=new THREE.DirectionalLight(0xcfe0ff,1.1);rim.position.set(-4,3.5,-5);sc.add(rim);const front=new THREE.DirectionalLight(0xffffff,.7);front.position.set(-1,1.2,7);sc.add(front);
const G={dist:{value:0},on:{value:1},bg:{value:new THREE.Color(BG)},bump:{value:0}};
const ground=new THREE.Mesh(new THREE.PlaneGeometry(90,90).rotateX(-Math.PI/2),new THREE.ShaderMaterial({uniforms:G,vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 p;uniform float dist,on;uniform vec3 bg;float aa(float d){float f=fwidth(d);return 1.-smoothstep(-f,f,d);}
 void main(){float r=length(p.xz*vec2(.62,1.));vec3 c=mix(vec3(.105,.112,.118),bg,smoothstep(.6,8.5,r));
 float x=p.x+dist;float dash=aa(abs(p.z-1.95)-.06)*aa(abs(mod(x,3.)-1.5)-.75)+aa(abs(p.z+1.95)-.06);
 float grain=fract(sin(dot(floor(vec2(x,p.z)*90.),vec2(12.98,78.2)))*43758.5);c*=.97+.06*grain*smoothstep(14.,2.,r);
 c=mix(c,vec3(.52,.53,.53),dash*.55*smoothstep(13.,4.,abs(p.x)*.8));gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`}));ground.position.y=-.002;sc.add(ground);
const shp=new THREE.Mesh(new THREE.PlaneGeometry(9,7).rotateX(-Math.PI/2),new THREE.ShadowMaterial({opacity:.42}));shp.receiveShadow=true;shp.renderOrder=-1;sc.add(shp);

/* ================= flussi ================= */
class Flows{constructor(l,parent){this.l=l;let n=0;for(const f of l){f.i=n;n+=f.n;f.o=Math.random();f.a=0;const L=160;f.lut=new Float32Array((L+1)*3);f.c.getSpacedPoints(L).forEach((p,i)=>p.toArray(f.lut,i*3));f.len=f.c.getLength();f.C=new THREE.Color(f.col);f.C2=f.col2!=null?new THREE.Color(f.col2):null;f.j=[...Array(f.n)].map(()=>[(Math.random()-.5)*2,(Math.random()-.5)*2,(Math.random()-.5)*2]);}
  this.n=n;const g=this.g=new THREE.BufferGeometry();for(const[k,s]of[['position',3],['color',4],['size',1]])g.setAttribute(k,new THREE.BufferAttribute(new Float32Array(n*s),s).setUsage(THREE.DynamicDrawUsage));
  this.m=new THREE.ShaderMaterial({uniforms:{h:{value:1}},transparent:true,depthWrite:false,vertexShader:'attribute vec4 color;attribute float size;varying vec4 c;uniform float h;void main(){c=color;vec4 q=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*q;gl_PointSize=color.a<.01?0.:max(2.2,size*h/-q.z);}',
   fragmentShader:'varying vec4 c;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.||c.a<.01)discard;float k=smoothstep(1.,.55,r);gl_FragColor=vec4(mix(c.rgb,vec3(1.),smoothstep(.6,.0,r)*.55),c.a*k);\n#include <colorspace_fragment>\n}'});
  this.p=new THREE.Points(g,this.m);this.p.frustumCulled=false;this.p.renderOrder=10;parent.add(this.p);}
 update(S,dt,lev){const P=this.g.attributes.position.array,C=this.g.attributes.color.array,Z=this.g.attributes.size.array;
  for(const f of this.l){const on=clamp(f.on(S))*lev(f.sys);f.a+=(on-f.a)*Math.min(1,dt*(f.n<30?14:6));f.o=(f.o+f.v(S)*dt/f.len)%1;const L=f.lut,N=160;
   for(let k=0;k<f.n;k++){const q=f.i+k;let u=(k/f.n+f.o)%1;if(u<0)u+=1;if(f.rev)u=1-u;const x=u*N,i=Math.min(N-1,x|0),t=x-i,a=i*3,j=f.j[k],s=f.spread||0;P[q*3]=L[a]+(L[a+3]-L[a])*t;P[q*3+1]=L[a+1]+(L[a+4]-L[a+1])*t+j[1]*s;P[q*3+2]=L[a+2]+(L[a+5]-L[a+2])*t+j[2]*s;
    const c=f.C,d=f.C2||c;const w=f.C2?u:0;C[q*4]=lerp(c.r,d.r,w);C[q*4+1]=lerp(c.g,d.g,w);C[q*4+2]=lerp(c.b,d.b,w);C[q*4+3]=f.a*Math.min(1,u*14,(1-u)*14)*.95;Z[q]=f.size;}}
  for(const k in this.g.attributes)this.g.attributes[k].needsUpdate=true;}}

/* ================= costruzione ================= */
const car=new THREE.Group();sc.add(car);await prog(12,'Carrozzeria');
const G5={};for(const k of['g','e','m','h','f']){G5[k]=new THREE.Group();G5[k].visible=false;}const gR=new THREE.Group();car.add(gR);car.add(...Object.values(G5));// gR: carrozzeria e telaio stradale
const body=buildBody(gR);await prog(34,'Ruote, sterzo e freni');const fC=[];const ch=buildChassis(gR,fC);const FC=new Flows(fC,gR);await prog(52,'Motore a benzina');
const casters=[],grab=o=>o.traverse(o=>{if(o.isMesh&&o.castShadow)casters.push(o);});
const fG=[],FL={},CAR={};
// ogni auto si monta la prima volta che viene scelta
const BUILD={
 g(){const f=[];CAR.g=buildGas(G5.g,f);buildFloor(G5.g,'g');FL.g=new Flows(f,G5.g);grab(G5.g);},
 m(){ensure('g');const f=[];CAR.m=buildMetano(G5.m,f);FL.m=new Flows(f,G5.m);grab(G5.m);},
 e(){const f=[];CAR.e=buildEv(G5.e,f);buildFloor(G5.e,'e');FL.e=new Flows(f,G5.e);grab(G5.e);},
 h(){const f=[];const v=buildEv(G5.h,f,{h2:true}),x=buildH2(G5.h,f);CAR.h={update(S,dt){v.update(S,dt);x.update(S,dt);}};buildFloor(G5.h,'h');FL.h=new Flows(f,G5.h);grab(G5.h);},
 f(){const f=[];CAR.f=buildF1(G5.f,f);FL.f=new Flows(f,G5.f);grab(G5.f);}};
const ensure=k=>{if(!CAR[k])BUILD[k]();};ensure('g');grab(gR);await prog(88,'Ultimi collegamenti');
// coni dei sensori e auto davanti
const adas=new THREE.Group();sc.add(adas);const aU={t:{value:0},a:{value:0},d:{value:20}};
const fan=(x,y,z,a,r,col,dir=1,speed=2.2,rep=1.1)=>{const g=new THREE.CircleGeometry(r,48,-a/2,a);g.rotateX(-Math.PI/2);if(dir<0)g.rotateY(Math.PI);const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{...aU,c:{value:new THREE.Color(col)},r:{value:r},s:{value:speed},k:{value:rep}},vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',fragmentShader:'varying vec3 p;uniform vec3 c;uniform float t,a,r,s,k;void main(){float d=length(p.xz);float w=fract(d*k-t*s);float e=smoothstep(.0,.08,w)*smoothstep(.35,.1,w);gl_FragColor=vec4(c,a*(.13+.5*e)*smoothstep(r,r*.25,d));\n#include <colorspace_fragment>\n}'});const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.renderOrder=12;adas.add(o);};
fan(2.12,.375,0,.42,12,0x5fe0ff);fan(.6,.62,0,.95,9,0xffffff,1,1.3,.7);for(const z of[-.55,.55])fan(2.0,.45,z,1.5,1.5,0x9be28a,1,2,3);for(const z of[-.55,.55])fan(-2.05,.48,z,1.5,1.5,0x9be28a,-1,2,3);
const lead=new THREE.Group();sc.add(lead);const lm=new THREE.MeshStandardMaterial({color:0x9aa6ae,roughness:.4,metalness:.3,transparent:true,opacity:.0,depthWrite:true});for(const g of[body.geo,body.geo2]){const m=new THREE.Mesh(g,lm);lead.add(m);}const lb=new THREE.MeshBasicMaterial({color:0xff2a14,transparent:true,opacity:0});for(const z of[-.55,.55]){const m=new THREE.Mesh(new THREE.BoxGeometry(.03,.05,.42),lb);m.position.set(-2.17,.81,z);lead.add(m);}
await prog(94,'Luci');

/* ================= stato e simulazione ================= */
const RG=[34/14,29/19,25/23,21/27,18/30].map(r=>r*1.4),FD=3.7,MASS={g:1450,m:1560,e:1750,h:1900,f:850},ICE=()=>kind==='g'||kind==='m';
const S={v:0,rpm:0,gear:1,thr:0,brk:0,fric:0,steer:0,on:0,key:0,start:0,crank:0,dcrank:0,dang:0,din:0,dout:0,clutch:0,pw:0,el:0,soc:.72,charge:0,postVis:false,lights:0,fan:0,air:0,fuel:0,pump:0,hl:1,shift:0,dist:0,slow:30,su:1,fieldArrow:false,cng:0,fill:0,cell:0,fc:0,bt:0,h2:.8,kw:0,ice:0,aero:0,wind:0,cooling:0,boost:0,nw:1,bumpA:0,t:0,
 ph:(i,k)=>{const o=[0,3,1,2][i]*Math.PI;return Math.floor((((S.crank-o)%(4*Math.PI)+4*Math.PI)%(4*Math.PI))/Math.PI)===k?1:0;},p6:(j,k)=>{const o=[-Math.PI/4,Math.PI*4/3-Math.PI/4,Math.PI*2/3-Math.PI/4+TAU][j];return Math.floor((((S.crank-o)%(4*Math.PI)+4*Math.PI)%(4*Math.PI))/Math.PI)===k?1:0;},ign:i=>{const o=[0,3,1,2][i]*Math.PI,t=((S.crank-o)%(4*Math.PI)+4*Math.PI)%(4*Math.PI);return t>4.6&&t<6.6?1:0;},
 bump:w=>{const x=S.dist+(w.front?AXF:-AXF);const n=.004*Math.sin(x*5.1+w.s)*sstep(1,8,S.v);const b=((x*.55+(w.s>0?0:.5))%1+1)%1;return n+S.bumpA*.062*Math.pow(Math.sin(Math.PI*clamp(b/.42)),2);}};
let kind='g',mode='video',ci=0,ct=0,playing=!RED,cap=-1,pedal={t:0,b:0,s:0},handCrank=false,slowU=1,sel=null,dcMode=0,leadD=14,forced=0;
const chap=()=>CH[kind][ci];
let bif=0,aeroM=0;
function simF(dt){const c=chap(),drive=mode==='video',t=ct;S.su=slowU;let vt=(c.v||0)/3.6,steer=0,thr=0,brk=0,lapA=0;
  S.key=1;S.start=0;S.wind=lerp(S.wind,(drive&&c.wind)||(!drive&&(sel==='f1aero'))?1:0,Math.min(1,dt*2));S.cooling=drive?!!c.cooling:sel==='f1cool';
  if(drive){S.on=c.on===0?0:1;if(c.start){const z=t%14;S.start=z>2&&z<5?1:0;S.on=z>5?1:0;vt=0;}
    if(c.lap){const z=(t+1.2)%16;lapA=z<10.4?(z>8.6?2:1):z<12.8?-1:0;steer=z>12.4&&z<15?Math.sin((z-12.4)/2.6*Math.PI)*.8:0;vt=z<10.4?95:20;if(forced){vt=[0,14,24,33,42,52,62,72,84][forced];lapA=S.v>vt?-1:1;steer=0;}}
    if(c.brk5){const z=t%8;vt=z<5?80:18;}
    if(c.weave)steer=Math.sin(t*.8)*c.weave;S.bumpA=lerp(S.bumpA,c.bump?.8:0,Math.min(1,dt*3));
    const e=vt-S.v;if(vt||S.v>.1){thr=e>1?1:e>-1.5?.35+e*.2:0;brk=e<-3?clamp(-e/14,.15,1):0;}
    const auto=c.lap||c.wind?(aeroM===0?(c.lap?S.v>58&&brk<.05&&steer<.1:(t%8)>4):aeroM===2):0;S.aero=lerp(S.aero,auto?1:0,Math.min(1,dt*5));
  }else{S.on=1;thr=pedal.t;brk=pedal.b;steer=pedal.s;S.bumpA=0;S.aero=lerp(S.aero,S.v>58&&brk<.05&&Math.abs(steer)<.1?1:0,Math.min(1,dt*5));}
  S.thr=lerp(S.thr,S.on?thr:0,Math.min(1,dt*14));S.brk=lerp(S.brk,brk,Math.min(1,dt*14));S.steer=lerp(S.steer,steer*(1-.6*clamp(S.v/70)),Math.min(1,dt*5));
  const kmh=S.v*3.6;let k=0;if(S.on){if(S.brk>.08&&S.v>6)k=-350*clamp(S.v/20);else if(lapA===2&&S.thr>.5)k=-200;else if(S.thr>.15&&S.soc>.06)k=350*S.thr*clamp((345-kmh)/55)*clamp(S.v/8+.2);}
  S.kw=lerp(S.kw,k,Math.min(1,dt*10));S.pw=S.kw;S.ice=lerp(S.ice,S.on*S.thr*400*clamp((S.rpm-3000)/6500,.15,1),Math.min(1,dt*8));S.soc=clamp(S.soc-S.kw*dt/4000,.04,1);
  const drag=(1.05-.30*S.aero)*S.v*S.v+250*(S.v>.2),P=(S.ice+S.kw*(S.kw<0?.95:1))*1000*.95,g=17+S.v*.12;let a=S.on||S.v>.1?clamp((S.brk>.08?0:P)/Math.max(S.v,6),-20*850,g*850)/850-drag/850-S.brk*(20+S.v*.36):0;if(S.shift>0&&a>0)a*=.8;
  if(!drive&&S.v>94&&a>0)a=0;S.v=Math.max(0,S.v+a*dt);if(S.v<.15&&!thr&&!vt)S.v=0;S.a=a;S.fric=S.brk;
  const wr=S.v/.355,rt=n=>F1G[n-1][0]/F1G[n-1][1]*F1FD,re=wr*rt(S.gear)*9.549;
  if(S.shift<=0){let n=S.gear;if(re>11300&&S.gear<8)n++;else if(re<(S.thr>.3?6900:8200)&&S.gear>1&&wr*rt(S.gear-1)*9.549<11000)n--;if(forced&&c.lap)n=S.gear+Math.sign(forced-S.gear);if(n!==S.gear){S.gear=n;S.shift=.13;}}else S.shift-=dt;
  const tg=!S.on?(S.start?900:0):Math.max(4200+S.thr*2500*(S.v<6),re);S.rpm=lerp(S.rpm,tg,Math.min(1,dt*16));if(!S.on&&!S.start&&S.rpm<30)S.rpm=0;
  const sl=1/(S.slow*slowU);S.dang=wr*dt*sl;S.dcrank=handCrank?0:S.rpm/9.549*dt*sl;S.crank+=S.dcrank;S.dout=S.dang*F1FD;S.din=S.dout*F1G[S.gear-1][0]/F1G[S.gear-1][1];S.clutch=0;
  S.air=S.on*(.15+S.rpm/11000*(.3+S.thr));S.fuel=S.on*(.05+S.thr*S.rpm/9000);S.pump=S.rpm/7000;S.boost=lerp(S.boost,S.on*S.thr,Math.min(1,dt*2.2));S.lights=0;
  S.dist+=S.v*dt*sl*2.2;G.dist.value=S.dist%3000;S.adas=0;S.leadA=0;S.charge=0;S.postVis=false;
}
function sim(dt){
  if(kind==='f'){S.t+=dt;simF(dt);return;}S.su=slowU;
  S.t+=dt;const c=chap();let vt=0,steer=0,drive=mode==='video';S.charge=0;S.postVis=false;S.fieldArrow=false;let bumpT=0,aebA=0,acc=null;
  if(drive){const t=ct;vt=(c.v||0)/3.6;S.key=c.on===0?0:1;S.on=lerp(S.on,c.on===0?0:1,c.start?0:1);S.lights=c.lights?1:0;
    if(c.start){const z=t%14;S.key=z>1?1:0;S.start=z>1.8&&z<5&&ICE()?1:0;S.on=z>5?1:0;vt=0;}else S.start=0;
    if(c.gears){const z=(t+2)%24;vt=z<15?lerp(3,29,z/15):lerp(29,3,(z-15)/9);if(forced)vt=[0,4,8,13,19,26][forced];}
    if(c.brakes){const z=t%8;vt=z<4?22:0;acc=z<4?5:-7.5;}
    if(c.regen){const z=t%9;vt=z<4?17:z<8.4?2:0;acc=z<4?3.2:-2.6;}
    if(c.puls){const z=t%9;vt=(c.v/3.6)*(z<6?1.5:.4);acc=z<6?1.5:-1.6;}
    if(c.weave)steer=Math.sin(t*.8)*c.weave;if(c.bump)bumpT=1;S.fieldArrow=!!c.arrow;
    if(c.charge){S.on=0;S.key=1;vt=0;S.postVis=true;S.charge=t>1?(dcMode?2:1):0;}
    S.cell=c.cell?1:0;S.fill=c.fill&&t>1.5?1:0;if(c.fill){S.on=0;vt=0;S.postVis=true;}
    if(c.aeb){const z=t%9;vt=16;aebA=1;const T=[9.5,9.5,5.6];leadD=z<3?lerp(leadD,9.5,dt*2):z<6?Math.max(4.9,leadD-dt*2.1):leadD+dt*1.2;S.leadB=z>3&&z<6?1:0;if(z>3.9&&z<6.3){vt=0;acc=-7;}else acc=3.5;S.aeb=z>3.9&&z<6.3;}
  }else{S.key=1;S.on=1;S.start=0;S.lights=1;S.cell=sel==='pila'&&0;S.fill=0;}
  if(kind==='m'){const e=c.ex==='bifuel'&&drive;S.cng=e?(bif===0?((ct%10)>3.5?1:0):bif===1?1:0):sel==='benzina'&&!drive?0:1;}else S.cng=0;
  // dinamica
  let a;if(drive){const lim=acc!=null?Math.abs(acc):3;a=clamp((vt-S.v)*1.6,-lim,lim);if(!S.on&&!S.charge&&S.v<.05)a=0;const load=(a+.0004*S.v*S.v+.12*(S.v>.5?1:0))/3.4;S.thr=lerp(S.thr,a>-.3?clamp(load+.03*(S.v>1)):0,dt*6);S.brk=lerp(S.brk,a<-.6?clamp(-a/7.5):0,dt*7);if(S.v<.1&&vt===0){S.brk=lerp(S.brk,0,dt*2);S.thr=0;}}
  else{S.thr=lerp(S.thr,pedal.t,dt*7);S.brk=lerp(S.brk,pedal.b,dt*9);const am=Math.min(!ICE()?4.6:3.6,(!ICE()?120:95)*1000/MASS[kind]/Math.max(S.v,3));a=S.thr*am-S.brk*8.2-.0004*S.v*S.v-.10*(S.v>.1)-(S.thr<.05?(!ICE()?1.3:.45)*(S.v>.4):0);if(S.v>=46&&a>0)a=0;steer=pedal.s;}
  S.v=Math.max(0,S.v+a*dt);if(!pedal.t&&mode!=='video'&&S.v<.12)S.v=0;S.steer=lerp(S.steer,steer,Math.min(1,dt*4));S.bumpA=lerp(S.bumpA,bumpT,Math.min(1,dt*3));S.a=a;
  const F=MASS[kind]*(S.v>.05?a:Math.max(0,a))+.42*S.v*S.v+(S.v>.1?190:0),P=F*S.v/1000;
  if(!ICE()){const reg=S.v>2?Math.max(P,kind==='h'?-30:-62):P*sstep(.3,2,S.v);S.pw=lerp(S.pw,S.on?clamp(P>0?P/.9+.4:reg*.88,-60,150):0,Math.min(1,dt*8));S.fric=P<-1?clamp((P-reg)/Math.min(-1,P))*S.brk+(S.v<2?S.brk*.8:0):S.brk*(S.v<2?1:0);if(kind==='h'){const load=S.on*Math.max(0,S.pw)+3*S.on;const want=clamp(S.pw<-1?4:load*.92,0,128);S.fc=lerp(S.fc,S.charge?0:want,Math.min(1,dt*.9));S.bt=S.on*(S.pw-S.fc+3*(S.pw>0));S.h2=clamp(S.h2-S.fc*dt*1.3e-5+(S.fill?dt*.03:0),.05,1);}S.soc=clamp(S.soc-(kind==='h'?0:S.pw)*dt*2.2e-5+(S.charge?dt*(S.charge===2?.012:.002):0),.08,.98);}
  else{S.pw=Math.max(0,P);S.fric=S.brk;}
  // cambio automatico simulato
  const sl=1/(S.slow*slowU);const wr=S.v/WR;S.dang=wr*dt*sl;
  if(ICE()){const r=RG[S.gear-1]*FD,re=wr*r*9.549;if(S.shift<=0){let n=S.gear;if(re>2300+S.thr*2300&&S.gear<5)n++;else if(re<1350&&S.gear>1)n--;if(forced&&c.gears&&drive)n=S.gear+Math.sign(forced-S.gear);if(n!==S.gear){S.next=n;S.shift=.9;}}
    else{S.shift-=dt;if(S.shift<.45&&S.next){S.gear=S.next;S.next=0;}}
    const slip=S.v<2.2||S.shift>.12;S.clutch=lerp(S.clutch,S.shift>.12||S.v<.3?1:0,Math.min(1,dt*12));
    const tgt=!S.on?(S.start?240:0):Math.max(850+(slip?S.thr*900:0),wr*RG[S.gear-1]*FD*9.549);S.rpm=lerp(S.rpm,tgt,Math.min(1,dt*(slip?5:12)));if(!S.on&&!S.start&&S.rpm<20)S.rpm=0;
    S.dcrank=handCrank?0:S.rpm/9.549*dt*sl;S.crank+=S.dcrank;S.dout=S.dang*FD;S.din=S.clutch>.5?S.dout*RG[S.gear-1]:S.dout*RG[S.gear-1];
    S.air=S.on*(.12+S.rpm/6000*(.35+S.thr)*.9);S.fuel=S.on*(.05+S.thr*S.rpm/4000);S.pump=S.rpm/2600;S.fan=S.on*(S.v<12?1:.25);
  }else{S.rpm=wr*9*9.549;S.dcrank=S.din=S.dout=0;}
  S.amp=lerp(S.amp||0,S.on&&(S.v>.15||S.thr>.03)?clamp(.30+Math.abs(a)/2.4):0,Math.min(1,dt*5));S.dist+=S.v*dt*sl*2.2;G.dist.value=S.dist%3000;
  S.adas=lerp(S.adas||0,aebA||(sel==='sensori'&&mode!=='video'?1:0),Math.min(1,dt*2.5));S.leadA=lerp(S.leadA||0,aebA,Math.min(1,dt*2.5));
}

/* ================= regia e camera ================= */
const C={t:V(0,.66,0),az:.6,el:.25,w:5.2,h:2.2},U={az:0,el:0,z:1,px:0,py:0};const lev={},FOC={};let cutV=1.2,cutT=1.2,nwV=1,ghost=1;
const always=['ruote','post'];let foc=null;
function setFocus(l){foc=l;}
const levOf=s=>lev[s]??1;
function levels(dt){for(const o of casters)o.castShadow=(lev[o.material.userData.sys]??1)>.5;for(const m of allMats){const s=m.userData.sys;if(s&&!(s in lev))lev[s]=1;}
  for(const s in lev){let t=1;if(foc){const shell=s==='body'||s==='interior'||s==='glass'||s.startsWith('floor')||s==='f1body'||s==='f1int'||s==='f1aero';t=foc.includes(s)?1:shell?.10:.045;if(s==='glass')t*=.6;}lev[s]+=(t-lev[s])*Math.min(1,dt*5);if(Math.abs(t-lev[s])<.004)lev[s]=t;}
  for(const m of allMats){const u=m.userData;if(u.gh)u.gh.value+=((foc&&!foc.includes(u.sys)?1:0)-u.gh.value)*Math.min(1,dt*5);if(u.fixed){u.vis=levOf(u.sys);continue;}const o=u.base*levOf(u.sys),tr=o<.995;if(m.transparent!==tr){m.transparent=tr;m.needsUpdate=true;}m.opacity=o;m.depthWrite=u.base>=1&&levOf(u.sys)>.6;}
}
const flowLev=s=>levOf(s)>.5?levOf(s):0;
let pTop=0,W=0,H=0,free={l:0,t:0,r:0,b:0};
function layout(){W=innerWidth;H=innerHeight;R.setSize(W,H,false);const b=$('panel').getBoundingClientRect(),h=$('top').getBoundingClientRect();const wide=W>=900;pTop=b.top;free=wide?{l:0,t:h.bottom,r:0,b:H-b.top>H*.5?90:H-b.top}:{l:0,t:h.bottom,r:0,b:H-b.top};if(wide&&b.width<W*.6)free={l:b.right-20,t:60,r:0,b:20};cam.aspect=W/H;$('hud').style.top=h.bottom+10+'px';}
const smoothE=x=>x*x*(3-2*x);
function camera(dt,snap){
  const k=snap?1:1-Math.exp(-dt*2.6);let q;if(mode==='video'){const c=chap();q=c.cam0&&ct<(c.t0||7)?c.cam0:c.cam;}else q=sel?SELCAM(sel):kind==='f'?{t:[.15,.50,0],az:24,el:13,w:5.9}:{t:[0,.62,0],az:20,el:14,w:4.9};
  C.t.lerp(V(...q.t),k);const dz=((q.az*Math.PI/180-C.az+Math.PI*3)%TAU)-Math.PI;C.az+=dz*k;C.el+=(q.el*Math.PI/180-C.el)*k;C.w=Math.exp(lerp(Math.log(C.w),Math.log(q.w),k));C.h=lerp(C.h,q.h??q.w*.40,k);
  const fw=Math.max(120,W-free.l-free.r),fh=Math.max(120,H-free.t-free.b),tv=Math.tan(cam.fov*Math.PI/360),th=tv*cam.aspect;const port=fw<600?.93:.96;
  const d=Math.max(C.w*port/(2*th*fw/W),C.h/(2*tv*fh/H))*U.z;const az=C.az+U.az+Math.sin(S.t*.22)*.035,el=clamp(C.el+U.el,-.12,1.45);
  const dir=V(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el));const T=C.t.clone();const rt=V(Math.cos(az),0,-Math.sin(az));T.addScaledVector(rt,-U.px*d).addScaledVector(V(0,1,0),U.py*d);
  cam.position.copy(T).addScaledVector(dir,d);if(cam.position.y<.08)cam.position.y=.08;cam.near=Math.max(.03,d*.12);cam.far=d+60;cam.lookAt(T);
  const cx=free.l+fw/2,cy=free.t+fh/2;cam.setViewOffset(W,H,W/2-cx,H/2-cy,W,H);cam.updateProjectionMatrix();
  for(const f of[FC,...Object.values(FL)])f.m.uniforms.h.value=H*dpr/(2*tv)*1.0;
}
const SC={motore:[[1.45,.49,0],14,8,.95,.66],aria:[[1.62,.66,-.28],-28,34,1.25],benzina:[[.35,.42,-.1],14,26,3.7],scarico:[[-.35,.32,-.15],10,20,4],raffr:[[1.62,.47,0],38,22,1.35],trasm:[[-.1,.36,0],16,18,3.1],elG:[[.55,.62,-.3],16,30,3.7],freni:[[0,.42,-.2],24,26,4.2],sterzo:[[.85,.42,0],50,26,2.2],sosp:[[0,.42,0],32,24,4.4],sensori:[[1.6,.6,0],20,28,8],batteria:[[0,.24,.12],22,38,2.9],inverter:[[-1.10,.51,.05],20,18,.8,.5],motoreE:[[-1.10,.36,.2],5,4,.42,.32],riduttore:[[-1.24,.37,0],16,12,.95,.5],ricarica:[[-1.05,.5,-.4],-30,32,2.8],raffrE:[[.3,.32,.1],24,34,3.9],elE:[[.55,.62,-.3],16,30,3.7],metano:[[.0,.50,-.2],16,28,4.0],idrogeno:[[-.42,.36,-.08],24,22,2.9],pila:[[1.37,.60,-.05],16,14,.95,.56],aria2:[[1.68,.56,-.22],34,24,1.1],acqua:[[.55,.28,-.1],12,18,2.9],'h:batteria':[[-1.40,.58,-.1],24,30,1.3],'h:inverter':[[-.05,.48,-.1],14,28,4.0],'h:raffrE':[[1.62,.47,0],38,22,1.35],f1ice:[[-1.10,.285,.13],8,-4,.62,.46],f1turbo:[[-1.28,.44,.0],20,16,1.1,.6],f1ers:[[-.68,.24,.02],16,16,1.05,.56],f1air:[[-.75,.60,-.1],24,22,1.9],f1fuel:[[-.6,.40,0],20,20,1.6],f1trasm:[[-1.52,.26,0],12,14,.80,.46],f1aero:[[.10,.55,0],28,14,6],f1cool:[[-.4,.42,-.15],36,26,2.7],f1brake:[[.05,.40,0],34,24,4.6],f1susp:[[.05,.42,0],36,24,4.7],f1steer:[[1.15,.50,0],40,24,2.1],f1halo:[[.35,.75,0],32,20,1.7]};
const SELCAM=s=>{const a=SC[kind+':'+s]||SC[s];return{t:a[0],az:a[1],el:a[2],w:a[3],h:a[4]};};

/* ================= etichette ================= */
const tags=$('tags');let TL=[];
function setTags(ids){tags.innerHTML='';TL=ids.map(id=>{const L=LAB[id],b=doc.createElement('button');b.innerHTML='<i></i><span></span>';b.lastChild.textContent=L[4]||L[2];b.onclick=e=>{e.stopPropagation();openCard(id);};tags.append(b);return{b,s:b.lastChild,p:V(...L[1]),id,w:0,y:0};});requestAnimationFrame(()=>TL.forEach(t=>t.w=t.s.offsetWidth));}
const tv=V(0,0,0),L4=id=>LAB[id][5];
function placeTags(){const pl=[];for(const t of TL){tv.copy(t.p).project(cam);t.x=(tv.x*.5+.5)*W;t.Y=(-tv.y*.5+.5)*H;t.vis=tv.z<1&&t.x>8&&t.x<W-8&&t.Y>free.t-10&&t.Y<H-free.b+4&&!(free.l>0&&t.x<free.l+4&&t.Y>pTop-6);}
  for(const t of[...TL].sort((a,b)=>a.Y-b.Y)){t.b.style.visibility=t.vis?'visible':'hidden';if(!t.vis)continue;const w=t.w||90,h=28;let lx=clamp(t.x+12,8+free.l*0,W-w-8),ly=t.Y-34;if(t.x+12+w>W+36||L4(t.id))lx=clamp(t.x-12-w,8,W-w-8);ly=Math.max(ly,free.t+2);for(let g=0;g<8;g++){const c=pl.find(o=>lx<o.x+o.w+4&&lx+w+4>o.x&&ly<o.y+h&&ly+h>o.y);if(!c)break;ly=c.y+h+1;}
   ly=Math.min(ly,H-free.b-h);pl.push({x:lx,y:ly,w});t.b.style.transform=`translate(${t.x.toFixed(1)}px,${t.Y.toFixed(1)}px)`;t.s.style.transform=`translate(${(lx-t.x).toFixed(1)}px,${(ly-t.Y).toFixed(1)}px)`;}}
function openCard(id){const L=LAB[id];$('card').hidden=false;$('cardt').textContent=L[2];$('cardp').textContent=L[3];TL.forEach(t=>t.b.classList.toggle('on',t.id===id));if(mode==='video')setPlay(false);}
function closeCard(){$('card').hidden=true;TL.forEach(t=>t.b.classList.remove('on'));}
$('cardx').onclick=closeCard;

const seg3=(L,_,set,live,cur)=>{X.innerHTML='<div class="gr g3">'+L.map((l,i)=>`<button data-g="${i}">${l}</button>`).join('')+'</div>';const b=[...X.querySelectorAll('button')];b.forEach((e,i)=>e.onclick=()=>set(i));return()=>b.forEach((e,i)=>{e.classList.toggle('on',i===live());e.classList.toggle('sel',i===cur());});};
const bars=L=>{X.innerHTML=L.map(l=>`<div class="rb"><span>${l[0]}</span><i><u></u></i><b></b></div>`).join('');const u=[...X.querySelectorAll('u')],b=[...X.querySelectorAll('.rb>b')];return()=>L.forEach((l,i)=>{const v=l[1]();u[i].style.width=clamp(Math.abs(v)/l[2])*100+'%';u[i].style.background=typeof l[3]==='function'?l[3](v):l[3];b[i].textContent=l[4](v);});};
/* ================= riquadri extra ================= */
const X=$('extra');let exU=null;
const EX={
 fasi(){X.innerHTML='<div class="ph">'+PHN.map(p=>`<b>${p}</b>`).join('')+'</div><label class="crk">Gira tu l’albero motore<input id="crk" type="range" min="0" max="720" step="1"></label>';const r=$('crk'),b=[...X.querySelectorAll('b')];r.oninput=()=>{handCrank=true;S.crank=r.value/720*4*Math.PI+Math.floor(S.crank/(4*Math.PI))*4*Math.PI;setPlay(false);};return()=>{const t=((S.crank%(4*Math.PI))+4*Math.PI)%(4*Math.PI),k=Math.floor(t/Math.PI);b.forEach((e,i)=>e.classList.toggle('on',i===k));if(!handCrank)r.value=t/(4*Math.PI)*720;};},
 cil(){X.innerHTML='<div class="cy">'+[1,2,3,4].map(i=>`<div>Cilindro ${i}<b></b></div>`).join('')+'</div>';const b=[...X.querySelectorAll('b')];return()=>b.forEach((e,i)=>{let k=0;while(k<3&&!S.ph(i,k))k++;if(e.k!==k){e.k=k;e.textContent=PHN[k];e.parentNode.className=k===2?'on':'';}});},
 marce(){X.innerHTML='<div class="gr">'+RG.map((r,i)=>`<button data-g="${i+1}"><b>${i+1}ª</b>${(r).toFixed(2).replace('.',',')}</button>`).join('')+'<button data-g="0">Auto</button></div>';const b=[...X.querySelectorAll('button')];b.forEach(e=>e.onclick=()=>{forced=+e.dataset.g;});return()=>b.forEach(e=>{const g=+e.dataset.g;e.classList.toggle('on',g?S.gear===g&&S.clutch<.5:!forced);});},
 onde(){X.innerHTML='<canvas id="wv" width="720" height="120" aria-label="Le tre correnti alternate"></canvas>';const c=$('wv'),x=c.getContext('2d'),K=['#ff6a3a','#ffd23a','#4ab0ff'];return()=>{x.clearRect(0,0,720,120);x.lineWidth=5;const A=Math.max(.04,S.amp)*50;K.forEach((k,p)=>{x.strokeStyle=k;x.beginPath();for(let i=0;i<=720;i+=8){const y=60-A*Math.cos(S.el-(720-i)/720*9-p*TAU/3);i?x.lineTo(i,y):x.moveTo(i,y);}x.stroke();});};},
 recupero(){X.innerHTML='<div class="rb"><span>Motore</span><i><u></u></i><b></b></div><div class="rb"><span>Dischi</span><i><u></u></i><b></b></div>';const u=[...X.querySelectorAll('u')],b=[...X.querySelectorAll('b')];return()=>{const p=S.pw;u[0].style.width=clamp(Math.abs(p)/62)*100+'%';u[0].style.background=p<-.5?'var(--gr)':'var(--or)';b[0].textContent=(p<-.5?'recupera ':'spinge ')+Math.abs(p).toFixed(0)+' kW';u[1].style.width=clamp(S.fric)*100+'%';b[1].textContent=S.fric>.05?'in presa':'liberi';};},
 carica(){X.innerHTML='<div class="gr two"><button data-g="0">Casa, alternata <b>11 kW</b></button><button data-g="1">Colonnina, continua <b>150 kW</b></button></div>';const b=[...X.querySelectorAll('button')];b.forEach(e=>e.onclick=()=>{dcMode=+e.dataset.g;});return()=>b.forEach(e=>e.classList.toggle('on',+e.dataset.g===dcMode));},
 energia(){X.innerHTML=[['Benzina',12,30,'g'],['Idrogeno',40,60,'h'],['Elettrica',87,91,'e']].map(([n,a,b,k])=>`<div class="en${k===kind?' on':''}"><span>${n}</span><i><u style="width:${a}%"></u><s style="left:${a}%;width:${b-a}%"></s></i><b>${a}-${b}%</b></div>`).join('')+'<p class="src">Energia che arriva a muovere l’auto. Fonte: Dipartimento dell’Energia USA</p>';return null;},
 bifuel(){return seg3(['Auto','Metano','Benzina'],()=>bif===0?0:bif,i=>{bif=i;},()=>S.cng?1:2,()=>bif);},
 aero(){return seg3(['Auto','Curva','Rettilineo'],0,i=>{aeroM=i;},()=>S.aero>.5?2:1,()=>aeroM);},
 pila(){return bars([['Pila',()=>S.fc,128,'var(--or)',v=>v.toFixed(0)+' kW'],['Batteria',()=>S.bt,45,v=>v<0?'var(--gr)':'#e8b21c',v=>(v<-1?'carica ':v>1?'aiuta ':'')+Math.abs(v).toFixed(0)+' kW']]);},
 mix(){return bars([['V6',()=>S.ice,400,'var(--or)',v=>v.toFixed(0)+' kW'],['MGU-K',()=>S.kw,350,v=>v<0?'var(--gr)':'#e8b21c',v=>(v<-5?'recupera ':'')+Math.abs(v).toFixed(0)+' kW'],['Batteria',()=>S.soc*100,100,'#4a8dff',v=>v.toFixed(0)+'%']]);},
 co2(){X.innerHTML=[['Benzina',100,'100'],['Metano',77,'75-80']].map(([n,w,t],i)=>`<div class="en${i?' on':''}"><span>${n}</span><i><u style="width:${w}%"></u></i><b>${t}</b></div>`).join('')+'<p class="src">CO₂ emessa a parità di strada, benzina uguale a 100. Valori indicativi</p>';return null;},
 peso(){X.innerHTML=[['Utilitaria',100,'circa 11 kg'],['Formula 1',7,'0,8 kg']].map(([n,w,t],i)=>`<div class="en${i?' on':''}" style="grid-template-columns:78px 1fr 92px"><span>${n}</span><i><u style="width:${w}%"></u></i><b>${t}</b></div>`).join('')+'<p class="src">Peso da spostare per ogni cavallo. Utilitaria di esempio: 1100 kg e 100 CV</p>';return null;},
 marce8(){X.innerHTML='<div class="gr g9">'+F1G.map((r,i)=>`<button data-g="${i+1}"><b>${i+1}</b></button>`).join('')+'<button data-g="0">Auto</button></div>';const b=[...X.querySelectorAll('button')];b.forEach(e=>e.onclick=()=>{forced=+e.dataset.g;});return()=>b.forEach(e=>{const g=+e.dataset.g;e.classList.toggle('on',g?S.gear===g:!forced);});}
};

/* ================= interfaccia ================= */
const ic={play:'<path d="M7 5l12 7-12 7z" fill="currentColor"/>',pause:'<path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor"/>'};
function setPlay(p){playing=p;if(p){handCrank=false;}$('play').innerHTML=`<svg viewBox="0 0 24 24">${p?ic.pause:ic.play}</svg>`;$('play').setAttribute('aria-label',p?'Pausa':'Riproduci');if(!p&&voice)speechSynthesis.cancel();}
let voice=false,speaking=false;const vOK='speechSynthesis'in window;if(!vOK)$('voc').hidden=true;
function say(){if(!voice||!vOK)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(chap().ti+'. '+chap().tx.replace('CO₂','CO2'));u.lang='it-IT';const v=speechSynthesis.getVoices().filter(v=>v.lang.startsWith('it'));if(v[0])u.voice=v.find(x=>/natural|premium|enhanced|google/i.test(x.name))||v[0];u.rate=1.02;speaking=true;const my=ci;u.onend=u.onerror=()=>{if(my===ci)speaking=false;};speechSynthesis.speak(u);}
const dur=c=>Math.max(c.dur||0,3.5+c.tx.split(' ').length/2.7);
function goto(i,k=kind){ensure(k);const ks=k!==kind;bif=0;aeroM=0;if(k==='f')S.soc=.85;kind=k;const n=CH[k].length;ci=(i+n)%n;ct=0;forced=0;dcMode=0;handCrank=false;mode='video';apply(ks);say();}
function apply(first){
  doc.body.dataset.mode=mode;doc.body.dataset.k=kind;const c=chap();for(const b of doc.querySelectorAll('#kind button'))b.setAttribute('aria-pressed',b.dataset.k===kind);$('mvid').setAttribute('aria-pressed',mode==='video');$('mdrv').setAttribute('aria-pressed',mode==='free');
  for(const k in G5)G5[k].visible=k===kind||(k==='g'&&kind==='m');gR.visible=kind!=='f';if(CAR.g)CAR.g.tank.visible=kind!=='m';closeCard();U.az=U.el=U.px=U.py=0;U.z=1;
  if(mode==='video'){$('ti').textContent=c.ti;$('tx').textContent=c.tx;$('n').textContent=`${ci+1} di ${CH[kind].length}`;setFocus(c.foc?[...c.foc]:null);setTags(c.lab||[]);S.slow=c.slow||30;X.innerHTML='';exU=c.ex?EX[c.ex]():null;X.hidden=!c.ex;if(c.aeb)leadD=9.5;
    const sg=$('seg');if(sg.children.length!==CH[kind].length||sg.k!==kind){sg.k=kind;sg.innerHTML=CH[kind].map((q,i)=>`<button aria-label="${q.ti}" title="${q.ti}"><i><u></u></i></button>`).join('');[...sg.children].forEach((b,i)=>b.onclick=()=>{goto(i);setPlay(true);});}
  }else{X.hidden=true;exU=null;S.slow=30;sysChips();pick(sel);}
  layout();}
function sysChips(){$('sys').innerHTML=`<button data-s="">Tutto</button>`+SYS[kind].map(([k,n])=>`<button data-s="${k}">${n}</button>`).join('');for(const b of $('sys').children)b.onclick=()=>{U.az=U.el=U.px=U.py=0;U.z=1;pick(b.dataset.s||null);b.scrollIntoView({inline:'center',block:'nearest',behavior:'smooth'});};}
const GEN={g:['cand','cambio','diff','serb','rad','catal'],m:['bomb','bomb2','ridP','railM','cand','diff'],h:['fcs','ser1','ser2','ser3','stat','acq'],f:['fAnt','fHal','fV6','fMgu','fCbo','fPos','fRad'],e:['pacco','inv','stat','rid','radE','frunk']};
function pick(s){if(s&&!SYS[kind].some(q=>q[0]===s))s=null;sel=s;for(const b of $('sys').children)b.setAttribute('aria-pressed',(b.dataset.s||null)===s);closeCard();setFocus(s?[s,...(s==='sosp'||s==='sterzo'?['ruote']:[]),...(s==='trasm'||s==='riduttore'?['ruote']:[]),...(s==='f1susp'||s==='f1steer'?['f1wheel','f1susp','f1steer']:[]),...(s==='f1turbo'?['f1air']:[])]:null);
  setTags(s?Object.keys(LAB).filter(k=>LAB[k][0]===s&&okLab(k)):GEN[kind]);S.slow=kind==='f'?(s==='f1ice'?620:s==='f1trasm'||s==='f1ers'||s==='f1turbo'?420:60):s==='motore'?90:s==='motoreE'?120:s==='trasm'||s==='riduttore'||s==='inverter'?55:30;}
const NO={e:['maf','lambda','giriM','fuga','tamp'],g:['fuga'],m:['fuga','serb','pompab','rail'],h:['maf','lambda','giriM','pacco','cella','bms','frunk','hvc','comp','piastra','dcdc','vcu'],f:[]};const okLab=k=>!NO[kind].includes(k);
function free_(){mode='free';if(vOK)speechSynthesis.cancel();const f=chap().foc;sel=null;apply();}
$('mvid').onclick=()=>{goto(ci);setPlay(true);};$('mdrv').onclick=free_;
const GRP=[['benzina','batteria','bombole','serbatoi','serbatoio'],['pieno','ricarica'],['aria','inverter','iniezione','turbo'],['fasi','motore','pila','albero'],['cambio','riduttore','ruote'],['scarico','acqua'],['raffr','termica'],['recupero','ibrido','corrente'],['sterzo','sospensioni'],['energia','confronto']];
async function setKind(k){if(k===kind)return;const bt=doc.querySelector(`#kind [data-k=${k}]`);bt.scrollIntoView({inline:'center',block:'nearest',behavior:RED?'auto':'smooth'});if(!CAR[k]){$('busy').hidden=false;await new Promise(r=>requestAnimationFrame(()=>setTimeout(r,30)));ensure(k);}
  S.v=0;S.rpm=0;S.gear=1;S.shift=0;S.aero=0;S.wind=0;S.cell=0;S.fill=0;S.adas=0;S.leadA=0;S.bumpA=0;if(k!=='f'&&kind==='f')S.soc=.72;
  if(mode==='video'){const id=chap().id,g=GRP.find(q=>q.includes(id))||[];let j=CH[k].findIndex(c=>c.id===id);if(j<0)j=CH[k].findIndex(c=>g.includes(c.id));goto(j<0?0:j,k);}else{kind=k;ci=0;sel=null;apply();}$('busy').hidden=true;last=performance.now();}
for(const b of doc.querySelectorAll('#kind button'))b.onclick=()=>setKind(b.dataset.k);
$('play').onclick=()=>{const p=!playing;setPlay(p);if(p){U.az*=1;say();closeCard();}};$('prev').onclick=()=>{goto(ci-1);};$('next').onclick=()=>{goto(ci+1);};
$('voc').onclick=()=>{voice=!voice;$('voc').setAttribute('aria-pressed',voice);if(voice){setPlay(true);say();}else speechSynthesis.cancel();};
const SL=[[1,'1×'],[.5,'2×'],[3,'⅓×']];let si=0;$('slow').onclick=()=>{si=(si+1)%3;slowU=SL[si][0];$('slow').firstChild.textContent=SL[si][1];};
// pedali
const hold=(id,k)=>{const b=$(id);const on=e=>{e.preventDefault();pedal[k]=1;b.classList.add('on');try{b.setPointerCapture(e.pointerId)}catch{}},off=()=>{pedal[k]=0;b.classList.remove('on')};b.addEventListener('pointerdown',on);for(const v of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(v,off);b.addEventListener('contextmenu',e=>e.preventDefault());};hold('gas','t');hold('brk','b');
const st=$('str');st.oninput=()=>pedal.s=-st.value/100;for(const v of['pointerup','change','touchend'])st.addEventListener(v,()=>{st.value=0;pedal.s=0;});
const KM={ArrowUp:['t',1],w:['t',1],ArrowDown:['b',1],s:['b',1],ArrowLeft:['s',1],a:['s',1],ArrowRight:['s',-1],d:['s',-1]};
addEventListener('keydown',e=>{if(e.target.matches('input'))return;if(mode==='free'&&KM[e.key]){pedal[KM[e.key][0]]=KM[e.key][1];e.preventDefault();}else if(mode==='video'){if(e.key===' '&&e.target.tagName!=='BUTTON'){$('play').click();e.preventDefault();}if(e.key==='ArrowRight')$('next').click();if(e.key==='ArrowLeft')$('prev').click();}});addEventListener('keyup',e=>{if(KM[e.key])pedal[KM[e.key][0]]=0;});
// orbita
{const cv=$('gl'),pt=new Map();let pd=0,mx=0,my=0;cv.addEventListener('pointerdown',e=>{pt.set(e.pointerId,[e.clientX,e.clientY]);cv.setPointerCapture(e.pointerId);pd=0;});
 cv.addEventListener('pointermove',e=>{const p=pt.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];p[0]=e.clientX;p[1]=e.clientY;if(pt.size===1){if(e.shiftKey||e.buttons===2){U.px+=dx/H*.5;U.py+=dy/H*.5;}else{U.az-=dx*.0062;U.el=clamp(U.el+dy*.005,-C.el-.12,1.45-C.el);}}else if(pt.size===2){const[a,b]=[...pt.values()];const d=Math.hypot(a[0]-b[0],a[1]-b[1]),x=(a[0]+b[0])/2,y=(a[1]+b[1])/2;if(pd){U.z=clamp(U.z*pd/d,.18,2.6);U.px=clamp(U.px+(x-mx)/H*.45,-.6,.6);U.py=clamp(U.py+(y-my)/H*.45,-.5,.5);}pd=d;mx=x;my=y;}});
 for(const v of['pointerup','pointercancel'])cv.addEventListener(v,e=>{pt.delete(e.pointerId);pd=0;});cv.addEventListener('wheel',e=>{e.preventDefault();U.z=clamp(U.z*Math.exp(e.deltaY*.0011),.18,2.6);},{passive:false});cv.addEventListener('contextmenu',e=>e.preventDefault());cv.addEventListener('dblclick',()=>{U.az=U.el=U.px=U.py=0;U.z=1;});}
// suono
let au=null;$('snd').onclick=()=>{const on=!(au&&au.on);if(!au)au=mkAudio();au.on=on;au.c.resume();$('snd').setAttribute('aria-pressed',on);};
function mkAudio(){const c=new(window.AudioContext||webkitAudioContext)(),m=c.createGain();m.gain.value=0;m.connect(c.destination);const lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=500;lp.connect(m);const gg=c.createGain();gg.connect(lp);const o=[.5,1,1.5,2,4].map((k,i)=>{const q=c.createOscillator();q.type=i<2?'sawtooth':'triangle';const g=c.createGain();g.gain.value=[.5,.6,.22,.25,.08][i];q.connect(g).connect(gg);q.start();return[q,k];});
 const eg=c.createGain();eg.connect(m);const w=[1,2,6].map((k,i)=>{const q=c.createOscillator();q.type='sine';const g=c.createGain();g.gain.value=[.25,.16,.05][i];q.connect(g).connect(eg);q.start();return[q,k];});
 const n=c.createBufferSource(),b=c.createBuffer(1,c.sampleRate*2,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;n.buffer=b;n.loop=true;const nf=c.createBiquadFilter();nf.type='lowpass';nf.frequency.value=600;const ng=c.createGain();ng.gain.value=0;n.connect(nf).connect(ng).connect(m);n.start();
 return{c,on:false,up(){const t=c.currentTime,s=(p,v)=>p.setTargetAtTime(v,t,.05);const live=this.on&&(playing||mode==='free');s(m.gain,live?.30:0);const f=Math.max(8,S.rpm/(kind==='f'?20:30));for(const[q,k]of o)s(q.frequency,f*k);s(gg.gain,(ICE()||kind==='f')&&S.rpm>50?.28+S.thr*.5:0);s(lp.frequency,260+S.rpm*.16+S.thr*(kind==='f'?2600:1100));const e=Math.max(20,S.rpm/60*4);for(const[q,k]of w)s(q.frequency,e*k);s(eg.gain,kind==='e'||kind==='h'?clamp(S.v/8)*(.10+Math.min(.5,Math.abs(S.pw)/120)):0);s(ng.gain,clamp(S.v/40)*.35);}};}
// quadro strumenti
const cx=ch.cx;function cluster(){cx.fillStyle='#07090b';cx.fillRect(0,0,768,256);if(!S.key){ch.tx.needsUpdate=true;return;}cx.textAlign='center';cx.fillStyle='#f4f5f5';cx.font='600 120px Barlow,sans-serif';cx.fillText(Math.round(S.v*3.6),384,150);cx.font='500 34px Barlow,sans-serif';cx.fillStyle='#9aa3a9';cx.fillText('km/h',384,200);
 const arc=(x,f,c)=>{cx.lineWidth=20;cx.strokeStyle='#22272b';cx.beginPath();cx.arc(x,140,84,Math.PI*.8,Math.PI*2.2);cx.stroke();cx.strokeStyle=c;cx.beginPath();cx.arc(x,140,84,Math.PI*.8,Math.PI*(.8+1.4*clamp(f)));cx.stroke();};arc(130,ICE()?S.rpm/6500:Math.abs(S.pw)/120,ICE()?'#ff5a2a':S.pw<0?'#49cf7a':'#ff5a2a');arc(638,ICE()?.62:kind==='h'?S.h2:S.soc,'#e8eaea');cx.fillStyle='#f4f5f5';cx.font='600 46px Barlow,sans-serif';cx.fillText(ICE()?(S.v<.3&&S.thr<.05?'N':S.gear):Math.round(S.pw),130,154);cx.fillText(ICE()?'½':Math.round((kind==='h'?S.h2:S.soc)*100)+'%',638,154);ch.tx.needsUpdate=true;}
let hudT=0;function hud(dt){hudT-=dt;if(hudT>0)return;hudT=.12;if(kind!=='f')cluster();$('hv').textContent=Math.round(S.v*3.6);
 if(ICE()||kind==='f'){$('hl1').textContent='giri/min';$('h1').textContent=(Math.round(S.rpm/10)*10).toLocaleString('it-IT');$('hl2').textContent='marcia';$('h2').textContent=S.v<.3&&S.thr<.05?'N':S.gear;}else{$('hl1').textContent=S.charge?'kW ricarica':S.pw<-.5?'kW recupero':'kW';$('h1').textContent=S.charge?(S.charge===2?150:11):Math.abs(Math.round(S.pw));$('hl2').textContent=kind==='h'?'idrogeno':'batteria';$('h2').textContent=Math.round((kind==='h'?S.h2:S.soc)*100)+'%';}
 const f=S.slow*slowU;$('hs').textContent=f>=10?Math.round(f)+'×':f.toFixed(0)+'×';$('aeb').hidden=!(mode==='video'&&chap().aeb&&S.aeb);}

/* ================= ciclo ================= */
function step(dt,snap){
  if(mode==='video'&&playing){ct+=dt;const D=dur(chap());if(ct>D&&!(voice&&speaking)){if(ci===CH[kind].length-1){if(ct>D+2)setPlay(false);}else goto(ci+1);}}
  const run=playing||mode==='free';sim(run?dt:0);const c=chap();
  // taglio
  if(mode==='video'&&c.full)cutT=1.02;else if(mode==='video'&&c.cut){cutT=lerp(1.02,-.0,smoothE(clamp((ct-1.6)/3.4)));if(!playing&&ct<.1)cutT=1.02;}else cutT=0;cutV=snap||c.cut&&mode==='video'?cutT:lerp(cutV,cutT,Math.min(1,dt*4));cutPlane.constant=cutV+.0004;uCutOn.value=sstep(.97,.88,cutV);
  const nw=mode==='video'?(c.cut?1:c.nw?1:0):(['f1ice','f1turbo','f1ers','f1fuel','f1trasm','pila','aria2'].includes(sel)||sel==='motore'||sel==='motoreE'||sel==='raffr'||sel==='inverter'||sel==='riduttore'?0:1);nwV=snap?nw:clamp(nwV+(nw-nwV)*Math.min(1,dt*3.2));
  levels(snap?1:dt);const hl=body.U;hl.uEv.value=kind==='e'?1:0;S.nw=nwV;hl.uHead.value+=((S.lights?1:0)-hl.uHead.value)*.1;hl.uTail.value+=((S.brk>.05?1.6:S.lights?.4:.05)-hl.uTail.value)*.25;const bl=Math.sin(S.t*8)>0?1:0;hl.uTurnL.value=S.steer>.5?bl:0;hl.uTurnR.value=S.steer<-.5?bl:0;hl.uPaint.value.lerp(PAL[kind]||PAL.g,snap?1:Math.min(1,dt*3));
  S.near=nwV>.5;const rd=run?dt:0;if(kind==='f')CAR.f.update(S,rd);else{ch.update(S,rd);for(const i of[0,2]){const w=ch.W[i];w.corner.position.z=.765+(1-nwV)*2.2;w.corner.visible=nwV>.04;w.corner.scale.setScalar(Math.max(.001,Math.min(1,nwV*1.6)));}
    if(ICE())CAR.g.update(S,rd);if(kind!=='g')CAR[kind].update(S,rd);FC.update(S,rd,flowLev);if(kind==='m')FL.g.update(S,rd,flowLev);}
  FL[kind].update(S,rd,flowLev);
  const pitch=clamp(-(S.a||0)*(kind==='f'?.0003:.0022),-.016,.016);car.rotation.z=lerp(car.rotation.z,-pitch*(run?1:0),.1);
  aU.t.value+=run?dt:0;aU.a.value=S.adas;adas.visible=S.adas>.01;lead.visible=S.leadA>.01;lm.opacity=.55*S.leadA;lb.opacity=S.leadA*(S.leadB?1:.15);lead.position.x=2.2+leadD;
  camera(dt,snap);hud(dt);if(exU)exU();const f=$('seg').children[ci];if(mode==='video')[...$('seg').children].forEach((b,i)=>{b.firstChild.firstChild.style.width=i<ci?'100%':i>ci?'0':clamp(ct/dur(chap()))*100+'%';b.classList.toggle('cur',i===ci);});
  if(au)au.up();}
const PAL={g:0xdf9a08,m:0x3c7d4c,e:0xb9d2dc,h:0x1f5fa8};for(const k in PAL)PAL[k]=new THREE.Color(PAL[k]);
layout();addEventListener('resize',layout);new ResizeObserver(layout).observe($('panel'));
apply(true);setPlay(playing);step(.016,true);R.compile(sc,cam);R.render(sc,cam);placeTags();await prog(100,'Pronta');$('load').classList.add('done');setTimeout(()=>$('load').remove(),900);
let last=performance.now(),slowF=0,nF=0,run=true;function loop(t){if(!run)return;requestAnimationFrame(loop);const raw=(t-last)/1000;last=t;if(doc.hidden)return;const dt=Math.min(.05,Math.max(.001,raw));if(mob){R.shadowMap.autoUpdate=false;R.shadowMap.needsUpdate=(nF&1)===0;}step(dt);R.render(sc,cam);placeTags();
  if(++nF>40&&raw<.5){slowF=slowF*.95+raw*.05;if(slowF>.034&&dpr>1&&nF%50===0){dpr=Math.max(1,dpr-.25);R.setPixelRatio(dpr);layout();}}}
requestAnimationFrame(loop);
