// Metano, idrogeno e colonnina di rifornimento
import {THREE,V,TAU,clamp,lerp,sstep,Kit,M,reg,box,cyl,lathe,hard,tube,extr,poly,circ,rrect,loft,ring,mesh,curve,link} from './kit.js';
import {XC} from './gas.js';
/* bombola: guscio di rivoluzione con strati [spessore, materiale], asse x o z. half: 'long' taglio lungo l'asse, 'cross' sezione circolare a z=0 */
const dome=(r,L,n=9)=>{const p=[],h=L/2,d=r*.62;for(let i=0;i<=n;i++){const a=i/n*Math.PI/2;p.push([r*Math.sin(a),-h+d*(1-Math.cos(a))]);}for(let i=n;i>=0;i--){const a=i/n*Math.PI/2;p.push([r*Math.sin(a),h-d*(1-Math.cos(a))]);}return p;};
export function vessel(k,{axis,cut,r,L,x,y,z,layers,gas,boss}){
  let R=r;const surf=(rr,LL,m,inner)=>{let pts=dome(rr,LL);if(cut==='cross')pts=pts.filter(p=>p[1]<=0).concat([[rr,0]]);const g=cut==='long'?new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(...p)),30,Math.PI/2,Math.PI):new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(...p)),44);
    if(axis==='x')g.rotateZ(-Math.PI/2);else g.rotateX(Math.PI/2);m.side=THREE.DoubleSide;k.add(m,g,x,y,z);};
  layers.forEach(([t,m],i)=>{const r2=R-t,L1=L-2*(r-R),L2=L-2*(r-r2);if(i===0)surf(R,L1,m);if(i===layers.length-1)surf(r2,L2,m,true);
    if(cut==='cross'){const s=new THREE.Shape();s.absarc(0,0,R,0,TAU);s.holes.push(circ(0,0,r2));const g=new THREE.ShapeGeometry(s,44);if(axis==='x')g.rotateY(Math.PI/2);k.add(m,g,x,y,z+.0006);}
    if(cut==='long'){const a=dome(R,L1),b=dome(r2,L2).reverse();for(const q of[1,-1]){const g=new THREE.ShapeGeometry(poly([...a,...b].map(p=>[p[1],p[0]*q])));k.add(m,g,x,y,z+.0006);}}
    R=r2;});
  if(gas){const pts=dome(R-.002,L-2*(r-R)-.004);const pp=cut==='cross'?pts.filter(p=>p[1]<=0).concat([[R-.002,-.002],[0,-.002]]):pts;const g=new THREE.LatheGeometry(pp.map(p=>new THREE.Vector2(...p)),30,cut==='long'?Math.PI/2:0,cut==='long'?Math.PI:TAU);if(axis==='x')g.rotateZ(-Math.PI/2);else g.rotateX(Math.PI/2);k.add(gas,g,x,y,z);}
  const e=boss;for(const s of cut==='cross'?[-1]:[-1,1])k.add(e,cyl(r*.16,.05,axis,20),x+(axis==='x'?s*(L/2+.012):0),y,z+(axis==='z'?s*(L/2+.012):0));
}
// colonnina con pistola: porta sul fianco sinistro posteriore
export function dispenser(root,flows,sys,col,port){const g=new THREE.Group();root.add(g);const f=new Kit(),x=-1.70,z=-2.15;
  const r=[];for(const[y,w,d]of[[0,.30,.21],[.03,.31,.22],[1.62,.31,.22],[1.70,.28,.19]])r.push(ring(y,0,0,w,d,7,36));const b=loft(r);b.rotateZ(Math.PI/2);f.add(M(sys,'white',{key:'dp'}),b,x,0,z);
  f.add(M(sys,'gloss'),box(.42,.26,.012,.012),x,1.30,z+.216);f.add(M(sys,'white',{key:'dl',p:{color:col,emissive:col,emissiveIntensity:.8}}),box(.42,.016,.012,.003),x,1.13,z+.217);f.add(M(sys,'white',{key:'dl'}),box(.10,.02,.004,.001),x-.10,1.36,z+.223);f.add(M(sys,'white',{key:'dl'}),box(.22,.02,.004,.001),x+.03,1.28,z+.223);f.add(M(sys,'black'),box(.12,.20,.05,.02),x+.16,.86,z+.225);
  const c=curve([[x+.10,.82,z+.26],[x+.08,.42,z+.42],[x+.08,.20,z+.72],[-1.62,.40,port.z-.34],[port.x,port.y-.06,port.z-.16],[port.x,port.y,port.z-.06]]);f.add(M(sys,'black'),tube(c,.017,90,12));
  f.add(M(sys,'alu'),cyl(.034,.11,'z',26),port.x,port.y,port.z-.06);f.add(M(sys,'black'),box(.05,.13,.05,.016),port.x,port.y-.07,port.z-.10);f.add(M(sys,'white',{key:'dl'}),lathe(hard([[.036,-.012],[.041,-.012],[.041,.012],[.036,.012],[.036,-.012]]),'z',28),port.x,port.y,port.z-.03);f.done(g);
  flows.push({c,col,n:60,size:.034,sys,v:s=>1.1,on:s=>s.fill?1:0});g.visible=false;return g;}

