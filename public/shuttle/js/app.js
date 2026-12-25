import * as THREE from '/esploratori-lib/three/three.module.min.js';
import { EffectComposer } from '/esploratori-lib/three/postprocessing/EffectComposer.js';
import { RenderPass } from '/esploratori-lib/three/postprocessing/RenderPass.js';
import { UnrealBloomPass } from '/esploratori-lib/three/postprocessing/UnrealBloomPass.js';
import { OutputPass } from '/esploratori-lib/three/postprocessing/OutputPass.js';
import { makeEarth, R_E, H_V } from './earth.js';
import { G, ROOM, LEtab, makeMat, cutDepth } from './skin.js';
import { screenTex, drawScreens } from './screens.js';
import { I, ROOMS, EXT, PATH, VOL, TUBE_R, INFO, tun } from './data.js';
import { SIZES, LE } from './manifest.js';

const $ = s => document.querySelector(s), V3 = THREE.Vector3, D2R = Math.PI / 180;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, coarse = matchMedia('(pointer: coarse)').matches;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

// ---------------------------------------------------------------- motore
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: $('#gl'), antialias: false, powerPreference: 'high-performance' }); }
catch (e) { $('#load').innerHTML = '<p>Questo browser non riesce ad aprire una scena 3D (WebGL 2 non disponibile). Prova con Chrome, Edge o Safari aggiornati.</p>'; throw e; }
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = .95; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false; renderer.info.autoReset = false;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 1, .3, 900);
const sun = new THREE.DirectionalLight(0xffffff, 3.6); sun.castShadow = true; sun.shadow.mapSize.set(coarse ? 2048 : 4096, coarse ? 2048 : 4096); sun.shadow.bias = -.0004; scene.add(sun, sun.target);
let maxDpr = coarse ? 1.5 : 1.75, dpr = 1, composer, bloom, passBg, pass;

// ---------------------------------------------------------------- caricamento
const got = {}; const total = Object.values(SIZES).reduce((a, b) => a + b, 0);
const prog = (k, v) => { got[k] = v; const s = Object.values(got).reduce((a, b) => a + b, 0); $('#bar').style.width = clamp(s / total * 100, 0, 100) + '%'; $('#pct').textContent = `${(s / 1e6).toFixed(0)} di ${(total / 1e6).toFixed(0)} MB`; };
async function bytes(u) { const r = await fetch(u); if (!r.ok) throw Error(u + ' ' + r.status); if (!r.body) { const b = await r.arrayBuffer(); prog(u, b.byteLength); return b; } const rd = r.body.getReader(), ch = []; let n = 0; for (; ;) { const { done, value } = await rd.read(); if (done) break; ch.push(value); n += value.length; prog(u, n); } const o = new Uint8Array(n); let p = 0; for (const c of ch) { o.set(c, p); p += c.length; } return o.buffer; }
const unb64 = s => { if (Uint8Array.fromBase64) return Uint8Array.fromBase64(s); const t = atob(s), o = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) o[i] = t.charCodeAt(i); return o; };
async function model() { const p = await Promise.all([1, 2, 3].map(i => bytes(`shuttle_${i}.json`).then(b => unb64(JSON.parse(new TextDecoder().decode(b))[0])))); const o = new Uint8Array(p.reduce((a, b) => a + b.length, 0)); let k = 0; for (const q of p) { o.set(q, k); k += q.length; } return o.buffer; }
async function image(u, srgb = true, flip = true) { const b = await bytes(u); const bm = await createImageBitmap(new Blob([b], { type: u.endsWith('png') ? 'image/png' : 'image/jpeg' }), { imageOrientation: flip ? 'flipY' : 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); let src = bm; const mx = renderer.capabilities.maxTextureSize; const lim = coarse ? Math.min(mx, 4096) : mx; if (bm.width > lim) { const c = document.createElement('canvas'); c.width = lim; c.height = bm.height * lim / bm.width; c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height); src = c; } const t = new THREE.Texture(src); t.flipY = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; t.needsUpdate = true; return t; }

