// Attrezzi comuni: materiali per sistema, geometrie, fusione delle parti statiche
import * as THREE from '/esploratori-lib/three/three.module.min.js';
import {mergeGeometries} from '/esploratori-lib/three/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from '/esploratori-lib/three/geometries/RoundedBoxGeometry.js';
export {THREE};
export const V=(x,y,z)=>new THREE.Vector3(x,y,z);
export const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)), lerp=(a,b,t)=>a+(b-a)*t;
export const sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
export const TAU=Math.PI*2;
export const cutPlane=new THREE.Plane(new THREE.Vector3(0,0,-1),1.2);
export const CUT=0xe2351f; export const uCutOn={value:0},uGh={value:0};

/* ---------- finiture ---------- */
const F={
 steel:{color:0xb9bec2,metalness:1,roughness:.28}, dsteel:{color:0x70767b,metalness:1,roughness:.38},
 alu:{color:0xc9ccce,metalness:.85,roughness:.5}, iron:{color:0x5c6166,metalness:.7,roughness:.55},
 chrome:{color:0xf0f2f4,metalness:1,roughness:.08}, black:{color:0x1b1d1f,metalness:.1,roughness:.55},
 gloss:{color:0x0c0d0e,metalness:.2,roughness:.18}, rubber:{color:0x17181a,metalness:0,roughness:.86},
 copper:{color:0xd07a3c,metalness:.9,roughness:.34}, brass:{color:0xd2a850,metalness:.95,roughness:.3},
 red:{color:CUT,metalness:0,roughness:.6}, hv:{color:0xff6a00,metalness:0,roughness:.45,opacity:.6},
 tan:{color:0xa8683c,metalness:0,roughness:.7}, grey:{color:0x8d9296,metalness:.2,roughness:.6},
 white:{color:0xe4e6e6,metalness:0,roughness:.5}, blue:{color:0x2f6fb5,metalness:.1,roughness:.45},
 green:{color:0x2f8f6b,metalness:.1,roughness:.5}, gold:{color:0xc99a3a,metalness:.8,roughness:.35},
 rust:{color:0x8f6b57,metalness:.75,roughness:.5}, cell:{color:0x4d86c6,metalness:.25,roughness:.42},
 magN:{color:0xd6402c,metalness:.3,roughness:.4}, magS:{color:0x3a7bd5,metalness:.3,roughness:.4},
 spring:{color:0xe8b21c,metalness:.3,roughness:.4}, caliper:{color:0xc9a227,metalness:.3,roughness:.35},
 pipe:{color:0xaeb9c2,metalness:.2,roughness:.15,opacity:.3}, hot2:{color:0xe0683a,metalness:.2,roughness:.4}, hot:{color:0xb98a72,metalness:.6,roughness:.35,opacity:.42},
 hose:{color:0x2b2f33,metalness:0,roughness:.6,opacity:.5}, fluid:{color:0xe9a21b,metalness:0,roughness:.15,opacity:.62},
 carbon:{color:0x1c1e20,metalness:.35,roughness:.42}, magn:{color:0x6f685a,metalness:.6,roughness:.48}, cool:{color:0x2fa8a0,metalness:0,roughness:.2,opacity:.75}, glassy:{color:0xdfeaf0,metalness:0,roughness:.05,opacity:.18},
};
const mats=new Map(); export const allMats=[];
export function M(sys,fin,opt={}){
  const k=sys+'|'+fin+(opt.key||''); if(mats.has(k))return mats.get(k);
  const d={...F[fin],...opt.p}; const base=d.opacity??1; delete d.opacity;
  const m=new (opt.phys?THREE.MeshPhysicalMaterial:THREE.MeshStandardMaterial)(d);
  m.userData={sys,base}; m.name=k; reg(m); mats.set(k,m); return m;
}
export function reg(m,sys,base){ if(sys)m.userData={sys,base:base??1}; m.opacity=m.userData.base; m.transparent=m.userData.base<1; m.depthWrite=m.userData.base>=1; allMats.push(m); return m; }
// solidi chiusi tagliati dal piano: le facce interne diventano la "vernice di sezione"
export function capped(m,cap=CUT,planes){
  m.side=THREE.DoubleSide; m.forceSinglePass=true; m.clipShadows=true; m.clippingPlanes=planes||[cutPlane];
  const c=new THREE.Color(cap), prev=m.onBeforeCompile;
  m.onBeforeCompile=(s,r)=>{prev&&prev.call(m,s,r); s.uniforms.uCap={value:c};s.uniforms.uCutOn=uCutOn;s.uniforms.uGh=(m.userData.gh??={value:0});
    s.fragmentShader='uniform vec3 uCap;uniform float uCutOn,uGh;\n'+s.fragmentShader.replace('#include <opaque_fragment>','if(!gl_FrontFacing)outgoingLight=mix(vec3(.012),uCap,uCutOn);outgoingLight=mix(outgoingLight,vec3(.42,.47,.51)*(.55+.45*abs(normal.z)),uGh);\n#include <opaque_fragment>');};
  m.customProgramCacheKey=()=>'cap'+(m.userData.pk||''); return m;
}
/* ---------- assemblatore: raccoglie geometrie e le fonde per materiale ---------- */
export class Kit{
  constructor(name){this.g=new THREE.Group();this.g.name=name||'';this.b=new Map();}
  add(mat,geo,x=0,y=0,z=0,rx=0,ry=0,rz=0,s=1){
    const m4=new THREE.Matrix4().compose(V(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),typeof s==='number'?V(s,s,s):s);
    return this.addM(mat,geo,m4);
  }
  addM(mat,geo,m4){ let g=geo.clone(); g.applyMatrix4(m4); 
    for(const a of Object.keys(g.attributes))if(a!=='position'&&a!=='normal')g.deleteAttribute(a); g.morphAttributes={};
    if(!g.index){const n=g.attributes.position.count,ix=new Uint32Array(n);for(let i=0;i<n;i++)ix[i]=i;g.setIndex(new THREE.BufferAttribute(ix,1));}
    if(m4.determinant()<0)flip(g);
    if(!this.b.has(mat))this.b.set(mat,[]); this.b.get(mat).push(g); return this; }
  done(parent,shadow=true){ for(const[m,l]of this.b){const me=new THREE.Mesh(l.length>1?mergeGeometries(l):l[0],m);me.castShadow=shadow&&m.userData.base>=1;me.receiveShadow=true;me.userData.sys=m.userData.sys;this.g.add(me);} this.b.clear(); parent&&parent.add(this.g); return this.g; }
}
export function flip(g){const i=g.index;if(i)for(let k=0;k<i.count;k+=3){const a=i.getX(k);i.setX(k,i.getX(k+2));i.setX(k+2,a);}return g;}