/* ================= metano ================= */
export function buildMetano(root,flows){
  const Y='metano',CM=0xb79bff,k=new Kit();const steel=M(Y,'green',{key:'cy',p:{color:0x3f7f52,metalness:.35,roughness:.42}}),wall=M(Y,'red',{key:'w'}),st=M(Y,'steel'),br=M(Y,'brass');
  const gas=M(Y,'glassy',{key:'gas',p:{color:CM,opacity:.34,emissive:0x5a3fd0,emissiveIntensity:.35}});
  // due bombole sotto il sedile, una nel baule tagliata a metà
  for(const x of[-.90,-.665])vessel(k,{axis:'z',r:.106,L:.46,x,y:.275,z:-.41,layers:[[.009,steel]],boss:br});
  vessel(k,{axis:'z',cut:'cross',r:.150,L:1.02,x:-1.62,y:.70,z:0,layers:[[.004,steel],[.010,wall]],gas,boss:br});
  for(const x of[-.90,-.665])for(const z of[-.30,-.52])k.add(M(Y,'dsteel'),lathe(hard([[.106,-.012],[.110,-.012],[.110,.012],[.106,.012]]),'z',36),x,.275,z);
  for(const z of[-.16,-.38]){k.add(M(Y,'dsteel'),lathe(hard([[.150,-.016],[.155,-.016],[.155,.016],[.150,.016]]),'z',44),-1.62,.70,z);k.add(M(Y,'dsteel'),box(.34,.012,.034,.003),-1.62,.546,z);}
  // valvole di bombola con elettrovalvola
  const vb=(x,y,z)=>{k.add(br,box(.045,.050,.05,.006),x,y,z);k.add(M(Y,'black'),cyl(.015,.05,'y',18),x,y+.048,z);k.add(M(Y,'red'),cyl(.007,.02,'x',12),x+.03,y,z);};
  vb(-1.62,.70,-.555);vb(-.90,.275,-.665);vb(-.665,.275,-.665);
  const LN=M(Y,'steel',{key:'ln',p:{color:0xc9ced2}}),fl=(p,r,o)=>{const c=curve(p);k.add(o.m??LN,tube(c,r,120,8));flows.push({c,col:o.col??CM,n:Math.round(c.getLength()*(o.d??22))+4,size:o.s??.024,sys:Y,v:o.v??(s=>.12+s.fuel*.6),on:o.on??(s=>s.on*(s.cng?1:0))});return c;};
  fl([[-1.60,.66,-.575],[-1.40,.56,-.66],[-1.12,.38,-.70],[-.92,.30,-.69]],.0045,{});fl([[-.90,.262,-.69],[-.78,.20,-.70],[-.62,.225,-.68],[-.40,.225,-.42],[0,.220,-.40],[.70,.220,-.40],[.90,.27,-.40],[1.00,.44,-.42],[1.015,.60,-.44]],.0045,{});
  const port=V(-1.60,.80,-.885);k.add(M(Y,'black'),cyl(.034,.02,'z',22),port.x,port.y,port.z);k.add(br,cyl(.013,.05,'z',16),port.x,port.y,port.z+.02);
  fl([[port.x,port.y,port.z+.03],[-1.62,.78,-.78],[-1.63,.72,-.64],[-1.62,.70,-.585]],.0045,{on:s=>s.fill?1:0,v:s=>.9});fl([[-1.60,.66,-.60],[-1.36,.52,-.72],[-1.10,.34,-.73],[-.90,.27,-.70]],.0040,{on:s=>s.fill?1:0,v:s=>.9});
  // riduttore di pressione scaldato dal liquido motore
  const rp=V(1.03,.63,-.46);k.add(M(Y,'alu'),cyl(.050,.045,'x',34),rp.x,rp.y,rp.z);k.add(M(Y,'alu'),cyl(.036,.05,'x',30),rp.x+.045,rp.y,rp.z);for(let i=0;i<8;i++){const a=i/8*TAU;k.add(M(Y,'dsteel'),cyl(.0042,.05,'x',6),rp.x,rp.y+.043*Math.cos(a),rp.z+.043*Math.sin(a));}k.add(M(Y,'black'),cyl(.016,.045,'y',18),rp.x+.03,rp.y+.066,rp.z);k.add(M('sensori','blue'),cyl(.008,.035,'z',12),rp.x+.05,rp.y+.02,rp.z-.045);
  const CO=M('raffr','hose',{key:'h'});for(const[p,c]of[[[[1.70,.655,-.05],[1.55,.80,-.36],[1.25,.74,-.44],[1.075,.655,-.47]],0xff5a3a],[[[1.075,.605,-.45],[1.20,.55,-.36],[1.40,.50,-.26],[1.70,.52,.03]],0xff9a6a]]){const q=curve(p);k.add(CO,tube(q,.0095,60,10));flows.push({c:q,col:c,n:26,size:.018,sys:'raffr',v:s=>s.pump*.5,on:s=>s.on*(s.cng?1:0)});}
  // filtro, rail e iniettori gas sui condotti di aspirazione
  k.add(M(Y,'white',{key:'f'}),cyl(.022,.07,'x',22),1.13,.755,-.36);fl([[rp.x+.05,rp.y+.03,rp.z],[1.06,.72,-.42],[1.10,.755,-.36]],.009,{m:M(Y,'hose',{key:'g',p:{color:0x40325f}}),s:.022});
  const ry=.845,rz=-.165;k.add(M(Y,'alu'),box(.40,.026,.034,.006),1.445,ry,rz);fl([[1.165,.755,-.36],[1.21,.79,-.30],[1.23,.84,-.20],[1.26,ry,rz],[1.63,ry,rz]],.008,{m:M(Y,'hose',{key:'g'}),s:.022});
  XC.forEach((x,i)=>{const xv=x+.0215;k.add(M(Y,'black'),box(.030,.040,.034,.005),xv,ry-.030,rz);k.add(M(Y,'blue',{key:'cn',p:{color:0x6d55c8}}),box(.016,.018,.018,.003),xv,ry+.012,rz-.022);k.add(M(Y,'hose',{key:'g'}),tube([[xv,ry-.05,rz],[xv,.755,-.160],[xv,.715,-.135]],.0055,20,8));
    flows.push({c:curve([[xv,ry-.03,rz],[xv,.755,-.160],[xv,.712,-.140],[xv,.672,-.12],[xv,.640,-.05],[xv,.618,-.004],[xv,.594,0]]),col:CM,n:12,size:.018,sys:Y,v:s=>s.air*1.5,on:s=>s.on*(s.cng?1:0)*(.2+.8*s.ph(i,0))});});
  // piccolo serbatoio di benzina di riserva
  const BZ='benzina';{const r=[];for(let i=0;i<=14;i++){const t=i/14,c=Math.pow(1-Math.abs(2*t-1)**7,.28);r.push(ring(lerp(-.52,-.20,t),.205,-.56,.034*c+.002,.13*c+.002,4.5,30));}k.add(M(BZ,'black',{key:'r'}),loft(r));}
  k.done(root);const post=dispenser(root,flows,'post',CM,port);
  return{update(S){post.visible=!!S.postVis;}};
}