const nodes = {}, floaters = [], emisPulse = []; let earth, POSE, land, ready = false;
async function load() {
  const [bin, js, day, night, brc, cockpit, labT, decal, fd, md, tn, lab] = await Promise.all([model(), bytes('shuttle.json').then(b => JSON.parse(new TextDecoder().decode(b))),
    image('earth_day.jpg'), image('earth_night.jpg'), image('earth_brc.jpg', false), image('cockpit.jpg'), image('lab.jpg'), image('decal.png'), ...['fd', 'md', 'tn', 'lab'].map(r => image(r + '_lm.jpg', false))]);
  day.wrapS = night.wrapS = brc.wrapS = THREE.RepeatWrapping; earth = makeEarth({ day, night, brc });
  // mappa per gli schermi di bordo
  land = document.createElement('canvas'); land.width = 480; land.height = 250; { const g = land.getContext('2d'); g.save(); g.translate(0, 250); g.scale(1, -1); g.drawImage(day.image, 0, 0, 480, 250); g.restore(); const d = g.getImageData(0, 0, 480, 250), a = d.data, w = new Uint8Array(480 * 250); for (let i = 0; i < w.length; i++) w[i] = a[i * 4 + 2] - Math.max(a[i * 4], a[i * 4 + 1]) * .82 > 18 ? 0 : 1; for (let i = 0; i < w.length; i++) { const e = w[i] && (!w[i - 1] || !w[i + 1] || !w[i - 480] || !w[i + 480]); a[i * 4] = e ? 60 : w[i] ? 8 : 2; a[i * 4 + 1] = e ? 190 : w[i] ? 46 : 10; a[i * 4 + 2] = e ? 120 : w[i] ? 28 : 8; } g.putImageData(d, 0, 0); }
  POSE = js.pose; LEtab.value.set(LE); const LM = { fd, md, tn, lab }, C = js.mat, mats = {};
  const ZONE = { hull0: 0, wing: 1, tail: 2, rudder: 8, oms: 3, hull4: 4, door: 5, elevon: 6, flap: 7 };
  const EM = { lampin: [1, .955, .88, 2.6], glowbox: [.62, .85, 1, 1.0], growbox: [1, .40, .92, 1.25], lit_g: [.1, 1, .35, 1.4], lit_o: [1, .5, .08, 1.6], lit_r: [1, .12, .05, 1.6], lamp: [1, .97, .9, 1.4] };
  const SOLID = new Set(['hull0', 'L_wall', 'L_airl', 'L_labwall', 'L_floor', 'L_ovh', 'L_dkgray', 'L_locker', 'L_tun', 'tunskin', 'labskin', 'door', 'bulk', 'hull4', 'L_duct', 'L_plate', 'L_rackedge', 'blanket']);
  const TG = { fd: .40, md: .30, tn: .34, lab: .36 }, GAIN = {}; for (const r in TG) GAIN[r] = TG[r] / js.mean[r];
  const mk = (n, r, hasLm) => {
    const key = n + '|' + r + '|' + hasLm; if (mats[key]) return mats[key]; const room = r == 'ext' ? null : r; const c = C[n] || [.05, .05, .05, .3, 0]; let m;
    if (n.startsWith('scr_')) { const t = screenTex(n.slice(4)); m = makeMat({ c: 0x050505, rough: .22, metal: 0, room, bakeR: js.R[r + '_v'] || 1, emissive: new THREE.Color(1, 1, 1), ei: 1.35, emap: t }); }
    else {
      const o = { c: new THREE.Color().setRGB(c[0], c[1], c[2], THREE.SRGBColorSpace), rough: c[3], metal: c[4], room, zone: ZONE[n], solid: SOLID.has(n), radi: n == 'radiator', sunIn: r == 'fd', foil: { goldfoil: .55, foil: .3, blanket: .10, liner: .10, L_bag: .10, L_bag2: .10, L_suit: .07, e_suit: .07, radiator: .035 }[n] };
      if (room) { o.bakeR = (hasLm ? js.R[r] : js.R[r + '_v']) * GAIN[r]; if (hasLm) o.lm = LM[r]; }
      if (n == 'L_cockpit') o.map = cockpit; if (n == 'L_lab' || n == 'labv') o.map = labT; if (n == 'decal') { o.map = decal; }
      if (o.map) o.c = new THREE.Color(1, 1, 1);
      if (EM[n]) { o.emissive = new THREE.Color(...EM[n].slice(0, 3)); o.ei = EM[n][3]; o.c = new THREE.Color(.02, .02, .02); }
      if (n == 'glass') { o.opacity = .5; o.rough = .06; } if (n == 'glassin') o.opacity = .10; if (n == 'hudglass') o.opacity = .10; if (n == 'water') { o.opacity = .42; o.rough = .03; }
      m = makeMat(o); if (n == 'decal') { m.transparent = true; m.polygonOffset = true; m.polygonOffsetFactor = -4; m.polygonOffsetUnits = -4; m.depthWrite = false; }
      if (n == 'glass') glassMat = m;
    }
    return mats[key] = m;
  };
  const u16 = (o, n) => new Uint16Array(bin, o, n), dummy = new THREE.BufferAttribute(new Uint8Array(4), 4, true);
  const grp = n => nodes[n] || (nodes[n] = Object.assign(new THREE.Group(), { name: n }));
  for (const d of js.meshes) {
    const g = new THREE.BufferGeometry(), ib = p => new THREE.InterleavedBuffer(p, 4);
    const P = new Float32Array(d.v * 3), q = u16(d.p, d.v * 4); for (let i = 0; i < d.v; i++) for (let k = 0; k < 3; k++) P[i * 3 + k] = d.lo[k] + q[i * 4 + k] / 65535 * d.sc[k];
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(ib(new Int8Array(bin, d.nn, d.v * 4)), 3, 0, true));
    if (d.uv != null) g.setAttribute('uv', new THREE.BufferAttribute(u16(d.uv, d.v * 2), 2, true)); else g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(d.v * 2), 2, true));
    if (d.lm != null) g.setAttribute('lmuv', new THREE.BufferAttribute(u16(d.lm, d.v * 2), 2, true));
    if (d.b != null) g.setAttribute('bk', new THREE.BufferAttribute(new Uint8Array(bin, d.b, d.v * 4), 4, true)); else if (d.lm == null) g.setAttribute('bk', new THREE.BufferAttribute(new Uint8Array(d.v * 4).fill(150), 4, true));
    g.setIndex(new THREE.BufferAttribute(d.i32 ? new Uint32Array(bin, d.i, d.c) : u16(d.i, d.c), 1));
    const m = new THREE.Mesh(g, mk(d.m, d.r, d.lm != null)); const thin = /glass|water|lamp|decal|scr_|labv/.test(d.m); m.castShadow = !thin && !/toggle|mark/.test(d.m); m.receiveShadow = true; m.customDepthMaterial = cutDepth; m.renderOrder = m.material.transparent ? 5 : 0; m.userData.r = d.r;
    let key = d.n; if (key.startsWith('flo_')) { const f = grp(key); if (!f.userData.r) { f.userData.r = d.r; g.computeBoundingSphere(); f.userData.c = g.boundingSphere.center.clone(); floaters.push(f); } }
    grp(key).add(m);
  }
  // gerarchia
  for (const [k, n] of Object.entries(nodes)) if (!/^(arm_|eva|flo_|door_)/.test(k)) scene.add(n);
  for (const s of ['door_port', 'door_stbd']) { const n = nodes[s], h = new V3(...I(577, s == 'door_port' ? 105.5 : -105.5, 414.5)), pv = new THREE.Group(); pv.position.copy(h); n.position.copy(h).negate(); pv.add(n); scene.add(pv); doors.push([pv, s == 'door_port' ? 1 : -1]); }
  const ax = v => new V3(v[0], v[2], -v[1]);
  const A = nodes, base = new THREE.Group(); base.position.copy(ax(POSE.base)); base.add(A.arm_base); const j0 = new THREE.Group(); j0.position.set(0, POSE.up, 0); j0.rotation.y = POSE.yaw * D2R; const j1 = new THREE.Group(); j1.add(A.arm_upper); const j2 = new THREE.Group(); j2.position.x = POSE.L1; j2.add(A.arm_lower); const j3 = new THREE.Group(); j3.position.x = POSE.L2; j3.add(A.arm_wrist, A.eva);
  // Y di Blender = -Z di three: una rotazione attorno a Y diventa attorno a -Z
  j1.rotation.z = -POSE.p1 * D2R; j2.rotation.z = -POSE.p2 * D2R; j3.rotation.z = -POSE.p3 * D2R; j2.add(j3); j1.add(j2); j0.add(j1); base.add(j0); scene.add(base); arm = { base, j0, j1, j2, j3 };
  for (const f of floaters) { const c = f.userData.c; const pv = new THREE.Group(); pv.position.copy(c); f.position.copy(c).negate(); pv.add(f); scene.add(pv); f.userData.pv = pv; f.userData.s = Math.random() * 9; }
}
let glassMat, arm; const doors = [];

