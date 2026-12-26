// Carrozzeria: superficie B-spline a stazioni lungo x; finestrini, passaruota, fughe e fari sono maschere nello shader
import {THREE,V,clamp,lerp,sstep,pchip,capped,reg,cutPlane,Kit,M,sheet,tube,CUT,TAU,mesh,flip} from './kit.js';
export const AXF=1.35, AXR=-1.35, WR=.325, XF=2.18, XR=-2.2;
// x | yc centro | zr yr bordo tetto/cofano | zb yb cintura | zw yw fianco | zl yl basso | zs ys sottoporta
const T=[
[ 2.20,.640,.62,.625,.86,.585,.900,.47,.875,.30,.80,.205],
[ 2.00,.735,.60,.725,.85,.680,.905,.54,.880,.30,.80,.195],
[ 1.75,.800,.60,.795,.84,.755,.910,.60,.885,.30,.80,.190],
[ 1.35,.862,.61,.858,.83,.825,.915,.66,.890,.31,.80,.190],
[ 1.08,.895,.63,.890,.82,.858,.900,.66,.880,.30,.80,.190],
[ .97,.925,.66,.905,.82,.868,.895,.66,.875,.29,.80,.190],
[ .86,.995,.665,.955,.815,.876,.892,.66,.872,.29,.80,.190],
[ .60,1.150,.635,1.105,.81,.890,.890,.66,.870,.28,.80,.190],
[ .32,1.305,.595,1.262,.805,.903,.888,.66,.870,.28,.80,.190],
[ .12,1.378,.572,1.336,.80,.910,.888,.66,.870,.28,.80,.190],
[-.18,1.410,.562,1.370,.80,.920,.888,.67,.870,.28,.80,.190],
[-.60,1.392,.555,1.352,.80,.935,.892,.68,.872,.29,.80,.190],
[-.98,1.325,.545,1.283,.80,.950,.905,.69,.880,.30,.80,.192],
[-1.35,1.205,.545,1.165,.81,.960,.922,.70,.892,.31,.80,.196],
[-1.66,1.085,.570,1.052,.81,.952,.915,.69,.885,.32,.79,.205],
[-1.86,1.020,.600,1.000,.80,.930,.900,.67,.870,.33,.78,.225],
[-2.02,.990,.610,.972,.79,.900,.885,.65,.855,.34,.76,.250],
[-2.20,.935,.600,.918,.77,.850,.870,.62,.840,.36,.74,.280]].reverse();
const col=k=>pchip(T.map(r=>r[0]),T.map(r=>r[k])), C=[...Array(12).keys()].map(k=>k?col(k):null);
const sup=(t,p)=>t<=0?1:t>=1?0:Math.pow(1-Math.pow(t,p),1/p);
export const NU=7;
function ctrl(x){const c=k=>C[k](x);
  const fz=x>0?sup((x-(XF-.62))/.62,2.5):sup(((XR+.42)-x)/.42,3), fy=x>0?sup((x-(XF-.13))/.13,2.2):sup(((XR+.10)-x)/.10,2.4), ym=x>0?.46:.60;
  const q=(z,y)=>[z*fz,y>ym?ym+(y-ym)*fy:y+(ym-y)*(1-fy)*.12];
  const P0=q(0,c(1)),P1=q(c(2),c(3)),P2=q(c(4),c(5)),P3=q(c(6),c(7)),P4=q(c(8),c(9)),P5=q(c(10),c(11));
  return [[-P1[0],P1[1]],P0,P1,[P1[0]*1.03,P1[1]-.012],P2,[P2[0]*1.012,P2[1]-.02],P3,P4,P5,[P5[0]-(P4[0]-P5[0])*1.2,P5[1]]];}
