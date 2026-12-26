// Terra, atmosfera, sole e stelle: un unico passaggio a tutto schermo, calcolato per raggio.
import * as THREE from '/esploratori-lib/three/three.module.min.js';
export const R_E = 6371, H_V = 520;           // raggio terrestre e quota visiva, km
const NOISE = 512;
function noiseTexture() {                      // rumore ripetibile, un'ottava diversa per canale
  const d = new Uint8Array(NOISE * NOISE * 4); let seed = 9;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let ch = 0; ch < 4; ch++) {
    const acc = new Float32Array(NOISE * NOISE); let amp = 1, tot = 0;
    for (let f = [6, 13, 27, 53][ch], o = 0; o < 4; o++, f *= 2, amp *= .55) {
      const g = new Float32Array(f * f); for (let i = 0; i < g.length; i++) g[i] = rnd();
      tot += amp;
      for (let y = 0; y < NOISE; y++) { const v = y / NOISE * f, y0 = v | 0, fy = v - y0, sy = fy * fy * (3 - 2 * fy), y1 = (y0 + 1) % f;
        for (let x = 0; x < NOISE; x++) { const u = x / NOISE * f, x0 = u | 0, fx = u - x0, sx = fx * fx * (3 - 2 * fx), x1 = (x0 + 1) % f;
          const a = g[y0 * f + x0], b = g[y0 * f + x1], c = g[y1 * f + x0], e = g[y1 * f + x1];
          acc[y * NOISE + x] += amp * (a + (b - a) * sx + (c - a) * sy + (a - b - c + e) * sx * sy); } }
    }
    for (let i = 0; i < acc.length; i++) d[i * 4 + ch] = Math.max(0, Math.min(255, ((acc[i] / tot - .5) * 1.9 + .5) * 255));
  }
  const t = new THREE.DataTexture(d, NOISE, NOISE); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