// ---------------------------------------------------------------- orbita
const INC = 57 * D2R, U0 = 42 * D2R, OM0 = -9.5 * D2R, BETA = -30 * D2R, PER = 5430; const O = { phi: 0, noon: U0 - 30 * D2R, rate: 6 };
const _b = [new V3, new V3, new V3];
function basis(phi) { const om = OM0 - 2 * Math.PI * phi * PER / 86164, co = Math.cos(om), so = Math.sin(om), ci = Math.cos(INC), si = Math.sin(INC); const m = (x, y, z, v) => v.set(x, z, -y); return [m(co, so, 0, _b[0]), m(-ci * so, ci * co, si, _b[1]), m(si * so, -si * co, ci, _b[2])]; }
function place(phi) { const [P, Q] = basis(phi), u = U0 + 2 * Math.PI * phi; const r = new V3().addScaledVector(P, Math.cos(u)).addScaledVector(Q, Math.sin(u)); return { lat: Math.asin(r.y) / D2R, lon: Math.atan2(-r.z, r.x) / D2R }; }
const eCur = new V3(...EXT[0][3]).normalize(), eTgt = eCur.clone(), sunS = new V3(0, 1, 0), M3 = new THREE.Matrix3(), dip = Math.acos(R_E / (R_E + H_V));
let psi = Math.PI, psiT = Math.PI;
let geo = { lat: 0, lon: 0, mu: 1, a: 1 }, lastSun = new V3(9, 9, 9), dim = 1;
function orbitStep(dt) {
  O.phi += dt * O.rate / PER; const [P, Q, W] = basis(O.phi), u = U0 + 2 * Math.PI * O.phi;
  const r = new V3().addScaledVector(P, Math.cos(u)).addScaledVector(Q, Math.sin(u)), v = new V3().addScaledVector(P, -Math.sin(u)).addScaledVector(Q, Math.cos(u)), w = new V3();
  psi = lerp(psi, psiT, 1 - Math.exp(-dt * .9)); w.crossVectors(v, r); v.multiplyScalar(Math.cos(psi)).addScaledVector(w, Math.sin(psi)); w.crossVectors(v, r);   // di norma vola di coda, per proteggere i vetri
  const sE = new V3().addScaledVector(P, Math.cos(O.noon) * Math.cos(BETA)).addScaledVector(Q, Math.sin(O.noon) * Math.cos(BETA)).addScaledVector(W, Math.sin(BETA));
  // assetto: direzione della Terra nel riferimento della navetta
  const ang = eCur.angleTo(eTgt); if (ang > 1e-4) { const k = 1 - Math.exp(-dt * 1.1); const axs = new V3().crossVectors(eCur, eTgt); if (axs.lengthSq() < 1e-6) axs.set(1, 0, 0); eCur.applyAxisAngle(axs.normalize(), ang * k).normalize(); }
  const up = eCur.clone().negate(), f = new V3(1, 0, 0); f.addScaledVector(up, -f.dot(up)).normalize(); const s = new V3().crossVectors(f, up);
  const e = [r, v, w], q = [up, f, s], m = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { let a = 0; for (let k = 0; k < 3; k++) a += e[k].getComponent(i) * q[k].getComponent(j); m.push(a); } M3.set(...m);
  sunS.copy(sE).applyMatrix3(M3.clone().transpose()).normalize(); const mu = sE.dot(r); geo = { ...place(O.phi), mu, a: Math.asin(clamp(mu, -1, 1)) + dip };
  const k = sm(-.004, .012, geo.a), h = Math.exp(-Math.max(geo.a, 0) / .020), sc = [k * Math.exp(-.25 * h), k * Math.exp(-.95 * h), k * Math.exp(-2.4 * h)];
  sun.color.setRGB(...sc); sun.intensity = 3.6 * lerp(.16, 1, dim) * (k > 0 ? 1 : 0); G.sunCol.value.setRGB(...sc); const d = Math.max(0, mu * .95 + .10); G.nite.value = 1 - sm(-.02, .10, geo.a); G.eCol.value.setRGB(.036 + .25 * d, .047 + .33 * d, .070 + .42 * d); G.eDir.value.copy(eCur); G.extDim.value = lerp(.42, 1, dim);
  const U = earth.U; U.eDir.value.copy(eCur); U.sun.value.copy(sunS); U.toE.value.copy(M3); U.gain.value = lerp(.20, 1, dim); earth.SU.toS.value.copy(M3).transpose(); earth.SU.vis.value = lerp(.10, .75, 1 - sm(.0, .25, geo.a)) * dim; earth.SU.dpr.value = dpr;
  if (lastSun.angleTo(sunS) > .0016) shadowDirty = true;
}
let shadowDirty = true, shadowKey = '';
function shadowRegion() {
  const inC = S.mode == 'in' && (S.room == 'fd' || S.room == 'md'), inL = S.mode == 'in' && (S.room == 'lab' || S.room == 'tn'), key = inC ? 'c' : inL ? 'l' : 'e';
  if (key != shadowKey) { shadowKey = key; shadowDirty = true; const c = sun.shadow.camera, r = inC ? 3.4 : inL ? 5.5 : 21.5; c.left = c.bottom = -r; c.right = c.top = r; c.near = 1; c.far = inC || inL ? 60 : 90; c.updateProjectionMatrix(); sun.shadow.normalBias = inC ? .006 : .05; sun.shadow.radius = inC ? 1.6 : 1.5; sun.target.position.set(...(inC ? I(508, 0, 440) : inL ? I(900, 0, 400) : [0, 0, 0])); }
  if (!shadowDirty) return; shadowDirty = false; lastSun.copy(sunS); sun.position.copy(sun.target.position).addScaledVector(sunS, key == 'e' ? 45 : 30); sun.updateMatrixWorld(); sun.target.updateMatrixWorld(); renderer.shadowMap.needsUpdate = true;
}

