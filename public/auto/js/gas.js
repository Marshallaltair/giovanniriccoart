// Auto a benzina: 4 cilindri in linea longitudinale, cambio a 5 marce, trazione posteriore
import {THREE,V,TAU,clamp,lerp,sstep,Kit,M,reg,box,cyl,lathe,hard,tube,extr,poly,circ,rrect,gear,coil,loft,ring,sheet,link,unit,mesh,curve,halfX,hull,circPts,CUT} from './kit.js';
import {AXF,AXR,WR} from './body.js';
export const XC=[1.60,1.49,1.38,1.27],CY=.36,RC=.043,RB=.043,LR=.14,OFF=[0,3,1,2].map(k=>k*Math.PI); // ordine di scoppio 1-3-4-2
export const pinY=p=>RC*Math.cos(p)+Math.sqrt(LR*LR-(RC*Math.sin(p))**2);
const lift=(d,c,w)=>{const a=Math.abs(((d-c+Math.PI*6)%(Math.PI*4))-Math.PI*2);const t=clamp(1-a/w);return t*t*(3-2*t)*.0092;};
export function buildGas(root,flows){
  const up=[];const RED=M('motore','red'),IR=M('motore','iron'),AL=M('motore','alu'),ST=M('motore','steel'),DS=M('motore','dsteel');
  const k=new Kit();
  const plate=(sh,d,m=IR,red=RED,z=0,kk=k)=>{const g=extr(sh,d,0);kk.add(m,g,0,0,z-d);const f=new THREE.ShapeGeometry(sh,10);kk.add(red,f,0,0,z+.0008);};
  /* blocco: pareti fra i cilindri con camicie d'acqua */
  const edges=[1.690,...XC.flatMap(x=>[x+RB,x-RB]),1.190];
  for(let i=0;i<edges.length;i+=2){const a=edges[i+1],b=edges[i],m=(a+b)/2,w=(b-a);const slot=[[m-w*.24,.475],[m+w*.24,.475],[m+w*.24,.560],[m-w*.24,.560]];
    plate(poly([[a,.418],[b,.418],[b,.575],[a,.575]],[slot]),.05);k.add(M('raffr','cool',{key:'blk',p:{opacity:1,emissive:0x0a4a46}}),new THREE.ShapeGeometry(poly(slot)),0,0,-.006);}
  for(const x of XC){const g=new THREE.CylinderGeometry(RB,RB,.165,32,1,true,Math.PI/2,Math.PI);const m=M('motore','steel',{key:'liner',p:{color:0x9aa0a4,roughness:.22}});m.side=THREE.DoubleSide;k.add(m,g,x,.4925,0);}
  k.add(IR,box(.50,.165,.02,.004),1.44,.4965,-.062);k.add(IR,box(.50,.175,.014,.004),1.44,.345,-.105);k.add(IR,box(.50,.02,.06,.003),1.44,.425,-.08);
  for(let i=0;i<7;i++)k.add(IR,box(.012,.15,.012,.003),1.22+i*.073,.345,-.115);
  // supporti di banco
  for(const x of[1.655,1.545,1.435,1.325,1.215]){const s=new THREE.Shape();s.moveTo(0,.075);s.lineTo(-.10,.075);s.lineTo(-.10,-.06);s.lineTo(0,-.06);s.lineTo(0,-.026);s.absarc(0,0,.026,-Math.PI/2,Math.PI/2,true);s.closePath();const g=extr(s,.012,.001);g.rotateY(-Math.PI/2);g.translate(.006,0,0);g.scale(1,1,1);const m=IR;k.add(m,g,x,CY,0);}
  // coppa e olio
  plate(poly([[1.195,.285],[1.195,.225],[1.30,.196],[1.66,.196],[1.685,.225],[1.685,.285],[1.678,.285],[1.678,.229],[1.656,.203],[1.302,.203],[1.202,.230],[1.202,.285]]),.105,M('motore','dsteel'));
  k.add(M('motore','dsteel'),box(.49,.09,.006,.002),1.44,.243,-.108);
  k.add(M('motore','fluid',{key:'oil',p:{color:0xc77a12,opacity:.8}}),extr(poly([[1.206,.236],[1.303,.206],[1.655,.206],[1.676,.230],[1.676,.240],[1.206,.240]]),.10,0),0,0,-.101);
  k.add(DS,cyl(.022,.03,'y',20),1.42,.218,-.05);k.add(DS,tube([[1.42,.23,-.05],[1.42,.27,-.07],[1.60,.30,-.08],[1.67,.33,-.06]],.006,30,8));
  k.add(M('motore','white',{key:'filt',p:{color:0xd9dcdc}}),cyl(.038,.09,'z',26),1.30,.33,-.165);
  /* testata */
  const holes=[];for(const x of XC){holes.push([[x-.0065,.588],[x+.0065,.588],[x+.0065,.689],[x-.0065,.689]]);for(const d of[.0215,-.0215])holes.push([[x+d-.0145,.592],[x+d+.0145,.592],[x+d+.012,.622],[x+d+.006,.640],[x+d-.006,.640],[x+d-.012,.622]]);}
  const hd=new THREE.Shape();hd.moveTo(1.190,.690);hd.lineTo(1.190,.577);for(const x of[...XC].reverse()){hd.lineTo(x-.041,.577);hd.lineTo(x-.012,.588);hd.lineTo(x+.012,.588);hd.lineTo(x+.041,.577);}hd.lineTo(1.690,.577);hd.lineTo(1.690,.690);hd.closePath();
  holes.forEach(h=>hd.holes.push(new THREE.Path(h.map(p=>new THREE.Vector2(...p)))));plate(hd,.03,AL);
  k.add(AL,box(.50,.113,.05,.004),1.44,.6335,-.075);k.add(M('motore','black'),box(.50,.10,.002,.0005),1.44,.63,-.032);
  for(let i=0;i<5;i++){const x=[1.672,1.545,1.435,1.325,1.208][i];k.add(AL,box(.014,.052,.05,.004),x,.710,-.022);}
  k.add(M('motore','red',{key:'cov',p:{color:0x23262a,metalness:.4,roughness:.45}}),sheet((s,t)=>{const a=lerp(Math.PI/2,Math.PI*1.02,t),r=.055;return V(lerp(1.695,1.185,s),.712+Math.max(-.02,r*Math.sin(a)),r*1.6*Math.cos(a)*.95);},2,18,.005));
  k.add(RED,box(.51,.006,.004,.001),1.44,.766,0);
  const plugs=[];for(const x of XC){const q=.50;const P=(m,g,d,dx=0)=>k.add(m,g,x+dx,.590+d*Math.cos(q),-d*Math.sin(q),-q);
    P(M('elG','white'),cyl(.0052,.040,'y',14),.045);P(ST,cyl(.0062,.022,'y',14),.014);P(M('elG','steel'),cyl(.0016,.010,'y',8),-.003);P(M('elG','black'),cyl(.013,.085,'y',18),.105);P(M('elG','black'),box(.036,.022,.050,.005),.155);plugs.push(V(x,.584,.002));}
  // iniettori diretti e rail
  for(const x of XC){k.add(M('benzina','green',{key:'inj',p:{color:0x3f7d5a}}),cyl(.0085,.05,'y',16),x+.0,.590+.02,-.055,-1.15);k.add(M('benzina','steel'),cyl(.0042,.035,'y',12),x,.592,-.026,-1.15);}
  k.add(M('benzina','steel'),cyl(.012,.44,'x',20),1.435,.632,-.115);
  /* aspirazione */
  const AIR=M('aria','pipe',{key:'air',p:{color:0x9cc4de,opacity:.34}}),AB=M('aria','black');
  XC.forEach((x,i)=>{const xv=x+.0215;const c=curve([[xv,.594,0],[xv,.618,-.004],[xv,.640,-.05],[xv,.672,-.12],[lerp(xv,1.46,.1),.745,-.20],[lerp(xv,1.46,.18),.742,-.275]]);k.add(AIR,tube(c,.0135,40,14));flows.push({c,rev:1,col:0x8fd0ff,n:12,size:.020,sys:'aria',v:s=>s.air*1.4,on:s=>s.on*(.25+.75*s.ph(i,0))});});
  k.add(AIR,lathe(hard([[0,-.23],[.040,-.23],[.047,-.21],[.047,.20],[.036,.235],[.030,.25]]),'x',30),1.455,.738,-.285);
  k.add(M('aria','alu'),lathe(hard([[.031,-.022],[.042,-.022],[.042,.022],[.031,.022],[.031,-.022]]),'x',30),1.728,.738,-.285);
  const thr=mesh('aria','brass',cyl(.030,.003,'x',28),root);thr.position.set(1.728,.738,-.285);
  const duct=curve([[1.745,.738,-.285],[1.80,.740,-.29],[1.84,.728,-.34],[1.80,.705,-.43]]);k.add(AIR,tube(duct,.031,40,18));
  k.add(M('aria','pipe',{key:'box',p:{color:0x2c3136,opacity:.45}}),box(.24,.15,.19,.025),1.70,.665,-.52);k.add(M('aria','white',{key:'fil',p:{color:0xe3ddc4}}),box(.20,.03,.15,.004),1.70,.665,-.52);for(let i=0;i<20;i++)k.add(M('aria','white',{key:'fil'}),box(.003,.036,.148,.001),1.606+i*.0099,.665,-.52);
  k.add(M('sensori','blue'),box(.03,.03,.028,.005),1.82,.762,-.31);
  const snork=curve([[2.03,.625,-.44],[1.95,.62,-.47],[1.85,.60,-.52],[1.75,.60,-.52]]);k.add(AIR,tube(snork,.026,30,16));
  const airIn=curve([[2.12,.60,-.42],[1.95,.62,-.47],[1.80,.60,-.52],[1.71,.625,-.52],[1.72,.70,-.50],[1.80,.710,-.43],[1.84,.728,-.34],[1.79,.740,-.29],[1.70,.738,-.285],[1.28,.738,-.285]]);
  flows.push({c:airIn,col:0x8fd0ff,n:60,size:.028,sys:'aria',v:s=>s.air,on:s=>s.on,spread:.014});
  /* scarico */
  const HOT=M('scarico','hot'),RU=M('scarico','rust');
  const colP=V(1.10,.40,-.215);XC.forEach((x,i)=>{const xv=x-.0215;const c=curve([[xv,.594,0],[xv,.618,-.004],[xv-.002,.632,-.06],[xv-.01,.612,-.125],[lerp(xv,1.10,.25),.53,-.170+i*.006],[lerp(xv,1.10,.65),.44,-.200],[colP.x+.01,colP.y,colP.z]]);k.add(HOT,tube(c,.0145,60,14));flows.push({c,col:0xff8a4a,col2:0xc9a58e,n:26,size:.022,sys:'scarico',v:s=>s.air*1.8,on:s=>s.on*(.3+.7*s.ph(i,3)),spread:.005});});
  k.add(RU,lathe(hard([[.020,.045],[.034,.03],[.034,0],[.026,-.03]]),'x',26),colP.x-.0,colP.y,colP.z,0,0,.5);
  const ex=[[1.07,.385,-.215],[1.00,.32,-.215],[.92,.225,-.215],[.86,.205,-.215],[.62,.200,-.215],[.40,.200,-.20],[-.10,.200,-.19],[-.60,.195,-.17],[-1.05,.180,-.19],[-1.25,.175,-.26],[-1.45,.190,-.36],[-1.70,.260,-.38],[-1.95,.270,-.38],[-2.10,.265,-.50],[-2.23,.262,-.52]];const exc=curve(ex);
  k.add(HOT,tube(exc,.025,160,16));flows.push({c:exc,col:0xffa06a,col2:0x9aa0a6,n:110,size:.030,sys:'scarico',v:s=>s.air*1.3,on:s=>s.on,spread:.012});
  // catalizzatore in sezione con nido d'ape
  const half=(fin,red,pts,x,y,z)=>halfX(k,fin,red,pts,x,y,z);
  half(RU,M('scarico','red'),[[.026,-.15],[.029,-.15],[.064,-.10],[.064,.10],[.029,.15],[.026,.15],[.060,.098],[.060,-.098]],.70,.200,-.215);
  const hc=document.createElement('canvas');hc.width=hc.height=128;const h2=hc.getContext('2d');h2.fillStyle='#e3cfa6';h2.fillRect(0,0,128,128);h2.fillStyle='#5b4a33';for(let i=0;i<8;i++)h2.fillRect(0,i*16+4,128,9);
  const brick=M('scarico','white',{key:'cat',p:{color:0xd9c08c,roughness:.8}});for(const x of[.655,.755])for(let i=-6;i<=6;i++){const w=Math.sqrt(.058**2-(i*.0088)**2);k.add(brick,box(.075,.0028,w,.0005,1),x,.200+i*.0088,-.215-w/2);}
  k.add(M('sensori','blue'),cyl(.009,.05,'y',14),.905,.262,-.205);k.add(M('sensori','blue'),cyl(.009,.05,'y',14),.50,.245,-.205);
  { const r=[];for(let i=0;i<=16;i++){const t=i/16,e=Math.pow(1-Math.abs(2*t-1)**9,.3);r.push(ring(lerp(-2.03,-1.62,t),.272,-.38,.075*e+.004,.17*e+.004,3,34));}k.add(RU,loft(r));const r2=[];for(let i=0;i<=12;i++){const t=i/12,e=Math.pow(1-Math.abs(2*t-1)**7,.3);r2.push(ring(lerp(-.42,-.12,t),.198,-.19,.045*e+.004,.075*e+.004,3,28));}k.add(RU,loft(r2)); }
  for(const z of[-.49,-.57])k.add(M('scarico','chrome'),lathe(hard([[.030,-.05],[.036,-.05],[.036,.05],[.030,.05],[.030,-.05]]),'x',30),-2.21,.262,z);
  /* raffreddamento */
  const CO=M('raffr','hose',{key:'h',p:{color:0x1f4d4a,opacity:.55}});
  k.add(M('raffr','black'),box(.04,.40,.05,.008),1.915,.44,.33);k.add(M('raffr','black'),box(.04,.40,.05,.008),1.915,.44,-.33);
  for(let i=0;i<26;i++)k.add(M('raffr','alu'),box(.026,.0045,.62,.001,1),1.915,.255+i*.0148,0);for(let i=0;i<62;i++)k.add(M('raffr','alu',{key:'fin',p:{color:0x8e979c}}),box(.020,.38,.0012,.0003,1),1.915,.44,-.305+i*.01);
  const h1=curve([[1.70,.655,-.05],[1.76,.665,-.08],[1.84,.63,-.22],[1.895,.60,-.33]]),hh2=curve([[1.895,.28,.33],[1.82,.28,.27],[1.76,.40,.14],[1.725,.52,.075]]);
  k.add(CO,tube(h1,.019,40,14));k.add(CO,tube(hh2,.019,40,14));
  flows.push({c:h1,col:0xff5a3a,n:16,size:.026,sys:'raffr',v:s=>s.pump,on:s=>s.on,spread:.008},{c:hh2,col:0x35d0ff,n:18,size:.026,sys:'raffr',v:s=>s.pump,on:s=>s.on,spread:.008});
  for(let i=0;i<5;i++){const y=.30+i*.07;flows.push({c:curve([[1.935,y,-.31],[1.935,y,0],[1.935,y,.31]]),col:0xff5a3a,col2:0x35d0ff,n:14,size:.018,sys:'raffr',v:s=>s.pump*.6,on:s=>s.on});}
  flows.push({c:curve([[1.70,.50,.01],[1.665,.49,.004],[1.545,.485,.004],[1.435,.485,.004],[1.325,.485,.004],[1.215,.49,.004],[1.205,.60,-.0],[1.30,.655,-.036],[1.60,.655,-.036],[1.70,.655,-.05]]),col:0x35d0ff,col2:0xff5a3a,n:44,size:.016,sys:'raffr',v:s=>s.pump*.7,on:s=>s.on});
  k.add(M('raffr','alu'),lathe(hard([[0,-.02],[.035,-.02],[.045,0],[.045,.02],[0,.02]]),'x',28),1.715,.53,.06);
  k.add(M('raffr','black'),lathe(hard([[.165,-.03],[.180,-.03],[.180,.02],[.172,.02],[.165,-.03]]),'x',48),1.86,.44,0);
  k.done(root);
  const fan=new THREE.Group();fan.position.set(1.855,.44,0);root.add(fan);{const f=new Kit();f.add(M('raffr','black'),cyl(.045,.04,'x',28),0,0,0);for(let i=0;i<7;i++){const r=[];for(let j=0;j<=6;j++){const t=j/6,rr=lerp(.04,.16,t),a=lerp(.9,.45,t),w=lerp(.022,.034,t);const R=[];for(let q=0;q<10;q++){const b=q/10*TAU;const u=Math.cos(b)*w,h=Math.sin(b)*.0022;R.push(V(u*Math.cos(a)-h*Math.sin(a),rr,u*Math.sin(a)+h*Math.cos(a)));}r.push(R);}const g=loft(r);g.rotateX(i/7*TAU);f.add(M('raffr','black'),g);}f.done(fan);}
  /* albero motore */
  const crank=new THREE.Group();crank.position.set(0,CY,0);root.add(crank);{const c=new Kit();
    for(const x of[1.655,1.545,1.435,1.325,1.215])c.add(ST,cyl(.0235,.026,'x',28),x);c.add(ST,cyl(.020,.10,'x',28),1.71);c.add(ST,cyl(.030,.05,'x',28),1.185);
    XC.forEach((x,i)=>{const s=i===0||i===3?1:-1;c.add(ST,cyl(.0205,.028,'x',28),x,RC*s,0);
      const w=new THREE.Shape();w.moveTo(-.026,.0);w.absarc(0,RC,.025,Math.PI*.95,.05*Math.PI,true);w.lineTo(.030,-.002);w.absarc(0,-.012,.054,-.05,Math.PI+.05,true);w.closePath();
      for(const dx of[.0265,-.0265]){const g=extr(w,.016,.002,16);g.rotateY(Math.PI/2);if(s<0)g.rotateX(Math.PI);g.translate(x+dx-.008,0,0);c.add(DS,g);}});
    c.done(crank);}
  /* bielle, pistoni, gas */
  const R=[];const gasMats=[];
  XC.forEach((x,i)=>{const p=new Kit();
    p.add(M('motore','alu',{key:'pis',p:{color:0xdadddf,metalness:.9,roughness:.3}}),lathe(hard([[0,.030],[.034,.030],[.0415,.028],[.0415,.0235],[.0385,.0235],[.0385,.0205],[.0415,.0205],[.0415,.0165],[.0385,.0165],[.0385,.0135],[.0415,.0135],[.0415,-.006],[.0405,-.024],[.036,-.024],[.036,.010],[0,.012]]),'y',40));
    for(const y of[.022,.015])p.add(M('motore','dsteel',{key:'ring'}),lathe(hard([[.038,-.0012],[.0424,-.0012],[.0424,.0012],[.038,.0012],[.038,-.0012]]),'y',40),0,y,0);p.add(ST,cyl(.0095,.074,'z',20));
    const pg=p.done(root);pg.position.x=x;
    const rk=new Kit();const bs=new THREE.Shape();bs.absarc(0,0,.031,0,TAU);bs.holes.push(circ(0,0,.0208));const ss=new THREE.Shape();ss.absarc(0,LR,.017,0,TAU);ss.holes.push(circ(0,LR,.0097));
    for(const[s,d]of[[bs,.020],[ss,.020]]){const g=extr(s,d,.0015,20);g.translate(0,0,-d/2);g.rotateY(Math.PI/2);rk.add(DS,g);}
    const beam=extr(poly([[-.0145,.026],[.0145,.026],[.0095,LR-.014],[-.0095,LR-.014]],[[[-.008,.036],[.008,.036],[.0045,LR-.022],[-.0045,LR-.022]]]),.016,.001);beam.translate(0,0,-.008);beam.rotateY(Math.PI/2);rk.add(DS,beam);const wb=extr(poly([[-.012,.028],[.012,.028],[.008,LR-.016],[-.008,LR-.016]]),.005,0);wb.translate(0,0,-.0025);wb.rotateY(Math.PI/2);rk.add(DS,wb);
    for(const z of[.026,-.026])rk.add(ST,cyl(.0045,.034,'y',8),0,-.006,z);
    const rg=rk.done(root);rg.position.x=x;
    const gm=reg(new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.6,toneMapped:false}),'motore',.6);gasMats.push(gm);const ch=mesh(null,gm,new THREE.CylinderGeometry(RB-.0008,RB-.0008,1,32,1,false,Math.PI/2,Math.PI).translate(0,.5,0),root);ch.castShadow=false;ch.position.set(x,0,-.0006);ch.renderOrder=3;
    const gf=mesh(null,gm,new THREE.PlaneGeometry(2*RB-.002,1).translate(0,.5,0),root);gf.castShadow=false;gf.position.set(x,0,.0005);gf.renderOrder=4;gf.visible=true;
    R.push({pg,rg,ch,gf,gm,x,o:OFF[i]});});
  /* valvole e albero a camme */
  const cam=new THREE.Group();cam.position.set(0,.722,0);root.add(cam);const vv=[];{const c=new Kit();c.add(ST,cyl(.0115,.52,'x',24),1.44);
    XC.forEach((x,i)=>{for(const[d,pk]of[[.0215,Math.PI*.5+.05],[-.0215,Math.PI*3.5-.05]]){
      const s=new THREE.Shape();for(let q=0;q<=72;q++){const a=q/72*TAU;let e=Math.abs(((a+Math.PI)%TAU)-Math.PI);const r=.0148+.0092*(t=>t*t*(3-2*t))(clamp(1-e/1.05));q?s.lineTo(r*Math.cos(a),r*Math.sin(a)):s.moveTo(r*Math.cos(a),r*Math.sin(a));}
      const g=extr(s,.013,.0006);g.translate(0,0,-.0065);g.rotateY(Math.PI/2);/* naso lungo -z -> ruota */ const cp=(pk+OFF[i])/2;/* a camAngle=cp il naso punta in basso */ g.rotateX(-Math.PI/2);/* ora verso -y? corretto in verifica */ c.add(M('motore','steel',{key:'lobe',p:{color:0xd3b26a}}),g,x+d,0,0,0);c.b.get(M('motore','steel',{key:'lobe'})).at(-1).userData={cp};
      const L=c.b.get(M('motore','steel',{key:'lobe'}));const G=L.at(-1);G.translate(-(x+d),0,0);G.rotateX(cp);G.translate(x+d,0,0);
      const v=new Kit();v.add(M('motore','chrome'),lathe([[0,-.0025],[.0172,-.0025],[.0176,0],[.0165,.0022],[.008,.0065],[.0036,.013],[.003,.022],[.003,.108],[0,.108]],'y',28));v.add(DS,cyl(.0115,.014,'y',22),0,.1125,0);v.add(DS,cyl(.009,.004,'y',20),0,.099,0);const g2=v.done(root);g2.position.set(x+d,.5875,0);
      const spr=mesh('motore','dsteel',unit(coil(.0092,.0014,1,5,14)),root);spr.position.set(x+d,.652,0);vv.push({g:g2,spr,i,c:pk});}});
    c.done(cam);}
  /* distribuzione a catena */
  const sX=1.703;const s1=mesh('motore','dsteel',gear(20,.0022,.008,{bore:.5}),root),s2=mesh('motore','dsteel',gear(40,.0022,.008,{bore:.3}),root);for(const[s,y]of[[s1,CY],[s2,.722]]){s.geometry.rotateY(Math.PI/2);s.position.set(sX,y,0);}
  const loopOf=(cs)=>{const h=hull(cs.flatMap(c=>circPts(c[0],c[1],c[2],60)));const c=new THREE.CurvePath();return new THREE.CatmullRomCurve3(h.map(p=>V(0,p[1],p[0])),true,'catmullrom',.0);};
  const chain=loopOf([[0,CY,.0225],[0,.722,.0445]]);const cl=chain.getLength(),cN=100;const cPts=chain.getSpacedPoints(600);const chI=new THREE.InstancedMesh(box(.009,.0060,.0040,.001,1),M('motore','gold',{key:'chain'}),cN);chI.userData.sys='motore';chI.frustumCulled=false;root.add(chI);
  const pX=1.728;const belt=(cs,w,sys)=>{const c=loopOf(cs),P=c.getSpacedPoints(160),r=[];const pos=[],ix=[];P.forEach((p,i)=>{const q=P[(i+1)%160],o=P[(i+159)%160];const t=q.clone().sub(o).normalize(),n=V(0,t.z,-t.y);for(const[a,b]of[[w/2,0],[-w/2,0],[-w/2,.004],[w/2,.004]])pos.push(pX+a,p.y+n.y*b,p.z+n.z*b);});for(let i=0;i<P.length-1;i++)for(let j=0;j<4;j++){const a=i*4+j,b=i*4+(j+1)%4;ix.push(a,b,b+4,a,b+4,a+4);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();const m=M(sys,'rubber');m.side=THREE.DoubleSide;return mesh(null,m,g,root);};
  belt([[0,CY,.060],[.06,.53,.040],[-.17,.545,.029]],.018,'motore');
  const pul=[[0,CY,.060],[.06,.53,.040],[-.17,.545,.029]].map(([z,y,r])=>{const p=new Kit();p.add(M('motore','dsteel'),lathe(hard([[.010,-.012],[r+.002,-.012],[r-.0005,-.009],[r-.0005,.009],[r+.002,.012],[r-.010,.012],[r-.012,.002],[.014,.002],[.010,-.012]]),'x',36));for(let i=0;i<5;i++)p.add(DS,cyl(.004,.006,'x',8),.005,Math.cos(i/5*TAU)*r*.55,Math.sin(i/5*TAU)*r*.55);const g=p.done(root);g.position.set(pX,y,z);return[g,.060/r];});
  // alternatore
  {const a=new Kit();a.add(M('elG','alu'),lathe(hard([[0,-.065],[.045,-.065],[.060,-.05],[.060,.03],[.045,.05],[0,.05]]),'x',32),1.655,.545,-.17);a.add(M('elG','copper'),lathe(hard([[.052,-.018],[.0635,-.018],[.0635,.012],[.052,.012]]),'x',32),1.655,.545,-.17);for(let i=0;i<16;i++)a.add(M('elG','dsteel'),box(.02,.005,.01,.001,1),1.698,.545+.050*Math.cos(i/16*TAU),-.17+.050*Math.sin(i/16*TAU));a.done(root);}
  /* volano e frizione */
  const fly=new THREE.Group();fly.position.set(1.150,CY,0);root.add(fly);{const f=new Kit();const g=gear(110,.00245,.012,{bore:.86});g.rotateY(Math.PI/2);f.add(DS,g,.004);f.add(M('trasm','iron'),lathe(hard([[0,-.008],[.122,-.008],[.122,.012],[0,.012]]),'x',56));for(let i=0;i<6;i++)f.add(ST,cyl(.006,.008,'x',6),-.010,.035*Math.cos(i/6*TAU),.035*Math.sin(i/6*TAU));f.done(fly);}
  const cd=new THREE.Group();cd.position.set(1.134,CY,0);root.add(cd);{const f=new Kit();f.add(M('trasm','rust',{key:'fr',p:{color:0x8c5a3a,metalness:.1,roughness:.8}}),lathe(hard([[.068,-.004],[.108,-.004],[.108,.004],[.068,.004],[.068,-.004]]),'x',48));f.add(M('trasm','steel'),lathe(hard([[.018,-.002],[.070,-.002],[.070,.002],[.018,.002],[.018,-.002]]),'x',40));for(let i=0;i<4;i++){const a=(i+.5)/4*TAU;const c=coil(.008,.0022,.036,5,10);c.translate(0,-.018,0);c.rotateX(a);f.add(M('trasm','spring'),c,-.004,-.045*Math.sin(a),.045*Math.cos(a));}f.done(cd);}
  const pp=new THREE.Group();pp.position.set(1.118,CY,0);root.add(pp);{const f=new Kit();f.add(M('trasm','dsteel'),lathe(hard([[.066,.010],[.112,.010],[.112,-.006],[.100,-.022],[.082,-.024],[.080,-.004],[.066,-.004],[.066,.010]]),'x',52));for(let i=0;i<18;i++){const g=box(.0025,.052,.010,.001,1);g.rotateZ(.28);g.translate(-.014,.052,0);g.rotateX(i/18*TAU);f.add(M('trasm','steel'),g);}f.done(pp);}
  const tk=new Kit();const tR=M('trasm','red'),tA=M('trasm','alu');
  halfX(tk,tA,tR,[[.155,1.190],[.163,1.190],[.163,1.170],[.108,1.028],[.108,1.012],[.030,1.012],[.030,1.020],[.100,1.024],[.155,1.168]],0,CY,0,36);
  // scatola cambio: metà lontana
  const cap=(o)=>(s,t)=>{const a=lerp(Math.PI/2,Math.PI*1.5,t);const r=.080+o,yc=a<Math.PI?CY:.275;const x=lerp(1.012,.505,s),e=sstep(.505,.56,x)*.25+.75;return V(x,(a<Math.PI?CY:.275)+r*Math.sin(a)*e,r*Math.cos(a)*e);};
  tk.add(tA,sheet(cap(0),40,40,-.006));for(const[y,d]of[[CY+.083,0],[.275-.083,0]])tk.add(tR,box(.45,.007,.004,.001),.785,y,0);
  for(let i=0;i<6;i++)tk.add(tA,sheet((s,t)=>{const p=cap(.007)(0,t);p.x=.60+i*.075+s*.006;return p;},1,30,.014));
  tk.add(tA,lathe(hard([[.024,-.05],[.050,-.05],[.056,.05],[.024,.05],[.024,-.05]]),'x',30),.465,CY,0);
  tk.add(M('elG','black'),cyl(.034,.12,'x',24),1.085,.315,-.178);tk.add(M('elG','dsteel'),cyl(.018,.09,'x',18),1.075,.362,-.170);
  /* ingranaggi */
  const ga=[];const Mo=2*.085/48,yL=CY-.085;const G=(n,x,y,t,own)=>{const g=gear(n,Mo,.022,{bore:.45,tw:t*8/n});g.rotateY(Math.PI/2);const m=reg(new THREE.MeshStandardMaterial({color:0xaeb4b8,metalness:1,roughness:.3,emissive:0xff5a1f,emissiveIntensity:0}),'trasm');const o=mesh(null,m,g,root);o.position.set(x,y,0);return o;};
  const RT=[[34,14,.685],[29,19,.755],[25,23,.825],[21,27,.895],[18,30,.615]];const cst=[G(20,.965,CY,1),G(28,.965,yL,-1)];const prs=RT.map(([a,b,x])=>[G(a,x,CY,1),G(b,x,yL,-1),a/b]);
  const mk=(r,l,x,y,m='steel')=>{const o=mesh('trasm',m,cyl(r,l,'x',22),root);o.position.set(x,y,0);return o;};
  const inS=mk(.013,.17,1.06,CY),layS=mk(.013,.46,.785,yL),outS=mk(.014,.50,.70,CY,'chrome');
  const sleeves=[[.72,[0,1]],[.86,[2,3]],[.58,[4,-1]]].map(([x,gs])=>{const f=new Kit();f.add(M('trasm','brass'),lathe(hard([[.014,-.013],[.034,-.013],[.040,-.010],[.040,-.004],[.035,-.004],[.035,.004],[.040,.004],[.040,.010],[.034,.013],[.014,.013],[.014,-.013]]),'x',36));for(let i=0;i<18;i++)f.add(M('trasm','brass'),box(.022,.003,.003,.0006,1),0,.041*Math.cos(i/18*TAU),.041*Math.sin(i/18*TAU));const g=f.done(root);g.position.set(x,CY,0);
    const fk=mesh('trasm','dsteel',(()=>{const s=new THREE.Shape();s.absarc(0,0,.046,.1,Math.PI-.1,false);s.absarc(0,0,.0375,Math.PI-.1,.1,true);s.closePath();const g=extr(s,.006,.001);g.translate(0,0,-.003);g.rotateY(Math.PI/2);return g;})(),root);fk.position.set(x,CY,0);return{g,fk,x,gs,o:0};});
  tk.add(M('trasm','steel'),cyl(.005,.36,'x',10),.74,CY+.052,0);tk.add(M('interior','black'),lathe([[.055,0],[.040,.03],[.030,.045],[.018,.075],[.010,.085]],'y',26),.50,.53,-.02);tk.done(root);
  const lev=new THREE.Group();lev.position.set(.50,.47,-.02);root.add(lev);{const f=new Kit();f.add(M('trasm','steel'),cyl(.006,.22,'y',12),0,.10,0);const s=new THREE.SphereGeometry(.024,24,16);s.scale(1,1.15,1);f.add(M('trasm','black'),s,0,.225,0);f.done(lev);}
  /* albero di trasmissione e differenziale */
  const ps=new THREE.Group(),psI=new THREE.Group();root.add(ps);ps.add(psI);const pa=V(.40,CY,0),pb=V(-1.185,WR,0);ps.position.copy(pa);ps.quaternion.setFromUnitVectors(V(1,0,0),pb.clone().sub(pa).normalize());{const l=pa.distanceTo(pb),f=new Kit();f.add(M('trasm','steel',{key:'ps',p:{color:0xc3c8cb,roughness:.35}}),lathe(hard([[0,.07],[.018,.07],[.031,.10],[.031,l-.10],[.018,l-.07],[0,l-.07]]),'x',30));for(const x of[.035,l-.035]){f.add(M('trasm','dsteel'),box(.030,.018,.070,.005),x);f.add(M('trasm','dsteel'),box(.030,.070,.018,.005),x);f.add(M('trasm','dsteel'),box(.05,.012,.05,.004),x+(x<1?.03:-.03));}f.add(M('trasm','red',{key:'mark'}),box(.10,.004,.012,.001),l*.5,.031,0);f.done(psI);}
  const D=buildDiff(root,'trasm',true);
  /* carburante */
  let tank;{const f=new Kit();const tnk=(e,x0,x1,y0,y1)=>{const r=[];for(let i=0;i<=22;i++){const t=i/22,c=Math.pow(1-Math.abs(2*t-1)**7,.28);const ym=(y0+y1)/2;r.push(ring(lerp(x0,x1,t),ym,-.40,(y1-y0)/2*c+.002-e,.225*c+.002-e,4.5,36));}return loft(r);};
    f.add(M('benzina','glassy',{key:'tank',p:{color:0xd9cfae,opacity:.30}}),tnk(0,-1.00,-.52,.180,.365));f.add(M('benzina','fluid'),tnk(.006,-.99,-.53,.186,.300));
    f.add(M('benzina','black'),cyl(.034,.13,'y',24),-.76,.265,-.33);f.add(M('benzina','steel'),cyl(.045,.012,'y',26),-.76,.371,-.33);
    const fl=curve([[-.76,.36,-.33],[-.70,.385,-.33],[-.55,.35,-.345],[-.42,.235,-.36],[0,.222,-.36],[.70,.222,-.36],[.90,.27,-.34],[1.03,.42,-.28],[1.09,.58,-.20],[1.17,.635,-.13],[1.22,.632,-.115]]);f.add(M('benzina','steel',{key:'ln',p:{color:0xb99a4c}}),tube(fl,.0055,130,8));
    flows.push({c:fl,col:0xffc03a,n:70,size:.024,sys:'benzina',v:s=>.10+s.fuel*.5,on:s=>s.on*(s.cng?0:1)},{c:curve([[1.20,.632,-.100],[1.65,.632,-.100]]),col:0xffc03a,n:18,size:.018,sys:'benzina',v:s=>.05+s.fuel*.3,on:s=>s.on*(s.cng?0:1)});
    const nk=curve([[-1.60,.79,-.88],[-1.56,.74,-.80],[-1.30,.62,-.74],[-1.05,.40,-.55],[-.93,.33,-.45]]);f.add(M('benzina','black'),tube(nk,.022,60,14));f.add(M('benzina','black'),cyl(.034,.02,'z',22),-1.60,.80,-.885);
    tank=f.done(root);const p2=new Kit();p2.add(M('benzina','dsteel'),box(.05,.045,.05,.008),1.205,.665,-.14);p2.done(root);}
  /* elettrico 12 V */
  {const f=new Kit(),W=M('elG','black',{key:'w',p:{color:0x3a3420}}),bt=V(1.06,.66,-.62);f.add(M('elG','black'),box(.18,.16,.17,.01),bt.x+.09,bt.y-.03,bt.z+.02);f.add(M('elG','grey'),box(.18,.02,.17,.006),bt.x+.09,bt.y+.06,bt.z+.02);f.add(M('elG','red',{key:'pl'}),cyl(.010,.02,'y',14),bt.x+.04,bt.y+.08,bt.z+.07);f.add(M('elG','black'),cyl(.010,.02,'y',14),bt.x+.15,bt.y+.08,bt.z+.07);
    f.add(M('elG','alu'),box(.13,.03,.11,.006),1.06,.70,-.18);f.add(M('elG','black'),box(.04,.03,.09,.004),1.14,.70,-.18);
    const w=(p,r,o)=>{const c=curve(p);f.add(W,tube(c,r,60,7));flows.push({c,col:o.col??0xffe14a,n:Math.max(6,Math.round(c.getLength()*18)),size:o.s??.024,sys:o.sys??'elG',v:o.v??(s=>.5),on:o.on??(s=>s.key)});};
    w([[bt.x+.04,bt.y+.09,bt.z+.07],[1.10,.72,-.45],[1.12,.50,-.25],[1.10,.40,-.20]],.007,{on:s=>s.start,v:s=>1.4,s:.034});
    w([[1.655,.60,-.19],[1.52,.62,-.36],[1.30,.68,-.50],[1.12,.76,-.54]],.006,{on:s=>s.on,v:s=>.5});
    w([[1.12,.76,-.54],[1.08,.76,-.40],[1.06,.72,-.23]],.005,{});
    XC.forEach((x,i)=>w([[1.12,.705,-.16],[1.20,.79,-.13],[x-.02,.785,-.11],[x,.745,-.085]],.0026,{on:s=>s.on*s.ign(i),v:s=>1.2,s:.028}));
    w([[1.06,.69,-.23],[.96,.70,-.30],[.86,.80,-.36],[.62,.90,-.37]],.005,{});
    w([[1.10,.74,-.50],[1.50,.70,-.70],[1.85,.66,-.66],[1.98,.63,-.56]],.004,{on:s=>s.lights});
    w([[1.06,.69,-.23],[.94,.44,-.60],[.70,.30,-.74],[-.8,.32,-.76],[-1.7,.62,-.72],[-2.05,.77,-.60]],.004,{on:s=>s.lights});
    // cablaggi dei sensori verso la centralina
    const sc=0x5fe0ff,ss=(p)=>w(p,.0022,{col:sc,sys:'sensori',on:s=>s.on,v:s=>.55,s:.017});
    ss([[1.82,.775,-.31],[1.50,.80,-.33],[1.20,.76,-.25],[1.10,.72,-.20]]);ss([[.905,.28,-.205],[1.0,.45,-.24],[1.07,.68,-.20]]);ss([[1.69,.40,-.07],[1.55,.52,-.12],[1.25,.72,-.14],[1.12,.71,-.17]]);
    f.add(M('sensori','blue'),cyl(.007,.03,'z',12),1.70,.385,-.055);f.add(M('sensori','blue'),cyl(.009,.02,'z',14),1.435,.50,-.08);f.add(M('sensori','blue'),cyl(.007,.03,'y',12),1.205,.705,-.05);
    f.done(root);}
  // scintille
  const sparkM=reg(new THREE.SpriteMaterial({map:glow(),color:0xcfe4ff,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}),'motore');sparkM.transparent=true;sparkM.depthWrite=false;sparkM.userData.fixed=1;
  const sparks=plugs.map(p=>{const s=new THREE.Sprite(sparkM.clone());s.position.copy(p);s.position.z=.008;s.scale.setScalar(.05);s.renderOrder=6;root.add(s);return s;});
  const spray=XC.map(x=>{const m=reg(new THREE.MeshBasicMaterial({color:0xffc65a,transparent:true,opacity:0,depthWrite:false}),'benzina',.7);m.userData.fixed=1;const g=new THREE.ConeGeometry(.020,.050,20,1,true);g.translate(0,-.025,0);const s=mesh(null,m,g,root);s.castShadow=false;s.position.set(x,.588,-.018);s.rotation.x=-.5;s.renderOrder=5;return s;});
  const fire=new THREE.PointLight(0xff8a30,0,1.1,1.6);fire.position.set(1.4,.56,.08);root.add(fire);
  let chainT=0,li=0,lo=0,lc=0,shaft=0;const q=new THREE.Quaternion(),m4=new THREE.Matrix4(),cA=new THREE.Color();
  const PH=[[0x4aa8ff,.62],[0xffc04a,.66],[0xff6a10,.98],[0x8d7f78,.80]];
  return {prs,crank,fan,tank,
    update(S,dt){
      const A=S.crank,a=-A; crank.rotation.x=a;fly.rotation.x=a;cam.rotation.x=a/2;s1.rotation.x=a;s2.rotation.x=a/2;pul.forEach(([g,k])=>g.rotation.x=a*k);
      let F=0;R.forEach((r,i)=>{const th=((A-r.o)%(4*Math.PI)+4*Math.PI)%(4*Math.PI);const y=CY+pinY(th);r.pg.position.y=y;r.rg.position.set(r.x,CY+RC*Math.cos(th),-RC*Math.sin(th));r.rg.rotation.x=Math.asin(RC*Math.sin(th)/LR);
        const top=y+.030,h=Math.max(.002,.5785-top);r.ch.position.y=top;r.ch.scale.y=h;r.gf.position.y=top;r.gf.scale.y=h;
        const ph=Math.floor(th/Math.PI)%4,t=(th%Math.PI)/Math.PI;const on=S.on;let[c,o]=PH[ph];cA.setHex(c);
        if(S.cng&&ph<2)cA.setHex(ph?0xa99cff:0x79a6ff);if(ph===1)o=lerp(.62,.88,t),cA.lerp(new THREE.Color(0xff9a3c),t*.6);if(ph===2){const e=Math.exp(-t*3.2);S.cng?cA.setRGB(.42+1.6*e,.42+1.7*e,1.0+1.6*e):cA.setRGB(1.0+1.7*e,.40+1.5*e,.08+.9*e);o=lerp(.55,1,e);F=Math.max(F,Math.exp(-t*5));if(t<.4)fire.position.x=r.x;}
        if(ph===3)o=lerp(.85,.6,t);r.gm.color.copy(cA);r.gm.userData.base=on?o:.05;
        const sp=clamp(1-Math.abs(th-(Math.PI*2-.12))/.16);sparks[i].material.opacity=on*sp;sparks[i].visible=on*sp>.01;sparks[i].scale.setScalar(.03+.05*sp);
        const inj=S.cng?0:clamp(1-Math.abs(th-1.9)/.8);spray[i].userData.k=inj;spray[i].material.opacity=on*inj*.75*spray[i].userData.vis;});
      fire.intensity=S.on*F*.28;
      vv.forEach(v=>{const th=((A-OFF[v.i])%(4*Math.PI)+4*Math.PI)%(4*Math.PI);const l=lift(th,v.c,2.1);v.g.position.y=.5875-l;v.spr.scale.y=.034-l;});
      chainT=(chainT+S.dcrank*.0225/cl)%1;for(let i=0;i<cN;i++){const u=((i/cN+chainT)%1)*600,j=Math.floor(u),p=cPts[j%600],n=cPts[(j+4)%600];q.setFromUnitVectors(V(0,1,0),V(0,n.y-p.y,n.z-p.z).normalize());m4.makeRotationFromQuaternion(q).setPosition(sX,p.y,p.z);chI.setMatrixAt(i,m4);}chI.instanceMatrix.needsUpdate=true;
      thr.rotation.z=Math.PI/2*0+S.thr*1.35+.12*S.on;fan.rotation.x+=S.fan*dt*9;
      // cambio: disco e ingresso seguono le ruote quando la frizione è innestata
      li-=S.din;lo-=S.dout;const dl=S.din*20/28;lc+=dl;cd.rotation.x=li;pp.rotation.x=a;pp.position.x=1.118-.007*S.clutch;cd.position.x=1.134-.003*S.clutch;inS.rotation.x=li;cst[0].rotation.x=li;cst[1].rotation.x=lc+Math.PI/28;layS.rotation.x=lc;outS.rotation.x=lo;
      prs.forEach((p,i)=>{p[1].rotation.x=lc;p[0].rotation.x=-lc/p[2]+Math.PI/RT[i][0];const h=S.gear===i+1&&S.clutch<.5?1:0;for(const z of[0,1])p[z].material.emissiveIntensity+=(h*.55*S.hl-p[z].material.emissiveIntensity)*.12;});
      sleeves.forEach(s=>{const i=s.gs.indexOf(S.gear-1);const t=i<0||S.gear<1?0:(i===0?-1:1)*(s.x===.58?-1:1)*.0115;const tg=s.x===.58?(i===0?.0115:0):t;s.o+=(tg-s.o)*Math.min(1,dt*9);s.g.position.x=s.x+s.o;s.fk.position.x=s.x+s.o;s.g.rotation.x=lo;});
      const gx=[0,-1,-1,0,0,1][S.gear]||0,gy=S.gear?(S.gear%2?-1:1):0;lev.rotation.z+=(gy*.16-lev.rotation.z)*Math.min(1,dt*8);lev.rotation.x+=(-gx*.14-lev.rotation.x)*Math.min(1,dt*8);
      psI.rotation.x=-lo;D.update(S,lo);
    }};
}
export function glow(){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#fff');g.addColorStop(.25,'#ffffffcc');g.addColorStop(1,'#fff0');x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c);}
// differenziale (con o senza pignone conico) e semiassi
export function buildDiff(root,sys,bevel,zR=-.040,ringG){
  const k=new Kit(),cz=0;const car=new THREE.Group();car.position.set(AXR,WR,0);root.add(car);
  const gm=reg(new THREE.MeshStandardMaterial({color:0xaeb4b8,metalness:1,roughness:.3,emissive:0xff5a1f,emissiveIntensity:0}),sys);
  const c=new Kit();if(bevel)c.add(gm,gear(37,.0052,.018,{bore:.62,cone:.86}),0,0,zR);
  const z0=bevel?0:zR+.0;const fr=M(sys,'iron');for(const s of[1,-1]){c.add(fr,box(.012,.012,.075,.003),0,.058*s,z0+.004);}
  c.add(fr,lathe(hard([[.018,-.012],[.066,-.012],[.066,-.002],[.018,-.002],[.018,-.012]]),'z',36),0,0,z0-.026);c.add(fr,cyl(.005,.120,'y',12),0,0,z0);c.done(car);
  const spid=[1,-1].map(s=>{const g=gear(10,.0042,.016,{bore:.3,cone:.62});g.rotateX(-Math.PI/2*s);const m=mesh(sys,'brass',g,car);m.position.set(0,.030*s,z0);return m;});
  const side=[1,-1].map(s=>{const g=gear(14,.0040,.014,{bore:.3,cone:.66});if(s>0)g.rotateX(Math.PI);const m=mesh(sys,'steel',g,root);m.position.set(AXR,WR,z0+s*.025);return m;});
  let pin;if(bevel){const f=new Kit();const g=gear(10,.0052,.026,{bore:.3,cone:.72});g.rotateY(-Math.PI/2);f.add(gm,g,-1.262,0,0);f.add(M(sys,'steel'),cyl(.013,.085,'x',18),-1.215,0,0);pin=f.done(root);pin.position.y=WR;
    const h=M(sys,'iron',{key:'hs'});h.side=THREE.DoubleSide;const s=new THREE.SphereGeometry(.125,34,18,0,TAU,0,Math.PI*.5);s.rotateX(-Math.PI/2);s.scale(1,1,.62);k.add(h,s,AXR,WR,-.052);const rg=new THREE.Shape();rg.absarc(0,0,.127,0,TAU);rg.holes.push(circ(0,0,.119));k.add(M(sys,'red'),new THREE.ShapeGeometry(rg,40),AXR,WR,-.050);
    halfX(k,M(sys,'iron',{key:'hs'}),M(sys,'red'),[[.024,-1.17],[.045,-1.17],[.052,-1.235],[.046,-1.235],[.038,-1.18],[.024,-1.18]].map(p=>[p[0],p[1]]),0,WR,0,24);}
  k.done(root);
  const hs=[1,-1].map(s=>{const g=new THREE.Group();root.add(g);const f=new Kit();const a=z0+s*.03;const b=.665;f.add(M(sys,'steel'),cyl(.0125,Math.abs(b*s-a),'z',18),0,0,(a+b*s)/2);
    for(const z of[a+s*.10,b*s-s*.05])f.add(M(sys,'black'),lathe([[.016,-.045],[.024,-.036],[.021,-.028],[.030,-.018],[.026,-.010],[.037,.002],[.040,.012],[.040,.036],[.016,.036]],'z',26),0,0,z,z*s>.4?(s>0?0:Math.PI):(s>0?Math.PI:0));
    f.add(M(sys,'red',{key:'mk'}),box(.004,.006,.10,.001),.0125,0,s*.36);f.done(g);g.position.set(AXR,WR,0);return g;});
  let aL=0,aR=0;return {car,gm,update(S,lo){const d=S.dang;const kL=1-S.steer*.16*1,kR=1+S.steer*.16;aL+=d*kL;aR+=d*kR;const m=(aL+aR)/2;car.rotation.z=-m;if(pin)pin.rotation.x=-m*3.7*1;hs[0].rotation.z=-aL;hs[1].rotation.z=-aR;side[0].rotation.z=-aL;side[1].rotation.z=-aR;const df=(aL-aR)/2;spid[0].rotation.y=df*1.4;spid[1].rotation.y=-df*1.4;}};
}