export function makeEarth(tex) {
  const U = {
    day: { value: tex.day }, night: { value: tex.night }, brc: { value: tex.brc }, noi: { value: noiseTexture() },
    camR: { value: new THREE.Matrix3() }, tanF: { value: new THREE.Vector2() },
    eDir: { value: new THREE.Vector3(0, -1, 0) }, sun: { value: new THREE.Vector3(0, 1, 0) }, toE: { value: new THREE.Matrix3() }, gain: { value: 1 }, px: { value: .001 }
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: U, depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: `varying vec2 q; void main(){ q=position.xy; gl_Position=vec4(position.xy,1.,1.); }`,
    fragmentShader: /* glsl */`
    precision highp float; varying vec2 q;
    uniform sampler2D day,night,brc,noi; uniform mat3 camR,toE; uniform vec2 tanF; uniform vec3 eDir,sun; uniform float gain,px;
    #define CLO .015
    const float R=${R_E.toFixed(1)}, H=${H_V.toFixed(1)}, PI=3.14159265;
    vec4 tri(vec3 p,vec3 n){ vec3 w=pow(abs(n),vec3(6.)); w/=w.x+w.y+w.z; return texture2D(noi,p.yz)*w.x+texture2D(noi,p.zx+.37)*w.y+texture2D(noi,p.xy+.71)*w.z; }
    vec3 sunT(float mu){ // luce solare che arriva in un punto, dopo l'atmosfera
      float c=1./(max(mu,0.)+.025*exp(-11.*max(mu,0.))+.012); vec3 t=exp(-vec3(.035,.085,.20)*min(c,60.)); return t*smoothstep(-.075,.035,mu); }
    float hash(vec3 p){ p=fract(p*vec3(443.897,441.423,437.195)); p+=dot(p,p.yzx+19.19); return fract((p.x+p.y)*p.z); }
    void main(){
      vec3 d=normalize(camR*vec3(q*tanF,-1.)); vec3 C=eDir*(R+H); float b=dot(d,C), d2=dot(C,C)-b*b; float hm=sqrt(max(d2,0.))-R; // quota minima del raggio
      vec3 col=vec3(0.); float T=1.;
      float sd=dot(d,sun); bool hit=(b>0.&&hm<0.);
      vec3 ns=vec3(0.);
      if(hit){
        float t=b-sqrt(max(R*R-d2,0.)); vec3 P=(d*t-C)/R; vec3 n=toE*P; vec3 S=toE*sun; vec3 V=toE*(-d);
        vec2 uv=vec2(atan(-n.z,n.x)/(2.*PI)+.5,asin(clamp(n.y,-1.,1.))/PI+.5);
        vec3 nx=dFdx(n),ny=dFdy(n); float cl=max(1.-n.y*n.y,1e-4);
        vec2 gx=vec2(-(n.x*nx.z-n.z*nx.x)/cl/(2.*PI),nx.y/sqrt(cl)/PI), gy=vec2(-(n.x*ny.z-n.z*ny.x)/cl/(2.*PI),ny.y/sqrt(cl)/PI);
        float g=max(length(gx),length(gy)); gx=clamp(gx,-.05,.05); gy=clamp(gy,-.05,.05);
        vec3 brcS=vec3(0.,textureGrad(brc,uv,gx,gy).g,textureGrad(brc,uv+vec2(CLO,0.),gx,gy).b); vec3 alb=textureGrad(day,uv,gx,gy).rgb;
        vec4 n1=tri(n*2.2,n), n2=tri(n*11.,n), n3=tri(n*57.,n), n4=tri(n*300.,n);
        float water=1.-smoothstep(.25,.75,brcS.g);
        float det=dot(n2,vec4(.4,.3,.2,.1)), fine=dot(n3,vec4(.4,.3,.2,.1));
        alb=mix(alb*(.72+.40*det+.18*fine),mix(vec3(.008,.026,.050),vec3(.014,.050,.076),smoothstep(.3,.7,n1.y))*(.85+.3*det),water);
        alb=mix(alb,pow(alb,vec3(1.32))*vec3(.95,1.02,.62)+.006,1.-water);
        // nuvole: copertura reale, bordo eroso dal rumore
        float mu=dot(n,S); vec3 dl=normalize(S-n*mu+1e-5);
        float cv=brcS.b; float e0=(n1.x-.5)*.55+(n2.x-.5)*.42+(n2.w-.5)*.26+(n3.y-.5)*.24+(n3.w-.5)*.16+(n4.x-.5)*.14+(n4.z-.5)*.10;
        float cu=smoothstep(.54,.86,n1.y*.60+n2.z*.44)*.60; cv=max(cv*1.12,cu);   // cumuli sparsi dove la mappa e' serena
        float cloud=smoothstep(.20,1.02,cv*1.12+e0*smoothstep(.02,.26,cv)*1.25-.07*(1.-cv));
        vec3 ps=normalize(n+dl*.0032); vec4 m2=tri(ps*11.,ps), m3=tri(ps*57.,ps); vec2 us=uv+vec2(-(n.x*dl.z-n.z*dl.x)/cl/(2.*PI),dl.y/sqrt(cl)/PI)*.0032;
        float cs=textureGrad(brc,us+vec2(CLO,0.),gx,gy).b; float es=(n1.x-.5)*.55+(m2.x-.5)*.42+(m2.w-.5)*.26+(m3.y-.5)*.24+(m3.w-.5)*.16+(n4.x-.5)*.14+(n4.z-.5)*.10;
        cs=max(cs*1.12,smoothstep(.54,.86,n1.y*.60+m2.z*.44)*.60);
        float up=smoothstep(.20,1.02,cs*1.12+es*smoothstep(.02,.26,cs)*1.25-.07*(1.-cs));
        float lit=clamp(.97-(up-cloud)*2.6-up*.16+(e0)*.22,.34,1.25);
        vec3 sT=sunT(mu); float dl0=max(mu,0.);
        float shade=1.-.55*up*(1.-cloud);
        vec3 sky=vec3(.045,.085,.16)*smoothstep(-.12,.5,mu);
        vec3 c=alb*(sT*dl0*shade*1.25+sky);
        // riflesso del sole sul mare
        vec3 h=normalize(S+V); float nh=max(dot(n,h),0.); float ro=.30+.10*(n2.y-.5)+.06*(n3.x-.5); float a2=ro*ro*ro*ro; float dd=nh*nh*(a2-1.)+1.; float fr=.02+.98*pow(1.-max(dot(V,h),0.),5.);
        c+=water*(1.-cloud)*sT*min(a2/(PI*dd*dd),60.)*fr*.42*dl0/max(4.*max(dot(n,V),.15)*max(mu,.05),.08);
        cloud=pow(cloud,.80); c=mix(c,vec3(.93,.95,.98)*(sT*(dl0*.95+.05*smoothstep(-.02,.16,mu))*lit*1.02+sky*1.3),cloud*.96);
        c+=(alb*.5+cloud*.20)*vec3(.032,.038,.050)*smoothstep(.05,-.15,mu); // luna
        // città
        vec3 li=textureGrad(night,uv,gx,gy).rgb; float lum=max(0.,max(li.r,li.g)-.10); c+=vec3(1.,.66,.32)*pow(lum,1.7)*2.3*(.25+2.6*pow(clamp(.55*n4.x+.35*n4.z+.25*n3.w-.12,0.,1.),2.))*smoothstep(.06,-.10,mu)*(1.-cloud*.8);
        // aria fra noi e la superficie
        float cv2=max(dot(n,V),0.); float ch=1./(cv2+.05*exp(-9.*cv2)); vec3 tau=vec3(.018,.044,.104)*ch; vec3 ex=exp(-tau);
        float ph=.75*(1.+sd*sd); vec3 sA=sunT(mu+.03);
        c=c*ex+(1.-ex)*sA*vec3(.30,.52,1.0)*(.26+.44*smoothstep(-.05,.6,mu))*ph;
        c+=(1.-ex)*vec3(.004,.008,.011); // airglow
        col=c;
      } else {
        // cielo nero, stelle, Via Lattea
        if(sd>.99999-.0000108*0.) { }
        float disc=smoothstep(.0046+px,.0046-px,acos(clamp(sd,-1.,1.)));
        float vis=(b>0.)?exp(-exp(-hm/9.)*9.):1.;
        vec3 tint=mix(vec3(1.),vec3(1.,.45,.12),(b>0.)?exp(-max(hm,0.)/22.):0.);
        col+=disc*vec3(60.,57.,52.)*vis*tint;
        float ang=acos(clamp(sd,-1.,1.)); col+=vis*tint*(vec3(1.,.93,.82)*(.020/(ang*ang*60.+.02)*.5+.35*exp(-ang*14.)));
        // atmosfera al lembo
        if(b>0.){ vec3 Pt=(d*b-C); float r=length(Pt); vec3 pn=Pt/r; float mu=dot(pn,sun); float hh=max(hm,0.);
          vec3 tau=vec3(.55,1.35,3.4)*exp(-hh/9.5)*2.1; vec3 ex=exp(-tau); vec3 sA=sunT(mu+.02); float ph=.75*(1.+sd*sd);
          vec3 inS=(1.-ex)*sA*vec3(.34,.60,1.05)*ph*(.55+.45*smoothstep(-.1,.4,mu));
          inS+=(1.-exp(-tau*vec3(1.,.8,.4)))*vec3(1.,.42,.12)*smoothstep(-.22,-.02,mu)*smoothstep(.16,.0,mu)*exp(-hh/13.)*(.35+1.3*pow(max(sd,0.),6.));
          inS+=exp(-pow((hh-88.)/9.,2.))*vec3(.010,.030,.012);   // airglow notturno
          col=col*mix(1.,ex.g,1.)+inS; T=ex.g; }
      }
      if(!(dot(col,vec3(1.))<1e5)) col=vec3(0.); gl_FragColor=vec4(max(col,0.)*gain,1.);
    }` });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); mesh.frustumCulled = false;
  const scene = new THREE.Scene(); scene.add(mesh);
  // stelle
  const N = 5200, p = new Float32Array(N * 3), c = new Float32Array(N * 3), s = new Float32Array(N); let sd = 77; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const mw = new THREE.Vector3(.35, .62, -.7).normalize(), v = new THREE.Vector3();
  for (let i = 0; i < N; i++) {
    do { v.set(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1); } while (v.lengthSq() > 1 || v.lengthSq() < .01); v.normalize();
    if (i > N * .45) v.addScaledVector(mw, -v.dot(mw) * (.75 + .25 * rnd())).normalize();
    v.toArray(p, i * 3); const m = Math.pow(rnd(), 7) * (i > N * .45 ? .45 : 1), t = rnd(); s[i] = 1.1 + 2.2 * m; const k = .10 + 1.5 * m;
    c[i * 3] = k * (t < .3 ? .75 : 1); c[i * 3 + 1] = k * (t < .3 ? .86 : t > .85 ? .8 : .95); c[i * 3 + 2] = k * (t > .85 ? .6 : 1);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('sz', new THREE.BufferAttribute(s, 1));
  const SU = { toS: { value: new THREE.Matrix3() }, vis: { value: 1 }, dpr: { value: 1 }, eDir: U.eDir };
  const stars = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms: SU, depthTest: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending, toneMapped: false,
    vertexShader: `attribute vec3 color; attribute float sz; uniform mat3 toS; uniform float dpr,vis; uniform vec3 eDir; varying vec3 c; void main(){ vec3 d=toS*position; float hz=dot(d,eDir); float lim=sqrt(1.-pow(${(R_E / (R_E + H_V)).toFixed(6)},2.)); c=color*vis*(1.-smoothstep(lim-.012,lim+.0,hz)); vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*d*50.,1.); gl_Position=vec4(p.xy,p.w*.999,p.w); gl_PointSize=sz*dpr; }`,
    fragmentShader: `varying vec3 c; void main(){ float r=length(gl_PointCoord-.5); gl_FragColor=vec4(c*smoothstep(.5,.1,r),1.); }`
  })); stars.frustumCulled = false; stars.renderOrder = 1; scene.add(stars);
  return { scene, U, SU };
}