// ---------------------------------------------------------------- stato e camera
const S = { mode: 'ext', room: null, hover: null, busy: false, vi: 0, ui: true };
const orb = { t: new V3(0, .2, 0), az: 0, el: 0, r: 40, vaz: 0, vel: 0, zoom: 1, min: 9, max: 75 }, look = { yaw: 0, pitch: 0, vy: 0, vp: 0 }, vel = new V3(), pos = new V3(), quat = new THREE.Quaternion();
const lookQ = (p, t, out = new THREE.Quaternion()) => { const m = new THREE.Matrix4().lookAt(p, t, Math.abs(new V3().subVectors(t, p).normalize().y) > .985 ? new V3(1, 0, 0) : new V3(0, 1, 0)); return out.setFromRotationMatrix(m); };
const yp = q => { const e = new THREE.Euler().setFromQuaternion(q, 'YXZ'); return [e.y, e.x]; };
const HERO = { p: new V3(24.5, 12, -27), t: new V3(1.9, .2, -.4), f: 34 }, narrow = () => clamp(1.35 / (innerWidth / innerHeight), 1, 2.75);
const SEC = () => { const k = narrow(); return { p: new V3(4.4, 4.4 * k + .6, -15.2 * k), t: new V3(4.4, -.35 + (k - 1) * .2, 0), f: 40 }; };
function setOrb(p, t) { orb.t.copy(t); const d = new V3().subVectors(p, t); orb.r = d.length(); orb.az = Math.atan2(d.z, d.x); orb.el = Math.asin(d.y / orb.r); orb.vaz = orb.vel = 0; }
let fovT = 34, cutT = 14, tween = null; const anims = new Set();
function anim(ms, fn) { if (calm) ms = Math.min(ms, 300); return new Promise(res => { const a = { t: 0, ms, fn, res }; anims.add(a); }); }
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, easeS = t => t * t * (3 - 2 * t);
function fly(pts, q1, fov, { ms, along = false, aim = null } = {}) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => p.clone()), false, 'centripetal'); const L = c.getLength(); ms ??= clamp(900 + L * 560, 1300, 9000); const q0 = cam.quaternion.clone(), f0 = cam.fov, qa = new THREE.Quaternion(), n = pts.length;
  return anim(ms, k => { const u = n > 2 ? easeS(k) : ease(k); c.getPointAt(u, pos); if (along && n > 2) { const l = c.getPointAt(Math.min(1, u + Math.min(.12, .9 / L))); if (l.distanceTo(pos) > .02) { l.y = lerp(pos.y, l.y, .55); lookQ(pos, l, qa); } else qa.copy(q1); quat.copy(q0).slerp(qa, sm(0, .16, k)); quat.slerp(q1, sm(.72, 1, k)); } else if (aim) { lookQ(pos, aim, qa); quat.copy(q0).slerp(qa, sm(0, .22, k)); quat.slerp(q1, sm(.50, .97, k)); } else quat.copy(q0).slerp(q1, ease(k)); cam.fov = lerp(f0, fov, ease(k)); });
}
const setCut = (to, ms = 1500) => { const a = G.cut.value; return a == to ? Promise.resolve() : anim(ms, k => { G.cut.value = lerp(a, to, easeS(k)); shadowDirty = true; }); };
const setDim = (to, ms = 1100) => { const a = dim; return anim(ms, k => { dim = lerp(a, to, k); }); };
const showIn = on => { for (const k of ['md', 'tn', 'lab']) if (nodes[k]) nodes[k].visible = on; for (const f of floaters) f.visible = on || f.userData.r == 'fd'; };
const inFov = () => innerWidth / innerHeight < 1 ? 82 : 66;
async function goExt(i = 0) {
  if (S.busy) return; S.busy = true; closeCards(); const [, p, t, e] = EXT[i]; const from = S.mode; S.vi = i; S.goal = 'ext'; ui(); const P = p ? new V3(...p) : HERO.p.clone(), Tt = t ? new V3(...t) : HERO.t.clone(); if (i == 0 || i == 3 || i == 4) P.sub(Tt).multiplyScalar(narrow()).add(Tt);
  if (from == 'in') { await setCut(0, 900); await leave(); }
  eTgt.set(...e).normalize(); psiT = i == 3 ? .25 : Math.PI; S.mode = 'ext'; S.room = null; const mid = cam.position.clone().add(P).multiplyScalar(.5); const near = mid.length(); if (near < 17) mid.multiplyScalar(17 / Math.max(near, 1)); mid.y = Math.max(mid.y, 5) * (P.y < -2 && cam.position.y < 4 ? -1 : 1); setDim(1); setCut(14, 1700); cam.near = .3;
  await fly(cam.position.distanceTo(P) > 14 ? [cam.position, mid, P] : [cam.position, P], lookQ(P, Tt), i == 0 ? HERO.f : 38, { ms: 3400 }); showIn(false); setOrb(P, Tt); S.busy = false; ui();
}
async function leave() { const r = S.room, a = ROOMS[r], x = cam.position.x; S.mode = 'fly'; const q = new V3(x + .4, 2.2, -8.5); await fly([cam.position, q], lookQ(q, new V3(x, 0, 0)), 42, { ms: 2000 }); }
async function goSec() {
  if (S.busy) return; S.busy = true; closeCards(); S.goal = 'sec'; ui(); showIn(true); const s = SEC(); if (S.mode == 'in') { await setCut(0, 900); S.mode = 'fly'; }
  psiT = Math.PI; eTgt.set(.05, -.93, .36).normalize(); S.mode = 'sec'; S.room = null; setCut(0, 2100); setDim(0, 1800); for (const k in ROOM) tgR[k] = .85; await fly([cam.position, s.p], lookQ(s.p, s.t), s.f, { ms: 2600 }); setOrb(s.p, s.t); S.busy = false; ui();
}
const nearest = (p, r) => { let b = 0, d = 1e9; PATH.forEach(([k, q], i) => { const l = new V3(...q).distanceTo(p) + (r && k != r ? 50 : 0); if (l < d) { d = l; b = i; } }); return b; };
async function goRoom(r, vi = 0) {
  if (S.busy) return; S.busy = true; closeCards(); const R = ROOMS[r], [, p, t, e] = R.v[vi], P = new V3(...p), Tt = new V3(...t), q = lookQ(P, Tt); showIn(true); const same = S.room == r && S.mode == 'in'; S.vi = vi; S.goal = r; ui(); psiT = Math.PI; eTgt.set(...(e || R.att)).normalize(); for (const k in ROOM) tgR[k] = 1;
  if (S.mode == 'in') {
    let pts = [cam.position.clone()]; const a = nearest(cam.position, S.room), b = nearest(P, r); const direct = same && (r != 'fd' ? cam.position.distanceTo(P) < 6 : true);
    if (!direct) { const st = a <= b ? 1 : -1; for (let i = a; i != b + st; i += st) pts.push(new V3(...PATH[i][1])); } pts.push(P); pts = pts.filter((x, i) => !i || x.distanceTo(pts[i - 1]) > .12);
    S.mode = 'fly'; await fly(pts, q, inFov(), { along: !direct });
  } else {
    if (S.mode == 'ext') { setDim(.35, 900); setCut(0, 1500); const m = new V3(P.x + 1, 5.5, -15); await fly([cam.position, m], lookQ(m, new V3(P.x, 0, 0)), 42, { ms: 2300 }); }
    S.mode = 'fly'; const m = new V3(P.x + .1, P.y + .35, -3.8); setDim(1, 2400); await fly([cam.position, m, P], q, inFov(), { ms: 3600, aim: new V3(P.x, P.y - .1, 1.6) }); setCut(14, 1300);
  }
  S.mode = 'in'; S.room = r; [look.yaw, look.pitch] = yp(q); look.vy = look.vp = 0; vel.set(0, 0, 0); pos.copy(P); S.busy = false; ui();
}
// volo libero
const tubePts = [-.03, 0, .05, .1, .15, .2, .3, .4, .5, .6, .7, .8, .9, 1, 1.05].map(u => new V3(...tun(u)));
function where(p) { for (const v of VOL) if (p.x >= v.lo[0] && p.x <= v.hi[0] && p.y >= v.lo[1] && p.y <= v.hi[1] && p.z >= v.lo[2] && p.z <= v.hi[2]) return v.r; const l = new THREE.Line3(), c = new V3(); for (let i = 1; i < tubePts.length; i++) { l.set(tubePts[i - 1], tubePts[i]).closestPointToPoint(p, true, c); if (c.distanceTo(p) < TUBE_R) return 'tn'; } return null; }
function glide(p) { const l = new THREE.Line3(), c = new V3(), b = new V3(); let d = 9; for (let i = 1; i < tubePts.length; i++) { l.set(tubePts[i - 1], tubePts[i]).closestPointToPoint(p, true, c); const e = c.distanceTo(p); if (e < d) { d = e; b.copy(c); } } return d < .34 && p.x < 9.7 && p.x > 3.3 ? b.lerp(p, TUBE_R * .97 / d) : null; }   // nel tunnel si scivola lungo la parete
const keys = {}; const tgR = { fd: 1, md: 1, tn: 1, lab: 1 };
function walk(dt) {
  const f = (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0), s = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0), u = (keys.e || keys[' '] ? 1 : 0) - (keys.q || keys.c ? 1 : 0);
  look.yaw += look.vy * dt; look.pitch = clamp(look.pitch + look.vp * dt, -1.52, 1.52); const dk = Math.exp(-dt * 5.5); look.vy *= dk; look.vp *= dk; quat.setFromEuler(new THREE.Euler(look.pitch, look.yaw, 0, 'YXZ'));
  const a = new V3(s, u, -f); if (a.lengthSq()) { a.normalize().applyQuaternion(quat); vel.addScaledVector(a, dt * (keys.shift ? 5.2 : 2.6)); } vel.multiplyScalar(Math.exp(-dt * 1.7)); const step = vel.clone().multiplyScalar(dt);
  const ok = p => where(p); let p = pos.clone().add(step), r = ok(p), g = null; if (!r && (g = glide(p))) { pos.copy(g); vel.multiplyScalar(Math.exp(-dt * 1.2)); r = 'tn'; } else if (!r) { for (const ax of ['x', 'y', 'z']) { const q = pos.clone(); q[ax] += step[ax]; if (ok(q)) { pos[ax] = q[ax]; } else vel[ax] *= -.12; } r = ok(pos); } else pos.copy(p);
  if (!r) pos.lerp(new V3(...PATH[nearest(pos, S.room)][1]), 1 - Math.exp(-dt * 2));   // mai incastrati
  if (r && r != S.room) { S.room = r; S.goal = r; S.vi = -1; eTgt.set(...ROOMS[r].att).normalize(); ui(); }
}

