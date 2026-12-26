// Ciclistica: ruote, freni, forcella, forcellone, monoammortizzatore, telaio, catena, scarichi
import {THREE,V,TAU,clamp,lerp,sstep,Kit,M,CM,reg,box,cyl,lathe,hard,tube,extr,poly,circ,gear,coil,loft,ring,sheet,link,unit,mesh,curve,hull,circPts,vtube,beam,skin} from './kit.js';
import {DEG} from './engine.js';
const UP=V(0,1,0);
export function buildChassis(root,b,en,flows){
  const c=b.ch,K=String(b.k),xf=c.wb/2,xr=-c.wb/2,rk=c.rake*DEG,S1=Math.sin(rk),C1=Math.cos(rk),old=K==='66';
  const FR=CM('telaio','alu',0,{key:K,p:{color:old?0xa31f1a:0xb9bfc3,metalness:old?.2:.85,roughness:old?.4:.42}}),FU=M('telaio','alu',{key:'u'+K,p:{color:old?0xa31f1a:0xb9bfc3,metalness:old?.2:.85,roughness:.42}});
  const heat=[];
  /* ---------- ruote ---------- */
  const carb=c.disc>0&&!old;
  const mkDisc=(r)=>{const m=reg(new THREE.MeshStandardMaterial({color:0x2a2b2d,metalness:.3,roughness:.4,emissive:0xff3a08,emissiveIntensity:0}),'freni');heat.push(m);return m;};
  const steelD=reg(new THREE.MeshStandardMaterial({color:0xa9adb0,metalness:1,roughness:.34}),'freni');
  const wheel=(R,w,front)=>{const g=new THREE.Group(),k=new Kit(),rr=old?.232:.2159,h=w/2,pr=[];
    // profilo tondo da moto: corona ad arco, fianco corto
    const cw=h*1.0,crown=h*(old?1.05:1.0);for(let i=0;i<=26;i++){const a=lerp(-1,1,i/26),z=cw*Math.sin(a*Math.PI/2*.94)/Math.sin(Math.PI/2*.94),y=R-crown*(1-Math.sqrt(Math.max(0,1-(z/cw*.965)**2)));pr.push([y,z]);}
    const rb=h*(old?.62:.86);const P=[...hard([[rr-.004,-rb],[rr+.008,-rb-.002]]),[lerp(rr,pr[0][0],.55),-cw*1.0],...pr,[lerp(rr,pr[0][0],.55),cw*1.0],...hard([[rr+.008,rb+.002],[rr-.004,rb]])];
    k.add(M('ruote','rubber'),lathe(P,'z',84));
    if(old)for(let i=0;i<90;i++){const a=i/90*TAU;for(const z of[-.5,0,.5])k.addM(M('ruote','gloss'),box(.010,.0024,.007,.0006),new THREE.Matrix4().makeRotationZ(a+(z?0:.035)).multiply(new THREE.Matrix4().makeTranslation(0,R-crown*(1-Math.sqrt(1-(z*.965)**2))-.0009,z*cw)));}
    const wm={mag:M('ruote','magn',{p:{color:0xa98a45,metalness:.75,roughness:.4}}),six:M('ruote','gloss',{key:'rm',p:{color:0x2a2d30,metalness:.6,roughness:.4}}),tri:M('ruote','white',{key:'rm3',p:{color:0xe9ecee,metalness:.2,roughness:.35}}),wire:M('ruote','alu',{key:'rw',p:{color:0xd6d9da}})}[c.wheel];
    k.add(wm,lathe(hard([[rr-.016,-rb*.72],[rr-.004,-rb*.98],[rr+.007,-rb-.001],[rr+.007,-rb+.003],[rr-.002,-rb*.80],[rr-.008,0],[rr-.002,rb*.80],[rr+.007,rb-.003],[rr+.007,rb+.001],[rr-.004,rb*.98],[rr-.016,rb*.72],[rr-.020,0],[rr-.016,-rb*.72]]),'z',72));
    const sp=(a0,r0,r1,w0,w1,t0,t1,tw=0,z0=0)=>{const rs=[];for(let j=0;j<=10;j++){const t=j/10,r=lerp(r0,r1,t),ww=lerp(w0,w1,t)+.010*t**6+.006*(1-t)**5;rs.push(ring(r,tw*Math.sin(t*Math.PI*.5)*1,z0*(1-t),ww,lerp(t0,t1,t),3.4,14));}const s=loft(rs);k.add(wm,s,0,0,0,0,0,a0);};
    const hubR=front?.032:.040;
    if(c.wheel==='mag')for(let i=0;i<5;i++)for(const q of[-1,1])sp(i/5*TAU+q*.13,hubR-.004,rr-.012,.0062,.0048,h*.30,h*.42,q*.020);
    if(c.wheel==='six')for(let i=0;i<6;i++)sp(i/6*TAU,hubR-.004,rr-.012,.0105,.0070,h*.34,h*.42);
    if(c.wheel==='tri')for(let i=0;i<3;i++)sp(i/3*TAU+.3,hubR-.004,rr-.012,.026,.019,h*.36,h*.44);
    if(c.wheel==='wire'){for(let i=0;i<40;i++){const a=i/40*TAU,sg=i%2?1:-1,tw=(i%4<2?1:-1)*.62,z=sg*.040;const p0=V(.105*Math.cos(a+tw),.105*Math.sin(a+tw),z),p1=V((rr-.016)*Math.cos(a),(rr-.016)*Math.sin(a),0);const m=new THREE.Matrix4().compose(p0,new THREE.Quaternion().setFromUnitVectors(UP,p1.clone().sub(p0).normalize()),V(1,p0.distanceTo(p1),1));k.addM(M('ruote','chrome'),unit(cyl(.0011,1,'y',6)),m);}
      k.add(M('freni','magn',{key:'dr'}),lathe(hard([[.014,-.052],[.060,-.050],[.092,-.044],[.110,-.040],[.113,-.040],[.113,.040],[.110,.040],[.092,.044],[.060,.050],[.014,.052]]),'z',52));for(let i=0;i<8;i++)k.add(M('freni','magn',{key:'dr'}),lathe(hard([[.112,-.0012],[.119,-.0012],[.119,.0012],[.112,.0012],[.112,-.0012]]),'z',48),0,0,-.030+i*.0086);
    }else k.add(wm,lathe(hard([[.012,-h*.62],[hubR*.8,-h*.62],[hubR,-h*.40],[hubR*.92,0],[hubR,h*.40],[hubR*.8,h*.62],[.012,h*.62],[.012,-h*.62]]),'z',36));
    // dischi
    const dz=front?.066:0;
    if(!old&&front)for(const s of[-1,1]){const dm=mkDisc();const sh=poly(circPts(0,0,c.disc,72),[circ(0,0,c.disc-.043)]);const dg=extr(sh,.0078,.0004,60);k.add(dm,dg,0,0,s*dz-.0039);
      for(let i=0;i<44;i++)k.add(M('freni','gloss'),cyl(.0021,.0010,'z',8),(c.disc-.010)*Math.cos(i/44*TAU),(c.disc-.010)*Math.sin(i/44*TAU),s*(dz+.0043));
      k.add(M('freni','gold'),extr(poly(circPts(0,0,c.disc-.047,60),[...Array(9)].map((_,i)=>circ((c.disc-.071)*Math.cos(i/9*TAU),(c.disc-.071)*Math.sin(i/9*TAU),.0135)).concat([circ(0,0,.030)])),.005,.0006),0,0,s*(dz-.004)-.0025);for(let i=0;i<9;i++)k.add(M('freni','steel'),cyl(.0052,.0125,'z',12),(c.disc-.045)*Math.cos((i+.5)/9*TAU),(c.disc-.045)*Math.sin((i+.5)/9*TAU),s*dz);}
    if(!old&&!front){const hs=[];for(let i=0;i<24;i++){const r=c.discR-.012-(i%2)*.014;hs.push(circ(r*Math.cos(i/24*TAU),r*Math.sin(i/24*TAU),.0036));}k.add(steelD,extr(poly(circPts(0,0,c.discR,60),[circ(0,0,.052),...hs]),.0045,.0003),0,0,.112);k.add(M('freni','dsteel'),lathe(hard([[.030,.06],[.054,.110],[.054,.116],[.030,.070],[.030,.06]]),'z',30));}
    k.done(g);return g;};
  /* ---------- avantreno: riferimento con y lungo l'asse di sterzo ---------- */
  const O=V(xf-c.off*C1,c.rf-c.off*S1,0);
  const frame=new THREE.Group();frame.position.copy(O);frame.rotation.z=rk;root.add(frame); // y' = (-sin, cos)
  const steer=new THREE.Group();frame.add(steer);const slide=new THREE.Group();steer.add(slide);
  const legZ=old?.088:.108,legX=c.off-(old?.018:.012);
  {const k=new Kit(),s=new Kit();const top=c.lf;const GO=M('sospA','gold',{key:'fk',p:{color:0xc9a02c,metalness:.85,roughness:.28}}),CHm=M('sospA','chrome'),DSm=M('sospA','dsteel'),AL=M('sospA','alu');
    for(const z of[-legZ,legZ]){
      if(c.usd){k.add(GO,lathe(hard([[0,.245],[.0285,.245],[.0285,.262],[.0270,.266],[.0270,.42],[.0265,top+.03],[0,top+.03]]),'y',32),legX,0,z);k.add(DSm,lathe(hard([[0,top+.03],[.023,top+.03],[.020,top+.038],[0,top+.038]]),'y',6),legX,0,z);
        s.add(CHm,cyl(.0215,.42,'y',28),legX,.03+.21,z);const zz=Math.sign(z);
        s.add(AL,loft([ring(-.05,0,0,.018,.017,2.6,18),ring(-.005,0,0,.030,.026,3,18),ring(.045,0,0,.030,.027,2.6,18),ring(.085,0,0,.025,.025,2.2,18)].map(r=>r.map(p=>V(p.y,p.x,p.z)))),legX+.004,.0,z);
        // attacco radiale e pinza
        s.add(AL,box(.060,.100,.016,.005),legX-.055,.062,zz*(.066+.030),0,0,.35);
      }else{k.add(CHm,cyl(.0165,.44,'y',24),legX,top-.20,z);k.add(M('sospA','black'),lathe([[.018,.27],...[...Array(26)].map((_,i)=>[i%2?.027:.0215,.275+i*.0062]),[.020,.44]],'y',24),legX,0,z);
        s.add(M('sospA','alu',{key:'sl',p:{color:0xb3b8ba,roughness:.4}}),lathe(hard([[0,-.045],[.018,-.045],[.024,-.02],[.0235,.24],[.026,.245],[.026,.27],[0,.27]]),'y',26),legX,.0,z);k.add(M('sospA','black'),cyl(.027,.10,'y',26),legX,.49,z);}
    }
    const clamp3=(y,h,r)=>{const sh=new THREE.Shape();const p=hull([...circPts(legX,-legZ,r,24),...circPts(legX,legZ,r,24),...circPts(-.004,0,.030,24)]);p.forEach((q,i)=>i?sh.lineTo(...q):sh.moveTo(...q));const g=extr(sh,h,.002);g.rotateX(Math.PI/2);k.add(old?M('sospA','alu'):M('sospA','grey',{key:'tc',p:{color:0x9ba1a5,metalness:.8,roughness:.35}}),g,0,y+h,0);};
    clamp3(top-.030,.022,.036);clamp3(top-.205,.034,.038);k.add(M('sospA','steel'),cyl(.0135,.21,'y',20),0,top-.10,0);
    // manubri, leve, pedane freno, cruscotto
    const HB=M('sterzo','dsteel'),RU=M('sterzo','rubber');for(const z of[-1,1]){const yb=old?top-.10:top-.055,p0=V(legX-.0,yb,z*legZ),p1=V(legX-(old?.10:.150),yb-(old?.045:.030),z*(old?.262:.258));const g=unit(cyl(.0110,1,'y',18));const m=new THREE.Matrix4().compose(p0,new THREE.Quaternion().setFromUnitVectors(UP,p1.clone().sub(p0).normalize()),V(1,p0.distanceTo(p1),1));k.addM(HB,g,m);const q0=p0.clone().lerp(p1,.46),g2=unit(cyl(.0165,1,'y',20));k.addM(RU,g2,new THREE.Matrix4().compose(q0,new THREE.Quaternion().setFromUnitVectors(UP,p1.clone().sub(p0).normalize()),V(1,q0.distanceTo(p1),1)));k.add(HB,lathe(hard([[.027,-.016],[.034,-.016],[.034,.016],[.027,.016],[.027,-.016]]),'y',28),legX,yb,z*legZ);
      k.add(HB,tube([[legX-.030,yb-.018,z*.165],[legX-.028,yb-.026,z*.182],[legX-.070,yb-.034,z*.225],[legX-.100,yb-.036,z*.262]],.0052,20,8));k.add(HB,box(.030,.022,.030,.006),legX-.035,yb-.012,z*.158);}
    k.add(M('sterzo','black'),cyl(.018,.030,'y',20),legX+.030,top-.015,.17);
    k.done(steer);s.done(slide);
  }
  const fw=wheel(c.rf,c.wf,true);fw.position.set(c.off,0,0);slide.add(fw);
  mesh('sospA','steel',cyl(.0100,legZ*2+.05,'z',20),slide).position.set(c.off,0,0);
  // pinze radiali con pastiglie mobili
  const pads=[];const calM=M('freni','caliper',{key:K,p:{color:K==='26'?0xbfc4c8:K==='02'?0xc9a227:0xd6a92e,metalness:.7,roughness:.32}});
  const caliper=(par,x,y,z,rd,a,s=1,wd=.034)=>{const g=new THREE.Group();g.position.set(x,y,z);g.rotation.z=a;par.add(g);const k=new Kit();const sh=new THREE.Shape();sh.absarc(0,0,rd+.016,-.33,.33,false);sh.absarc(0,0,rd-.046,.30,-.30,true);sh.closePath();for(const q of[-1,1])k.add(calM,extr(sh,wd*.5-.007,.003,14),0,0,q>0?.008:-wd*.5+.0-.001);
    const br=new THREE.Shape();br.absarc(0,0,rd+.018,-.30,.30,false);br.absarc(0,0,rd+.004,.30,-.30,true);br.closePath();k.add(calM,extr(br,wd,.002,14),0,0,-wd/2);for(const t of[-.17,.17])for(const q of[-1,1])k.add(M('freni','dsteel'),cyl(.0135,.006,'z',20),(rd-.020)*Math.cos(t),(rd-.020)*Math.sin(t),q*(wd/2+.003));
    k.done(g);const ps=new THREE.Shape();ps.absarc(0,0,rd-.003,-.27,.27,false);ps.absarc(0,0,rd-.040,.27,-.27,true);ps.closePath();for(const q of[-1,1]){const p=mesh('freni','black',extr(ps,.0045,.0005,10),g);pads.push({p,z:q>0?.0052:-.0097,q});}return g;};
  if(!old)for(const s of[-1,1])caliper(slide,c.off,0,s*.066,c.disc,Math.PI-.62-rk*0,s);
  else{const k=new Kit();for(const s of[-1,1]){k.add(M('freni','magn',{key:'pl',p:{color:0x8a7f6c}}),lathe(hard([[.012,s*.050],[.098,s*.046],[.102,s*.053],[.080,s*.066],[.012,s*.070],[.012,s*.050]]),'z',44),c.off,0,0);k.add(M('freni','gloss'),box(.034,.052,.022,.008),c.off+.075,.030,s*.064,0,0,.2);k.add(M('freni','dsteel'),box(.010,.075,.006,.002),c.off-.045,.060,s*.074,0,0,.4);k.add(M('freni','alu'),tube([[c.off-.03,-.075,s*.068],[c.off-.05,-.02,s*.090],[legX,.10,s*legZ]],.006,16,8));}k.done(slide);}
  // tubi freno
  {const k=new Kit();if(!old)for(const s of[-1,1])k.add(M('freni','black'),tube([[legX+.030,c.lf-.03,.17],[legX+.055,c.lf-.12,.10],[legX+.060,.40,s*.095],[legX+.030,.22,s*.112],[c.off-.12,.13,s*.088]],.0035,40,8));k.done(steer);}
  /* ---------- forcellone ---------- */
  const PV=V(...c.pivot,0),swing=new THREE.Group();swing.position.copy(PV);root.add(swing);const RA=V(xr-PV.x,c.rr-PV.y,0),La=RA.length(),aZ=c.armZ;
  const rw=wheel(c.rr,c.wr,false);rw.position.copy(RA);swing.add(rw);
  const spk=mesh('catena','steel',gear(old?44:40,.0050,.006,{bore:.55}),swing);spk.position.set(RA.x,RA.y,-c.chain);const rs=(old?44:40)*.005/2;
  {const k=new Kit(),SA=M('sospP',old?'red':'alu',{key:'sa'+K,p:{color:old?0xa31f1a:K==='26'?0x24272a:0xc3c9cc,metalness:old?.2:K==='26'?.35:.85,roughness:.42}});
    k.add(SA,lathe(hard([[.011,-aZ-.006],[.028,-aZ-.006],[.028,aZ+.006],[.011,aZ+.006],[.011,-aZ-.006]]),'z',28));
    for(const s of[-1,1]){const E=V(RA.x,RA.y,s*aZ);
      if(c.arm==='tube')k.add(SA,tube([V(0,0,s*aZ),V(RA.x*.5,RA.y*.5+.002,s*(aZ-.004)),E],.0165,30,14));
      else if(c.arm==='gull'&&s>0)k.add(SA,beam([V(0,.012,s*(aZ-.02)),V(-.12,.070,s*(aZ-.006)),V(-.30,.085,s*(aZ+.002)),V(-.46,.030,s*aZ),E],t=>lerp(.036,.024,t),t=>.0135,5,34));
      else k.add(SA,beam([V(0,0,s*(aZ-.02)),V(RA.x*.35,RA.y*.35+.008,s*(aZ-.004)),V(RA.x*.7,RA.y*.7+.006,s*aZ),E],t=>lerp(.050,.026,t),t=>lerp(.018,.0135,t),6,34));
      if(c.arm==='brace'){k.add(SA,beam([V(-.03,.035,s*(aZ-.024)),V(-.16,.112,s*(aZ-.018)),V(-.32,.085,s*(aZ-.006)),V(RA.x+.10,RA.y+.012,s*aZ)],t=>lerp(.018,.014,t),.0115,5,26));k.add(SA,extr(poly([[-.05,.02],[-.16,.108],[-.30,.082],[-.44,.0],[-.2,0]]),.004,.001),0,0,s*(aZ-.012)-.002);}
      k.add(SA,box(.075,.052,.020,.006),RA.x-.006,RA.y,s*(aZ+.001));k.add(M('sospP','steel'),cyl(.017,.008,'z',6),RA.x,RA.y,s*(aZ+.015));}
    if(c.arm!=='tube'){k.add(SA,box(.055,.075,2*aZ-.04,.012),-.085,.012,0);if(c.arm==='brace')k.add(SA,box(.030,.030,2*aZ-.05,.008),-.155,.104,0);}else k.add(SA,cyl(.014,2*aZ,'z',18),-.10,-.005,0);
    k.add(M('sospP','steel'),cyl(.0095,2*aZ+.03,'z',18),RA.x,RA.y,0);
    k.done(swing);
    if(!old)caliper(swing,RA.x,RA.y,.1145,c.discR,-2.1,1,.028);
  }
  /* ---------- sospensione posteriore ---------- */
  const L=[];const bar=r=>unit(lathe([[0,0],[r*1.8,0],[r*1.9,.06],[r,.14],[r,.86],[r*1.9,.94],[r*1.8,1],[0,1]],'y',14));
  const shockK=(zz)=>{const g=new THREE.Group();root.add(g);const body=mesh('sospP','gold',unit(cyl(.0195,1,'y',24)),g),rod=mesh('sospP','chrome',unit(cyl(.0075,1,'y',14)),g),sp=mesh('sospP','spring',unit(coil(old?.026:.0315,old?.0032:.0052,1,old?9:7,14)),g),e0=mesh('sospP','dsteel',cyl(old?.028:.036,.010,'y',26),g),e1=mesh('sospP','dsteel',cyl(old?.028:.036,.010,'y',26),g);return(a,b)=>{const l=(t)=>a.clone().lerp(b,t);link(body,l(.52),l(.98));link(rod,l(.02),l(.56));link(sp,l(.12),l(.80));for(const[e,t]of[[e0,.12],[e1,.80]]){e.position.copy(l(t));e.quaternion.copy(body.quaternion);}};};
  const rot=(p,a)=>V(p.x*Math.cos(a)-p.y*Math.sin(a),p.x*Math.sin(a)+p.y*Math.cos(a),p.z);let susp;
  if(c.shock==='twin'){const s1=shockK(),s2=shockK();susp=a=>{[[s1,-1],[s2,1]].forEach(([f,s])=>f(rot(V(RA.x+.060,RA.y+.012,s*(aZ+.022)),a).add(PV),V(-.455,.660,s*(aZ+.012))));};}
  else{const sf=shockK(),unitS=c.shock==='unit',R0=V(-.108,-.040,0),fT=V(PV.x+.012,PV.y-.150,0),topF=V(PV.x-.052,PV.y+.268,0),topA=V(-.150,.135,0);
    const sS=V(.060,.018,0),sT=V(-.022,-.062,0);const rock=new THREE.Group();root.add(rock);const rg=new Kit();for(const z of[-.024,.019])rg.add(M('sospP','steel'),extr(poly(hull([...circPts(0,0,.015,18),...circPts(sS.x,sS.y,.012,18),...circPts(sT.x,sT.y,.012,18)]),[circ(.008,-.010,.009)]),.005,.0008),0,0,z);rg.done(rock);for(const p of[V(0,0,0),sS,sT]){const m=mesh('sospP','brass',cyl(.0065,.058,'z',14),rock);m.position.copy(p);}
    const tie=[-.030,.030].map(z=>[mesh('sospP','red',bar(.0055),root),z]);const at=(r)=>rot(sT,r);const tl=PV.clone().add(R0).add(sT).distanceTo(fT);
    susp=a=>{const R=rot(R0,a).add(PV);let lo=-1.0,hi=1.0;const f=r=>rot(sT,r).add(R).distanceTo(fT)-tl;let best=0,bd=9;for(let i=0;i<=80;i++){const r=-.9+i*.0225,d=Math.abs(f(r));if(d<bd){bd=d;best=r;}}let st=.0112;for(let i=0;i<10;i++){for(const q of[-st,st])if(Math.abs(f(best+q))<Math.abs(f(best)))best+=q;st*=.55;}
      rock.position.copy(R);rock.rotation.z=best;const bot=rot(sS,best).add(R),tp=unitS?rot(topA,a).add(PV):topF;sf(bot,tp);for(const[m,z]of tie){link(m,rot(sT,best).add(R).setZ(z),fT.clone().setZ(z));}};
    const k=new Kit();if(!unitS){k.add(FU,box(.030,.030,.20,.006),topF.x,topF.y+.008,0);}k.add(FU,box(.030,.028,.090,.006),fT.x,fT.y,0);k.add(FU,beam([V(fT.x,fT.y,-.035),V(PV.x+.004,PV.y-.06,-.055),V(PV.x+.008,PV.y-.01,-.08)],.010,.008,4,8));k.add(FU,beam([V(fT.x,fT.y,.035),V(PV.x+.004,PV.y-.06,.055),V(PV.x+.008,PV.y-.01,.08)],.010,.008,4,8));k.done(root);}
  /* ---------- telaio ---------- */
  const hp=y=>V(O.x-S1*y,O.y+C1*y,0),H0=hp(c.lf-.185),H1=hp(c.lf-.035);
  {const k=new Kit();const hm=new THREE.Matrix4().compose(H0,new THREE.Quaternion().setFromUnitVectors(UP,H1.clone().sub(H0).normalize()),V(1,H0.distanceTo(H1),1));k.addM(FR,unit(lathe(hard([[.0195,0],[.032,0],[.032,1],[.0195,1],[.0195,0]]),'y',32)),hm);
    const E=b.en.P;
    if(old){ // doppia culla in tubi: per lo smontaggio del motore i tubi passano davanti e sotto
      const T=(p,r=.0125)=>k.add(FR,tube(p,r,60,12));for(const s of[-1,1]){T([H0.clone().add(V(-.004,-.006,s*.02)),V(.365,.60,s*.095),V(.318,.40,s*.172),V(.24,.215,s*.150),V(.05,.185,s*.120),V(-.13,.215,s*.105),V(-.165,.36,s*.100)]);T([H1.clone().add(V(-.008,-.004,s*.02)),V(.30,.682,s*.090),V(.02,.664,s*.115),V(-.115,.56,s*.112),V(-.165,.36,s*.100)]);T([V(-.03,.668,s*.115),V(-.25,.672,s*.115),V(-.48,.685,s*.108),V(-.60,.70,s*.090)],.0095);T([V(-.155,.42,s*.102),V(-.30,.54,s*.116),V(-.455,.668,s*.124)],.0095);k.add(FR,box(.05,.09,.008,.002),-.155,.365,s*.100);}
      T([V(-.60,.70,-.090),V(-.625,.703,0),V(-.60,.70,.090)],.0095);T([V(.05,.185,-.12),V(.05,.185,.12)],.010);T([V(.10,.668,-.108),V(.10,.668,.108)],.010);T([V(-.165,.36,-.1),V(-.165,.36,.1)],.014);
    }else{const zz=K==='92'?.128:.138;
      for(const s of[-1,1]){k.add(FR,beam([H0.clone().lerp(H1,.5).add(V(.004,0,s*.028)),V(.360,.745,s*.090),V(.24,.712,s*zz),V(.08,.655,s*(zz+.004)),V(-.075,.555,s*(zz-.004)),V(PV.x+.014,.455,s*(zz-.018))],t=>lerp(.068,.048,sstep(.1,.9,t))+.004*Math.sin(t*3.1),t=>.0155,7,44,24));
        // piastra perno forcellone
        k.add(FR,extr(poly([[PV.x+.058,PV.y+.145],[PV.x-.036,PV.y+.115],[PV.x-.046,PV.y],[PV.x-.026,PV.y-.128],[PV.x+.022,PV.y-.135],[PV.x+.040,PV.y-.04]],[circ(PV.x,PV.y,.020),[[PV.x-.020,PV.y+.045],[PV.x+.020,PV.y+.055],[PV.x+.012,PV.y+.095],[PV.x-.016,PV.y+.088]]]),.014,.0025),0,0,s*(zz-.024)-.007);
        k.add(M('telaio','dsteel'),cyl(.023,.010,'z',6),PV.x,PV.y,s*(zz-.010));
        // attacco motore anteriore
        const hd=V(E[0]+.12,E[1]+(K==='92'?.10:.16),s*(zz-.022));k.add(FR,beam([V(.235,.675,s*(zz-.004)),V(.236,.62,s*(zz-.010)),hd],.020,.006,5,10));
        // telaietto posteriore
        const sub=M('telaio','carbon');k.add(sub,beam([V(-.055,.640,s*.105),V(-.22,.700,s*.108),V(-.44,.790,s*.085),V(-.62,.850,s*.050)],.012,.008,5,20));}
      k.add(FR,box(.050,.034,2*zz-.03,.010),PV.x+.034,.500,0);k.add(FR,box(.036,.030,2*zz-.06,.008),PV.x-.004,PV.y-.112,0);}
    k.done(root);}
  /* ---------- scarichi ---------- */
  const wave=[];
  if(b.pipes){const HM=M('scarico','hot',{key:'p'+K,p:{color:K==='66'?0x3a3533:0xc29a86,opacity:K==='66'?.62:.50}}),k=new Kit();for(const o of en.cy){const pts=b.pipes[o.i];if(!pts)continue;const c0=curve([o.ex,o.ex.clone().addScaledVector(o.exd,.028),...pts.map(p=>V(...p))]);
      const r=b.mega?t=>t<.52?.0125+.001*t:lerp(.0130,.030,clamp((t-.52)/.44))-.006*sstep(.97,1,t):b.pipes.r;k.add(HM,vtube(c0,r,90,18));flows.push({c:c0,col:0xff8a4a,col2:0x9aa0a6,n:b.mega?34:42,size:.013,sys:'scarico',v:S=>S.air*1.7,on:S=>S.on*(.3+.7*(Math.floor((((S.crank-o.f)%(4*Math.PI)+4*Math.PI)%(4*Math.PI))/Math.PI)===1)),spread:.004});}
    if(b.muff)k.add(M('scarico','carbon'),vtube(curve(b.muff),t=>.034+.016*Math.sin(Math.min(1,t*1.6)*Math.PI/2),30,24));k.done(root);}
  if(b.en.two){ // camere di espansione: cono, controcono, spillo
    const PP=[[[.355,.285,-.045],[.300,.190,-.062],[.10,.155,-.070],[-.10,.170,-.090],[-.32,.215,-.128],[-.60,.275,-.165],[-.76,.300,-.172]],
      [[-.150,.560,-.100],[-.235,.640,-.092],[-.36,.715,-.078],[-.50,.790,-.066],[-.64,.850,-.062],[-.78,.895,-.060]],
      [[.362,.285,.095],[.300,.185,.070],[.10,.150,.052],[-.10,.170,.082],[-.32,.225,.150],[-.60,.330,.176],[-.76,.375,.178]],
      [[-.145,.565,.045],[-.235,.655,.055],[-.36,.735,.062],[-.50,.805,.060],[-.64,.862,.058],[-.78,.905,.056]]];
    const rf=t=>t<.20?lerp(.0180,.0205,t/.20):t<.52?lerp(.0205,.0440,(t-.20)/.32):t<.60?.0440:t<.78?lerp(.0440,.0110,(t-.60)/.18):t<.83?.0105:t<.85?lerp(.0105,.0200,(t-.83)/.02):.0200;
    const HM=M('scarico','hot',{key:'p92',p:{color:0xb7a596,opacity:.60}}),k=new Kit();
    en.cy.forEach((o,i)=>{const c0=curve([o.ex,o.ex.clone().addScaledVector(o.exd,.030),...PP[i].map(p=>V(...p))]);k.add(HM,vtube(c0,rf,120,22));
      flows.push({c:c0,col:0xff8a4a,col2:0x9aa0a6,n:46,size:.013,sys:'scarico',v:S=>S.air*1.6,on:S=>S.on*.8,spread:.012});
      const wm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{a:{value:-1},b:{value:-1},o:{value:0}},vertexShader:'varying float u;void main(){u=uv.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float u;uniform float a,b,o;void main(){float p=exp(-pow((u-a)/.032,2.))*step(0.,a),q=exp(-pow((u-b)/.032,2.))*step(0.,b);vec3 c=vec3(1.,.42,.10)*p+vec3(.15,.65,1.)*q;gl_FragColor=vec4(c,(p+q)*o);\n#include <colorspace_fragment>\n}'});
      const m=new THREE.Mesh(vtube(c0,t=>rf(t)*.93,120,20),wm);m.renderOrder=12;root.add(m);wave.push({m,wm,o});});k.done(root);}
  /* ---------- catena ---------- */
  const nC=old?96:104,pc=.0159,CH=new THREE.InstancedMesh(box(pc*.94,.0115,.009,.003,1),M('catena','gold',{key:'ch'}),nC);CH.frustumCulled=false;CH.userData.sys='catena';root.add(CH);let cT=0;const m4=new THREE.Matrix4(),qz=new THREE.Quaternion(),ZA=V(0,0,1);
  const chain=(x2,y2,adv)=>{const[x1,y1]=en.gb.sC,r1=en.gb.rS,r2=rs,dx=x2-x1,dy=y2-y1,d=Math.hypot(dx,dy),th=Math.atan2(dy,dx),al=Math.asin((r2-r1)/d);
    const tl=Math.sqrt(d*d-(r2-r1)**2),a1=Math.PI-2*al,a2=Math.PI+2*al,Lt=2*tl+r1*a1+r2*a2;cT=(cT+adv)%Lt;const n1=th+Math.PI/2+al; // punto alto di tangenza
    for(let i=0;i<nC;i++){let s=((i/nC*Lt+cT)%Lt+Lt)%Lt,x,y,a;const u=th+al;
      // percorso: pignone alto -> corona alta -> attorno -> corona bassa -> pignone basso -> attorno (senso inverso alla marcia corretto da adv)
      const nx=-Math.sin(u),ny=Math.cos(u),up=nx*0+ny>0?1:-1;const pA=[x1+nx*r1,y1+ny*r1];
      if(s<tl){x=pA[0]+Math.cos(u)*s;y=pA[1]+Math.sin(u)*s;a=u;}
      else if((s-=tl)<r2*a2){const f=u+Math.PI/2-s/r2;x=x2+r2*Math.cos(f);y=y2+r2*Math.sin(f);a=f-Math.PI/2;}
      else if((s-=r2*a2)<tl){const w=th-al,mx=Math.sin(w),my=-Math.cos(w);x=x2+mx*r2-Math.cos(w)*s;y=y2+my*r2-Math.sin(w)*s;a=w+Math.PI;}
      else{s-=tl;const f=th-al-Math.PI/2-s/r1;x=x1+r1*Math.cos(f);y=y1+r1*Math.sin(f);a=f-Math.PI/2;}
      qz.setFromAxisAngle(ZA,a);m4.makeRotationFromQuaternion(qz).setPosition(x,y,-c.chain);CH.setMatrixAt(i,m4);}CH.instanceMatrix.needsUpdate=true;};
  /* ---------- raffreddamento, freno post, pedane, elettronica ---------- */
  {const k=new Kit();if(!old){const RD=CM('raffr','alu',0,{key:'fin',p:{color:0x6f787d}});const rx=t=>V(lerp(.372,.330,t),lerp(.640,.330,t),0),n=20;const x0=K==='92'?.408:.392;
      const rad=(xt,yt,xb,yb,w)=>{const N2=26;for(let i=0;i<=N2;i++){const t=i/N2;k.add(RD,sheet((u,v)=>V(lerp(xb,xt,t)-.030*(2*u-1)**2*-1*-1+(-v*.026),lerp(yb,yt,t),lerp(-w,w,u)),10,1,.0032),0,0,0);}for(const s of[-1,1])k.add(M('raffr','black'),beam([V(xb-.045,yb,s*w),V(xt-.045,yt,s*w)],.018,.011,5,4));};
      rad(.408,.655,.372,.455,K==='92'?.165:.155);
      const HS=M('raffr','hose',{key:'h',p:{color:0x1f4d4a,opacity:.55}});const h1=curve([[E0(0),E0(1)-.02,.09],[.20,.33,.125],[.31,.38,.145],[.345,.47,.150]]),h2=curve([[.36,.64,-.150],[.29,.655,-.125],[.20,.60,-.090],[.15,.55,-.05]]);k.add(HS,tube(h1,.0125,30,12));k.add(HS,tube(h2,.0125,30,12));
      flows.push({c:h2,rev:1,col:0xff5a3a,n:14,size:.012,sys:'raffr',v:S=>S.pump*.7,on:S=>S.on,spread:.004},{c:h1,rev:1,col:0x35d0ff,n:16,size:.012,sys:'raffr',v:S=>S.pump*.7,on:S=>S.on,spread:.004});for(let i=0;i<4;i++){const t=(i+.5)/4,x=lerp(.372,.408,t)-.012,y=lerp(.455,.655,t);flows.push({c:curve([[x-.03,y,-.145],[x,y,0],[x-.03,y,.145]]),col:0xff5a3a,col2:0x35d0ff,n:16,size:.010,sys:'raffr',v:S=>S.pump*.5,on:S=>S.on});}
      function E0(i){return b.en.P[i];}
    }else{for(let i=0;i<9;i++)k.add(M('raffr','alu'),box(.022,.0022,.20,.0005),.395,.545+i*.007,0);for(const s of[-1,1])k.add(M('raffr','black'),box(.026,.066,.012,.004),.395,.573,s*.104);}
    for(const s of[-1,1]){const px=PV.x-.085,py=PV.y+(old?.02:.075),z=s*(old?.150:.150);k.add(M('telaio','dsteel'),beam([V(PV.x+.02,PV.y+.06,s*.125),V(px+.02,py+.02,z),V(px,py,z+s*.008)],.010,.006,4,10));k.add(M('telaio','dsteel'),cyl(.0085,.075,'z',14),px,py,z+s*.045);k.add(M('telaio','dsteel'),beam([V(px+.02,py-.004,z+s*.006),V(px+.10,py-.030,z+s*.012),V(px+.165,py-.022,z+s*.012)],.006,.005,4,10));k.add(M('telaio','dsteel'),cyl(.006,.035,'z',12),px+.165,py-.022,z+s*.030);}
    if(!old){const x=K==='92'?-.05:.0;k.add(M('elett','blue'),box(.085,.030,.115,.005),-.335,.755,0);if(K==='26'){k.add(M('elett','green',{key:'imu'}),box(.045,.022,.040,.004),-.255,.690,0);k.add(M('elett','black'),box(.10,.045,.07,.006),-.26,.735,0);}k.add(M('elett','black'),tube([[-.33,.735,.03],[-.20,.70,.09],[.02,.70,.105],[.25,.75,.09],[.40,.80,.05]],.0055,50,8));k.add(M('elett','black'),tube([[-.10,.69,.095],[.05,.62,.10],[.15,.55,.07]],.0045,24,8));
      for(const[g,z]of[[slide,1]])void 0;k.add(M('elett','blue'),cyl(.0055,.035,'y',12),PV.x-.10,PV.y+.02,-.10);}
    k.done(root);
    const e=new Kit();e.add(M('elett','blue'),cyl(.0055,.040,'y',12),c.off+.05,.055,.085);if(!old){e.done(slide);}}
  let aF=0,aR=0,aS=0,ht=0;
  return{cool(){ht=0;for(const m of heat)m.emissiveIntensity=0;},steer,slide,swing,fw,rw,O,wave,hp,PV,RA,La,xf,xr,rs,
    update(S,dt){aF+=S.dang*b.ch.rr/b.ch.rf;aR+=S.dang;fw.rotation.z=-aF;rw.rotation.z=-aR;spk.rotation.z=-aR;
      slide.position.y=S.cf;steer.rotation.y=S.steer;const y=S.cr;const a0=Math.atan2(RA.y,RA.x),yy=clamp((RA.y+y)/La,-.9,.9),a1=Math.PI-Math.asin(yy);const da=a1-(a0<0?a0+TAU:a0);swing.rotation.z=da;susp(da);
      const ax=rot(RA,da).add(PV);chain(ax.x,ax.y,-S.dang*rs);
      for(const p of pads)p.p.position.z=p.z-p.q*.0011*S.brk;ht+=((S.brk*clamp(S.v/25))-ht)*Math.min(1,dt*(S.brk>.1?1.3:.5));for(const m of heat)m.emissiveIntensity=ht*2.4;S.ht=ht;
      for(const w of wave){const p=(((S.crank-w.o.f)%TAU+TAU)%TAU)/DEG;const t=(p-86)/(272-86);const u=w.wm.uniforms;u.o.value=S.wave*S.on;if(t>0&&t<1){u.a.value=t<.46?lerp(.01,.66,t/.46):-1;u.b.value=t>=.46?lerp(.66,.01,(t-.46)/.54):-1;}else{u.a.value=u.b.value=-1;}w.m.visible=S.wave>.01;}
    }};
}
