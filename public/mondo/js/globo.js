// Terra, atmosfera, stelle e orbita dello Shuttle. Raggio della Terra = 1.
import * as THREE from '/esploratori-lib/three/three.module.min.js';
export const vec = (lat, lon, r = 1, o = new THREE.Vector3()) => { const a = lat * Math.PI / 180, b = lon * Math.PI / 180; return o.set(Math.cos(a) * Math.cos(b), Math.sin(a), -Math.cos(a) * Math.sin(b)).multiplyScalar(r); };
const INC = 28.5 * Math.PI / 180, R_ORB = 1.12;
export const orbita = (t, o = new THREE.Vector3()) => o.set(Math.cos(t), Math.sin(t) * Math.sin(INC), -Math.sin(t) * Math.cos(INC)).multiplyScalar(R_ORB);

export function creaGlobo(giorno, notte) {
  const scene = new THREE.Scene(), sole = { value: new THREE.Vector3(1, 0, 0) };
  for (const t of [giorno, notte]) { t.anisotropy = 8; t.colorSpace = THREE.NoColorSpace; }
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(1, 128, 80), new THREE.ShaderMaterial({
    uniforms: { G: { value: giorno }, N: { value: notte }, sole },
    vertexShader: `varying vec2 u; varying vec3 n,w; void main(){ u=uv; n=normalize(position); w=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec2 u; varying vec3 n,w; uniform sampler2D G,N; uniform vec3 sole;
    void main(){
      vec3 nn=normalize(n), V=normalize(cameraPosition-w); float mu=dot(nn,sole), nv=max(dot(nn,V),0.);
      vec3 g=texture2D(G,u).rgb; float mare=smoothstep(.10,.26,g.b-max(g.r,g.g)*.85);
      vec3 terra=pow(g,vec3(2.1))*1.02;
      vec3 acqua=mix(vec3(.012,.075,.15),vec3(.02,.16,.25),pow(nv,1.5));
      vec3 alb=mix(terra,acqua,mare);
      float luce=smoothstep(-.12,.75,mu);
      vec3 caldo=mix(vec3(1.,.55,.30),vec3(1.,.98,.94),smoothstep(0.,.38,mu));
      vec3 c=alb*(luce*caldo*1.35+vec3(.018,.026,.045));
      vec3 h=normalize(sole+V); c+=mare*pow(max(dot(nn,h),0.),70.)*vec3(1.,.9,.75)*.38*luce;
      vec3 l=texture2D(N,u).rgb; c+=vec3(1.,.70,.36)*pow(max(max(l.r,l.g)-.09,0.),1.25)*2.4*smoothstep(.10,-.14,mu);
      float bordo=pow(1.-nv,2.6); c=mix(c,vec3(.36,.66,1.)*(luce*.95+.03),bordo*.75);
      c=min(c,vec3(1.6)); c=c*(1.+c*.12)/(1.+c*.38); gl_FragColor=vec4(pow(c,vec3(1./2.2)),1.);
    }` })));
  const aria = new THREE.Mesh(new THREE.SphereGeometry(1.09, 96, 64), new THREE.ShaderMaterial({
    uniforms: { sole }, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec3 w; void main(){ w=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec3 w; uniform vec3 sole; void main(){
      vec3 d=normalize(w-cameraPosition); float b=-dot(cameraPosition,d); vec3 p=cameraPosition+d*b; float h=length(p)-1.;
      float a=exp(-max(h,0.)*46.)*smoothstep(.09,.05,h); float l=smoothstep(-.35,.55,dot(normalize(p),sole));
      gl_FragColor=vec4(mix(vec3(.95,.45,.25),vec3(.33,.63,1.),smoothstep(.1,.6,l))*a*l*.95,1.); }` }));
  scene.add(aria);
  // stelle
  let sd = 77; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, S = 2600, p = new Float32Array(S * 3), k = new Float32Array(S * 3), v = new THREE.Vector3();
  for (let i = 0; i < S; i++) { do v.set(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1); while (v.lengthSq() > 1 || v.lengthSq() < .01); v.normalize().multiplyScalar(60).toArray(p, i * 3); const m = .16 + .84 * Math.pow(rnd(), 6), t = rnd(); k.set([m * (t < .3 ? .78 : 1), m * .92, m * (t > .8 ? .7 : 1)], i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(k, 3));
  scene.add(new THREE.Points(g, new THREE.PointsMaterial({ size: 1.7, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false })));
  // orbita: più chiara dietro lo Shuttle, come una scia
  const M = 360, q = new Float32Array((M + 1) * 3), f = new Float32Array(M + 1);
  for (let i = 0; i <= M; i++) { orbita(-i / M * Math.PI * 2, v).toArray(q, i * 3); f[i] = i / M; }
  const og = new THREE.BufferGeometry(); og.setAttribute('position', new THREE.BufferAttribute(q, 3)); og.setAttribute('f', new THREE.BufferAttribute(f, 1));
  const fase = { value: 0 };
  const linea = new THREE.Line(og, new THREE.ShaderMaterial({ uniforms: { fase }, transparent: true, depthWrite: false,
    vertexShader: `attribute float f; varying float k; uniform float fase; void main(){ k=fract(f+fase); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying float k; void main(){ gl_FragColor=vec4(1.,1.,1.,mix(.85,.10,smoothstep(0.,.45,k))); }` }));
  scene.add(linea);
  return { scene, sole: sole.value, linea, fase };
}
