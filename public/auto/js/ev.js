// Auto elettrica: pacco a pavimento, inverter, motore sincrono a magneti permanenti posteriore, riduttore 9:1
import {THREE,V,TAU,clamp,lerp,sstep,Kit,M,reg,box,cyl,lathe,hard,tube,extr,poly,circ,rrect,gear,loft,ring,sheet,mesh,curve} from './kit.js';
import {AXF,AXR,WR} from './body.js';
import {buildDiff} from './gas.js';
export const MC=V(-1.10,.36,0),SL=48;
// con {h2:true} restano solo motore, inverter e riduttore (auto a idrogeno)
export function buildEv(root,flows0,{h2}={}){
  const k=new Kit(),ra=new Kit(),only=new THREE.Group();if(!h2)root.add(only);let flows=h2?[]:flows0;
  /* batteria */
  const B=M('batteria','alu'),x0=-.93,x1=.90,zw=.70,y0=.150;
  k.add(B,box(x1-x0,.012,zw*2,.004),(x0+x1)/2,y0,0);for(const s of[1,-1]){k.add(B,box(x1-x0,.13,.045,.008),(x0+x1)/2,y0+.06,s*(zw+.018));for(let i=0;i<14;i++)k.add(M('batteria','dsteel'),cyl(.007,.008,'y',6),x0+.06+i*.132,y0+.128,s*(zw+.022));}
  for(const x of[x0-.012,x1+.012])k.add(B,box(.030,.13,zw*2+.08,.008),x,y0+.06,0);
  for(const x of[-.47,-.015,.44])k.add(B,box(.022,.115,zw*2,.004),x,y0+.06,0);k.add(B,box(x1-x0,.115,.030,.004),(x0+x1)/2,y0+.06,0);
  k.add(M('batteria','black'),box(.055,.05,.24,.008),x0+.055,y0+.10,0);
  // celle: 96 in serie, 8 moduli da 12
  const cg=box(.0305,.092,.30,.003,2),cm=reg(new THREE.MeshStandardMaterial({color:0xffffff,metalness:.25,roughness:.42}),'batteria');const cells=new THREE.InstancedMesh(cg,cm,192);cells.userData.sys='batteria';cells.castShadow=false;cells.receiveShadow=true;only.add(cells);
  const cp=[];{let n=0;const m=new THREE.Matrix4(),mx=[-.69,-.242,.213,.67];for(const s of[1,-1])for(const X of mx)for(let i=0;i<12;i++)for(const h of[0,1]){const x=X+(i-5.5)*.0328,z=s*(.030+.16+h*.318);m.makeTranslation(x,y0+.056,z);cells.setMatrixAt(n,m);cp.push([x,z]);n++;
      for(const q of[.10,-.10])k.add(M('batteria',(i+(q>0?1:0))%2?'copper':'alu'),box(.014,.006,.035,.002,1),x,y0+.105,z+q);}
    for(const s of[1,-1])for(const X of mx)for(const h of[0,1])for(const q of[.10,-.10])for(let i=0;i<6;i++)k.add(M('batteria','copper'),box(.046,.0025,.018,.0008,1),X+(i*2-5+(q>0?0:1))*.0328-(q>0?0:.0)+ -.0,y0+.1095,s*(.030+.16+h*.318)+q);}
  // piastra fredda
  const COOL=M('raffrE','hose',{key:'h',p:{color:0x1f4d4a,opacity:.6}});const sp=[];for(let i=0;i<9;i++){const z=-.60+i*.15;const a=i%2?[.84,-.86]:[-.86,.84];sp.push([a[0],y0-.014,z],[a[1],y0-.014,z]);}const spc=curve(sp,.2);k.add(COOL,tube(spc,.011,300,8));
  flows.push({c:spc,col:0x35d0ff,col2:0xff9a5a,n:150,size:.024,sys:'raffrE',v:s=>.45,on:s=>s.on});
  /* cavi alta tensione */
  const HV=M('inverter','hv');let hk=k;const hv=(p,r,o)=>{const c=curve(p);hk.add(o.m??HV,tube(c,r,70,10));flows.push({c,col:o.col??0xffb347,n:Math.round(c.getLength()*26)+4,size:o.s??.024,sys:o.sys??'inverter',v:o.v,on:o.on});return c;};
  const pw=s=>clamp(Math.abs(s.pw)/60,0,1.4);for(const[z,d]of[[.045,1],[-.045,-1]])hv([[x0+.03,y0+.115,z],[x0-.05,.30,z],[-.985,.40,z*1.2],[-.985,.50,z*1.2],[-1.01,.545,z]],.0115,{v:s=>Math.sign(s.pw)*d*(.25+pw(s)*.6),on:s=>s.on*sstep(.5,4,Math.abs(s.pw))});
  flows=flows0;
  /* motore */
  const mo=new THREE.Group();mo.position.copy(MC);root.add(mo);const mk=new Kit();const Z0=.012,LEN=.20;
  const ho=new THREE.Shape();ho.absarc(0,0,.120,0,TAU);ho.holes.push(circ(0,0,.1025));for(let i=0;i<24;i++){const a=i/24*TAU;ho.holes.push(circ(.1112*Math.cos(a),.1112*Math.sin(a),.0052));}
  mk.add(M('motoreE','alu'),extr(ho,LEN,0,36),0,0,Z0);mk.add(M('motoreE','red'),new THREE.ShapeGeometry(ho,36),0,0,Z0+LEN+.0008);
  const cw=new THREE.Shape();cw.absarc(0,0,.1175,0,TAU);cw.holes.push(circ(0,0,.105));mk.add(M('raffrE','cool',{key:'j',p:{opacity:1,emissive:0x0a4a46}}),new THREE.ShapeGeometry(cw,40),0,0,Z0+LEN-.006);
  const sh=new THREE.Shape();sh.absarc(0,0,.102,0,TAU);const ih=new THREE.Path();const r1=.0655,r2=.0895;for(let i=0;i<SL;i++){const p=TAU/SL,a=i*p;const P=(r,f)=>[r*Math.cos(a+f*p),r*Math.sin(a+f*p)];const q=[P(r1,-.44),P(r1,-.10),P(r1+.003,-.10),P(r1+.005,-.27),P(r2,-.25),P(r2,.25),P(r1+.005,.27),P(r1+.003,.10),P(r1,.10),P(r1,.44)];q.forEach((c,j)=>i||j?ih.lineTo(...c):ih.moveTo(...c));}ih.closePath();sh.holes.push(ih);
  mk.add(M('motoreE','dsteel',{key:'lam',p:{color:0x9aa1a7,roughness:.45}}),extr(sh,LEN,0,40),0,0,Z0);
  mk.add(M('motoreE','copper'),new THREE.TorusGeometry(.078,.0145,14,60),0,0,Z0-.010);mk.add(M('motoreE','alu'),lathe(hard([[.018,-.012],[.120,-.012],[.120,.012],[.105,.012],[.105,.0],[.018,.0],[.018,-.012]]),'z',48),0,0,Z0-.024);
  k.done(only);mk.done(mo);
  const wm=reg(new THREE.MeshBasicMaterial({color:0xffffff}),'motoreE');const wind=new THREE.InstancedMesh(box(.0185,.0046,LEN+.012,.0012,1),wm,SL);wind.userData.sys='motoreE';mo.add(wind);{const m=new THREE.Matrix4();for(let i=0;i<SL;i++){const a=i/SL*TAU;m.makeRotationZ(a);m.setPosition(.0795*Math.cos(a),.0795*Math.sin(a),Z0+LEN/2+.008);wind.setMatrixAt(i,m);}}
  const rotor=new THREE.Group();mo.add(rotor);{const f=new Kit();const s=new THREE.Shape();s.absarc(0,0,.0640,0,TAU);s.holes.push(circ(0,0,.019));for(let i=0;i<8;i++){const a=(i+.5)/8*TAU;s.holes.push(circ(.033*Math.cos(a),.033*Math.sin(a),.0065));}f.add(M('motoreE','dsteel',{key:'rot',p:{color:0x767d83,roughness:.4}}),extr(s,LEN,0,40),0,0,Z0);
    for(let p=0;p<8;p++)for(const q of[1,-1]){const a=p/8*TAU+q*.185;const g=box(.0065,.0235,LEN+.004,.0008,1);g.rotateZ(q*-.45);g.translate(.0520,0,0);g.rotateZ(a);f.add(M('motoreE',p%2?'magS':'magN'),g,0,0,Z0+LEN/2+.002);}
    f.add(M('motoreE','steel'),cyl(.0188,LEN+.12,'z',28),0,0,Z0+LEN/2-.028);f.done(rotor);}
  const arrow=new THREE.Group();mo.add(arrow);{const s=poly([[-.006,0],[.006,0],[.006,.036],[.016,.036],[0,.058],[-.016,.036],[-.006,.036]]);const m=reg(new THREE.MeshBasicMaterial({color:0xffffff}),'motoreE');const a=mesh(null,m,new THREE.ShapeGeometry(s),arrow);a.position.z=Z0+LEN+.036;a.scale.setScalar(1.05);a.position.y=0;a.castShadow=false;}
  /* riduttore */
  const cpos=V(-1.215,.415,0),d1=Math.hypot(.115,.055),d2=Math.hypot(.135,.09),m1=2*d1/72,m2=2*d2/72,rm='riduttore';const mkG=(n,m,z,x,y,w=.026,tw=.12)=>{const mt=reg(new THREE.MeshStandardMaterial({color:0xb2b8bc,metalness:1,roughness:.28}),rm);const o=mesh(null,mt,gear(n,m,w,{bore:.3,tw}),root);o.position.set(x,y,z);return o;};
  const gA=mkG(18,m1,-.045,MC.x,MC.y,.028,.44),gB=mkG(54,m1,-.045,cpos.x,cpos.y,.026,-.147),gC=mkG(18,m2,-.085,cpos.x,cpos.y,.036,-.44);
  const D=buildDiff(root,rm,false,-.085);const gD=mesh(null,reg(new THREE.MeshStandardMaterial({color:0xb2b8bc,metalness:1,roughness:.28}),rm),gear(54,m2,.030,{bore:.66,tw:.147}),D.car);gD.position.z=-.085-.0;
  const rk=new Kit();rk.add(M(rm,'steel'),cyl(.011,.10,'z',18),cpos.x,cpos.y,-.075);rk.add(M(rm,'steel'),cyl(.012,.07,'z',18),MC.x,MC.y,-.045);
  {const h=hull3([[MC.x,MC.y,.050],[cpos.x,cpos.y,.112],[AXR,WR,.140]]);const s=poly(h.o,[h.i]);rk.add(M(rm,'alu'),extr(s,.085,0),0,0,-.115);rk.add(M(rm,'red'),new THREE.ShapeGeometry(s),0,0,-.0295);rk.add(M(rm,'alu'),extr(poly(h.o),.006,0),0,0,-.121);}
  /* inverter: contenitore aperto */
  const iv=V(-1.115,.565,.02),IM=M('inverter','alu');const bx=(w,h,d,x,y,z,m=IM)=>rk.add(m,box(w,h,d,.003),iv.x+x,iv.y+y,iv.z+z);
  bx(.25,.010,.26,0,-.062,0);bx(.25,.128,.008,0,0,-.128);bx(.008,.128,.26,-.121,0,0);bx(.008,.128,.26,.121,0,0);bx(.234,.006,.004,0,.061,.127,M('inverter','red'));for(const s of[1,-1])bx(.008,.128,.002,.121*s,0,.1305,M('inverter','red'));bx(.25,.010,.002,0,-.062,.1305,M('inverter','red'));
  bx(.215,.004,.22,0,.035,-.01,M('inverter','green',{key:'pcb',p:{color:0x1d6b45}}));for(let i=0;i<12;i++)bx(.018,.006,.014,-.09+(i%6)*.036,.040,-.06+Math.floor(i/6)*.07,M('inverter','gloss'));bx(.05,.05,.20,.085,-.02,0,M('inverter','black'));
  const ig=[];for(let p=0;p<3;p++)for(let h=0;h<2;h++){const m=reg(new THREE.MeshStandardMaterial({color:0x23272b,roughness:.4,emissive:[0xff5a2a,0xffd23a,0x3aa8ff][p],emissiveIntensity:0}),'inverter');const o=mesh(null,m,box(.036,.022,.085,.003),root);o.position.set(iv.x-.092+p*.050,iv.y-.044,iv.z+(h?.065:-.045));ig.push(o);}
  const PC=[0xff5a2a,0xffd23a,0x3aa8ff];for(let p=0;p<3;p++){const x=iv.x-.092+p*.050;const c=curve([[x,iv.y-.04,iv.z+.118],[x,iv.y-.075,iv.z+.135],[x+.008,.488,.150],[x+.012,.462,.120]]);rk.add(M('inverter','copper'),tube(c,.007,30,10));flows.push({c,col:PC[p],n:7,size:.030,sys:'inverter',v:s=>Math.cos(s.el-p*TAU/3)*.45,on:s=>s.on*Math.min(1,s.amp*2)*(.25+.75*Math.abs(Math.cos(s.el-p*TAU/3)))});}
  rk.done(root);flows=h2?[]:flows0;
  /* ricarica */
  hk=ra;
  const obc=V(-1.68,.545,-.28);ra.add(M('ricarica','alu'),box(.24,.10,.28,.010),obc.x,obc.y,obc.z);for(let i=0;i<9;i++)ra.add(M('ricarica','alu'),box(.006,.018,.26,.002,1),obc.x-.10+i*.025,obc.y+.057,obc.z);
  const port=V(-1.60,.80,-.885);ra.add(M('ricarica','black'),cyl(.050,.05,'z',34),port.x,port.y,port.z+.01);
  const chg=s=>s.charge===1?1:0,dcg=s=>s.charge===2?1:0;const RV=M('ricarica','hv');
  hv([[port.x,port.y,port.z+.03],[-1.61,.76,-.72],[-1.66,.64,-.50],[obc.x,obc.y+.04,obc.z-.12]],.011,{m:RV,sys:'ricarica',col:0x7fe08a,v:s=>.55,on:chg});
  hv([[obc.x+.12,obc.y-.02,obc.z+.05],[-1.46,.50,-.20],[-1.24,.52,-.17],[-1.02,.46,-.16],[-.96,.33,-.14],[x0+.03,y0+.10,-.10]],.010,{m:RV,sys:'ricarica',v:s=>.55,on:chg});
  hv([[port.x+.02,port.y-.02,port.z+.03],[-1.50,.72,-.70],[-1.20,.60,-.50],[-1.0,.42,-.30],[-.95,.31,-.20],[x0+.03,y0+.10,-.12]],.014,{m:RV,sys:'ricarica',v:s=>1.7,on:dcg,s:.030});
  // colonnina
  const post=new THREE.Group();only.add(post);{const f=new Kit(),pm=M('post','white'),pz=-2.05;const r=[];for(const[y,w,d]of[[0,.19,.13],[.02,.20,.14],[1.30,.19,.13],[1.36,.17,.11]])r.push(ring(y,0,0,w,d,6,32));const g=loft(r);g.rotateZ(Math.PI/2);f.add(pm,g,-1.75,0,pz);f.add(M('post','gloss'),box(.26,.20,.01,.01),-1.75,1.08,pz+.136);f.add(M('post','green',{key:'l',p:{color:0x46d17a,emissive:0x2fbf62,emissiveIntensity:1.2}}),box(.26,.012,.01,.003),-1.75,.94,pz+.137);f.add(M('post','black'),box(.10,.13,.06,.02),-1.75,.78,pz+.15);
    const c=curve([[-1.75,.76,pz+.18],[-1.76,.40,pz+.32],[-1.72,.16,pz+.62],[-1.66,.34,-1.16],[-1.61,.72,-1.03],[port.x,port.y,-.955]]);f.add(M('post','black'),tube(c,.016,80,12));f.add(M('post','black'),cyl(.036,.10,'z',26),port.x,port.y,-.955);f.add(M('post','black'),box(.045,.10,.05,.015),port.x,port.y-.05,-.99);f.done(post);flows.push({c,col:0x7fe08a,n:44,size:.045,sys:'post',v:s=>.7,on:s=>s.charge?1:0});}
  /* fronte: vano bagagli, 12 V, termica */
  const fr=[];ra.add(M('batteria','black',{key:'fr',p:{color:0x2b2e31,roughness:.8}}),sheet((s,t)=>{const a=lerp(0,TAU,s),h=t;const e=lerp(.80,1,h);const c=Math.cos(a),n=Math.sin(a),p=2/5;return V(1.62+.20*e*Math.sign(c)*Math.abs(c)**p,lerp(.50,.765,h),-.02+.36*e*Math.sign(n)*Math.abs(n)**p);},60,6,.006));ra.add(M('batteria','black',{key:'fr'}),box(.31,.008,.56,.004),1.62,.50,-.02);
  const l12=V(1.17,.62,-.60);ra.add(M('elE','black'),box(.14,.13,.17,.01),l12.x,l12.y,l12.z);ra.add(M('elE','red',{key:'pl'}),cyl(.009,.02,'y',14),l12.x-.03,l12.y+.075,l12.z+.05);ra.add(M('elE','black'),cyl(.009,.02,'y',14),l12.x+.04,l12.y+.075,l12.z+.05);
  const dcdc=V(1.18,.60,.0);ra.add(M('elE','alu'),box(.18,.07,.24,.008),dcdc.x,dcdc.y,dcdc.z);ra.add(M('elE','alu',{key:'vcu'}),box(.12,.03,.12,.005),1.16,.70,-.24);
  const W=M('elE','black',{key:'w',p:{color:0x3a3420}});const w=(p,r,o)=>{const c=curve(p);ra.add(o.m??W,tube(c,r,60,8));flows.push({c,col:o.col??0xffe14a,n:Math.max(6,Math.round(c.getLength()*18)),size:o.s??.024,sys:o.sys??'elE',v:o.v??(s=>.5),on:o.on??(s=>s.key)});};
  w([[x1,y0+.08,-.03],[1.0,.26,-.03],[1.04,.45,-.02],[1.10,.59,0]],.010,{m:M('elE','hv'),col:0xffb347,on:s=>s.on,v:s=>.3,s:.034});
  w([[1.18,.64,-.08],[1.18,.70,-.30],[1.16,.71,-.50],[1.14,.70,-.55]],.006,{on:s=>s.on});w([[1.14,.70,-.55],[1.12,.74,-.40],[1.15,.72,-.28]],.004,{});
  w([[1.13,.71,-.24],[.98,.72,-.30],[.86,.80,-.36],[.62,.90,-.37]],.005,{});w([[1.16,.70,-.55],[1.50,.70,-.70],[1.85,.66,-.66],[1.98,.63,-.56]],.004,{on:s=>s.lights});w([[1.13,.69,-.24],[.94,.44,-.60],[.75,.31,-.78],[-.8,.33,-.79],[-1.7,.72,-.72],[-2.05,.77,-.60]],.004,{on:s=>s.lights});
  w([[1.13,.69,-.20],[.96,.42,-.34],[.80,.335,-.40],[-.55,.335,-.40],[-.92,.50,-.25],[-1.02,.60,-.08]],.003,{col:0x5fe0ff,on:s=>s.on,s:.018,v:s=>.8});
  // radiatore, compressore (pompa di calore), tubi
  for(const s of[1,-1])ra.add(M('raffrE','black'),box(.036,.30,.045,.008),1.93,.40,.32*s);for(let i=0;i<20;i++)ra.add(M('raffrE','alu'),box(.022,.0045,.60,.001,1),1.93,.262+i*.0145,0);for(let i=0;i<60;i++)ra.add(M('raffrE','alu',{key:'fin',p:{color:0x8e979c}}),box(.016,.28,.0012,.0003,1),1.93,.40,-.295+i*.01);
  ra.add(M('raffrE','alu'),lathe(hard([[0,-.10],[.045,-.10],[.055,-.08],[.055,.05],[.048,.055],[.048,.10],[0,.10]]),'x',30),1.60,.36,.10);ra.add(M('raffrE','hv',{key:'c'}),box(.05,.03,.05,.006),1.55,.42,.10);ra.add(M('raffrE','black'),cyl(.038,.09,'z',24),1.45,.34,-.16);
  const cc=[[1.92,.28,-.32],[1.78,.28,-.28],[1.55,.30,-.20],[1.45,.34,-.12],[1.20,.30,-.20],[1.02,.19,-.40],[.90,.15,-.58]],cr=[[-.86,.150,.60],[-.98,.20,.52],[-1.02,.32,.32],[-1.04,.46,.24],[-1.07,.484,.14]],cb=[[-1.16,.478,.16],[-1.24,.52,.30],[-1.02,.36,.48],[-.96,.16,.66],[-.86,.128,.76],[0,.122,.77],[.86,.128,.76],[1.10,.22,.50],[1.50,.30,.32],[1.80,.50,.32],[1.92,.52,.32]];
  for(const[p,a,b]of[[cc,0x35d0ff],[cr,0xff9a5a],[cb,0xff6a3a]]){const c=curve(p);ra.add(COOL,tube(c,.013,90,10));flows.push({c,col:a,n:Math.round(c.getLength()*24),size:.026,sys:'raffrE',v:s=>.45,on:s=>s.on});}
  for(let i=0;i<4;i++){const y=.29+i*.07;flows.push({c:curve([[1.946,y,.31],[1.946,y,-.31]].map(p=>p)),col:0xff6a3a,col2:0x35d0ff,n:14,size:.018,sys:'raffrE',v:s=>.35,on:s=>s.on});}
  ra.done(only);
  const col=new THREE.Color(),cool=new THREE.Color(0x3f78b8),hotc=new THREE.Color(0xffa23a),chc=new THREE.Color(0x58d987);let gm=0,tt=0;
  const PH=PC.map(c=>new THREE.Color(c)),SEQ=[[0,1],[0,1],[2,-1],[2,-1],[1,1],[1,1]];
  return {post,rotor,
    update(S,dt){tt+=dt;gm+=S.dang;const mr=gm*9;rotor.rotation.z=-mr;gA.rotation.z=-mr+.1;const off=Math.atan2(cpos.y-MC.y,cpos.x-MC.x);gB.rotation.z=mr/3+mesA(18,54,off);gC.rotation.z=mr/3+.05;
      // campo dello statore: anticipa il rotore in trazione, ritarda in recupero
      const el=mr*4;S.el=el;const lead=clamp(S.pw/60,-1,1)*Math.PI/2;const am=S.on*(S.amp||0);
      for(let i=0;i<SL;i++){const[p,s]=SEQ[i%6];const c=Math.cos(el+lead-p*TAU/3)*s*am;col.copy(PH[p]).multiplyScalar(.10+.95*Math.abs(c));wind.setColorAt(i,col);}wind.instanceColor.needsUpdate=true;
      arrow.rotation.z=-mr-lead/4;arrow.visible=S.fieldArrow&&am>.05;
      ig.forEach((o,i)=>{const p=i>>1,c=Math.cos(el+lead-p*TAU/3),on=(i&1?c<0:c>0)?1:0;const pwm=.5+.5*Math.sign(Math.sin(tt*46)+Math.abs(c)*1.2-.4);o.material.emissiveIntensity=on*Math.abs(c)*pwm*am*1.6;});
      const f=S.charge?2.4:S.pw>0?1:-1;if(!h2)for(let i=0;i<192;i++){const w=.5+.5*Math.sin(cp[i][0]*7*(f>1?-1:1)*Math.sign(f)+tt*4*(S.on||S.charge?1:0));const a=S.charge?.65:Math.min(1,Math.abs(S.pw)/45)*S.on;col.copy(cool);const full=S.soc*192>((i*37)%192);if(!full)col.multiplyScalar(.45);col.lerp(S.charge||S.pw<0?chc:hotc,a*w*w*.85);cells.setColorAt(i,col);}if(!h2)cells.instanceColor.needsUpdate=true;
      D.update(S,0);post.visible=S.postVis;
    }};
}
const mesA=(a,b,o)=>o*(a+b)/b+Math.PI/b;
import {hull,circPts} from './kit.js';
function hull3(c){const f=d=>hull(c.flatMap(p=>circPts(p[0],p[1],p[2]+d,40)));return{o:f(.006),i:f(0)};}