/* ================= idrogeno ================= */
export function buildH2(root,flows){
  const Y='idrogeno',H=0x9fe8ff,k=new Kit(),AL=M('pila','alu'),RD=M('pila','red');
  const c1=M(Y,'black',{key:'c1',p:{color:0x15171a,roughness:.38}}),c2=M(Y,'black',{key:'c2',p:{color:0x34383d,roughness:.5}}),li=M(Y,'white',{key:'li',p:{color:0xeceff0}}),out=M(Y,'black',{key:'out',p:{color:0x202a38,metalness:.25,roughness:.28}});
  const gas=M(Y,'glassy',{key:'gas',p:{color:H,opacity:.30,emissive:0x2a8fb8,emissiveIntensity:.4}}),bs=M(Y,'alu');
  const LY=[[.003,out],[.0045,c1],[.0045,c2],[.0045,c1],[.0045,c2],[.004,li]];
  vessel(k,{axis:'x',cut:'long',r:.118,L:1.32,x:.17,y:.285,z:0,layers:LY,gas,boss:bs});
  vessel(k,{axis:'z',cut:'cross',r:.135,L:1.06,x:-.795,y:.300,z:0,layers:LY,gas,boss:bs});
  vessel(k,{axis:'z',cut:'cross',r:.125,L:.96,x:-1.765,y:.430,z:0,layers:LY,gas,boss:bs});
  for(const[x,y,r]of[[-.795,.300,.135],[-1.765,.430,.125]])for(const z of[-.14,-.34])k.add(M(Y,'dsteel'),lathe(hard([[r,-.014],[r+.005,-.014],[r+.005,.014],[r,.014]]),'z',44),x,y,z);
  const vb=(x,y,z)=>{k.add(bs,box(.05,.05,.05,.006),x,y,z);k.add(M(Y,'black'),cyl(.014,.05,'y',18),x,y+.045,z);};vb(.86,.285,-.0);vb(-.795,.300,-.57);vb(-1.765,.430,-.52);
  const LN=M(Y,'steel',{key:'ln',p:{color:0xc9ced2}}),tubeF=(p,r,o)=>{const c=curve(p);if(o.m!==0)k.add(o.m??LN,tube(c,r,100,8));flows.push({c,col:o.col??H,col2:o.col2,n:Math.round(c.getLength()*(o.d??24))+4,size:o.s??.024,sys:o.sys??Y,v:o.v??(s=>.15+s.fc/128*.9),on:o.on??(s=>s.on*sstep(.5,4,s.fc)),spread:o.sp});return c;};
  tubeF([[-1.765,.43,-.55],[-1.58,.40,-.62],[-1.10,.30,-.64],[-.84,.27,-.62]],.0045,{});tubeF([[-.795,.28,-.60],[-.62,.225,-.56],[-.40,.225,-.36],[.20,.222,-.22],[.70,.225,-.18],[.86,.262,-.06]],.0045,{});
  tubeF([[.875,.30,0],[.93,.33,-.03],[.985,.45,-.06],[1.03,.56,-.10],[1.09,.60,-.14]],.0055,{});
  const port=V(-1.60,.80,-.885);k.add(M(Y,'black'),cyl(.034,.02,'z',22),port.x,port.y,port.z);k.add(bs,cyl(.013,.05,'z',16),port.x,port.y,port.z+.02);tubeF([[port.x,port.y,port.z+.03],[-1.66,.72,-.76],[-1.74,.54,-.62],[-1.765,.45,-.55]],.0045,{on:s=>s.fill?1:0,v:s=>1});tubeF([[-1.75,.41,-.58],[-1.45,.36,-.68],[-1.05,.28,-.67],[-.80,.29,-.60]],.004,{on:s=>s.fill?1:0,v:s=>1});
  /* pila a combustibile: piastre bipolari e membrane, mezza pila oltre il taglio */
  const X0=1.13,X1=1.60,y0=.425,y1=.675,N=64,p=(X1-X0)/N;
  const pm=reg(new THREE.MeshStandardMaterial({color:0xffffff,metalness:.55,roughness:.35}),'pila');const pl=new THREE.InstancedMesh(new THREE.BoxGeometry(p*.60,y1-y0,.25),pm,N);pl.userData.sys='pila';root.add(pl);const me=new THREE.InstancedMesh(new THREE.BoxGeometry(p*.36,y1-y0-.012,.244),M('pila','white',{key:'me',p:{color:0xf2efe4}}),N);me.userData.sys='pila';root.add(me);
  {const m=new THREE.Matrix4();for(let i=0;i<N;i++){m.makeTranslation(X0+(i+.32)*p,(y0+y1)/2,-.126);pl.setMatrixAt(i,m);m.makeTranslation(X0+(i+.82)*p,(y0+y1)/2,-.129);me.setMatrixAt(i,m);}}
  for(const x of[X0-.014,X1+.014]){k.add(AL,box(.024,.285,.275,.004),x,(y0+y1)/2,-.139);k.add(RD,box(.022,.283,.001,0),x,(y0+y1)/2,-.0002);}
  for(const y of[y0-.020,y1+.020]){k.add(AL,box(X1-X0+.052,.014,.29,.003),(X0+X1)/2,y,-.146);k.add(RD,box(X1-X0+.052,.013,.001,0),(X0+X1)/2,y,-.0002);}k.add(AL,box(X1-X0+.052,.29,.010,.003),(X0+X1)/2,(y0+y1)/2,-.290);
  for(const z of[-.04,-.13,-.22])for(const y of[y0-.032,y1+.032])k.add(M('pila','steel'),cyl(.005,X1-X0+.08,'x',10),(X0+X1)/2,y,z);
  // convertitore sopra la pila
  k.add(M('inverter','alu',{key:'fc'}),box(.40,.075,.27,.010),1.37,.755,-.15);for(let i=0;i<13;i++)k.add(M('inverter','alu',{key:'fc'}),box(.006,.014,.25,.002),1.20+i*.028,.798,-.15);
  const HV=M('inverter','hv');const hv=(pp,r,o)=>{const c=curve(pp);k.add(HV,tube(c,r,90,10));flows.push({c,col:0xffb347,n:Math.round(c.getLength()*24)+4,size:.024,sys:'inverter',v:o.v,on:o.on});};
  for(const z of[-.24,-.27])hv([[1.17,.745,z],[1.02,.70,z-.03],[.98,.50,z-.10],[.90,.235,z-.12],[.60,.205,z-.12],[-.30,.205,z-.14],[-.55,.21,z-.18],[-.94,.36,z-.16],[-1.02,.50,z+.06],[-1.05,.55,z+.14]],.009,{v:s=>(z<-.25?-1:1)*(.3+s.fc/128),on:s=>s.on*sstep(.5,4,s.fc)});
  flows.push({c:curve([[1.20,.68,-.02],[1.24,.715,-.03],[1.30,.745,-.06]]),col:0xffb347,n:8,size:.026,sys:'inverter',v:s=>.4,on:s=>s.on*sstep(.5,4,s.fc)});
  /* aria: filtro, compressore elettrico, umidificatore */
  const AB=M('aria2','black'),AIR=M('aria2','pipe',{key:'air',p:{color:0x9cc4de,opacity:.34}}),cp=V(1.80,.40,-.20);
  k.add(M('aria2','pipe',{key:'box',p:{color:0x2c3136,opacity:.45}}),box(.20,.13,.17,.02),1.76,.66,-.50);k.add(M('aria2','white',{key:'fil',p:{color:0xe3ddc4}}),box(.17,.028,.14,.004),1.76,.66,-.50);for(let i=0;i<16;i++)k.add(M('aria2','white',{key:'fil'}),box(.003,.034,.138,0),1.685+i*.0099,.66,-.50);
  k.add(M('aria2','alu'),lathe(hard([[0,-.10],[.050,-.10],[.058,-.085],[.058,.03],[.045,.04],[0,.04]]),'z',34),cp.x,cp.y,cp.z);
  {const s=[];for(let i=0;i<=44;i++){const a=i/44*TAU,rr=lerp(.012,.024,i/44);s.push([a,rr]);}const pts=s.map(([a,rr])=>V(cp.x+(.050+rr*.6)*Math.cos(a),cp.y+(.050+rr*.6)*Math.sin(a),cp.z+.065));k.add(M('aria2','alu'),new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),70,.019,12));}
  const imp=new THREE.Group();imp.position.set(cp.x,cp.y,cp.z+.070);root.add(imp);{const f=new Kit();f.add(M('aria2','steel'),lathe([[0,.030],[.010,.028],[.016,.010],[.040,-.006],[.040,-.010],[0,-.010]],'z',28));for(let i=0;i<10;i++){const b=box(.003,.030,.022,0);b.rotateY(.5);b.translate(0,.024,.006);b.rotateZ(i/10*TAU);f.add(M('aria2','steel'),b);}f.done(imp);}
  const a1=[[2.08,.60,-.42],[1.95,.62,-.46],[1.80,.62,-.50],[1.74,.69,-.49],[1.72,.60,-.36],[1.78,.46,-.18],[cp.x,cp.y,-.11]],a2=[[cp.x-.02,cp.y+.066,cp.z+.065],[1.74,.55,-.16],[1.70,.62,-.22],[1.635,.64,-.24]];
  k.add(AIR,tube([[2.05,.61,-.43],[1.95,.62,-.46],[1.86,.62,-.49]],.024,24,14));k.add(AIR,tube([[1.74,.70,-.49],[1.71,.62,-.38],[1.76,.49,-.20],[cp.x,cp.y,-.115]],.024,40,14));k.add(AIR,tube(a2,.020,30,14));
  tubeF(a1,0,{m:0,sys:'aria2',col:0x8fd0ff,v:s=>.4+s.fc/128,s:.026,sp:.008});tubeF(a2,0,{m:0,sys:'aria2',col:0x8fd0ff,v:s=>.4+s.fc/128,s:.026,sp:.006,d:50});
  // dentro la pila: idrogeno dall'alto a sinistra, aria da destra, acqua verso il basso
  for(let i=0;i<9;i++){const x=X0+.03+i*.052;flows.push({c:curve([[X0-.01,y1-.015,.006],[x,y1-.012,.006],[x+.002,.55,.006],[x+.004,y0+.03,.006]]),col:H,n:9,size:.013,sys:Y,v:s=>.10+s.fc/128*.25,on:s=>s.on*sstep(.5,4,s.fc)});flows.push({c:curve([[X1+.01,y1-.03,.007],[x+.026,y1-.028,.007],[x+.024,.55,.007],[x+.022,y0+.03,.007]]),col:0x5a9bff,n:9,size:.013,sys:'aria2',v:s=>.10+s.fc/128*.25,on:s=>s.on*sstep(.5,4,s.fc)});}
  /* scarico dell'acqua */
  const WA=M('acqua','pipe',{key:'w',p:{color:0x5aa8d8,opacity:.40}}),wc=[[1.60,.44,-.20],[1.66,.36,-.24],[1.55,.26,-.26],[1.20,.20,-.26],[.90,.175,-.26],[.20,.170,-.27],[-.32,.168,-.29]];k.add(WA,tube(wc,.020,120,14));tubeF([...wc,[-.40,.150,-.292],[-.44,.09,-.293],[-.46,.004,-.294]],0,{m:0,sys:'acqua',col:0x3f9dff,v:s=>.35+s.fc/128*.4,s:.028,sp:.007,d:34});k.add(M('acqua','steel'),lathe(hard([[.020,-.02],[.025,-.02],[.025,.02],[.020,.02],[.020,-.02]]),'x',24),-.32,.168,-.29);
  /* batteria tampone dietro i sedili */
  const bt=V(-1.52,.605,-.20);k.add(M('batteria','alu'),box(.30,.010,.42,.003),bt.x,bt.y-.05,bt.z);k.add(M('batteria','alu'),box(.30,.10,.008,.003),bt.x,bt.y,bt.z-.206);for(const s of[1,-1])k.add(M('batteria','alu'),box(.008,.10,.42,.003),bt.x+.146*s,bt.y,bt.z);
  const cb=reg(new THREE.MeshStandardMaterial({color:0xffffff,metalness:.25,roughness:.42}),'batteria');const cel=new THREE.InstancedMesh(box(.0125,.082,.19,.002),cb,42);cel.userData.sys='batteria';root.add(cel);{const m=new THREE.Matrix4();let n=0;for(let i=0;i<21;i++)for(const z of[-.10,.10]){m.makeTranslation(bt.x-.133+i*.0133,bt.y+.002,bt.z+z);cel.setMatrixAt(n++,m);}}
  for(const z of[.0,-.03])hv([[bt.x+.13,bt.y+.03,bt.z+.10+z],[-1.30,.655,-.08+z],[-1.20,.655,-.04+z],[-1.16,.61,-.02+z]],.008,{v:s=>Math.sign(s.bt||1)*(z?-1:1)*(.25+Math.abs(s.bt)/40),on:s=>s.on*sstep(.4,2.5,Math.abs(s.bt))});
  /* raffreddamento, 12 V */
  const RA=M('raffrE','alu'),CO=M('raffrE','hose',{key:'h',p:{color:0x1f4d4a,opacity:.6}});for(const s of[1,-1])k.add(M('raffrE','black'),box(.040,.38,.05,.008),1.93,.42,.34*s);for(let i=0;i<25;i++)k.add(RA,box(.026,.0045,.64,0),1.93,.245+i*.0146,0);for(let i=0;i<64;i++)k.add(M('raffrE','alu',{key:'fin',p:{color:0x8e979c}}),box(.020,.36,.0012,0),1.93,.42,-.315+i*.01);
  for(const[pp,c,c2]of[[[[1.92,.27,-.33],[1.80,.26,-.30],[1.70,.40,-.27],[1.62,.46,-.18]],0x35d0ff],[[[1.62,.64,-.08],[1.72,.68,-.05],[1.82,.64,.18],[1.92,.58,.33]],0xff6a3a]]){const c0=curve(pp);k.add(CO,tube(c0,.018,40,14));flows.push({c:c0,col:c,n:18,size:.026,sys:'raffrE',v:s=>.5,on:s=>s.on,spread:.007});}
  for(let i=0;i<5;i++){const y=.28+i*.07;flows.push({c:curve([[1.95,y,.32],[1.95,y,-.32]]),col:0xff6a3a,col2:0x35d0ff,n:14,size:.018,sys:'raffrE',v:s=>.35,on:s=>s.on});}
  k.add(M('elE','black'),box(.14,.13,.17,.01),1.10,.66,-.62);k.add(M('elE','red',{key:'pl'}),cyl(.009,.02,'y',14),1.07,.735,-.57);k.add(M('elE','alu',{key:'vcu'}),box(.12,.03,.12,.005),1.06,.72,-.38);
  // sensori di fuga idrogeno
  for(const[x,y,z]of[[.10,.425,-.02],[-.80,.455,-.06],[1.36,.815,-.02]])k.add(M('sensori','blue'),cyl(.012,.016,'y',18),x,y,z);
  k.done(root);const post=dispenser(root,flows,'post',H,port);
  /* cella ingrandita, esplosa: visibile solo nel suo capitolo */
  const ce=new THREE.Group();ce.position.set(1.37,.60,.62);root.add(ce);const q=new Kit(),CE='cella',hh=.15,ww=.13;
  const plate=(x,dir,m)=>{q.add(m,box(.012,hh*2,ww*2,.003),x,0,0);for(let i=0;i<9;i++)q.add(m,box(.008,.007,ww*1.72,.0015),x+dir*.009,-hh*.80+i*hh*.20,(i%2?1:-1)*ww*.10);for(const s of[1,-1])q.add(m,box(.008,hh*1.86,.012,.0015),x+dir*.009,0,s*ww*.92);};
  const PL=M(CE,'gold',{key:'p',p:{color:0xb59a5a,roughness:.32}});plate(-.17,1,PL);plate(.17,-1,PL);
  for(const s of[1,-1]){q.add(M(CE,'black',{key:'gdl',p:{color:0x2b2e32,roughness:.95,opacity:.92}}),box(.006,hh*1.8,ww*1.8,0),s*.088,0,0);q.add(M(CE,'black',{key:'cat',p:{color:0x0f1012,roughness:.7}}),box(.0035,hh*1.62,ww*1.62,0),s*.020,0,0);}
  q.add(M(CE,'glassy',{key:'mem',p:{color:0xfff1c8,opacity:.55}}),box(.012,hh*1.8,ww*1.8,0),0,0,0);
  const wire=curve([[-.17,hh,0],[-.17,hh+.07,0],[-.10,hh+.105,0],[.10,hh+.105,0],[.17,hh+.07,0],[.17,hh,0]]);q.add(M(CE,'copper'),tube(wire,.0045,60,10));
  const lamp=reg(new THREE.MeshStandardMaterial({color:0xfff2c0,emissive:0xffd060,emissiveIntensity:0,roughness:.2}),CE);const lb=mesh(null,lamp,new THREE.SphereGeometry(.020,24,18),ce);lb.position.set(0,hh+.118,0);q.add(M(CE,'steel'),cyl(.010,.022,'y',18),0,hh+.096,0);q.done(ce);
  const F2=[];const cf=(pp,col,n,size,v)=>F2.push({c:curve(pp.map(a=>[a[0]+1.37,a[1]+.60,a[2]+.62])),col,n,size,sys:CE,v:()=>v,on:s=>s.cell?1:0});
  for(let i=0;i<5;i++){const y=.10-i*.05,z=(i%2?.05:-.05);cf([[-.30,hh*.9,z],[-.21,hh*.8,z],[-.150,y+.02,z],[-.09,y,z],[-.024,y,z]],H,10,.0125,.11);cf([[-.018,y,z],[0,y-.003,z],[.018,y-.006,z],[.028,y-.008,z]],0xff5a4a,5,.0095,.035);cf([[.30,hh*.8,z],[.21,hh*.7,z],[.150,y+.01,z],[.09,y-.005,z],[.026,y-.008,z]],0x4a7dff,9,.0140,.10);cf([[.034,y-.012,z],[.10,y-.03,z],[.150,-hh*.8,z],[.20,-hh*1.15,z],[.22,-hh*1.8,z]],0x39b6ff,9,.0135,.10);}
  F2.push({c:new THREE.CatmullRomCurve3(wire.points.map(p=>p.clone().add(V(1.37,.60,.62)))),col:0xffe14a,n:26,size:.014,sys:CE,v:()=>.16,on:s=>s.cell?1:0});flows.push(...F2);
  const col=new THREE.Color(),a=new THREE.Color(0x8d8467),b=new THREE.Color(0xffd070),cool=new THREE.Color(0x3f78b8),hot=new THREE.Color(0xffa23a),gr=new THREE.Color(0x58d987);let t=0;
  return{update(S,dt){t+=dt;post.visible=!!S.postVis;ce.visible=!!S.cell;lamp.emissiveIntensity=S.cell?1.6+.3*Math.sin(t*9):0;imp.rotation.z-=dt*(4+S.fc*.25)*S.on;const f=S.on*clamp(S.fc/90);for(let i=0;i<N;i++){const w=.5+.5*Math.sin(i*.35-t*5);pl.setColorAt(i,col.copy(a).lerp(b,f*(.25+.55*w)));}pl.instanceColor.needsUpdate=true;
    const g=S.on*clamp(Math.abs(S.bt)/25);for(let i=0;i<42;i++){const w=.5+.5*Math.sin(i*.4+t*4);cel.setColorAt(i,col.copy(cool).lerp(S.bt<0?gr:hot,g*w*.85));}cel.instanceColor.needsUpdate=true;}};
}