/* ---------- forme ---------- */
export const box=(w,h,d,r=.006,seg=1)=>Math.min(w,h,d)<.0062?new THREE.BoxGeometry(w,h,d):new RoundedBoxGeometry(w,h,d,seg,Math.min(r,w/2.01,h/2.01,d/2.01));
// cilindro smussato lungo l'asse a ('x','y','z')
export function cyl(r,len,a='y',seg=28,ch=.12,r2){ const c=Math.min(r,len)*ch, R=r2??r;
  const g=new THREE.LatheGeometry([[0,-len/2],[r-c,-len/2],[r-c,-len/2],[r,-len/2+c],[r,-len/2+c],[R,len/2-c],[R,len/2-c],[R-c,len/2],[R-c,len/2],[0,len/2]].map(p=>new THREE.Vector2(...p)),seg); return ax(crisp(g),a);}
export const ax=(g,a)=>{if(a==='x')g.rotateZ(-Math.PI/2);if(a==='z')g.rotateX(Math.PI/2);return g;};
function crisp(g){g.computeVertexNormals();return g;}
// profilo [r,h] ruotato; i punti duplicati fanno spigolo vivo
export function lathe(pts,a='y',seg=40,ph0=0,ph=TAU){const g=new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(p[0],p[1])),seg,ph0,ph);if(ph===TAU)weldLathe(g,pts.length,seg);return ax(g,a);}
function weldLathe(g,n,seg){const N=g.attributes.normal;for(let j=0;j<n;j++){const a=j,b=seg*n+j;const x=N.getX(a)+N.getX(b),y=N.getY(a)+N.getY(b),z=N.getZ(a)+N.getZ(b),l=Math.hypot(x,y,z)||1;N.setXYZ(a,x/l,y/l,z/l);N.setXYZ(b,x/l,y/l,z/l);}}
export const hard=pts=>pts.flatMap((p,i)=>i&&i<pts.length-1?[p,p]:[p]);
export const curve=(pts,t=.5)=>new THREE.CatmullRomCurve3(pts.map(p=>p.isVector3?p:V(...p)),false,'catmullrom',t);
export const tube=(pts,r,seg=40,rad=10,closed=false)=>new THREE.TubeGeometry(pts.getPoint?pts:new THREE.CatmullRomCurve3(pts.map(p=>p.isVector3?p:V(...p)),closed,'catmullrom',.5),seg,r,rad,closed);
export function extr(shape,d,bev=.002,seg=10){const g=new THREE.ExtrudeGeometry(shape,{depth:d,bevelEnabled:bev>0,bevelThickness:bev,bevelSize:bev,bevelOffset:-bev,bevelSegments:2,curveSegments:seg});return g;}
export function poly(pts,holes){const s=new THREE.Shape(pts.map(p=>new THREE.Vector2(...p)));(holes||[]).forEach(h=>s.holes.push(!Array.isArray(h)?h:new THREE.Path(h.map(p=>new THREE.Vector2(...p)))));return s;}
export function circ(x,y,r){const p=new THREE.Path();p.absarc(x,y,r,0,TAU,true);return p;}
export function rrect(x,y,w,h,r){const s=new THREE.Shape();s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return s;}
// ruota dentata, asse z, con elica (tw rad) e conicità
export function gear(n,m,w,{bore=.3,tw=0,cone=1,web=.0}={}){
  const rp=n*m/2, ra=rp+m, rf=rp-1.2*m, s=new THREE.Shape(), p=TAU/n;
  for(let i=0;i<n;i++){const a=i*p; const P=(r,f)=>[r*Math.cos(a+f*p),r*Math.sin(a+f*p)];
    const q=[P(rf,-.36),P(rp,-.25),P(ra,-.12),P(ra,.12),P(rp,.25),P(rf,.36)]; q.forEach((c,k)=>i||k?s.lineTo(...c):s.moveTo(...c));}
  s.closePath(); s.holes.push(circ(0,0,Math.max(rf*bore,.003)));
  const g=new THREE.ExtrudeGeometry(s,{depth:w,bevelEnabled:false,steps:tw?4:1,curveSegments:20}); g.translate(0,0,-w/2);
  if(tw||cone!==1){const P=g.attributes.position;for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),t=P.getZ(i)/w,a=t*tw,k=lerp(1,cone,t+.5);P.setXY(i,(x*Math.cos(a)-y*Math.sin(a))*k,(x*Math.sin(a)+y*Math.cos(a))*k);}g.computeVertexNormals();}
  return g;}