// ---------------------------------------------------------------- interfaccia
const nav = $('#nav'), views = $('#views'), tags = $('#tags'), dots = $('#dots'), card = $('#card'), cue = $('#cue');
const NAV = [['ext', 'Esterno'], ['sec', 'Sezione'], ...Object.entries(ROOMS).map(([k, r]) => [k, r.s])];
nav.innerHTML = NAV.map(([k, t]) => `<button data-k="${k}">${t}</button>`).join('');
nav.onclick = e => { const k = e.target.dataset.k; if (!k) return; k == 'ext' ? goExt() : k == 'sec' ? goSec() : goRoom(k); };
tags.innerHTML = Object.entries(ROOMS).map(([k, r]) => `<button data-r="${k}"><i></i><span>${r.t}</span></button>`).join('');
const tagEl = Object.fromEntries([...tags.children].map(b => [b.dataset.r, b]));
for (const b of tags.children) { b.onpointerenter = () => { if (!coarse) openCard(b.dataset.r); }; b.onclick = () => openCard(b.dataset.r); b.onfocus = () => openCard(b.dataset.r); }
dots.innerHTML = INFO.map((d, i) => `<button data-i="${i}" aria-label="${d[2]}"><b></b><span>${d[2]}</span></button>`).join(''); const dotEl = [...dots.children];
dots.onclick = e => { const b = e.target.closest('button'); if (!b) return; const d = INFO[b.dataset.i]; $('#cue h2').textContent = d[2]; $('#cue p').textContent = d[3]; cue.hidden = false; }; $('#cuex').onclick = () => cue.hidden = true;
function openCard(r) { if (S.mode != 'sec' || S.busy) return; S.hover = r; const R = ROOMS[r]; $('#card img').src = R.img; $('#card img').alt = R.t; $('#card h2').textContent = R.t; $('#card p').textContent = R.d; card.hidden = false; for (const k in tgR) tgR[k] = k == r ? 1.35 : .5; for (const k in tagEl) tagEl[k].classList.toggle('on', k == r); }
function closeCards() { card.hidden = true; cue.hidden = true; S.hover = null; for (const k in tagEl) tagEl[k].classList.remove('on'); }
$('#enter').onclick = () => { const r = S.hover; if (r) goRoom(r); };
function ui() {
  const g = S.goal || 'ext'; for (const b of nav.children) b.setAttribute('aria-current', b.dataset.k == g); document.body.dataset.mode = S.busy ? 'fly' : S.mode; document.body.dataset.room = S.room || '';
  const T = $('#where'), D = $('#desc'); if (g == 'ext') { T.textContent = 'Discovery'; D.textContent = 'Navetta spaziale NASA in orbita bassa, stiva aperta.'; } else if (g == 'sec') { T.textContent = 'Scegli un modulo'; D.textContent = coarse ? 'Tocca un ambiente per vederlo, poi entra.' : 'Passa sopra un ambiente per vederlo, poi entra.'; } else { T.textContent = ROOMS[g].t; D.textContent = ROOMS[g].d; }
  const vs = g == 'ext' ? EXT.map(v => v[0]) : g == 'sec' ? [] : ROOMS[g].v.map(v => v[0]); views.innerHTML = vs.map((t, i) => `<button data-i="${i}" aria-current="${i == S.vi}">${t}</button>`).join('');
}
views.onclick = e => { const i = e.target.dataset.i; if (i == null) return; S.goal == 'ext' ? goExt(+i) : goRoom(S.goal, +i); };
$('#speed').onclick = e => { const v = [1, 6, 30, 0], i = (v.indexOf(O.rate) + 1) % 4; O.rate = v[i]; e.currentTarget.querySelector('b').textContent = O.rate ? O.rate + '\u00d7' : 'fermo'; };
const pr = $('#phase'); pr.oninput = () => { const f = pr.value / 1000, base = Math.floor(O.phi); O.phi = base + f; };
$('#hide').onclick = () => { S.ui = !S.ui; document.body.classList.toggle('clean', !S.ui); };
let ac; $('#snd').onclick = e => { const b = e.currentTarget; if (!ac) { ac = new AudioContext(); const n = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate), d = n.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = l * .985 + (Math.random() * 2 - 1) * .1; d[i] = l; } const s = ac.createBufferSource(); s.buffer = n; s.loop = true; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420; const g = ac.createGain(); g.gain.value = 0; const h = ac.createOscillator(); h.frequency.value = 118; const hg = ac.createGain(); hg.gain.value = .010; s.connect(lp).connect(g); h.connect(hg).connect(g); g.connect(ac.destination); s.start(); h.start(); ac.g = g; ac.lp = lp; } const on = b.getAttribute('aria-pressed') != 'true'; b.setAttribute('aria-pressed', on); ac.on = on; ac.resume(); };

