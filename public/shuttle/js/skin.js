// Materiali: PBR di three.js + luce cotta in Cycles + piastrelle termiche disegnate nello shader.
import * as THREE from '/esploratori-lib/three/three.module.min.js';
export const G = {                              // uniform condivise
  eDir: { value: new THREE.Vector3(0, -1, 0) }, eCol: { value: new THREE.Color(.3, .4, .6) }, sunCol: { value: new THREE.Color(1, 1, 1) },
  cut: { value: 14 }, nite: { value: 0 }, capK: { value: 1 }, extDim: { value: 1 }, time: { value: 0 }
};
export const ROOM = { fd: { value: 1 }, md: { value: 1 }, tn: { value: 1 }, lab: { value: 1 } };
const LE_N = 24; export const LEtab = { value: new Float32Array(LE_N) };
const CUT = /* glsl */`
  uniform float cut; varying vec3 vW;
  float cutLim(float x){ return x>9.25?1.12:(x>-9.2?.20:2.76); }
  void doCut(){ if(cut<13.9){ float yl=-vW.z; if(yl>max(cutLim(vW.x),cut)) discard; } }`;
const SKIN = /* glsl */`
  uniform float leT[${LE_N}]; varying vec3 vP;
  float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
  float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
  float fb(vec2 p){ return .5*vn(p)+.25*vn(p*2.1+7.)+.125*vn(p*4.3+3.)+.0625*vn(p*8.7); }
  float grid(vec2 p,float w,out vec2 id){ id=floor(p); vec2 f=abs(fract(p)-.5); vec2 a=fwidth(p)+1e-6; vec2 l=smoothstep(.5-w-a,.5-w+a*.2,f); float fade=clamp(1.-max(a.x,a.y)*1.6,0.,1.); return max(l.x,l.y)*fade; }
  vec3 sN; float seg(vec3 p,vec3 a,vec3 b){ vec3 u=p-a,v=b-a; u-=sN*dot(u,sN); v-=sN*dot(v,sN); return length(u-v*clamp(dot(u,v)/dot(v,v),0.,1.)); }
  float leAt(float y){ float k=clamp((y-100.)/(468.-100.),0.,1.)*float(${LE_N - 1}); int i=int(k); float f=fract(k); return mix(leT[i],leT[min(i+1,${LE_N - 1})],f); }
  // zona: 0 fusoliera, 1 ala, 2 deriva, 3 gondole OMS, 4 poppa, 5 portelloni, 6 elevoni, 7 ventre
  void skin(vec3 gn, inout vec3 col, inout float rough, out float line){
    float xo=950.-vP.x/.0254, y=abs(vP.z)/.0254, zo=400.+vP.y/.0254; float s=.0254;
    vec3 an=abs(gn); vec2 uvw=an.y>max(an.x,an.z)?vP.xz:(an.z>an.x?vP.xy:vP.zy);
    float aa=fwidth(xo)+fwidth(zo)+1e-4; float blk=0.,rcc=0.; line=0.;
    #if ZONE==0
      float L=xo<300.?mix(376.,358.,(xo-250.)/50.):xo<380.?mix(358.,342.,(xo-300.)/80.):xo<582.?mix(342.,327.,(xo-380.)/202.):327.;
      blk=1.-smoothstep(L-aa,L+aa,zo); float nose=1.-smoothstep(284.-aa,284.+aa,xo+(zo-340.)*.28); blk=max(blk,nose);
      rcc=1.-smoothstep(253.-aa,253.+aa,xo+(zo-338.)*.12);
      if(xo>432.&&xo<520.&&zo>430.){ sN=normalize(vec3(-gn.x,gn.z*sign(vP.z),gn.y)); vec3 p=vec3(xo,y,zo); float d=1e3;
        #define S_(a,b) d=min(d,seg(p,a,b));
        S_(vec3(443.5,9.4,447.4),vec3(448.,3.5,452.4)) S_(vec3(448.,3.5,452.4),vec3(470.8,13.8,472.2)) S_(vec3(470.8,13.8,472.2),vec3(473.9,28.7,469.2)) S_(vec3(473.9,28.7,469.2),vec3(456.6,32.1,451.8)) S_(vec3(456.6,32.1,451.8),vec3(443.5,9.4,447.4))
        S_(vec3(474.3,30.3,469.4),vec3(461.8,32.9,456.1)) S_(vec3(461.8,32.9,456.1),vec3(467.,49.1,447.)) S_(vec3(467.,49.1,447.),vec3(476.3,60.1,444.)) S_(vec3(476.3,60.1,444.),vec3(488.5,41.9,471.1)) S_(vec3(488.5,41.9,471.1),vec3(474.3,30.3,469.4))
        S_(vec3(482.,66.1,441.9),vec3(507.7,68.5,450.5)) S_(vec3(507.7,68.5,450.5),vec3(510.3,62.,459.7)) S_(vec3(510.3,62.,459.7),vec3(504.7,50.5,471.4)) S_(vec3(504.7,50.5,471.4),vec3(494.3,45.9,470.8)) S_(vec3(494.3,45.9,470.8),vec3(480.3,63.7,443.7)) S_(vec3(480.3,63.7,443.7),vec3(482.,66.1,441.9))
        float w=5.6; blk=max(blk,1.-smoothstep(w-aa,w+aa,d)); }
      if(xo>534.&&xo<574.&&zo>480.&&y<34.){ vec2 b=abs(vec2(xo-554.2,y-15.5))-vec2(12.6,11.6); float d=max(b.x,b.y); blk=max(blk,1.-smoothstep(-aa,aa,d-3.)); }
      if(xo<372.&&xo>320.&&zo>352.&&zo<380.&&y>50.){ float d=length(vec2(xo-356.,(zo-367.)*1.1)); blk=max(blk,1.-smoothstep(17.-aa,17.+aa,d)); }
      { vec3 a1=vec3(abs(xo-330.),0.,0.); if(xo<352.&&zo>380.){ blk=max(blk,1.-smoothstep(33.5-aa,33.5+aa,max(abs(xo-325.)*1.25,y))); } }
    #elif ZONE==1
      blk=1.-smoothstep(-.06,.06,gn.y); float dl=(xo-leAt(y)); float k=mix(.72,.16,smoothstep(190.,150.,y))*dl; float a2=fwidth(k)+1e-4; float edge=smoothstep(148.,152.,y);
      rcc=edge*(1.-smoothstep(9.5-a2,9.5+a2,k)); blk=max(blk,edge*(1.-smoothstep(20.-a2,20.+a2,k))); blk=max(blk,smoothstep(1372.-aa,1372.+aa,xo+(y-100.)*.05));
      blk=max(blk,smoothstep(459.-aa,459.+aa,y));
    #elif ZONE==6
      blk=1.-smoothstep(-.06,.06,gn.y); float hx=1390.-(y-100.)*.0543; blk=max(blk,1.-smoothstep(14.-aa,14.+aa,xo-hx)); blk=max(blk,1.-smoothstep(3.4-aa,3.4+aa,min(abs(y-312.5),min(abs(y-466.),abs(y-120.))))); 
    #elif ZONE==2
      float le=zo<535.?mix(1290.,1330.,(zo-500.)/35.):mix(1330.,1600.,(zo-535.)/281.); float dl=(xo-le)*.72; blk=1.-smoothstep(11.-aa,11.+aa,dl); rcc=0.; blk=max(blk,smoothstep(803.-aa,803.+aa,zo));
    #elif ZONE==8
      blk=0.; float te=zo<572.?1583.:mix(1583.,1700.,(zo-572.)/244.); blk=max(blk,smoothstep(-6.-aa,-6.+aa,(xo-te))); blk=max(blk,1.-smoothstep(5.-aa,5.+aa,abs(zo-695.5)));
    #elif ZONE==3
      blk=1.-smoothstep(1320.-aa,1320.+aa,xo-(zo-468.)*.06); blk=max(blk,smoothstep(1501.-aa,1501.+aa,xo));
    #elif ZONE==4
      blk=1.-smoothstep(300.-aa,300.+aa,zo); float bx=1518.-(zo-275.)*.2137; blk=max(blk,smoothstep(-9.-aa,-9.+aa,xo-bx));
    #elif ZONE==7
      blk=1.;
    #endif
    vec2 id; float dirt=fb(uvw*.9+3.)+.5*fb(vec2(uvw.x*.35,uvw.y*3.1));
    // piastrelle nere HRSI da 6 pollici, bianche LRSI/coperte AFRSI
    vec2 tp=uvw/.1524; if(an.y>.7) tp=mat2(.7071,-.7071,.7071,.7071)*tp;
    vec2 i1; float g1=grid(tp,.028,i1); float h1=h21(i1);
    vec3 cb=vec3(.034,.035,.039)*(.70+.65*h1)+.012*dirt; if(h1>.965) cb*=1.9;
    #if ZONE==5 || ZONE==1 || ZONE==4 || ZONE==6 || ZONE==2 || ZONE==8 || ZONE==3
      vec2 pp=uvw/vec2(.78,.78);
    #else
      vec2 pp=xo<582.?uvw/.2032:uvw/.78;
    #endif
    vec2 i2,i3; float g2=grid(pp,.010,i2); float h2=h21(i2+17.); float g3=0.;
    #if ZONE!=0
      g3=grid(uvw/.026,.10,i3)*.55;
    #else
      if(xo>582.) g3=grid(uvw/.026,.10,i3)*.55;
    #endif
    vec3 cw=vec3(.80,.80,.775)*(.90+.12*h2)*(1.02-.16*dirt); cw=mix(cw,cw*vec3(.93,.90,.84),smoothstep(.5,.9,dirt));
    vec3 cr=vec3(.20,.205,.215)*(.85+.3*fb(uvw*2.2));
    #if ZONE==1
      cr*=1.-.55*smoothstep(.44,.5,abs(fract(vP.z/.56)-.5));
    #endif
    vec3 c=mix(cw*(1.-g2*.30)*(1.-g3*.08),cb*(1.-g1*.75),blk); c=mix(c,cr,rcc); line=mix(g2*.4,g1,blk)*(1.-rcc);
    col=pow(c,vec3(1.)); rough=mix(.82,mix(.46,.62,h1),blk); rough=mix(rough,.42,rcc);
  }`;