// molla elicoidale lungo y da 0 a h
export function coil(R,r,h,turns,seg=16){const p=[];const n=turns*seg;for(let i=0;i<=n;i++){const a=i/seg*TAU,t=i/n;p.push(V(R*Math.cos(a),h*t,R*Math.sin(a)));}return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p),n*2,r,7);}
// superficie f(s,t) con spessore, chiusa
export function sheet(f,ns,nt,th){
  const P=[],I=[],w=nt+1,A=[],B=[];const e=1e-3;
  for(let i=0;i<=ns;i++)for(let j=0;j<=nt;j++){const s=i/ns,t=j/nt,p=f(s,t);const du=f(Math.min(1,s+e),t).sub(f(Math.max(0,s-e),t)),dv=f(s,Math.min(1,t+e)).sub(f(s,Math.max(0,t-e)));const n=du.cross(dv).normalize();A.push(p);B.push(p.clone().addScaledVector(n,-th));}
  const quad=(a,b,c,d)=>{const k=P.length/3;for(const q of[a,b,c,d])P.push(q.x,q.y,q.z);I.push(k,k+1,k+2,k,k+2,k+3);};
  const N=A.length;A.forEach(q=>P.push(q.x,q.y,q.z));B.forEach(q=>P.push(q.x,q.y,q.z));
  for(let i=0;i<ns;i++)for(let j=0;j<nt;j++){const a=i*w+j,b=a+w;I.push(a,b,b+1,a,b+1,a+1);I.push(N+a,N+b+1,N+b,N+a,N+a+1,N+b+1);}
  for(let i=0;i<ns;i++){const a=i*w,b=a+w;quad(A[a],B[a],B[b],A[b]);quad(A[a+nt],A[b+nt],B[b+nt],B[a+nt]);}
  for(let j=0;j<nt;j++){const a=j,b=ns*w+j;quad(A[a],A[a+1],B[a+1],B[a]);quad(A[b],B[b],B[b+1],A[b+1]);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);if(vol(P,I)<0)flip(g);g.computeVertexNormals();return g;}
