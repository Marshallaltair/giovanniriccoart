// Motore parametrico: V4, V5, sei in linea, due tempi. Le quote arrivano da bikes.js
import {THREE,V,TAU,clamp,lerp,sstep,Kit,M,CM,reg,box,cyl,lathe,hard,tube,extr,poly,circ,gear,coil,sheet,link,unit,mesh,curve,hull,circPts,vtube} from './kit.js';
export const DEG=Math.PI/180;
const mod=(a,m)=>((a%m)+m)%m;
export function glow(){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#fff');g.addColorStop(.25,'#ffffffcc');g.addColorStop(1,'#fff0');x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c);}
let GL;
// estrusione lungo l'asse del cilindro: forma in (u,-z)
const boredV=(sh,v0,v1,seg=22)=>{const g=extr(sh,v1-v0,0,seg);g.rotateX(-Math.PI/2);g.translate(0,v0,0);return g;};
const rect=(u0,u1,z0,z1)=>[[u0,-z1],[u1,-z1],[u1,-z0],[u0,-z0]];
// bordo di un condotto: due linee parallele alla mezzeria
function chan(pts,w,n=10){const c=curve(pts.map(p=>[p[0],p[1],0])),A=[],B=[];for(let i=0;i<=n;i++){const p=c.getPoint(i/n),t=c.getTangent(i/n),k=typeof w==='function'?w(i/n):w;A.push([p.x-t.y*k,p.y+t.x*k]);B.push([p.x+t.y*k,p.y-t.x*k]);}return[A,B];}
export function buildEngine(root,flows,c){
  if(!GL)GL=glow();
  const P=c.P,two=!!c.two,cyc=two?TAU:2*TAU,rev=c.rev||1,rc=c.stroke/2,l=c.rod,b2=c.bore/2,ch=c.ch,vT=rc+l+ch,D=vT+.0006,K=c.k;
  const pinV=p=>rc*Math.cos(p)+Math.sqrt(l*l-(rc*Math.sin(p))**2);
  const bks=c.banks.map((b,i)=>{const a=b.b*DEG,e=b.e,sn=Math.sin(a),cs=Math.cos(a);return{...b,a,i,M:new THREE.Matrix4().makeBasis(V(cs*e,-sn*e,0),V(sn,cs,0),V(0,0,1)).setPosition(P[0],P[1],0),d:V(sn,cs,0),u:V(cs*e,-sn*e,0),cy:[]};});
  const cy=c.cyl.map((q,i)=>{const b=bks[q.k];const o={i,z:q.z,b,f:q.f*DEG,ft:q.f*DEG,pipe:q.pipe,zi:q.zi??q.z};b.cy.push(o);return o;});
  const W=(b,u,v,z=0)=>V(u,v,z).applyMatrix4(b.M);
  const T4=(x,y,z,rx=0,ry=0,rz=0)=>new THREE.Matrix4().compose(V(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),V(1,1,1));
  const k=new Kit('statico'),add=(m,g,b,u=0,v=0,z=0,rx=0,ry=0,rz=0)=>k.addM(m,g,b.M.clone().multiply(T4(u,v,z,rx,ry,rz)));
  const zc0=c.zc,ST=M('mov','steel'),DS=M('mov','dsteel');
  const AC=c.caseCol||0x8f959a,HC=c.headCol||0xb4b9bc;
  /* ============ basamento: anello attorno ad albero e cambio, aperto dove partono i cilindri ============ */
  const rw=rc+.034,sh=c.box?[[0,0,rw],[...c.sh.m,.058],[...c.sh.c,.058]]:[[0,0,rw]];
  if(c.idler)sh.push([...c.idler,.034]);
  const hR=(dr)=>{const h=hull(sh.flatMap(s=>circPts(s[0],s[1],s[2]+dr,48)));return a=>{const dx=Math.sin(a),dy=Math.cos(a);let R=.05;for(let i=0;i<h.length;i++){const p=h[i],q=h[(i+1)%h.length],ex=q[0]-p[0],ey=q[1]-p[1],det=ex*dy-ey*dx;if(Math.abs(det)<1e-9)continue;const t=(ex*p[1]-ey*p[0])/det,s=(dx*p[1]-dy*p[0])/det;if(t>0&&s>=-1e-6&&s<=1.000001)R=Math.max(R===.05?0:R,t);}return R;};};
  const Ri=hR(0),Ro=hR(.0075),win=bks.map(b=>[b.a,Math.asin(Math.min(.97,(b2+.004)/(rw+.004)))]);
  if(two)for(const b of bks)win.push([b.reed*DEG,.42]);
  const open=a=>win.some(([m,h])=>Math.abs(mod(a-m+Math.PI,TAU)-Math.PI)<h);
  const caseM=CM('blocco','alu',zc0,{key:K,p:{color:AC,metalness:.7,roughness:.5}});
  {const N=240;let run=null;const segs=[];for(let i=0;i<=N*2;i++){const a=i/N*TAU;if(open(a)){if(run){segs.push(run);run=null;}}else{if(run)run.push(a);else if(i<=N)run=segs.length||i?[a]:null;}if(run&&run.length>N){segs.push(run);break;}if(i>N&&!run)break;}
   const seen=new Set();for(const r of segs){const key=(mod(r[r.length-1],TAU)).toFixed(3);if(r.length<3||seen.has(key))continue;seen.add(key);const at=(R,a)=>[P[0]+R*Math.sin(a),P[1]+R*Math.cos(a)];const full=r.length>N;
     const pts=[...r.map(a=>at(Ro(a),a)),...r.slice().reverse().map(a=>at(Ri(a),a))];if(!full){const zz=c.box?c.zwg:c.zw,g=extr(poly(pts.reverse()),zz*2,0);k.add(caseM,g,0,0,-zz);}}
   const zg_=c.box?c.zwg:c.zw;
   // parti laterali dell'albero, più larghe del cambio
   if(zg_<c.zw-.002){const N=160,st=[];let run=[];for(let i=0;i<=N*2;i++){const a=i/N*TAU;if(open(a)){if(run.length>2)st.push(run);run=[];}else run.push(a);if(run.length>N)break;}if(run.length>2&&!st.length)st.push(run);const sn=new Set();for(const r of st){const key=mod(r[r.length-1],TAU).toFixed(2);if(sn.has(key)||(r[0]===0&&open(-.02)===false&&st.length>1))continue;sn.add(key);const at=(R,a)=>[P[0]+R*Math.sin(a),P[1]+R*Math.cos(a)];const g=extr(poly([...r.map(a=>at(rw+.0075,a)),...r.slice().reverse().map(a=>at(rw,a))].reverse()),c.zw-zg_,0);for(const z of[-c.zw,zg_])k.add(caseM,g,0,0,z);}
     k.add(caseM,lathe(hard([[0,0],[rw+.0075,0],[rw+.0075,-.007],[rw-.006,-.012],[0,-.012]]),'z',48),P[0],P[1],-c.zw);}
   const pl=[...Array(80)].map((_,i)=>{const a=-i/80*TAU;return[P[0]+Ro(a)*Math.sin(a),P[1]+Ro(a)*Math.cos(a)];});
   k.add(caseM,extr(poly(pl),.007,.002),0,0,-zg_-.007);
   for(const s of sh.slice(c.box?1:0))k.add(caseM,lathe(hard([[0,0],[s[2]*.8,0],[s[2]*.8,.004],[s[2]*.7,.007],[0,.007]]),'z',40),P[0]+s[0],P[1]+s[1],-zg_-.0135);
   // coppa e olio
   if(!two){const x0=P[0]-.075,x1=P[0]+.05,yb=P[1]-Ro(Math.PI)-.006;k.add(caseM,extr(poly([[x0,yb-.030],[x1-.02,yb-.030],[x1,yb],[x1+.004,yb+.012],[x1-.006,yb+.012],[x1-.012,yb],[x1-.024,yb-.023],[x0+.008,yb-.023],[x0,yb+.012],[x0-.010,yb+.012],[x0-.010,yb]]),c.zw*1.9,0),0,0,-c.zw*.95);
    k.add(CM('blocco','fluid',zc0,{key:'oil'+K,p:{color:0xd98a1c,opacity:.9}},0xd98a1c),box(x1-x0-.03,.017,c.zw*1.88,.002),(x0+x1)/2-.008,yb-.0135,0);}
   // supporti di banco
   for(const z of c.mains){if(z>zc0+.004)continue;const g=extr(poly(circPts(0,0,.036,30),[circ(0,0,.0185)]),.012,.001);k.add(caseM,g,P[0],P[1],z-.006);k.add(M('mov','brass'),lathe(hard([[.0168,-.006],[.0186,-.006],[.0186,.006],[.0168,.006],[.0168,-.006]]),'z',30),P[0],P[1],z);}
  }
  /* ============ cilindri ============ */
  const s=c.hs,q=b2/.0405,vv=[],throt=[],reeds=[],pv=[],sparks=[],inj=[];
  const PIPE=M('aria','pipe',{key:'air',p:{color:0xa9cfe6,opacity:.34}}),HOT=M('scarico',c.hot||'hot',c.hotP||{});
  for(const b of bks){
    const zs=b.cy.map(o=>o.z),z0=Math.min(...zs)-b2-.0085,z1=Math.max(...zs)+b2+.0085,zc=b.zc;
    const BL=CM('blocco','alu',zc,{key:'b'+K,p:{color:AC,metalness:.7,roughness:.5}}),HD=CM('testa','alu',zc,{key:'h'+K,p:{color:HC,metalness:.8,roughness:.42}}),LI=CM('blocco','steel',zc,{key:'l'+K,p:{color:0xaab0b4,roughness:.25}});
    const v0=Math.sqrt(Math.max(1e-5,(rw+.002)**2-b2*b2))-.002;
    if(!two){
      const hw=b2+.0125,pit=c.pitch[b.i]||.2,rj=Math.min(b2+.0075,pit/2-.0007);
      const holes=r=>b.cy.map(o=>circ(0,-o.z,r));
      if(c.air){ // cilindri alettati
        for(const o of b.cy){add(LI,lathe(hard([[b2,v0],[b2+.0035,v0],[b2+.0035,D],[b2,D],[b2,v0]]),'y',40),b,0,0,o.z);}
        for(let v=v0+.006;v<D-.003;v+=.0068){for(const r of[[z0-.008,-.0125],[.0125,z1+.008]]){const cs=b.cy.filter(o=>o.z>r[0]&&o.z<r[1]);const g=boredV(poly(rect(-hw-.014,hw+.014,r[0],r[1]),cs.map(o=>circ(0,-o.z,b2+.003))),v,v+.0021);add(BL,g,b);}}
      }else{
        add(BL,boredV(poly(rect(-hw,hw,z0,z1),holes(b2+.0026)),v0,v0+.012),b);
        add(BL,boredV(poly(rect(-hw,hw,z0,z1),holes(rj)),v0+.012,D-.006),b);add(BL,boredV(poly(rect(-hw,hw,z0,z1),holes(b2+.0026)),D-.006,D),b);
        for(const o of b.cy){add(LI,lathe(hard([[b2,v0],[b2+.0026,v0],[b2+.0026,D],[b2,D],[b2,v0]]),'y',44),b,0,0,o.z);
          add(CM('blocco','cool',zc,{key:'j'+K,p:{opacity:.9,emissive:0x0d4f4b}},0x2fa8a0),lathe(hard([[b2+.0028,v0+.0125],[rj-.0002,v0+.0125],[rj-.0002,D-.0065],[b2+.0028,D-.0065],[b2+.0028,v0+.0125]]),'y',40),b,0,0,o.z);}
      }
      /* testa in sezione: camera a tetto, condotti, sede candela */
      const H=.078*s,hh=.058*s,wp=.0118*s,al=c.va*DEG,uv=.0205*q,vs=D+.0075*q+(al>.3?.004:0);
      const ip=[[-uv,vs+.006*s],[-uv-.006*s,vs+.020*s],[-.040*s,D+.046*s],[-hh,D+.060*s]],xp=[[uv,vs+.006*s],[uv+.006*s,vs+.018*s],[.040*s,D+.030*s],[hh,D+.030*s]];
      const[iA,iB]=chan(ip,wp),[xA,xB]=chan(xp,wp*.92);const fx=(a,u)=>{a[a.length-1][0]=u;return a;};fx(iA,-hh);fx(iB,-hh);fx(xA,hh);fx(xB,hh);
      const pr=.0125*q+(al>.3?.006:0);
      const out=[[-hh,D],[-b2,D],[-.004*q,D+pr],[.004*q,D+pr],[b2,D],[hh,D],...xB.slice().reverse(),...xA,[hh,D+H],[-hh,D+H],...iB.slice().reverse(),...iA];
      const hz=c.air?[[z0-.004,-.0125],[.0125,z1+.004]]:[[z0,z1]];
      for(const[a,bb]of hz){const g=extr(poly(out),bb-a,0);g.translate(0,0,a);add(HD,g,b);
        const cv=sheet((t,w)=>{const an=w*Math.PI;return V(hh*1.02*Math.cos(an),D+H+.034*s*Math.pow(Math.max(0,Math.sin(an)),.55),lerp(a,bb,t));},2,22,.0032);add(CM('testa','black',zc,{key:'cv'+K,p:{color:c.cover||0x24272a,metalness:.4,roughness:.42}}),cv,b);
        const ep=[...Array(19)].map((_,i)=>{const an=i/18*Math.PI;return[hh*1.02*Math.cos(an),D+H+.034*s*Math.pow(Math.max(0,Math.sin(an)),.55)];});const eg=extr(poly(ep),.003,0);eg.translate(0,0,a);add(CM('testa','black',zc,{key:'cv'+K}),eg,b);}
      const vl=.074*s+.010,ct=b.ct={};
      const ax=(sd)=>V(Math.sin(al)*sd,Math.cos(al),0); // asse valvola verso l'alto (locale)
      ct.i=V(-uv,vs,0).addScaledVector(ax(-1),vl+.026*s);ct.e=V(uv,vs,0).addScaledVector(ax(1),vl+.026*s);
      b.lobes=[];
      for(const o of b.cy){
        // candela e bobina
        add(M('elett','white'),cyl(.0045*s,.030*s,'y',14),b,0,D+pr+.030*s,o.z);add(M('elett','steel'),cyl(.0055*s,.018*s,'y',12),b,0,D+pr+.008*s,o.z);add(M('elett','black'),cyl(.0085*s,.062*s,'y',16),b,0,D+pr+.074*s,o.z);add(M('elett','black'),box(.024*s,.016*s,.030*s,.004*s),b,0,D+pr+.112*s,o.z);
        // aspirazione: condotto, corpo farfallato, cornetto
        const dz=o.zi-o.z,ld=c.intake||[-.60,.80],L=c.trump||.105,ex=[-hh,D+.060*s],pt=t=>[ex[0]+ld[0]*L*t,ex[1]+ld[1]*L*t,o.z+dz*Math.min(1,t)];
        const cL=curve([[-uv,vs+.004,o.z],[-uv-.006*s,vs+.020*s,o.z],[-.040*s,D+.046*s,o.z],[ex[0],ex[1],o.z],pt(.35),pt(.7),pt(1)]);const wc=curve(cL.getSpacedPoints(18).map(p=>p.applyMatrix4(b.M)));
        const rt=wp*1.45;k.add(PIPE,vtube(wc,t=>lerp(wp*.95,rt,sstep(.1,.6,t))*(1+.38*Math.pow(clamp((t-.86)/.14),2.2)),44,18));
        flows.push({c:wc,rev:1,col:0x8fd0ff,n:12,size:.018*s+.003,sys:'aria',v:S=>S.air*1.3,on:S=>S.on*(.25+.75*(ph4(S,o)===2)),spread:.004*s});
        const at=wc.getPointAt(.66),tg=wc.getTangentAt(.66);const tp=mesh('aria','brass',cyl(rt*.93,.0018,'y',26),root);tp.position.copy(at);tp.userData.q=new THREE.Quaternion().setFromUnitVectors(V(0,1,0),tg);throt.push(tp);
        const bd=mesh('aria','alu',unit(lathe(hard([[rt*1.02,0],[rt*1.22,0],[rt*1.22,1],[rt*1.02,1],[rt*1.02,0]]),'y',28)),root);link(bd,wc.getPointAt(.60),wc.getPointAt(.72));bd.material.transparent;
        if(!c.air){const p0=wc.getPointAt(.80).add(b.u.clone().multiplyScalar(-rt*1.7)),p1=wc.getPointAt(.74);const ig=mesh('benzina','green',unit(cyl(.0062,1,'y',14)),root);link(ig,p0,p1);
          const top=wc.getPointAt(1).addScaledVector(wc.getTangentAt(1),.055),tp1=wc.getPointAt(1).addScaledVector(wc.getTangentAt(1),.030);const i2=mesh('benzina','green',unit(cyl(.0062,1,'y',14)),root);link(i2,top,tp1);if(c.solo)i2.visible=false;
          flows.push({c:curve([tp1,wc.getPointAt(.95),wc.getPointAt(.8)]),col:0xffb43a,n:12,size:.010,sys:'benzina',v:S=>.35,on:S=>S.on*S.thr*1.3*(ph4(S,o)===2),spread:.006});}
        else{const cb=mesh('benzina','alu',unit(cyl(rt*1.75,1,'y',24)),root);link(cb,wc.getPointAt(.56),wc.getPointAt(.78));const fl=mesh('benzina','brass',cyl(.011,.024,'y',18),root);fl.position.copy(wc.getPointAt(.67)).add(V(0,-.024,0));}
        // valvole, molle, camme
        for(const[sd,cen,ty]of[[-1,470*DEG,'i'],[1,250*DEG,'e']]){
          const dir=ax(sd),wd=dir.clone().transformDirection(b.M),wa=Math.atan2(-wd.x,wd.y),seat=V(sd*uv,vs,0),C=ct[ty];
          const lob=new THREE.Shape(),rb=.0125*s,lf=.0118*s*(c.lift||1);for(let j=0;j<=64;j++){const a=j/64*TAU,e=Math.abs(mod(a+Math.PI/2+Math.PI,TAU)-Math.PI),r=rb+lf*(t=>t*t*(3-2*t))(clamp(1-e/1.12));j?lob.lineTo(r*Math.cos(a),r*Math.sin(a)):lob.moveTo(r*Math.cos(a),r*Math.sin(a));} // naso verso -y
          for(const zz of[-1,1]){const zv=o.z+zz*.0172*q;
            const v=new Kit(),rv=(ty==='i'?.0162:.0138)*q;v.add(M('mov','chrome'),lathe([[0,-.002],[rv-.0006,-.002],[rv,0],[rv-.001,.0018],[rv*.45,.0062*q],[.0026,.012*q],[.0024,.022*q],[.0024,vl],[0,vl]],'y',26));v.add(DS,cyl(.0112*s,.0095*s,'y',20),0,vl+.006*s,0);v.add(DS,cyl(.0085*s,.0035*s,'y',18),0,vl-.004*s,0);
            const g=v.done(root);const sw=seat.clone().setZ(zv).applyMatrix4(b.M);g.position.copy(sw);g.rotation.z=wa;const r0=vl-.036*s;
            let sp;const bp=seat.clone().setZ(zv).addScaledVector(dir,r0).applyMatrix4(b.M);
            if(c.pneu){sp=mesh('mov',M('mov','glassy',{key:'pn',p:{color:0x49b4ff,opacity:.55,emissive:0x0b4d86}}),unit(cyl(.0105*s,1,'y',22,.02)),root);const cup=mesh('testa','alu',lathe(hard([[.0112*s,0],[.0128*s,0],[.0128*s,.020*s],[.0112*s,.020*s],[.0112*s,0]]),'y',26),root);cup.position.copy(bp);cup.rotation.z=wa;cup.material=CM('testa','alu',zv,{key:'cup'+K});}
            else sp=mesh('mov','spring',unit(coil(.0086*s,.0013*s,1,5.5,14)),root);
            sp.position.copy(bp);sp.rotation.z=wa;vv.push({g,sp,o,c:cen,w:wd,p:sw.clone(),h:.031*s,lf});
            const lm=mesh('mov',M('mov','steel',{key:'lobe',p:{color:0xd3b26a}}),extr(lob,.0088*s,.0005,8),root);lm.geometry.translate(0,0,-.0044*s);lm.position.copy(C.clone().setZ(zv).applyMatrix4(b.M));b.lobes.push({m:lm,o,cen,base:wa});}}
        flows.push({c:curve([[uv,vs+.004,o.z],[uv+.006*s,vs+.018*s,o.z],[.040*s,D+.030*s,o.z],[hh,D+.030*s,o.z]].map(p=>V(...p).applyMatrix4(b.M))),col:0xff7a3a,n:8,size:.016*s+.003,sys:'scarico',v:S=>S.air*1.6,on:S=>S.on*(ph4(S,o)===1),spread:.003});
        o.ex=W(b,hh,D+.030*s,o.z);o.exd=b.u.clone();
      }
      // alberi a camme e cascata di ingranaggi
      const zg=c.gz!=null?c.gz:z0-.012,md=.0019*Math.max(.8,s),uc=Math.abs(ct.i.x),vc=ct.i.y,rg=uc*.93;b.sh=[];
      for(const C of[ct.i,ct.e]){const sg=mesh('mov','steel',cyl(.0085*s,(c.air?z1-z0+.01:z1-zg+.004),'z',20),root);const wp0=C.clone().setZ((c.air?0:(z1+zg)/2-.002)).applyMatrix4(b.M);sg.position.copy(wp0);const gg=mesh('distr','gold',gear(Math.round(2*rg/md),md,.0085,{bore:.55}),root);gg.position.copy(C.clone().setZ(zg).applyMatrix4(b.M));b.sh.push(gg);}
      const r0=rg/2,nI=vc>.2?3:2;let lo=.004,hi=.09;const top=a=>r0+(2*nI-1)*a;for(let i=0;i<50;i++){const a=(lo+hi)/2,vB=top(a);Math.hypot(uc,vc-vB)>a+rg?lo=a:hi=a;}const ra=(lo+hi)/2;
      b.gt=[[0,r0]];for(let i=0;i<nI;i++)b.gt.push([r0+(2*i+1)*ra,ra]);
      b.gt=b.gt.map(([v,r],i)=>{const g=mesh('distr',i?'dsteel':'steel',gear(Math.max(8,Math.round(2*r/md)),2*r/Math.max(8,Math.round(2*r/md)),.0085,{bore:.4}),root);g.position.copy(V(0,v,zg).applyMatrix4(b.M));if(i)k.add(M('distr','steel'),cyl(r*.4,.014,'z',18),g.position.x,g.position.y,zg);return{g,r,s:i%2?-1:1};});
      b.gt.k=r0;b.gsgn=nI%2?1:-1;
    }else{
      /* ---- due tempi: luci nella canna, travasi, valvola allo scarico ---- */
      const hw=b2+.0215,zw=c.pz/2-.0008,vx1=vT-c.exo,vx0=vT-c.stroke,vt1=vT-c.tro;
      for(const o of b.cy){
        const R=b2+.0032,arc=(a0,a1,n=26)=>[...Array(n+1)].map((_,i)=>{const a=lerp(a0,a1,i/n);return[R*Math.cos(a),R*Math.sin(a)];});
        const Z=g=>{g.translate(0,0,o.z);return g;},wx=.0175,ax0=Math.asin(wx/R),wt=.013,at=Math.asin(wt/R);
        const cutR=poly(rect(-hw,hw,-zw,zw),[circ(0,0,R)]),low=poly(rect(-hw,hw,-zw,zw),[circ(0,0,R),[[-hw+.0045,-wt],[-R-.0045,-wt],[-R-.0045,wt],[-hw+.0045,wt]]]);
        // zona luci: scarico aperto a destra; sotto vt1 anche il travaso posteriore
        const exS=[[hw,wx],...arc(ax0,TAU-ax0,44),[hw,-wx],[hw,-zw],[-hw,-zw],[-hw,zw],[hw,zw]];
        const up=[...arc(ax0,Math.PI-at,20)],dn=[...arc(Math.PI+at,TAU-ax0,20)];
        const both=[[hw,wx],...up,[-hw+.0045,wt],[-hw+.0045,-wt],...dn,[hw,-wx],[hw,-zw],[-hw,-zw],[-hw,zw],[hw,zw]];
        add(BL,Z(boredV(low,v0,vx0)),b);add(BL,Z(boredV(poly(both),vx0,vt1)),b);add(BL,Z(boredV(poly(exS),vt1,vx1)),b);
        add(BL,Z(boredV(cutR,vx1,vx1+.004)),b);add(BL,Z(boredV(poly(rect(-hw,hw,-zw,zw),[circ(0,0,Math.min(zw-.0006,b2+.0085)+0)]),vx1+.004,D-.004)),b);add(BL,Z(boredV(cutR,D-.004,D)),b);
        add(CM('blocco','cool',zc,{key:'j'+K,p:{opacity:.9,emissive:0x0d4f4b}},0x2fa8a0),lathe(hard([[b2+.0033,vx1+.0045],[Math.min(zw-.0008,b2+.0083),vx1+.0045],[Math.min(zw-.0008,b2+.0083),D-.0045],[b2+.0033,D-.0045],[b2+.0033,vx1+.0045]]),'y',36),b,0,0,o.z);
        const win2=(v0,v1,open)=>{const pts=(r0,r1,a0,a1)=>poly([...[...Array(25)].map((_,i)=>{const a=lerp(a0,a1,i/24);return[r1*Math.cos(a),r1*Math.sin(a)];}),...[...Array(25)].map((_,i)=>{const a=lerp(a1,a0,i/24);return[r0*Math.cos(a),r0*Math.sin(a)];})]);if(!open){add(LI,lathe(hard([[b2,v0],[b2+.0031,v0],[b2+.0031,v1],[b2,v1],[b2,v0]]),'y',44),b,0,0,o.z);return;}
          const gaps=open.sort((a,b)=>a[0]-b[0]);gaps.forEach((g,i)=>{const n=gaps[(i+1)%gaps.length],a0=g[1],a1=n[0]+(i===gaps.length-1?TAU:0);add(LI,Z(boredV(pts(b2,b2+.0031,a0,a1),v0,v1)),b);});};
        const EXW=[-.62,.62],TR=[[1.05,2.0],[2.62,3.66],[4.28,5.23]];win2(v0,vx0);win2(vx0,vt1,[EXW,...TR]);win2(vt1,vx1,[EXW]);win2(vx1,D);
        // travasi laterali (lontani) come condotti trasparenti
        const TRM=M('miscela','pipe',{key:'tr',p:{color:0x9fd6b0,opacity:.34}});
        for(const sg of[-1,1]){const zz=sg*(b2+.001);const tc=curve([[0,v0-.006,o.z+sg*.018],[0,v0+.012,o.z+sg*(b2+.008)],[0,(v0+vx0)/2+.008,o.z+sg*(b2+.0125)],[0,vx0+.002,o.z+sg*(b2+.009)],[0,vx0+.007,o.z+zz*.9]].map(p=>V(...p).applyMatrix4(b.M)));k.add(TRM,tube(tc,.0072,30,12));flows.push({c:curve([...tc.getSpacedPoints(8),V(-.006,vT-.030,o.z+sg*.008).applyMatrix4(b.M),V(-.004,vT-.012,o.z).applyMatrix4(b.M)]),col:0x7fe0a0,n:12,size:.0095,sys:'miscela',v:S=>S.air*1.5,on:S=>S.on*tr2(S,o),spread:.003});}
        flows.push({c:curve([[-hw+.008,v0+.002,o.z],[-hw+.009,(v0+vx0)/2,o.z],[-hw+.011,vx0+.003,o.z],[-b2+.002,vx0+.009,o.z],[-.008,vT-.022,o.z],[0,vT-.008,o.z]].map(p=>V(...p).applyMatrix4(b.M))),col:0x7fe0a0,n:14,size:.0095,sys:'miscela',v:S=>S.air*1.5,on:S=>S.on*tr2(S,o),spread:.003});
        // testa a cupola con squish
        add(HD,lathe(hard([[.0065,D+.0165],[.0065,D+.0125],[.013,D+.010],[.0185,D+.0025],[b2-.0002,D+.0006],[Math.min(zw,b2+.012),D+.0006],[Math.min(zw,b2+.012),D+.013],[b2*.8,D+.024],[.012,D+.028],[.0065,D+.028],[.0065,D+.0165]]),'y',44),b,0,0,o.z);
        add(BL,Z(boredV(poly(rect(-hw,hw,-zw,zw),[circ(0,0,Math.min(zw-.0005,b2+.0123))]),D,D+.010)),b);
        for(let i=0;i<6;i++){const a=(i+.5)/6*TAU;add(M('testa','dsteel'),cyl(.0032,.012,'y',6),b,(b2-.002)*Math.cos(a)*.86,D+.023,o.z+(b2-.002)*Math.sin(a)*.86);}
        add(M('elett','white'),cyl(.0042,.026,'y',14),b,0,D+.046,o.z);add(M('elett','steel'),cyl(.0062,.022,'y',12),b,0,D+.024,o.z);add(M('elett','black'),cyl(.0078,.034,'y',16),b,0,D+.066,o.z);
        // condotto di scarico e valvola parzializzatrice
        const ve=(vx0+vx1)/2;const dc=curve([[b2+.001,ve,o.z],[hw,ve-.001,o.z],[hw+.012,ve-.004,o.z]].map(p=>V(...p).applyMatrix4(b.M)));k.add(HOT,vtube(dc,t=>lerp(.0135,.0175,t),10,18));
        const pg=mesh('scarico',M('scarico','gold',{key:'pv'}),box(.017,.0035,.032,.001),root);pg.userData={sys:'scarico',b,u:b2+.0125,v:vx1,z:o.z};pg.rotation.z=Math.atan2(b.u.y,b.u.x);pv.push(pg);
        o.ex=W(b,hw+.012,ve-.004,o.z);o.exd=b.u.clone();
        // pacco lamellare e carburatore, nel carter
        const ra=b.reed*DEG,rd=V(Math.sin(ra),Math.cos(ra),0),rn=V(rd.y,-rd.x,0),O=V(P[0],P[1],o.z);const fr=new THREE.Matrix4().makeBasis(rn,rd,V(0,0,1).negate().multiplyScalar(rn.clone().cross(rd).z>0?-1:1));
        const q0=new THREE.Quaternion().setFromRotationMatrix(fr),pa=(r,n=0)=>O.clone().addScaledVector(rd,r).addScaledVector(rn,n);
        const RB=CM('miscela','alu',zc,{key:'rb'+K,p:{color:0xa7adb0}});const rA=(m,g,r,n=0,rz=0)=>k.addM(m,g,new THREE.Matrix4().compose(pa(r,n),q0.clone().multiply(new THREE.Quaternion().setFromAxisAngle(V(0,0,1),rz)),V(1,1,1)));
        for(const sg of[-1,1])rA(RB,box(.0045,.050,.050,.001),rw+.022,sg*.0225);rA(CM('miscela','black',zc,{key:'rk'+K}),extr(poly([[-.030,0],[.030,0],[.030,.005],[-.030,.005]],[[[-.016,.0002],[.016,.0002],[.016,.0048],[-.016,.0048]]].slice(0,0)),.001,0),rw+.045);
        for(const sg of[-1,1]){const hold=new THREE.Group();hold.position.copy(pa(rw+.040,sg*.0165));hold.quaternion.copy(q0);root.add(hold);const inG=new THREE.Group();inG.rotation.z=0;hold.add(inG);
          // telaio inclinato fisso + petalo mobile
          const fx=mesh('miscela','black',box(.0022,.036,.040,.0005),inG);fx.geometry.translate(0,-.018,0);inG.rotation.z=-sg*.36;
          const pt=new THREE.Group();pt.position.set(sg*.0022,0,0);inG.add(pt);const pm=mesh('miscela',M('miscela','gold',{key:'pet',p:{color:0xe7c34a,metalness:.2}}),box(.0011,.036,.038,.0003),pt);pm.geometry.translate(0,-.018,0);reeds.push({g:pt,s:sg,o});}
        const cR=.0195;rA(PIPE,lathe(hard([[cR,0],[cR+.003,0],[cR+.003,.03],[cR,.03],[cR,0]]),'y',26),rw+.046);rA(CM('benzina','alu',zc,{key:'cb'+K,p:{color:0x9aa1a6}}),lathe(hard([[cR,0],[cR+.0065,0],[cR+.0065,.040],[cR,.040],[cR,0]]),'y',30),rw+.076);rA(M('benzina','brass'),box(.004,.012,.030,.001),rw+.096,-cR*.55);
        rA(M('benzina','black'),cyl(.011,.034,'x',18),rw+.096,cR+.020);rA(M('benzina','alu'),cyl(.013,.026,'x',20),rw+.096,-cR-.018);
        rA(M('aria','black'),lathe(hard([[cR,0],[cR+.002,0],[cR+.010,.022],[cR+.014,.026],[cR+.011,.028],[cR+.005,.020],[cR,0]]),'y',30),rw+.116);
        const ic=curve([pa(rw+.150),pa(rw+.10),pa(rw+.05),pa(rw+.010),pa(rc*.6)]);flows.push({c:ic,col:0x8fd0ff,col2:0x7fe0a0,n:18,size:.0105,sys:'miscela',v:S=>S.air*1.2,on:S=>S.on*rd2(S,o),spread:.006});
      }
    }
  }
  function ph4(S,o){return Math.floor(mod(S.crank-o.f,2*TAU)/Math.PI);} // 0 scoppio 1 scarico 2 aspirazione 3 compressione
  function tr2(S,o){const p=mod(S.crank-o.f,TAU)/DEG;return p>116&&p<244?1:0;}
  function rd2(S,o){const p=mod(S.crank-o.f,TAU)/DEG;return p>196&&p<368?1:p<20?1:0;}
  /* ============ albero motore ============ */
  const thr=c.throws.map(ids=>{const g=new THREE.Group();g.position.set(P[0],P[1],0);root.add(g);const zs=ids.map(i=>cy[i].z),a=Math.min(...zs)-c.rw/2-.0012,b=Math.max(...zs)+c.rw/2+.0012,f=new Kit(),wt=c.web;
    f.add(ST,cyl(c.pin,b-a+wt,'z',26),0,rc,(a+b)/2);
    const w=new THREE.Shape();if(two){w.absarc(0,0,rc+.022,0,TAU);w.holes.push(circ(0,-rc*.2,.004));w.holes.push(circ(.018,rc*.9,.006));w.holes.push(circ(-.018,rc*.9,.006));}
    else{const R=c.pin+.0055,Q=rc+.021;w.moveTo(-R*1.15,0);w.absarc(0,rc,R,Math.PI*.98,.02*Math.PI,true);w.lineTo(R*1.15,0);w.absarc(0,-.004,Q,-.18,Math.PI+.18,true);w.closePath();}
    for(const z of[a-wt,b])f.add(DS,(()=>{const g=extr(w,wt,.0012,20);return g;})(),0,0,z);f.done(g);return{g,o:cy[ids[0]],a:a-wt,b:b+wt};});
  const cr=new THREE.Group();cr.position.set(P[0],P[1],0);root.add(cr);{const f=new Kit();const srt=[...thr].sort((x,y)=>x.a-y.a);let z=-c.zw-.004;for(const t of srt){f.add(ST,cyl(.0165,Math.max(.002,t.a-z),'z',26),0,0,(z+t.a)/2);z=t.b;}const zE=c.box?c.zp+.012:c.zw+.02;f.add(ST,cyl(.0165,zE-z,'z',26),0,0,(z+zE)/2);f.done(cr);}
  /* ============ bielle, pistoni, gas ============ */
  const PI=M('mov','alu',{key:'pis',p:{color:0xe2e5e7,metalness:.85,roughness:.3}});
  for(const o of cy){
    const p=new Kit();const r=b2-.0005,sk=two?.030:.0135*s;const ring2=two?[.020,.0135]:[ch-.0055*q,ch-.0105*q];const prof=[[0,ch],[r-.003,ch],[r,ch-.0012]];for(const y of ring2)prof.push([r,y+.0012],[r-.0025,y+.0012],[r-.0025,y-.0012],[r,y-.0012]);
    prof.push([r,-sk+.004],[r-.0008,-sk],[r-.004,-sk],[r-.004,ch-.013*q],[0,ch-.008*q]);p.add(PI,lathe(hard(prof),'y',44));for(const y of ring2)p.add(DS,lathe(hard([[r-.002,-.001],[r+.0004,-.001],[r+.0004,.001],[r-.002,.001],[r-.002,-.001]]),'y',44),0,y,0);p.add(ST,cyl(c.wp,(r-.003)*2,'z',20));
    o.pg=p.done(root);o.pg.rotation.z=-o.b.a;
    const rk=new Kit(),B=c.pin+.0062,Sm=c.wp+.0042,w=c.rw;const bs=poly(circPts(0,0,B,36),[circ(0,0,c.pin+.0004)]),ss=poly(circPts(0,l,Sm,28),[circ(0,l,c.wp+.0003)]);for(const x of[bs,ss]){const g=extr(x,w,.0008,20);g.translate(0,0,-w/2);rk.add(DS,g);}
    const a=B*.62,e=Sm*.72;const bm=extr(poly([[-a,B*.8],[a,B*.8],[e,l-Sm*.8],[-e,l-Sm*.8]],[[[-a+.0035,B+.006],[a-.0035,B+.006],[e-.003,l-Sm-.004],[-e+.003,l-Sm-.004]]]),w*.86,.0006);bm.translate(0,0,-w*.43);rk.add(DS,bm);const wb=extr(poly([[-a+.002,B],[a-.002,B],[e-.002,l-Sm*.9],[-e+.002,l-Sm*.9]]),w*.3,0);wb.translate(0,0,-w*.15);rk.add(DS,wb);
    if(!two)for(const x of[-1,1])rk.add(ST,cyl(.0030,.020,'y',8),x*(B-.001),-.001,0);o.rg=rk.done(root);
    o.gm=reg(new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.6,toneMapped:false}),'mov',.6);o.gas=mesh(null,o.gm,new THREE.CylinderGeometry(b2-.0009,b2-.0009,1,36,1).translate(0,.5,0),root);o.gas.castShadow=false;o.gas.receiveShadow=false;o.gas.renderOrder=4;o.gas.rotation.z=-o.b.a;
    const sm=reg(new THREE.SpriteMaterial({map:GL,color:0xfff2c0,transparent:true,opacity:0,depthWrite:false,depthTest:false,blending:THREE.AdditiveBlending,toneMapped:false}),'mov',1);sm.userData.fixed=1;o.sp=new THREE.Sprite(sm);o.sp.position.copy(W(o.b,0,D+(two?.008:.008*q),o.z+.004));o.sp.renderOrder=11;root.add(o.sp);
  }
  /* ============ cambio, frizione, pignone ============ */
  let gb=null;if(c.box){
    const m=c.sh.m,cc=c.sh.c,dC=Math.hypot(m[0]-cc[0],m[1]-cc[1]),n=c.gears,z0=-c.zg,dz=2*c.zg/(n-1);const mk=()=>{const g=new THREE.Group();root.add(g);return g;};
    const gM=mk(),gC=mk(),gK=mk();gM.position.set(P[0]+m[0],P[1]+m[1],0);gC.position.set(P[0]+cc[0],P[1]+cc[1],0);gK.position.copy(gM.position);
    const f=new Kit(),h=new Kit();f.add(M('cambio','steel'),cyl(.0125,c.zg+c.zp+.05,'z',22),0,0,(c.zp+.03-c.zg-.02)/2);h.add(M('cambio','steel'),cyl(.013,c.zs+c.zg+.02,'z',22),0,0,(c.zg+.008-c.zs-.012)/2);
    h.add(M('catena','dsteel'),gear(c.sp||16,.0050,.0065,{bore:.4}),0,0,-c.zs);
    const pr=[];for(let i=0;i<n;i++){const rho=lerp(2.25,1.02,Math.pow(i/(n-1),.8)),rm=dC/(1+rho),rk=dC-rm,md=.0026,na=Math.max(9,Math.round(2*rm/md)),nb=Math.round(2*rk/md),mm=2*dC/(na+nb),z=z0+i*dz;const mt=[0,1].map(()=>reg(new THREE.MeshStandardMaterial({color:0xaeb4b8,metalness:1,roughness:.32,emissive:0xff8a1f,emissiveIntensity:0}),'cambio'));
      const A=mesh('cambio',mt[0],gear(na,mm,dz*.56,{bore:.3}),gM),B=mesh('cambio',mt[1],gear(nb,mm,dz*.56,{bore:.35}),gC);A.position.z=B.position.z=z;pr.push({A,B,mt,r:na/nb});
      if(i<n-1){const dg=mesh('cambio','gold',lathe(hard([[.0135,-.003],[.024,-.003],[.024,.003],[.0135,.003],[.0135,-.003]]),'z',30),gC);dg.position.z=z+dz/2;pr[i].d=dg;}}
    f.done(gM);h.done(gC);
    // tamburo desmodromico
    const dr=new THREE.Group();dr.position.set(P[0]+cc[0]-.012,P[1]+cc[1]-.052,0);root.add(dr);const df=new Kit();df.add(M('cambio','grey'),lathe(hard([[0,-c.zg],[.017,-c.zg],[.017,c.zg],[0,c.zg]]),'z',28));for(let i=0;i<3;i++){const p=[];for(let j=0;j<=60;j++){const a=j/60*TAU;p.push(V(.0172*Math.cos(a),.0172*Math.sin(a),lerp(-c.zg*.6,c.zg*.6,i/2)+.004*Math.sign(Math.sin(a*3+i))));}df.add(M('cambio','black'),tube(p,.0022,80,6));}df.done(dr);
    // primaria e frizione
    const dCr=Math.hypot(m[0],m[1]);let idl=null;const F=M('friz','steel',{key:'pr'}),kf=new Kit();
    let rp,rk;if(c.idler){const a=Math.hypot(...c.idler);const e=Math.hypot(m[0]-c.idler[0],m[1]-c.idler[1]);rp=a*.40;const ri=a-rp;rk=e-ri;idl=mesh('friz','gold',gear(Math.round(2*ri/.0026),.0026,.011,{bore:.4}),root);idl.position.set(P[0]+c.idler[0],P[1]+c.idler[1],c.zp);idl.k=rp/ri;}else{rp=dCr/(1+1.75);rk=dCr-rp;}
    const g1=mesh('friz','steel',gear(Math.round(2*rp/.0026),.0026,.012,{bore:.45}),cr);g1.position.z=c.zp;
    kf.add(F,gear(Math.round(2*rk/.0026),.0026,.011,{bore:.3}),0,0,c.zp);const Rb=Math.min(.062,rk*1.02);
    kf.add(M('friz','alu'),lathe(hard([[.012,.008],[Rb,.008],[Rb,.011],[.012,.011],[.012,.008]]),'z',44),0,0,c.zp);for(let i=0;i<12;i++){const a=i/12*TAU;kf.addM(M('friz','alu'),box(.005,.013,.034,.001),new THREE.Matrix4().makeRotationZ(a).multiply(new THREE.Matrix4().makeTranslation(Rb-.0035,0,c.zp+.027)));}
    for(let i=0;i<7;i++)kf.add(M('friz',i%2?'black':'steel',{key:'dk'}),lathe(hard([[.034,-.0013],[Rb-.007,-.0013],[Rb-.007,.0013],[.034,.0013],[.034,-.0013]]),'z',40),0,0,c.zp+.014+i*.0036);
    kf.done(gK);const pp=new THREE.Group();gK.add(pp);const pk=new Kit();pk.add(M('friz','alu'),lathe(hard([[.012,0],[Rb-.010,0],[Rb-.010,.004],[.030,.008],[.012,.008],[.012,0]]),'z',44));for(let i=0;i<5;i++){const a=i/5*TAU;pk.add(M('friz','spring'),lathe(hard([[.002,0],[.007,0],[.007,.012],[.002,.012],[.002,0]]),'z',18),.032*Math.cos(a),.032*Math.sin(a),.006);}pk.done(pp);pp.position.z=c.zp+.041;
    const chi=c.idler?-1:1;gb={gM,gC,gK,pr,dr,idl,pp,pz:c.zp+.041,a:0,b:0,rp,rk,ratio:rp/rk,sC:[P[0]+cc[0],P[1]+cc[1]],rS:(c.sp||16)*.005/2,da:0};
  }
  k.done(root);
  const cA=new THREE.Color();
  return{cy,bks,gb,D,W,vT,b2,cfg:c,setF(fs){cy.forEach((o,i)=>o.ft=fs[i]*DEG);},
    update(S,dt){const A=S.crank;for(const o of cy)o.f+=(o.ft-o.f)*Math.min(1,dt*4);
      cr.rotation.z=-rev*A;for(const t of thr)t.g.rotation.z=-(t.o.b.a+rev*(A-t.o.f));
      for(const o of cy){const p=mod(A-o.f,cyc),v=pinV(p),phi=o.b.a+rev*p,x=P[0]+rc*Math.sin(phi),y=P[1]+rc*Math.cos(phi),px=P[0]+v*o.b.d.x,py=P[1]+v*o.b.d.y;
        o.pg.position.set(px,py,o.z);o.rg.position.set(x,y,o.z);o.rg.rotation.z=-Math.atan2(px-x,py-y);
        const tv=v+ch,hh=Math.max(.0015,D+(two?.004:.005*q)-tv);o.gas.position.set(P[0]+tv*o.b.d.x,P[1]+tv*o.b.d.y,o.z);o.gas.scale.y=hh;
        let op=.3;const d=p/DEG;if(two){
          if(d<88){const t=d/88,e=Math.exp(-t*3);cA.setRGB(1+1.7*e,.4+1.5*e,.08+.9*e);op=lerp(.55,1,e);}else if(d<116){cA.setHex(0xd98a5a);op=lerp(.55,.35,(d-88)/28);}else if(d<244){const t=(d-116)/128;cA.setHex(0xc08a68).lerp(new THREE.Color(0x7fd6a0),sstep(.05,.8,t));op=.36;}else{const t=(d-244)/116;cA.setHex(0x7fd6a0).lerp(new THREE.Color(0xffa24a),t*.7);op=lerp(.4,.85,t);}
        }else{const h=Math.floor(d/180),t=(d%180)/180;if(h===0){const e=Math.exp(-t*3.2);cA.setRGB(1+1.7*e,.4+1.5*e,.08+.9*e);op=lerp(.5,1,e);}else if(h===1){cA.setHex(0xc98a62);op=lerp(.5,.3,t);}else if(h===2){cA.setHex(0x84c6f2);op=lerp(.22,.36,t);}else{cA.setHex(0x84c6f2).lerp(new THREE.Color(0xff9a3c),t*.65);op=lerp(.36,.85,t);}}
        o.gm.color.copy(cA);o.gm.userData.base=S.on?op:.04;
        const pre=mod(p+14*DEG,cyc)/DEG,sp=clamp(1-Math.abs(pre-7)/11);o.sp.material.opacity=S.on*sp*(o.sp.material.userData.vis??1);o.sp.visible=S.on*sp>.01;o.sp.scale.setScalar(b2*(1.0+1.4*sp));o.fire=S.on*sp;}
      for(const e of vv){const p=mod(A-e.o.f,cyc),a=Math.abs(mod(p-e.c+TAU,2*TAU)-TAU),t=clamp(1-a/2.35),L=t*t*(3-2*t)*e.lf;e.g.position.copy(e.p).addScaledVector(e.w,-L);e.sp.scale.y=e.h-L;}
      for(const b of bks){if(b.lobes)for(const o of b.lobes)o.m.rotation.z=o.base-b.gsgn*b.gt[0].s*rev*(mod(A-o.o.f,2*TAU)-o.cen)/2;if(b.gt){b.gt.forEach(g=>g.g.rotation.z=-rev*A*g.s*b.gt.k/g.r);for(const g of b.sh)g.rotation.z=-rev*A*(b.gt.length%2?1:-1)*.5;}}
      for(const t of throt){t.quaternion.copy(t.userData.q).multiply(tq.setFromAxisAngle(V(0,0,1),.10+S.thr*1.38));}
      for(const r of reeds){const o=rd2(S,r.o)*S.on;r.k=(r.k||0)+(o*.34*(.4+.6*S.thr)-(r.k||0))*Math.min(1,dt*30*0+.35);r.g.rotation.z=r.s*r.k;}
      for(const g of pv){const u=g.userData,h=lerp(-.0085,.0015,clamp((S.rpm/(c.rmax||12600)-.42)/.34));g.position.copy(W(u.b,u.u,u.v+h,u.z));}
      if(gb){gb.lM=(gb.lM||0)+S.dmain;gb.b+=S.dout;gb.gK.rotation.z=gb.lM;gb.gM.rotation.z=gb.lM;gb.gC.rotation.z=-gb.b;if(gb.idl)gb.idl.rotation.z=-rev*A*gb.idl.k*-1;gb.pp.position.z=gb.pz+.006*S.clutch;
        gb.pr.forEach((p,i)=>{p.B.rotation.z=-(gb.lM*p.r)+gb.b;const on=S.gear===i+1&&S.cut<.5,pre=S.pre===i+1;for(const m of p.mt)m.emissiveIntensity+=((on?.75:pre?.28:0)*S.hl-m.emissiveIntensity)*.2;if(p.d){const base=lerp(-c.zg,c.zg,(i+.5)/(c.gears-1)),dz=c.zg/(c.gears-1);const t=S.gear===i+1||S.pre===i+1?-1:S.gear===i+2||S.pre===i+2?1:0;p.d.position.z+=(base+t*dz*.32-p.d.position.z)*.25;}});
        gb.da+=((S.gear||0)*TAU/8-gb.da)*Math.min(1,dt*12);gb.dr.rotation.z=gb.da;}
    }};
}
const tq=new THREE.Quaternion();