// puntatore
const cv = $('#gl'); let drag = null, pinch = 0; const ptr = new Map(), ray = new THREE.Raycaster(), hit = Object.entries(ROOMS).map(([k, r]) => { const a = I(...r.box[0]), b = I(...r.box[1]); const m = new THREE.Box3(new V3(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.min(a[2], b[2])), new V3(Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.max(a[2], b[2]))); return [k, m]; });
const pick = e => { ray.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), cam); let b = null, d = 1e9; for (const [k, m] of hit) { const h = ray.ray.intersectBox(m, new V3()); if (h && h.distanceTo(cam.position) < d) { d = h.distanceTo(cam.position); b = k; } } return b; };
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); ptr.set(e.pointerId, e); drag = { x: e.clientX, y: e.clientY, m: 0 }; if (ptr.size == 2) { const [a, b] = [...ptr.values()]; pinch = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); } });
cv.addEventListener('pointermove', e => {
  if (!ptr.has(e.pointerId)) { if (S.mode == 'sec' && !S.busy && e.pointerType == 'mouse') { const r = pick(e); if (r && r != S.hover) openCard(r); cv.style.cursor = r ? 'pointer' : 'grab'; } return; } ptr.set(e.pointerId, e);
  if (ptr.size == 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (S.mode == 'in') { vel.add(new V3(0, 0, -(d - pinch) * .006).applyQuaternion(quat)); } else orb.r = clamp(orb.r * pinch / d, orb.min, orb.max); pinch = d; return; }
  if (!drag || S.busy) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.m += Math.abs(dx) + Math.abs(dy);
  if (S.mode == 'in') { const k = cam.fov * D2R / innerHeight * 1.15; look.yaw += dx * k; look.pitch = clamp(look.pitch + dy * k, -1.52, 1.52); look.vy = dx * k * 14; look.vp = dy * k * 14; } else { const k = S.mode == 'sec' ? .0022 : .0045; orb.vaz = dx * k * 9; orb.vel = dy * k * 9; orb.az += dx * k; orb.el += dy * k; }
});
const up = e => { ptr.delete(e.pointerId); if (drag && drag.m < 6 && S.mode == 'sec' && !S.busy) { const r = pick(e); if (r) { if (S.hover == r && e.pointerType == 'mouse') goRoom(r); else openCard(r); } } drag = null; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
cv.addEventListener('wheel', e => { e.preventDefault(); if (S.busy) return; if (S.mode == 'in') vel.add(new V3(0, 0, e.deltaY * .0028).clampLength(0, .6).applyQuaternion(quat)); else orb.r = clamp(orb.r * Math.exp(e.deltaY * .0009), orb.min, orb.max); }, { passive: false });
cv.addEventListener('dblclick', () => { if (S.mode == 'in' && !S.busy) vel.add(new V3(0, 0, -1.9).applyQuaternion(quat)); });
addEventListener('keydown', e => { if (e.target.matches('input')) return; const k = e.key.toLowerCase(); keys[k] = 1; if (k.startsWith('arrow') || k == ' ') e.preventDefault(); if (k == 'escape') { if (!cue.hidden || !card.hidden) closeCards(); else if (S.mode == 'in') goSec(); else goExt(); } if (k == 'h') $('#hide').click(); if (k >= '1' && k <= '7') { const n = NAV[k - 1]; n && nav.children[k - 1].click(); } }); addEventListener('keyup', e => { keys[e.key.toLowerCase()] = 0; }); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });
for (const b of document.querySelectorAll('#pad button')) { const k = b.dataset.k; b.onpointerdown = e => { keys[k] = 1; b.setPointerCapture(e.pointerId); }; b.onpointerup = b.onpointercancel = () => keys[k] = 0; }