// solido lofted: sezioni = array di anelli [ [Vector3...] ], con tappi
export function loft(rings,close=true){const n=rings[0].length,P=[],I=[];rings.forEach(r=>r.forEach(p=>P.push(p.x,p.y,p.z)));
  for(let i=0;i<rings.length-1;i++)for(let j=0;j<n;j++){const a=i*n+j,b=i*n+(j+1)%n,c=a+n,d=b+n;I.push(a,b,d,a,d,c);}
  if(close)for(const[e,f]of[[0,1],[rings.length-1,0]]){const r=rings[e],c=r.reduce((a,p)=>a.add(p),V(0,0,0)).multiplyScalar(1/n),k=P.length/3;P.push(c.x,c.y,c.z);r.forEach(p=>P.push(p.x,p.y,p.z));for(let j=0;j<n;j++){const a=k+1+j,b=k+1+(j+1)%n;f?I.push(k,b,a):I.push(k,a,b);}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);if(vol(P,I)<0)flip(g);g.computeVertexNormals();return g;}
function vol(P,I){let v=0;for(let i=0;i<I.length;i+=3){const a=I[i]*3,b=I[i+1]*3,c=I[i+2]*3;v+=P[a]*(P[b+1]*P[c+2]-P[b+2]*P[c+1])-P[a+1]*(P[b]*P[c+2]-P[b+2]*P[c])+P[a+2]*(P[b]*P[c+1]-P[b+1]*P[c]);}return v;}
// anello superellittico nel piano perpendicolare a x
export function ring(x,y,z,h,w,p=3,n=28){const r=[];for(let i=0;i<n;i++){const a=i/n*TAU,c=Math.cos(a),s=Math.sin(a);r.push(V(x,y+h*Math.sign(s)*Math.abs(s)**(2/p),z+w*Math.sign(c)*Math.abs(c)**(2/p)));}return r;}
// interpolazione monotona (Fritsch-Carlson) su tabella ordinata per x
export function pchip(xs,ys){const n=xs.length,h=[],d=[],m=[];for(let i=0;i<n-1;i++){h[i]=xs[i+1]-xs[i];d[i]=(ys[i+1]-ys[i])/h[i];}
  m[0]=d[0];m[n-1]=d[n-2];for(let i=1;i<n-1;i++)m[i]=d[i-1]*d[i]<=0?0:(3*(h[i-1]+h[i]))/((2*h[i]+h[i-1])/d[i-1]+(h[i]+2*h[i-1])/d[i]);
  return x=>{let i=0;while(i<n-2&&x>xs[i+1])i++;const t=clamp((x-xs[i])/h[i]),t2=t*t,t3=t2*t;return(2*t3-3*t2+1)*ys[i]+(t3-2*t2+t)*h[i]*m[i]+(-2*t3+3*t2)*ys[i+1]+(t3-t2)*h[i]*m[i+1];};}
// elemento che unisce due punti (geometria unitaria lungo y, 0..1)
export function link(mesh,a,b){const d=b.clone().sub(a),l=d.length();mesh.position.copy(a);mesh.quaternion.setFromUnitVectors(V(0,1,0),d.multiplyScalar(1/l));mesh.scale.y=l;}
export const unit=(g)=>{g.computeBoundingBox();const b=g.boundingBox;g.translate(0,-b.min.y,0);g.scale(1,1/(b.max.y-b.min.y),1);return g;};
export function mesh(sys,fin,geo,parent){const m=new THREE.Mesh(geo,typeof fin==='string'?M(sys,fin):fin);m.castShadow=m.material.userData.base>=1;m.receiveShadow=true;m.userData.sys=m.material.userData.sys;parent&&parent.add(m);return m;}

