// Parti comuni alle due auto: ruote, freni, sospensioni, sterzo, abitacolo, sensori
import {THREE,V,TAU,clamp,lerp,sstep,Kit,M,reg,capped,box,cyl,lathe,hard,tube,extr,poly,circ,rrect,gear,coil,loft,ring,sheet,link,unit,mesh,curve} from './kit.js';
import {cutPlane} from './kit.js';
import {AXF,AXR,WR} from './body.js';
const TRK=.765;
export function buildChassis(root,flows){
  const up=[]; const st={heat:0};
  /* ---- ruote ---- */
  const discM=reg(new THREE.MeshStandardMaterial({color:0xa9adb0,metalness:1,roughness:.34,emissive:0xff3a08,emissiveIntensity:0}),'freni');
  const rimM=M('ruote','alu',{key:'rim',p:{color:0xd5d8da,metalness:.9,roughness:.3}}), rub=M('ruote','rubber');
  const mkWheel=(s,front)=>{ // s=+1 lato vicino
    const S=new THREE.Matrix4().makeScale(1,1,s), corner=new THREE.Group(), steer=new THREE.Group(), spin=new THREE.Group(); corner.add(steer);steer.add(spin);
    corner.position.set(front?AXF:AXR,WR,TRK*s);root.add(corner);
    const k=new Kit(); const A=(m,g,x=0,y=0,z=0,rz=0)=>k.addM(m,g,S.clone().multiply(new THREE.Matrix4().makeRotationZ(rz)).multiply(new THREE.Matrix4().makeTranslation(x,y,z)));
    const tr=[];const R=WR;for(const[z,g]of[[-.088,0],[-.062,0],[-.062,1],[-.052,1],[-.052,0],[-.020,0],[-.020,1],[-.009,1],[-.009,0],[.009,0],[.009,1],[.020,1],[.020,0],[.052,0],[.052,1],[.062,1],[.062,0],[.088,0]])tr.push([R-g*.009-Math.abs(z)*.03,z]);
    A(rub,lathe([...hard([[.205,-.092],[.219,-.100]]),[.236,-.112],[.264,-.118],[.292,-.114],[.314,-.103],...hard([[.3195,-.092],...tr,[.3195,.092]]),[.314,.103],[.292,.114],[.264,.118],[.236,.112],...hard([[.219,.100],[.205,.092]])],'z',72));
    // tacche del battistrada
    const tb=box(.003,.008,.026,.001,1);for(let i=0;i<72;i++)for(const z of[-.076,.076]){const a=i/72*TAU;k.addM(M('ruote','gloss'),tb,S.clone().multiply(new THREE.Matrix4().makeRotationZ(a)).multiply(new THREE.Matrix4().makeTranslation(0,R-.0045,z)).multiply(new THREE.Matrix4().makeRotationY(z>0?.35:-.35)));}
    A(rimM,lathe(hard([[.196,-.098],[.222,-.100],[.222,-.092],[.206,-.084],[.190,-.03],[.198,.04],[.206,.086],[.222,.094],[.225,.104],[.217,.104],[.200,.092],[.189,.04],[.182,-.03],[.196,-.098]]),'z',64));
    for(let i=0;i<5;i++)for(const q of[-1,1]){const rs=[];for(let j=0;j<=12;j++){const t=j/12,r=lerp(.040,.204,t),w=lerp(.0135,.0095,t)+.006*t**6,z=.040+.050*t**1.7,yy=q*(lerp(.012,.034,t**.8));rs.push(ring(r,yy,z-lerp(.014,.010,t),w,lerp(.018,.012,t),3.2,14));}A(rimM,loft(rs),0,0,0,i/5*TAU);}
    A(rimM,lathe(hard([[0,.012],[.058,.012],[.060,.030],[.050,.052],[.030,.054],[.028,.050],[0,.050]]),'z',36));
    A(M('ruote','gloss'),cyl(.027,.006,'z',28),0,0,.053);
    for(let i=0;i<5;i++){const a=(i+.5)/5*TAU;A(M('ruote','dsteel'),cyl(.0075,.02,'z',6),.040*Math.cos(a),.040*Math.sin(a),.050);}
    // disco autoventilante
    const rd=front?.160:.148,sh=new THREE.Shape();sh.absarc(0,0,rd,0,TAU);sh.holes.push(circ(0,0,.088));for(let i=0;i<36;i++){const a=i/36*TAU,r=.108+(i%3)*.019;sh.holes.push(circ(r*Math.cos(a),r*Math.sin(a),.0036));}
    const dg=extr(sh,.0075,0,26);for(const z of[-.036,-.018])A(discM,dg,0,0,z);
    const vane=box(.05,.0025,.0105,.0005,1);for(let i=0;i<40;i++)A(discM,vane,.124,0,-.0233,i/40*TAU);
    A(M('freni','iron'),lathe(hard([[.090,-.036],[.090,-.012],[.074,-.010],[.072,.012],[.030,.012],[.030,.006],[.068,.004],[.070,-.018],[.086,-.020],[.086,-.036],[.090,-.036]]),'z',40));
    k.done(spin); const near=[];
    // fuso, pinza, pastiglie
    const h=new Kit(); const B=(m,g,x=0,y=0,z=0,rz=0)=>h.addM(m,g,S.clone().multiply(new THREE.Matrix4().makeRotationZ(rz)).multiply(new THREE.Matrix4().makeTranslation(x,y,z)));
    B(M('sosp','iron'),lathe(hard([[.018,-.10],[.036,-.10],[.044,-.075],[.044,-.045],[.018,-.045],[.018,-.10]]),'z',28));
    const kn=[];for(const[y,w,d,x]of[[-.145,.018,.016,0],[-.10,.022,.018,.004],[-.045,.040,.022,0],[.0,.048,.022,0],[.05,.038,.020,0],[.11,.022,.018,-.004],[.15,.020,.020,-.006]])kn.push(ring(y,x,-.088,w,d,3,18));const kg=loft(kn);kg.rotateZ(Math.PI/2);kg.scale(-1,1,1);kg.index.array.reverse();B(M('sosp','iron'),kg);
    const ca=front?Math.PI:0;const cs=new THREE.Shape();const a0=-.44,a1=.44;cs.absarc(0,0,rd+.018,a0,a1,false);cs.absarc(0,0,.100,a1*.86,a0*.86,true);cs.closePath();
    const calM=M('freni','caliper');for(const z of[-.071,-.011])B(calM,extr(cs,.016+(z<-.05?.010:0),.003,16),0,0,z,ca);
    const br=new THREE.Shape();br.absarc(0,0,rd+.020,-.30,.30,false);br.absarc(0,0,rd+.006,.30,-.30,true);br.closePath();B(calM,extr(br,.062,.002,14),0,0,-.069,ca);
    st.pads??=[];const pg=new THREE.Shape();pg.absarc(0,0,rd-.004,-.30,.30,false);pg.absarc(0,0,.106,.30,-.30,true);pg.closePath();
    h.done(steer); for(const z of[-1,1]){const pm=mesh('freni','black',extr(pg,.007,.001,12),steer);pm.rotation.z=ca;pm.scale.z=s;const z0=z<0?-.0465:-.0095;pm.position.z=z0*s;st.pads.push([pm,z0*s,-z*.0024*s]);}
    // sensore giri ruota (ABS)
    const e=new Kit();e.addM(M('sensori','blue'),cyl(.009,.045,'y',14),S.clone().multiply(new THREE.Matrix4().makeTranslation(front?-.045:.045,.055,-.085)).multiply(new THREE.Matrix4().makeRotationZ(front?.7:-.7)));e.done(steer);
    return {corner,steer,spin,s,front,ang:0,y:0};
  };
  const W=[mkWheel(1,true),mkWheel(-1,true),mkWheel(1,false),mkWheel(-1,false)];
  /* ---- sospensioni: elementi tesi fra due punti ---- */
  const L=[];const lk=(sys,fin,geo,a,b)=>{const m=mesh(sys,fin,geo,root);L.push([m,a,b]);return m;};
  const bar=(r)=>unit(lathe([[0,0],[r*1.7,0],[r*1.9,.04],[r*1.2,.10],[r,.2],[r,.8],[r*1.2,.9],[r*1.9,.96],[r*1.7,1],[0,1]],'y',14));
  const sk=new Kit();const S1=M('sosp','dsteel');
  for(const w of W){const n0=L.length;const X=w.front?AXF:AXR,s=w.s,wp=(x,y,z)=>()=>{const c=Math.cos(w.steer.rotation.y),n=Math.sin(w.steer.rotation.y);return V(X+x*c+(z-TRK)*s*n,WR+w.y+y,TRK*s-x*n+(z-TRK)*s*c);};const f=(x,y,z)=>()=>V(X+x,y,z*s);
    if(w.front){lk('sosp','iron',bar(.012),wp(0,-.150,.675),f(-.10,.200,.34));lk('sosp','iron',bar(.012),wp(0,-.150,.675),f(.13,.200,.34));
      const topS=f(-.02,.805,.60),bot=wp(-.004,.135,.672);lk('sosp','dsteel',unit(cyl(.024,1,'y',20)),bot,()=>bot().lerp(topS(),.50));lk('sosp','chrome',unit(cyl(.010,1,'y',14)),()=>bot().lerp(topS(),.45),topS);
      const sp=lk('sosp','spring',unit(coil(.058,.0068,1,6)),()=>bot().lerp(topS(),.36),()=>bot().lerp(topS(),.95));sp.userData.spring=1;
      lk('sosp','iron',unit(cyl(.066,1,'y',28)),()=>bot().lerp(topS(),.335),()=>bot().lerp(topS(),.36));lk('sosp','black',unit(cyl(.070,1,'y',28)),()=>bot().lerp(topS(),.95),()=>bot().lerp(topS(),1.0));
    }else{lk('sosp','iron',bar(.012),wp(.02,-.135,.67),f(.10,.215,.24));lk('sosp','iron',bar(.012),wp(-.04,-.135,.67),f(-.13,.215,.24));lk('sosp','iron',bar(.009),wp(-.03,.14,.67),f(-.06,.455,.32));lk('sosp','iron',bar(.010),wp(.05,.12,.67),f(.13,.43,.36));lk('sosp','iron',bar(.013),wp(.06,-.03,.69),f(.46,.30,.62));
      const b=wp(-.09,-.10,.60),t=f(-.12,.70,.57);lk('sosp','dsteel',unit(cyl(.021,1,'y',18)),b,()=>b().lerp(t(),.5));lk('sosp','chrome',unit(cyl(.009,1,'y',12)),()=>b().lerp(t(),.45),t);
      const b2=()=>b().lerp(t(),.30);lk('sosp','spring',unit(coil(.050,.0066,1,5.5)),b2,()=>b().lerp(t(),.94));lk('sosp','iron',unit(cyl(.058,1,'y',26)),()=>b().lerp(t(),.28),b2);}
    if(w.s>0)for(let i=n0;i<L.length;i++)L[i][0].userData.near=1;
  }
  // telaietti e barre antirollio
  for(const X of[AXF-.02,AXR]){sk.add(S1,tube([[X-.14,.185,.37],[X-.13,.175,.0],[X-.14,.185,-.37]],.018,30,10));sk.add(S1,tube([[X+.17,.185,.37],[X+.17,.170,0],[X+.17,.185,-.37]],.018,30,10));for(const s of[1,-1])sk.add(S1,box(.36,.032,.045,.01),X+.015,.186,.355*s);}
  for(const[X,y,d]of[[AXF,.235,-.20],[AXR,.255,-.22]])sk.add(M('sosp','spring',{key:'arb',p:{color:0x4c5359,metalness:.8}}),tube([[X+.02,y+.02,.64],[X+d*.6,y,.56],[X+d,y-.02,.42],[X+d,y-.02,-.42],[X+d*.6,y,-.56],[X+.02,y+.02,-.64]],.009,60,8));
  sk.done(root);
  /* ---- sterzo ---- */
  const zs=-.37,rackY=.178,rackX=1.115,swP=V(.315,.845,zs),colD=V(.80,-.60,0).normalize();
  const rk=new Kit();const stM=M('sterzo','alu'),stS=M('sterzo','steel');
  rk.add(stM,cyl(.021,.56,'z',20),rackX,rackY,0);rk.add(stM,cyl(.030,.075,'y',20),rackX,rackY+.03,-.24);rk.add(M('sterzo','black'),cyl(.036,.13,'z',22),rackX-.055,rackY+.012,.10);rk.add(M('sterzo','black'),box(.07,.06,.10,.01),rackX-.055,rackY+.012,.20);
  const jA=V(.76,.51,zs),jB=V(1.02,.29,-.30),jC=V(rackX,rackY+.06,-.24);rk.done(root);
  const col=[];for(const[a,b,r]of[[swP,jA,.013],[jA,jB,.010],[jB,jC,.010]]){const g=new THREE.Group();root.add(g);const m=mesh('sterzo','steel',unit(cyl(r,1,'y',6,.01)),g);const l=a.distanceTo(b);m.scale.y=l;g.position.copy(a);g.quaternion.setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize());const c=mesh('sterzo','dsteel',box(.038,.034,.022,.005),g);c.position.y=l;col.push(m,c);}
  mesh('sterzo','black',(()=>{const g=cyl(.026,.22,'y',18);return g;})(),root).position.copy(swP.clone().addScaledVector(colD,.17));root.children.at(-1).quaternion.setFromUnitVectors(V(0,1,0),colD);
  const rackBar=mesh('sterzo','chrome',cyl(.011,.70,'z',14),root);rackBar.position.set(rackX,rackY,0);
  const ties=[1,-1].map(s=>{const m=mesh('sterzo','steel',bar(.008),root);const w=W[s>0?0:1];L.push([m,()=>V(rackX,rackY,s*.35+rackBar.position.z),()=>{const x=-.150,z=(.665-TRK)*s,c=Math.cos(w.steer.rotation.y),n=Math.sin(w.steer.rotation.y);return V(AXF+x*c+z*n,WR+w.y-.10,TRK*s-x*n+z*c);}]);return m;});
  for(const s of[1,-1]){const w=W[s>0?0:1];mesh('sterzo','iron',tube([[-.02,-.09,(.68-TRK)*s],[-.09,-.105,(.670-TRK)*s],[-.150,-.10,(.665-TRK)*s]],.011,14,8),w.steer);}
  const sw=new THREE.Group();sw.position.copy(swP);sw.quaternion.setFromUnitVectors(V(0,1,0),colD);root.add(sw);const swS=new THREE.Group();sw.add(swS);
  const wk=new Kit();wk.add(M('sterzo','black',{key:'lea',p:{color:0x141516,roughness:.6}}),new THREE.TorusGeometry(.178,.0145,14,72),0,0,0,Math.PI/2);
  const sp=(a,w)=>{const r=[];for(let i=0;i<=8;i++){const t=i/8;r.push(ring(lerp(.04,.172,t),lerp(.018,.0,t),0,.007,lerp(w,w*.7,t),3,14));}const g=loft(r);g.rotateY(a);wk.add(M('sterzo','alu'),g);};sp(Math.PI/2,.022);sp(-Math.PI/2,.022);sp(Math.PI,.016);
  const ab=new THREE.SphereGeometry(1,28,14);ab.scale(.068,.026,.074);wk.add(M('sterzo','black'),ab,0,.006,0);wk.done(swS);
  /* ---- abitacolo ---- */
  const foam=0xb7a98a,I=(f,key,p,cap=foam)=>{const m=M('interior',f,{key:'I'+key,p});if(!m.userData.pk){m.userData.pk='i'+key;capped(m,cap);}return m;};
  const lea=I('tan','lea',{color:0x9a5a30}),blk=I('black','blk',{roughness:.75}),bl2=I('black','b2',{color:0x2a2c2f,roughness:.5},0x777c80),chr=I('chrome','chr'),ik=new Kit();
  const seat=(z,x0,W2,rear)=>{ // cuscino e schienale: pannello centrale + fianchetti
    const cu=(L,h0,h1,w,mat,zc,rib)=>{const r=[];const N=26;for(let i=0;i<=N;i++){const t=i/N,e=Math.pow(1-Math.abs(2*t-1)**5,.25);const hh=lerp(h0,h1,t)*Math.max(e,.02);r.push(ring(L*t,rib?.0028*Math.cos(t*TAU*7):0,zc,hh,w*Math.max(e**.5,.05),4,28));}return loft(r);};
    const P=(g,m,x,y,rz)=>ik.add(m,g,x,y,z,0,0,rz);
    const b0=rear?.17:.18; P(cu(.50,.050,.058,W2*.72,lea,0,1),lea,x0,b0+.30,.10);
    for(const s of[1,-1])P(cu(.49,.055,.062,W2*.17,blk,s*W2*.80),blk,x0+.005,b0+.315,.10);
    P(cu(rear?.52:.60,.050,.036,W2*.72,lea,0,1),lea,x0+.03,b0+.34,Math.PI/2+.38);
    for(const s of[1,-1])P(cu(rear?.50:.56,.066,.040,W2*.17,blk,s*W2*.82),blk,x0+.045,b0+.35,Math.PI/2+.38);
  };
  seat(-.37,-.02,.255);seat(.37,-.02,.255);seat(-.33,-.86,.31,1);seat(.33,-.86,.31,1);
  for(const z of[.37,-.37]){const hr=[];for(let i=0;i<=12;i++){const t=i/12,e=Math.pow(1-Math.abs(2*t-1)**4,.3);hr.push(ring(.15*t,0,0,.036*Math.max(e,.03),.115*Math.max(e,.05),3.4,24));}ik.add(blk,loft(hr),-.222,1.115,z,0,0,Math.PI/2+.22);for(const q of[.05,-.05])ik.add(chr,cyl(.006,.12,'y',10),-.215,1.09,z+q,0,0,.3);
    for(const q of[.19,-.19])ik.add(bl2,box(.52,.03,.035,.006),.22,.315,z+q);ik.add(bl2,box(.44,.085,.40,.02),.23,.40,z);}
  // plancia
  const ds=new THREE.Shape();ds.moveTo(.93,.90);ds.bezierCurveTo(.80,.945,.62,.955,.50,.925);ds.bezierCurveTo(.44,.905,.44,.86,.47,.80);ds.bezierCurveTo(.50,.72,.56,.66,.66,.62);ds.lineTo(.84,.60);ds.lineTo(.93,.66);ds.closePath();
  const dg=extr(ds,1.44,.012,14);dg.translate(0,0,-.72);ik.add(bl2,dg);
  const bn=new THREE.Shape();bn.moveTo(.62,.93);bn.bezierCurveTo(.56,.985,.50,.985,.455,.968);bn.lineTo(.462,.955);bn.lineTo(.50,.90);bn.lineTo(.62,.90);bn.closePath();const bg=extr(bn,.34,.008);bg.translate(0,0,-.54);ik.add(blk,bg);
  ik.add(lea,box(.012,.05,1.38,.005),.462,.835,0);ik.add(M('interior','alu',{key:'sl'}),box(.006,.006,.60,.002),.452,.803,-.35);
  const cs2=[];for(let i=0;i<=14;i++){const t=i/14;cs2.push(ring(lerp(-.30,.66,t),lerp(.40,.50,sstep(.2,1,t)),0,lerp(.115,.14,t)*Math.pow(1-Math.abs(2*t-1)**8,.3)+.003,.105,5,24));}ik.add(bl2,loft(cs2));
  for(const[z,w]of[[-.30,.045],[-.385,.075]])0;
  ik.done(root);
  // pedali
  const ped={};for(const[n,z,w]of[['gas',-.275,.045],['brk',-.365,.075]]){const g=new THREE.Group();g.position.set(.895,.60,z);root.add(g);const pk=new Kit();pk.add(M(n==='brk'?'freni':'interior','dsteel'),tube([[0,0,0],[-.012,-.10,0],[-.055,-.20,0]],.007,16,8));pk.add(M(n==='brk'?'freni':'interior','alu'),box(.012,n==='gas'?.13:.055,w,.004),-.065,-.215,0,0,0,-.5);pk.done(g);ped[n]=g;}
  // quadro strumenti e schermo centrale
  const cv=document.createElement('canvas');cv.width=768;cv.height=256;const cx=cv.getContext('2d'),tx=new THREE.CanvasTexture(cv);tx.colorSpace=THREE.SRGBColorSpace;tx.anisotropy=4;
  const scr=reg(new THREE.MeshBasicMaterial({map:tx,clippingPlanes:null}),'interior');const pl=new THREE.PlaneGeometry(.28,.0933);const sm=mesh(null,scr,pl,root);sm.castShadow=false;sm.position.set(.488,.925,-.37);sm.rotation.set(0,-Math.PI/2,0);sm.rotateX(-.18);
  const t2=new Kit();t2.add(M('interior','gloss'),box(.012,.15,.25,.006),.435,.90,-.02,0,0,-.12);t2.done(root);
  /* ---- impianto frenante ---- */
  const fk=new Kit();const mc=V(1.075,.60,-.365);
  fk.add(M('freni','black'),lathe(hard([[0,-.05],[.075,-.05],[.105,-.03],[.108,0],[.100,.03],[.05,.05],[0,.05]]),'x',36),mc.x,mc.y,mc.z);fk.add(M('freni','alu'),cyl(.022,.13,'x',20),mc.x+.10,mc.y,mc.z);fk.add(M('freni','white',{key:'t',p:{opacity:.75}}),box(.10,.05,.05,.014),mc.x+.10,mc.y+.045,mc.z);fk.add(M('freni','black'),cyl(.016,.018,'y',18),mc.x+.10,mc.y+.078,mc.z);
  fk.add(M('freni','steel'),cyl(.008,.17,'x',10),.97,.585,mc.z);
  const abs=V(1.13,.44,-.53);fk.add(M('freni','alu'),box(.085,.08,.08,.006),abs.x,abs.y,abs.z);fk.add(M('freni','black'),cyl(.034,.07,'x',22),abs.x+.075,abs.y,abs.z);fk.add(M('freni','black'),box(.035,.085,.085,.006),abs.x-.058,abs.y,abs.z);
  const lineM=M('freni','brass');const run=[[[mc.x+.12,mc.y-.02,mc.z],[1.19,.52,-.42],[abs.x+.01,abs.y+.05,abs.z+.01]],
   [[abs.x,abs.y+.03,abs.z-.03],[1.16,.47,-.60],[1.19,.38,-.68]],
   [[abs.x+.02,abs.y+.03,abs.z],[1.06,.50,-.50],[1.055,.47,-.2],[1.055,.47,.30],[1.12,.44,.58],[1.19,.38,.68]],
   [[abs.x-.02,abs.y-.03,abs.z],[1.02,.32,-.50],[.80,.215,-.50],[0,.205,-.50],[-.50,.21,-.52],[-1.05,.40,-.56],[-1.19,.36,-.68]],
   [[abs.x-.03,abs.y-.03,abs.z+.02],[1.01,.31,-.46],[.80,.205,-.46],[0,.195,-.46],[-.50,.20,-.48],[-1.03,.40,-.42],[-1.03,.44,0],[-1.05,.40,.56],[-1.19,.36,.68]]];
  run.forEach((p,i)=>{const c=curve(p);fk.add(lineM,tube(c,.0045,70,7));flows.push({c,col:0xff3b2a,n:i?Math.round(c.getLength()*14)+4:8,size:.026,sys:'freni',v:s=>s.brk*.9,on:s=>sstep(.02,.2,s.brk)});});fk.done(root);
  /* ---- sensori di assistenza ---- */
  const ek=new Kit(),sb=M('sensori','blue'),sg=M('sensori','gloss',{key:'c'});sg.clippingPlanes=[cutPlane];
  ek.add(sb,box(.03,.075,.095,.008),2.085,.375,0);ek.add(sb,box(.07,.035,.10,.010),.545,1.150,-.0,0,0,-.52);ek.add(sg,cyl(.012,.01,'x',18),.585,1.142,0);
  const us=[];for(const z of[-.60,-.27,.27,.60]){ek.add(sg,cyl(.011,.03,'x',16),2.115-Math.abs(z)**3*.38,.455,z);us.push([1,z]);ek.add(sg,cyl(.011,.03,'x',16),-2.16+Math.abs(z)**3*.30,.50,z);us.push([-1,z]);}
  ek.add(sb,box(.07,.03,.07,.008),.36,.475,-.0);ek.done(root);
  return {W,st,sw:swS,ped,up,cx,cv,tx,discM,
    update(S,dt){
      const wh=S.dang; W.forEach(w=>{const k=1+(w.s>0?-1:1)*S.steer*.16;w.ang+=wh*k;w.spin.rotation.z=-w.ang;
        w.y=S.bump(w);w.corner.position.y=WR+w.y;if(w.front)w.steer.rotation.y=-S.steer*.52*(S.steer*w.s>0?1.12:.95);});
      swS.rotation.y=S.steer*4.2;rackBar.position.z=-S.steer*.075;col.forEach(m=>m.rotation.y=S.steer*4.2);
      for(const[m,a,b]of L){if(m.userData.near)m.visible=S.near;if(m.visible)link(m,a(),b());}
      for(const[p,z,d]of st.pads)p.position.z=z+d*Math.min(1,S.brk*3);
      ped.gas.rotation.z=S.thr*.24;ped.brk.rotation.z=S.brk*.26;
      st.heat=clamp(st.heat+(S.fric*(S.v>1?.55:0)-st.heat*.16)*dt);discM.emissiveIntensity=st.heat**2*1.3;
    }};
}