export const cutDepth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
cutDepth.onBeforeCompile = s => { s.uniforms.cut = G.cut; s.vertexShader = 'varying vec3 vW;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vW=(modelMatrix*vec4(transformed,1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('void main() {', CUT + '\nvoid main() {\n doCut();'); };
export function makeMat(o) {   // o: {c,rough,metal,map,lm,lmR,zone,room,bakeR,emissive,solid,opacity}
  const m = new THREE.MeshStandardMaterial({ color: o.c, roughness: o.rough, metalness: o.metal, side: o.side ?? THREE.DoubleSide, map: o.map || null });
  if (o.emissive) { m.emissive = o.emissive; m.emissiveIntensity = o.ei ?? 1; if (o.emap) m.emissiveMap = o.emap; }
  if (o.opacity != null) { m.transparent = true; m.opacity = o.opacity; m.depthWrite = false; }
  m.shadowSide = THREE.DoubleSide;
  const U = { ...G, rk: o.room ? ROOM[o.room] : { value: 1 }, lmT: { value: o.lm || null }, bR: { value: o.bakeR || 1 }, leT: LEtab };
  m.userData.U = U; const D = [];
  if (o.zone != null) D.push('#define ZONE ' + o.zone); if (o.lm) D.push('#define LMAP'); if (o.room) D.push('#define ROOMY'); if (o.solid) D.push('#define SOLID'); if (o.room && !o.sunIn) D.push('#define NOSUN'); if (o.foil) D.push('#define FOIL');
  if (o.radi) D.push('#define RADI');
  m.customProgramCacheKey = () => D.join('|');
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U); const d = D.join('\n') + '\n';
    s.vertexShader = d + `attribute vec4 bk; attribute vec2 lmuv; varying vec4 vBk; varying vec2 vLm; varying vec3 vW; varying vec3 vP;\n` + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>\n vW=(modelMatrix*vec4(transformed,1.)).xyz; vP=position; vBk=bk; vLm=lmuv;`);
    let f = s.fragmentShader;
    f = f.replace('#include <clipping_planes_pars_fragment>', `#include <clipping_planes_pars_fragment>
      uniform vec3 eDir,eCol,sunCol; uniform float rk,bR,extDim,capK,time,nite; uniform sampler2D lmT; varying vec4 vBk; varying vec2 vLm; ${CUT}
      #ifdef ZONE
      ${SKIN}
      #else
      varying vec3 vP;
      float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
      #endif
      float skR,skL; bool capF;`);
    f = f.replace('#include <clipping_planes_fragment>', 'doCut(); capF=false;');
    f = f.replace('#include <color_fragment>', `#include <color_fragment>
      #ifdef ZONE
        { vec3 gn=normalize(cross(dFdx(vP),dFdy(vP))); if(dot(gn,cross(dFdx(vP),dFdy(vP)))<0.)gn=-gn; vec3 wn=normalize(vNormal); wn=inverseTransformDirection(wn,viewMatrix); skin(wn,diffuseColor.rgb,skR,skL); }
      #endif
      #ifdef SOLID
        if(!gl_FrontFacing && cut<13.9){ diffuseColor.rgb=vec3(.50,.115,.03); capF=true;
          #if defined(ZONE)
            if(vW.x<9.45) diffuseColor.rgb=vec3(.035,.037,.042);
          #endif
        }
      #endif
      #ifdef RADI
        { float a=fwidth(vP.x)/.10; diffuseColor.rgb*=1.-.10*smoothstep(.46,.5,abs(fract(vP.x/.10)-.5))*clamp(1.-a,0.,1.); }
      #endif`);
    f = f.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      #ifdef ZONE
        roughnessFactor=skR;
      #endif`);
    f = f.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      #ifdef FOIL
        { vec3 q=vP*9.; vec3 w=vec3(vn(q.xy+q.z)+.5*vn(q.zx*2.3),vn(q.yz+3.)+.5*vn(q.xy*2.7),vn(q.zx+9.)+.5*vn(q.yz*2.2))-.75; normal=normalize(normal+w*FOILK); }
      #endif`.replace('FOILK', o.foil ? o.foil.toFixed(2) : '0.'));
    f = f.replace('#include <lights_fragment_maps>', `
      { vec3 wn=inverseTransformDirection(normal,viewMatrix), wv=inverseTransformDirection(geometryViewDir,viewMatrix), wr=reflect(-wv,wn); float rg=material.roughness;
      #ifdef ROOMY
        #ifdef LMAP
          vec3 b=texture2D(lmT,vLm).rgb; b*=b;
        #else
          vec3 b=vBk.rgb*vBk.rgb;
        #endif
        #ifdef NOSUN
          reflectedLight.directDiffuse*=0.; reflectedLight.directSpecular*=0.;
        #endif
        b*=bR*rk; if(capF) b=vec3(.55*rk);
        irradiance+=b*PI; float lb=dot(b,vec3(.3,.5,.2));
        vec3 en=mix(vec3(.30,.31,.33),vec3(1.05,1.02,.97),smoothstep(-.5,.75,wr.y)); en+=vec3(1.,.97,.92)*pow(max(wr.y,0.),mix(26.,3.,rg))*mix(3.2,.5,rg);
        radiance+=en*(b*.55+lb*.45);
        #if NUM_DIR_LIGHTS > 0
        #endif
      #else
        float ao=vBk.r; ao=mix(ao*ao,ao,.35); vec3 up=-eDir;
        float fe=dot(wn,eDir); irradiance+=eCol*PI*(.5+.5*fe)*(.5+.5*fe)*ao*extDim*1.05; irradiance+=vec3(.010,.012,.017)*PI*ao;
        irradiance+=sunCol*vec3(.050,.049,.047)*PI*ao*extDim;                 // rimbalzo fra superfici bianche
        { float w=smoothstep(10.,8.6,vW.x)*smoothstep(-9.8,-8.6,vW.x)*smoothstep(3.6,2.4,abs(vW.z))*smoothstep(-2.8,-2.2,vW.y)*smoothstep(3.4,1.2,vW.y); irradiance+=vec3(1.,.90,.74)*(nite*w*PI*.30*(.35+.65*max(dot(wn,normalize(vec3(clamp(vW.x,-6.,6.),1.6,0.)-vW)),0.)))*ao; }  // fari di stiva
        float hz=.38; float sp=smoothstep(hz-.10-rg*.8,hz+.10+rg*.8,dot(wr,eDir)); float lim=exp(-abs(dot(wr,eDir)-hz)*(14.-12.*rg));
        radiance+=(eCol*sp*(.85+.5*vn(wr.xz*6.))+eCol*vec3(.7,1.,1.5)*lim*.5*(1.-rg)+vec3(.006))*mix(1.,ao,.75)*extDim;
        if(capF){ irradiance+=vec3(1.1); }
      #endif
      }`);
    if (!o.zone && o.zone !== 0) f = f; 
    if (o.room == null) f = f.replace('float skR,skL; bool capF;', 'float skR,skL; bool capF;' + (o.zone == null ? '' : ''));
    f = f.replace('#include <opaque_fragment>', `#ifdef ROOMY
        outgoingLight-=totalEmissiveRadiance; outgoingLight+=totalEmissiveRadiance*mix(.35,1.,clamp(rk,0.,1.));
      #endif
      if(!(dot(outgoingLight,vec3(1.))<1e4)) outgoingLight=vec3(0.); outgoingLight=min(outgoingLight,vec3(9.));
      #include <opaque_fragment>`);
    s.fragmentShader = d + f;
  };
  return m;
}