export function bodyPt(x,u){const c=ctrl(x),i=Math.min(Math.floor(u),NU-1),t=u-i,t2=t*t,t3=t2*t,w=[(1-3*t+3*t2-t3)/6,(4-6*t2+3*t3)/6,(1+3*t+3*t2-3*t3)/6,t3/6];let z=0,y=0;for(let k=0;k<4;k++){z+=c[i+k][0]*w[k];y+=c[i+k][1]*w[k];}return V(x,y,z);}
export function sideZ(x,y){let a=3.2,b=NU;for(let i=0;i<26;i++){const m=(a+b)/2;bodyPt(x,m).y>y?a=m:b=m;}return bodyPt(x,(a+b)/2).z;}
export const topY=(x)=>bodyPt(x,0).y;
function grid(off,side){ const nx=190,nv=84,P=[],U=[],I=[],Nn=[],e=.0015;
  for(let i=0;i<=nx;i++){const s=i/nx,k=.5-.5*Math.cos(Math.PI*s);const x=lerp(XR,XF,lerp(s,k,.86));
    for(let j=0;j<=nv;j++){const u=j/nv*NU;const xa=clamp(x,XR+.004,XF-.004);const p=bodyPt(x,u);
      const dx=bodyPt(Math.min(XF,xa+e),u).sub(bodyPt(Math.max(XR,xa-e),u)),du=bodyPt(xa,Math.min(NU,u+.01)).sub(bodyPt(xa,Math.max(0,u-.01)));
      const n=du.cross(dx).normalize(); if(i===0)n.set(-1,0,0); if(i===nx)n.set(1,0,0); if(j===0)n.z=0,n.normalize();
      p.addScaledVector(n,-off); if(p.z<0)p.z=0; P.push(p.x,p.y,p.z*side);Nn.push(n.x,n.y,n.z*side);U.push(u);}}
  const w=nv+1;for(let i=0;i<nx;i++)for(let j=0;j<nv;j++){const a=i*w+j,b=a+w;I.push(a,a+1,b+1,a,b+1,b);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(Nn,3));g.setAttribute('aU',new THREE.Float32BufferAttribute(U,1));g.setIndex(I);
  // verso: la normale deve uscire
  const a=I[600],b=I[601],c=I[602],A=V(...P.slice(a*3,a*3+3)),B=V(...P.slice(b*3,b*3+3)),D=V(...P.slice(c*3,c*3+3));
  const fn=B.sub(A).cross(D.sub(A)); if(fn.dot(V(...Nn.slice(a*3,a*3+3)))<0)flip(g); return g;}