// ---------------------------------------------------------------- ciclo
function resize() {
  const w = innerWidth, h = innerHeight; dpr = Math.min(devicePixelRatio || 1, maxDpr); renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
  if (!composer) { const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }); composer = new EffectComposer(renderer, rt); passBg = new RenderPass(earth.scene, cam); pass = new RenderPass(scene, cam); pass.clear = false; pass.clearDepth = true; bloom = new UnrealBloomPass(new THREE.Vector2(w, h), .22, .5, 1.0); composer.addPass(passBg); composer.addPass(pass); composer.addPass(bloom); composer.addPass(new OutputPass()); }
  composer.setPixelRatio(dpr); composer.setSize(w, h);
}
const p2 = n => String(n).padStart(2, '0'); let T = 0, last = 0, acc = 0, slow = 0, uiT = 0; const tv = new V3();
function screenPos(p) { tv.copy(p).project(cam); return tv.z < 1 && tv.z > -1 ? [(tv.x * .5 + .5) * innerWidth, (.5 - tv.y * .5) * innerHeight] : null; }
export function step(dt) {
  T += dt; G.time.value = T; for (const a of [...anims]) { a.t += dt * 1000; const k = clamp(a.t / a.ms, 0, 1); a.fn(k); if (k >= 1) { anims.delete(a); a.res(); } }
  orbitStep(dt);
  if (S.mode == 'in' && !S.busy) walk(dt); else if (!S.busy) { if (!calm && S.mode == 'ext' && !drag) orb.az += dt * .012; orb.az += orb.vaz * dt; orb.el += orb.vel * dt; const k = Math.exp(-dt * 4); orb.vaz *= k; orb.vel *= k; if (S.mode == 'sec') { orb.az = clamp(orb.az, -Math.PI / 2 - .5, -Math.PI / 2 + .5); orb.el = clamp(orb.el, -.05, .75); } else orb.el = clamp(orb.el, -1.45, 1.45); pos.set(Math.cos(orb.az) * Math.cos(orb.el), Math.sin(orb.el), Math.sin(orb.az) * Math.cos(orb.el)).multiplyScalar(orb.r).add(orb.t); lookQ(pos, orb.t, quat); }
  cam.position.copy(pos); cam.quaternion.copy(quat); if (S.mode == 'in' && !calm) { cam.position.y += Math.sin(T * .55) * .006; cam.position.x += Math.sin(T * .41) * .004; cam.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new V3(0, 0, 1), Math.sin(T * .33) * .006)); }
  const inn = S.mode == 'in' || (S.mode == 'fly' && cam.position.z > -2.7); cam.near = inn ? .03 : .3; cam.far = inn ? 120 : 400; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  if (glassMat) glassMat.opacity = lerp(glassMat.opacity, inn ? .045 : .55, 1 - Math.exp(-dt * 5));
  for (const k in ROOM) ROOM[k].value = lerp(ROOM[k].value, tgR[k], 1 - Math.exp(-dt * 6));
  const cutOn = G.cut.value < 5; if (arm) arm.base.visible = !cutOn; if (nodes.ku) nodes.ku.visible = true;
  for (const f of floaters) if (f.visible) { const u = f.userData, s = u.s; u.pv.position.set(u.c.x + Math.sin(T * .11 + s) * .05, u.c.y + Math.sin(T * .14 + s * 2) * .045, u.c.z + Math.cos(T * .09 + s) * .05); u.pv.rotation.set(T * .05 * Math.sin(s * 3), T * .07 * Math.cos(s), T * .04 * Math.sin(s * 5)); }
  if (arm && !calm) { arm.j1.rotation.z = -POSE.p1 * D2R + Math.sin(T * .13) * .006; arm.j3.rotation.z = -POSE.p3 * D2R + Math.sin(T * .17) * .02; }
  const U = earth.U; U.camR.value.setFromMatrix4(cam.matrixWorld); const th = Math.tan(cam.fov * D2R / 2); U.tanF.value.set(th * cam.aspect, th); U.px.value = 2 * th / (innerHeight * dpr);
  // esposizione: l'occhio si adatta fra cabina ed esterno
  const ex = S.mode == 'in' || S.busy && S.goal != 'ext' && S.goal != 'sec' ? 1 : .95 * (1 + 1.3 * G.nite.value * dim); renderer.toneMappingExposure = lerp(renderer.toneMappingExposure, ex, 1 - Math.exp(-dt * 2));
  shadowRegion();
  if ((acc += dt) > .12) { acc = 0; const met = metS(); if (S.mode != 'ext' || cam.position.x > 8) drawScreens({ ...geo, met, T, day: geo.a > 0, at: d => place(O.phi + d) }, land); }
  if ((uiT += dt) > .2) { uiT = 0; $('#lat').textContent = `${Math.abs(geo.lat).toFixed(1)}\u00b0 ${geo.lat >= 0 ? 'N' : 'S'}`; $('#lon').textContent = `${Math.abs(geo.lon).toFixed(1)}\u00b0 ${geo.lon >= 0 ? 'E' : 'O'}`; $('#dn').textContent = geo.a > .02 ? 'Giorno orbitale' : geo.a > 0 ? (O.dnUp ? 'Alba' : 'Tramonto') : 'Notte orbitale'; if (document.activeElement != pr || !pr.matches(':active')) pr.value = (O.phi % 1 + 1) % 1 * 1000; if (ac) { ac.g.gain.setTargetAtTime(ac.on && S.mode == 'in' ? .5 : 0, ac.currentTime, .5); } O.dnUp = geo.mu > O.pm; O.pm = geo.mu; }
  overlay();
}
const metS = () => { const s = Math.floor(3 * 86400 + 17 * 3600 + O.phi * PER), d = Math.floor(s / 86400); return `${String(d).padStart(3, '0')}/${p2(Math.floor(s % 86400 / 3600))}:${p2(Math.floor(s % 3600 / 60))}:${p2(s % 60)}`; };
function overlay() {
  const sec = S.mode == 'sec' && !S.busy; for (const k in tagEl) { const e = tagEl[k]; if (!sec) { e.style.visibility = 'hidden'; continue; } const q = screenPos(new V3(...ROOMS[k].a)); if (q) { e.style.visibility = 'visible'; e.style.transform = `translate(${q[0].toFixed(1)}px,${q[1].toFixed(1)}px)`; } }
  if (!card.hidden && sec && innerWidth > 720) { const q = screenPos(new V3(...ROOMS[S.hover].a)); if (q) { const w = card.offsetWidth; card.style.transform = `translate(${clamp(q[0] - w / 2, 16, innerWidth - w - 16).toFixed(0)}px,0)`; } } else if (!card.hidden) card.style.transform = '';
  const on = S.mode == 'in' && !S.busy; const f = new V3(0, 0, -1).applyQuaternion(cam.quaternion); INFO.forEach((d, i) => { const e = dotEl[i]; let v = false; if (on && d[0] == S.room) { const p = new V3(...d[1]), l = p.clone().sub(cam.position), r = l.length(); if (r < 4.6 && r > .35 && l.normalize().dot(f) > .3) { const q = screenPos(p); if (q && q[0] > 20 && q[0] < innerWidth - 20 && q[1] > 90 && q[1] < innerHeight - 110) { v = true; e.style.transform = `translate(${q[0].toFixed(1)}px,${q[1].toFixed(1)}px)`; } } } e.style.visibility = v ? 'visible' : 'hidden'; });
}
export function draw() { renderer.info.reset(); composer.render(); }
function loop(t) { requestAnimationFrame(loop); if (window.__hold || document.hidden) { last = t; return; } const dt = Math.min(.05, (t - last) / 1000 || .016); last = t; step(dt); draw();
  if (dt > .034 && T > 4) { if (++slow > 70 && maxDpr > .8) { maxDpr = Math.max(.8, Math.min(maxDpr, dpr) * .8); slow = 0; resize(); } } else slow = Math.max(0, slow - 1); }