// mezzo solido di rivoluzione (metà lontana, z<0) da un profilo chiuso [r,h] lungo x, con le facce di sezione rosse
export function halfX(k,fin,red,pts,x=0,y=0,z=0,seg=30){const g=new THREE.LatheGeometry(hard([...pts,pts[0]]).map(p=>new THREE.Vector2(p[0],p[1])),seg,Math.PI/2,Math.PI);g.rotateZ(-Math.PI/2);let m=fin;m.side=THREE.DoubleSide;k.add(m,g,x,y,z);
  for(const s of[1,-1]){const sh=new THREE.ShapeGeometry(poly(pts.map(p=>[p[1],p[0]*s])));red.side=THREE.DoubleSide;k.add(red,sh,x,y,z+.0006);}}
export function hull(P){P=[...P].sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const c=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);const h=q=>{const r=[];for(const p of q){while(r.length>1&&c(r[r.length-2],r[r.length-1],p)<=0)r.pop();r.push(p);}r.pop();return r;};return[...h(P),...h(P.reverse())];}
export const circPts=(x,y,r,n=40)=>[...Array(n)].map((_,i)=>[x+r*Math.cos(i/n*TAU),y+r*Math.sin(i/n*TAU)]);

/* ---------- piani di sezione: uno per quota z, tutti nel riferimento della moto ---------- */
export const planes=new Map();
export function planeAt(z){if(!planes.has(z))planes.set(z,new THREE.Plane(V(0,0,-1),2));return planes.get(z);}
const loc=new THREE.Plane();
export function setCut(v,m4){for(const[z,p]of planes){loc.set(V(0,0,-1),Math.max(v,z)+.0004);p.copy(loc).applyMatrix4(m4);}}
// materiale tagliato: M() + piano a quota z + interno rosso di sezione
export function CM(sys,fin,zc=0,opt={},cap=CUT){const m=M(sys,fin,{...opt,key:'C'+zc+(opt.key||'')});if(!m.userData.cp){m.userData.cp=1;capped(m,cap,[planeAt(zc)]);}return m;}
/* ---------- superfici ---------- */
const cr=(a,b,c,d,t)=>.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t);
const crow=(r,t,o)=>{const n=r.length-1,x=clamp(t)*n,i=Math.min(n-1,x|0),f=x-i,a=r[Math.max(0,i-1)],b=r[i],c=r[i+1],d=r[Math.min(n,i+2)];const A=i?a:[2*b[0]-c[0],2*b[1]-c[1],2*b[2]-c[2]],D=i<n-1?d:[2*c[0]-b[0],2*c[1]-b[1],2*c[2]-b[2]];for(let k=0;k<3;k++)o[k]=cr(A[k],b[k],c[k],D[k],f);return o;};
// pelle che passa per file di punti (da cima a fondo, ogni fila da davanti a dietro)
export function skinF(rows){const n=rows.length-1,q=[[],[],[],[]],o=[];return(s,t)=>{const x=clamp(s)*n,i=Math.min(n-1,x|0),f=x-i;crow(rows[i],t,q[1]);crow(rows[i+1],t,q[2]);
  if(i)crow(rows[i-1],t,q[0]);else for(let k=0;k<3;k++)q[0][k]=2*q[1][k]-q[2][k];if(i<n-1)crow(rows[i+2],t,q[3]);else for(let k=0;k<3;k++)q[3][k]=2*q[2][k]-q[1][k];
  for(let k=0;k<3;k++)o[k]=cr(q[0][k],q[1][k],q[2][k],q[3][k],f);return V(...o);};}