const MASK=`
uniform float uEv,uHead,uTail,uTurnL,uTurnR; varying vec3 vO; varying float vU;
float smx(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return max(a,b)+h*h*k*.25;}
float arch(){vec2 p=vec2(min(abs(vO.x-${AXF}),abs(vO.x+${-AXR})),vO.y-.335);return (abs(vO.z)>.45?length(p)-.382:1.);}
float sideGlass(){float a=smx((1.86-vU)*.27,(vU-3.22)*.30,.05);a=smx(a,vO.x-.80,.05);return smx(a,(-1.33+(vO.y-.95)*.9)-vO.x,.09);}
float wind(){float a=smx((vU-1.42)*.30,vO.x-.915,.08);return smx(a,.335-vO.x,.08);}
float rear(){float a=smx((vU-1.36)*.30,-1.70-vO.x,.10);return smx(a,vO.x+1.02,.10);}
float glassD(){return min(sideGlass(),min(wind(),rear()));}
float ln(float d,float w){float f=fwidth(d);return 1.-smoothstep(w,w+f*1.2,abs(d));}
float inn(float d){float f=fwidth(d)+1e-5;return 1.-smoothstep(-f,f,d);}
`;
export function buildBody(parent){
  const U={uEv:{value:0},uHead:{value:0},uTail:{value:.15},uTurnL:{value:0},uTurnR:{value:0},uPaint:{value:new THREE.Color(0xe0a106)}};
  const inject=(m,frag,mapFrag='')=>{m.userData.pk=(m.userData.pk||'')+frag.length+'b'+mapFrag.length;m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
    s.vertexShader='attribute float aU;varying vec3 vO;varying float vU;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;vU=aU;');
    s.fragmentShader='uniform vec3 uPaint;'+MASK+s.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(arch()<0.)discard;\n'+(mapFrag||''))
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+frag).replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=mtl;').replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=emi;');};};
  const paint=reg(new THREE.MeshPhysicalMaterial({color:0xffffff,metalness:.35,roughness:.36,clearcoat:1,clearcoatRoughness:.06}),'body');
  inject(paint,`
    float mtl=.35;vec3 emi=vec3(0.);diffuseColor.rgb=uPaint;float az=abs(vO.z);
    float g=glassD();float blk=inn(g-.022)*step(vU,3.75);
    // fughe porte, cofano, baule
    float low=step(3.45,vU);
    float d1=vO.x-(.86-.10*smoothstep(.75,.25,vO.y)), d2=vO.x+.235;
    vec2 rw=vec2(vO.x+1.35,vO.y-.335);float d3=min(length(rw)-.455,1.);d3=vO.y<.66?d3*step(-1.35,vO.x)+step(vO.x,-1.35):vO.x-(-1.032-(vO.y-.66)*.35);
    float sill=vO.y-.292;float door=step(sill,0.)<.5?1.:0.;
    float L=max(ln(d1,.0024),max(ln(d2,.0024),ln(d3,.0024)*step(-1.40,vO.x)))*low*door;
    if(vO.x<.80&&vO.x>-.93)L=max(L,ln(sill,.0024));
    float hood=max(ln((vU-2.72)*.2,.0022)*step(1.0,vO.x)*step(vO.x,2.03),ln(vO.x-2.03,.0022)*step(vU,2.72));L=max(L,hood);
    float bt=max(ln((vU-2.6)*.2,.0022)*step(vO.x,-1.74)*step(-2.12,vO.x),ln(vO.x+2.10,.0022)*step(vU,2.6));L=max(L,bt);
    // nervatura sul fianco
    diffuseColor.rgb*=1.-.0*low;
    float clad=smoothstep(.262,.255,vO.y);blk=max(blk,clad);
    // griglie
    float gr=smx(az-.52,abs(vO.y-.335)-.062,.05);float gUp=smx(az-.36-(vO.y-.55)*1.2,abs(vO.y-.548)-.036,.04);
    float isF=step(1.9,vO.x),isR=step(vO.x,-1.7);float gm=isF*max(inn(gr),inn(gUp)*(1.-uEv));
    float slat=smoothstep(.25,.5,abs(fract(vO.y*52.)-.5));blk=max(blk,gm);
    // fari anteriori
    float hw=.036*smoothstep(1.66,1.98,vO.x);float hl=max(abs(vO.y-(.622+(2.18-vO.x)*.085))-hw,.42-az);hl=max(hl,1.66-vO.x);float hm=inn(hl)*isF*step(.004,hw);
    float drl=hm*smoothstep(.007,.004,abs(vO.y-(.622+(2.18-vO.x)*.085)-hw*.62));
    float pr=hm*smoothstep(.024,.018,min(length(vec2(az-.56,(vO.y-.625))),length(vec2(az-.66,(vO.y-.632)))));
    // luci posteriori
    float tl=abs(vO.y-.800-(az)*.03)-.026;float tm=inn(max(tl,vO.x+1.90))*isR;float ts=smoothstep(.008,.004,abs(tl+.026))*tm;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012),blk);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.105,.11)*slat,gm);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.02),hm);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.22,.006,.004),tm);
    mtl=mix(mtl,.0,max(blk,max(hm,tm)));roughnessFactor=mix(roughnessFactor,.22,max(blk,max(hm,tm)));roughnessFactor=mix(roughnessFactor,.7,max(gm,clad));
    diffuseColor.rgb*=1.-.93*L;
    float turn=step(vO.z,0.)*uTurnL+step(0.,vO.z)*uTurnR;
    emi+=drl*mix(vec3(1.7,1.9,2.2)*(.35+uHead),vec3(3.,1.1,.05),turn)+pr*(vec3(.12)+vec3(3.2,3.3,3.5)*uHead);
    emi+=tm*vec3(.5,.01,.005)*uTail+ts*vec3(3.4,.10,.05)*(.25+uTail);emi+=tm*turn*step(.5,az)*vec3(2.6,.8,.02);
  `,'if(glassD()<0.&&!(vU>1.6&&abs(vO.x+.235)<.045))discard;');
  capped(paint);
  const inner=reg(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.85,metalness:0}),'body');
  inject(inner,`float mtl=0.;vec3 emi=vec3(0.);
    float cab=step(vO.x,.93)*step(-1.62,vO.x);vec3 bay=vec3(.055,.058,.062);vec3 head=vec3(.46,.45,.43);vec3 trim=vec3(.045,.046,.05);
    vec3 c=mix(trim,head,step(vU,1.75));c=mix(c,vec3(.33,.155,.07),step(.60,vO.y)*step(vO.y,.80)*step(3.3,vU)*step(vO.x,.70)*step(-.98,vO.x));
    diffuseColor.rgb=mix(bay,c,cab);`,'if(glassD()<0.&&!(vU>1.6&&abs(vO.x+.235)<.045))discard;');
  capped(inner);
  const glass=reg(new THREE.MeshPhysicalMaterial({color:0x9fb4bd,roughness:.03,metalness:0,clearcoat:1}),'glass',.2);
  inject(glass,'float mtl=0.;vec3 emi=vec3(0.);','if(glassD()>.004)discard;'); glass.side=THREE.DoubleSide;glass.forceSinglePass=true;glass.clippingPlanes=[cutPlane];glass.customProgramCacheKey=()=>'glass';
  const g=new THREE.Group();parent.add(g);const meshes=[];
  for(const s of[1,-1]){const o=grid(0,s),i=flip(grid(.034,s));i.attributes.normal.array.forEach((v,k,a)=>a[k]=-v);
    for(const[geo,m]of[[o,paint],[i,inner],[o,glass]]){const me=new THREE.Mesh(geo,m);me.castShadow=m===paint;me.receiveShadow=m!==glass;me.userData.sys=m.userData.sys;me.renderOrder=m===glass?20:0;g.add(me);meshes.push(me);}}
  // cornici dei passaruota
  const trim=capped(M('body','gloss',{key:'clip'}),0x222222);const k=new Kit('trim');
  for(const s of[1,-1])for(const X of[AXF,AXR]){const p=[];for(let i=0;i<=40;i++){const a=lerp(-.30,Math.PI+.30,i/40),x=X+.386*Math.cos(a),y=.335+.386*Math.sin(a);p.push(V(x,y,(sideZ(x,y)-.004)*s));}k.add(trim,tube(p,.010,60,8));}
  // maniglie e specchi
  for(const s of[1,-1]){for(const x of[-.10,-.86]){const p=[];for(let i=0;i<=8;i++){const X=x+i/8*-.0+ (i/8-.5)*.17,y=.775;p.push(V(X,y,(sideZ(X,y)+.012*Math.sin(Math.PI*i/8)+.004)*s));}k.add(trim,tube(p,.010,24,8));}
    const z=.93*s;k.add(trim,tube([V(.70,.90,.80*s),V(.70,.925,.86*s),V(.69,.94,.92*s)],.014,12,8));
    const mg=new THREE.SphereGeometry(1,28,18);const P=mg.attributes.position;for(let i=0;i<P.count;i++){let x=P.getX(i),y=P.getY(i),zz=P.getZ(i);if(x<0)x*=.25;P.setXYZ(i,x*.085,Math.sign(y)*Math.abs(y)**.8*.062,Math.sign(zz)*Math.abs(zz)**.8*.105);}mg.computeVertexNormals();
    k.add(paintTrim(U),mg,.70,.975,.965*s);}
  k.done(g);
  return {g,U,meshes,paint,geo:meshes[0].geometry,geo2:meshes[3].geometry};
}
let pt;function paintTrim(U){if(pt)return pt;pt=reg(new THREE.MeshPhysicalMaterial({color:0xe0a106,metalness:.35,roughness:.36,clearcoat:1,clearcoatRoughness:.06}),'body');pt.color=U.uPaint.value;pt.clippingPlanes=[cutPlane];pt.name='pt';return pt;}
// pavimento, paratia, baule: percorso (x,y) con tunnel centrale opzionale
export function buildFloor(parent,k){
  const ev=k==='e',h=k==='h',path=h?[[1.03,.84],[1.00,.60],[.97,.42],[.86,.275],[.6,.262],[0,.262],[-.48,.275],[-.62,.44],[-.93,.50],[-1.06,.66],[-1.5,.67],[-1.85,.65],[-2.02,.66],[-2.08,.80]]:ev?[[1.03,.84],[1.00,.60],[.97,.42],[.86,.325],[.6,.315],[0,.315],[-.55,.315],[-.70,.42],[-.93,.50],[-1.06,.66],[-1.5,.67],[-1.85,.65],[-2.02,.66],[-2.08,.80]]
               :[[1.03,.84],[1.00,.60],[.97,.42],[.86,.275],[.6,.262],[0,.262],[-.42,.262],[-.55,.38],[-.95,.45],[-1.10,.52],[-1.5,.53],[-1.85,.52],[-2.02,.56],[-2.08,.78]];
  const c=new THREE.CatmullRomCurve3(path.map(p=>V(p[0],p[1],0)),false,'catmullrom',.35);
  const f=(s,t)=>{const p=c.getPoint(s),z=lerp(-1,1,t);let w=.835; const a=Math.min(Math.abs(p.x-AXF),Math.abs(p.x-AXR)); if(a<.46)w=lerp(.52,.835,sstep(.40,.46,a)); if(p.x>.9)w=.70; if(p.x<-1.8)w=.70;
    const Z=z*w;let y=p.y;if(!ev){const k=sstep(.98,.80,p.x)*sstep(-1.05,-.75,p.x);y+=(h?.16*(1-sstep(-.40,-.60,p.x)):.19-.12*sstep(-.36,-.62,p.x))*k*(1-sstep(h?.135:.10,h?.20:.17,Math.abs(Z)));}return V(p.x,y,Z);};
  const m=capped(M('floor'+k,'grey',{key:'floor',p:{color:0x53585c,roughness:.7,metalness:.3}}));
  const g=mesh(null,m,sheet(f,120,72,.016),parent);return g;
}