// ---------------------------------------------------------------- avvio
(async () => {
  try { await load(); } catch (e) { console.error(e); $('#load').innerHTML = `<p>Non sono riuscito a caricare il modello (${String(e.message).replace(/[<&]/g, '')}). Ricarica la pagina.</p>`; return; }
  resize(); addEventListener('resize', resize); showIn(false); G.cut.value = 14; ui();
  const hs = await new Promise(r => { const h = window.claude?.hot; h?.ready ? h.ready(d => r(d || {})) : r(h?.data || {}); setTimeout(() => r({}), 400); }); if (hs.phi != null) O.phi = hs.phi; window.claude?.hot?.snapshot?.(() => ({ phi: O.phi, goal: S.goal, vi: S.vi }));
  const h = HERO.p.clone().sub(HERO.t).multiplyScalar(narrow()).add(HERO.t); const st = new V3(34, 3, -14); pos.copy(calm ? h : st.multiplyScalar(narrow())); lookQ(pos, HERO.t, quat); cam.fov = 38; doors.forEach(([p, s]) => p.rotation.x = 0);
  const door = k => { doors.forEach(([p, s]) => { p.rotation.x = -s * 175 * D2R * k; }); shadowDirty = true; }; door(1);
  cam.position.copy(pos); cam.quaternion.copy(quat); step(.016); renderer.compile(scene, cam); draw(); ready = true; window.__app = { S, O, G, cam, orb, look, pos, quat, step, draw, goExt, goSec, goRoom, eCur, eTgt, renderer, scene, nodes, geo: () => geo, setHold: v => window.__hold = v, resize, where, openCard, floaters, setOrb, door, ROOM, tgR, bloom };
  $('#load').classList.add('done'); setTimeout(() => $('#load').remove(), 900); last = performance.now(); requestAnimationFrame(loop);
  if (hs.goal && ROOMS[hs.goal]) goRoom(hs.goal, Math.max(0, hs.vi | 0)); else if (hs.goal == 'sec') goSec(); else { S.busy = true; S.goal = 'ext'; ui(); setOrb(h, HERO.t); await fly([pos.clone(), h], lookQ(h, HERO.t), HERO.f, { ms: 5200 }); S.busy = false; ui(); }
})();