export const skin=(rows,ns,nt,th)=>sheet(skinF(rows),ns,nt,th);
// guscio chiuso a sezioni superellittiche: [x,y,mezzaAltezza,mezzaLarghezza,p]
export function secF(S){const xs=S.map((_,i)=>i),f=[0,1,2,3,4].map(k=>pchip(xs,S.map(r=>r[k]??2.6)));return(s,t)=>{const u=s*(S.length-1),a=t*TAU,c=Math.cos(a),n=Math.sin(a),p=2/f[4](u);return V(f[0](u),f[1](u)+f[2](u)*Math.sign(n)*Math.abs(n)**p,f[3](u)*Math.sign(c)*Math.abs(c)**p);};}
export const shell=(S,th,ns=40,nt=48)=>sheet(secF(S),ns,nt,th);
export function solid(S,k=1,ns=30,nt=40){const f=secF(S.map(r=>[r[0],r[1],r[2]*k,r[3]*k,r[4]]));const R=[];for(let i=0;i<=ns;i++){const r=[];for(let j=0;j<nt;j++)r.push(f(i/ns,j/nt));R.push(r);}return loft(R);}
// trave lungo una curva: h(t) nel piano, w(t) laterale, p superellisse
export function beam(pts,h,w,p=5,seg=30,n=20,nr=1){const c=curve(pts),R=[],Z=V(0,0,1),hf=typeof h==='function'?h:()=>h,wf=typeof w==='function'?w:()=>w;
  for(let i=0;i<=seg;i++){const t=i/seg,o=c.getPointAt(t),T=c.getTangentAt(t),N=V(0,0,0).crossVectors(Z,T).normalize(),B=V(0,0,0).crossVectors(T,N).normalize(),r=[];for(let j=0;j<n;j++){const a=j/n*TAU,x=Math.cos(a),y=Math.sin(a);r.push(o.clone().addScaledVector(N,hf(t)*Math.sign(y)*Math.abs(y)**(2/p)).addScaledVector(B,wf(t)*Math.sign(x)*Math.abs(x)**(2/p)));}R.push(r);}return loft(R);}
// tubo a raggio variabile, uv.x = posizione lungo il tubo
export function vtube(c,rf,seg=60,rad=14){c=c.getPoint?c:curve(c);const F=c.computeFrenetFrames(seg,false),P=[],U=[],I=[];for(let i=0;i<=seg;i++){const t=i/seg,o=c.getPointAt(t),r=rf(t);for(let j=0;j<=rad;j++){const a=j/rad*TAU,x=Math.cos(a)*r,y=Math.sin(a)*r,n=F.normals[i],b=F.binormals[i];P.push(o.x+n.x*x+b.x*y,o.y+n.y*x+b.y*y,o.z+n.z*x+b.z*y);U.push(t,j/rad);}}
  const w=rad+1;for(let i=0;i<seg;i++)for(let j=0;j<rad;j++){const a=i*w+j,b=a+w;I.push(a,a+1,b+1,a,b+1,b);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();return g;}
// ala: profilo alare estruso lungo un percorso nel piano trasversale; pts [x,y,z,corda,spessore,incidenza]
export function wing(pts,seg=26,n=22){const f=[0,1,2,3,4,5].map(k=>pchip(pts.map((_,i)=>i),pts.map(p=>p[k]??0)));const m=pts.length-1,at=u=>V(f[0](u),f[1](u),f[2](u)),R=[];
  for(let i=0;i<=seg;i++){const u=i/seg*m,o=at(u),T=at(Math.min(m,u+.02)).sub(at(Math.max(0,u-.02))).setX(0).normalize(),N=V(0,-T.z,T.y).multiplyScalar(-1),c=f[3](u),th=f[4](u),al=f[5](u),r=[];if(N.y<0&&Math.abs(N.y)>.02&&T.z>0)N.negate();
   for(let j=0;j<n;j++){const a=j/n*TAU,xx=.5+.5*Math.cos(a),y=th*(1.48*Math.sqrt(1-xx+1e-6)-.63*(1-xx)-1.758*(1-xx)**2+1.42*(1-xx)**3-.51*(1-xx)**4)*Math.sign(Math.sin(a))*1.9;const X=(xx-.6)*c,ca=Math.cos(al),sa=Math.sin(al);r.push(o.clone().add(V(X*ca,0,0)).addScaledVector(N,y+X*-sa));}R.push(r);}return loft(R);}
export const spokesPath=1;
