import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const $ = q => document.getElementById(q), V = (...a) => new THREE.Vector3(...a), phone = matchMedia('(max-width:760px)').matches || /Android|iPhone/.test(navigator.userAgent), small = phone;
const Q = new URLSearchParams(location.search), VER = document.querySelector('script[src*=app]').src.split('?')[1] || '', url = u => u + (VER ? '?' + VER : '');
const get = async (u, k = 'json') => { for (let i = 0; ; i++) try { const r = await fetch(url(u)); if (!r.ok) throw r.status; return await r[k](); } catch (e) { if (i > 2) throw e; await new Promise(q => setTimeout(q, 400 * (i + 1))); } };
const [MATS, TEXT] = await Promise.all([get('mats.json'), get('text.json')]);
// ---------- picture ----------
const canvas = $('c'), R = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: Q.has('shot') });
R.toneMapping = THREE.NeutralToneMapping; R.toneMappingExposure = 1.0; R.setPixelRatio(Math.min(devicePixelRatio, small ? 2 : 1.75));
const cam = new THREE.PerspectiveCamera(60, 1, .05, 40), scene = new THREE.Scene(); scene.background = new THREE.Color('#d9d3c9');
const U = { room0: { value: V() }, room1: { value: V() }, probe: { value: V() }, floorTex: { value: null }, floorMat: { value: new THREE.Matrix4() }, floorOn: { value: 0 }, lmGain: { value: 1 } };
const FLOOR = { closet: [0, 9.8], passage: [0, 6], child: [10.2, 5.4], guest: [0, 4.4], parents: [0, 0], office: [0, 10.6] };      // corner of the floor picture, house metres; the picture is 4.8 x 6.4 m
const LM = 6;                                                                  // brightest value the light pictures can hold
// Light: only the baked pictures light the matt side; the room itself, seen from its middle, gives the shine
const envPars = THREE.ShaderChunk.envmap_physical_pars_fragment.replaceAll('reflectVec = inverseTransformDirection( reflectVec, viewMatrix );', 'reflectVec = boxed(inverseTransformDirection( reflectVec, viewMatrix ));');
const boxed = `uniform vec3 room0, room1, probe; vec3 boxed(vec3 r){ vec3 p = cameraPosition + inverseTransformDirection(-vViewPosition, viewMatrix); if (any(lessThan(p, room0 - .8)) || any(greaterThan(p, room1 + .8))) return r; p = clamp(p, room0 + .01, room1 - .01); vec3 a = (room0 - p) / r, b = (room1 - p) / r, m = max(a, b); float t = min(min(m.x, m.y), m.z); return p + r * t - probe; }\n`;
function patch(m, o) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, { cA: { value: new THREE.Color(o.c[0]) }, cB: { value: new THREE.Color(o.c[1]) }, cC: { value: new THREE.Color(o.c[2]) } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float ao; varying float vAo; varying vec2 vU; varying vec4 vF; uniform mat4 floorMat;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAo = ao; vU = uv; vF = floorMat * modelMatrix * vec4(position, 1.);');
    let f = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vAo; varying vec2 vU; varying vec4 vF; uniform vec3 cA, cB, cC; uniform sampler2D floorTex; uniform float floorOn; float gLit = 1.;').replace('#include <envmap_physical_pars_fragment>', boxed + envPars);
    if (o.t && o.t !== 'floor') f = f.replace('#include <map_fragment>', `float g = texture2D(map, vMapUv).r; diffuseColor.rgb = g < .5 ? mix(cA, cB, g * 2.) : mix(cB, cC, g * 2. - 1.); ${o.cut ? 'if (g < .12) discard;' : ''}`);
    f = f.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= vAo;');
    if (o.reed) f = f.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\nfloat w = fract(vU.x / ${o.reed.toFixed(4)}) * 2. - 1.; vec3 tx = normalize(cross((viewMatrix * vec4(0., 1., 0., 0.)).xyz, normal)); normal = normalize(normal + tx * w * .6);`).replace('#include <emissivemap_fragment>', `float rs = abs(fract(vU.x / ${o.reed.toFixed(4)}) - .5) * 2., fw = clamp(fwidth(vU.x) / ${o.reed.toFixed(4)} * 1.6, 0., 1.); rs = mix(rs * rs, .33, fw); diffuseColor.a = mix(opacity * .72, min(.96, opacity * 1.75), rs); totalEmissiveRadiance += diffuseColor.rgb * mix(.20, .02, rs);`);
    const maps = THREE.ShaderChunk.lights_fragment_maps.replace('iblIrradiance += getIBLIrradiance( geometryNormal );', m.lightMap || o.bare ? '' : 'iblIrradiance += getIBLIrradiance( geometryNormal );').replace('irradiance += lightMapIrradiance;', 'irradiance += lightMapIrradiance; gLit = clamp(dot(lightMapIrradiance, vec3(.1)) + .06, 0., 1.);').replace('radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );', `vec3 rad = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );${o.t === 'floor' ? ' if (floorOn > .5) rad = textureLod(floorTex, vF.xy / vF.w + normal.xz * 0., 1.2).rgb;' : ''} radiance += rad * gLit * vAo;`);
    s.fragmentShader = f.replace('#include <lights_fragment_maps>', maps);
  };
  m.customProgramCacheKey = () => [o.t === 'floor', !!o.t, !!o.cut, o.reed, !!m.lightMap, !!o.bare].join(); return m;
}
const tl = new THREE.TextureLoader(), texs = {}, jobs = new Set();
const tex = (u, srgb) => texs[u] ??= (() => { const j = tl.loadAsync(url(u)).catch(() => tl.loadAsync(url(u))); jobs.add(j); j.finally(() => jobs.delete(j)); return j.then(t => { t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = small ? 4 : 8; return t; }); })();
const cache = new Map(), glow = c => new THREE.Color(c);
async function material(name, lm, area) {
  const key = name + '|' + (lm ? lm.uuid : '') + (name === 'floor' ? area : ''); if (cache.has(key)) return cache.get(key);
  const o = name.startsWith('cl:') ? { c: ['#' + name.slice(3)], r: .82 } : { ...MATS[name] }; o.c = [0, 1, 2].map(i => o.c[i] ?? o.c[0]); let m; o.bare = !lm;
  if (o.glow) m = new THREE.MeshBasicMaterial({ color: glow(o.c[1]).multiplyScalar(o.e), toneMapped: true });
  else if (o.lit) { const t = (await tex(`tex/${o.t}.webp`)).clone(); t.repeat.set(1 / o.s[0], 1 / o.s[1]); m = new THREE.MeshBasicMaterial({ map: t }); m.onBeforeCompile = s => { Object.assign(s.uniforms, { cA: { value: glow(o.c[0]) }, cB: { value: glow(o.c[1]) }, cC: { value: glow(o.c[2]) } }); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 cA, cB, cC;').replace('#include <map_fragment>', `float g = texture2D(map, vMapUv).r; diffuseColor.rgb = (g < .5 ? mix(cA, cB, g * 2.) : mix(cB, cC, g * 2. - 1.)) * ${o.lit.toFixed(2)};`); }; }
  else {
    const p = { color: o.t === 'floor' ? '#fff' : o.c[1], roughness: o.r ?? .6, metalness: o.me === 1 && !name.startsWith('mirror') ? .66 : o.me ?? 0, lightMap: lm || null, lightMapIntensity: LM * Math.PI, envMapIntensity: o.me > .5 && !name.startsWith('mirror') ? 2.7 : 1 };
    if (/^(brass|copper)/.test(name)) { p.emissive = name === 'copper' ? o.c[1] : '#d0a47a'; p.emissiveIntensity = name === 'brassd' ? .13 : name === 'copper' ? .10 : .22; }      // keeps polished brass bright where the room it mirrors is dark
    m = o.coat || o.glass ? new THREE.MeshPhysicalMaterial({ ...p, clearcoat: o.coat ? .8 : 0, clearcoatRoughness: .04, specularIntensity: 1 }) : new THREE.MeshStandardMaterial(p);
    if (o.t === 'floor') { const t = await tex(`tex/floor-${area}.webp`, true).catch(() => null); if (t) { t.repeat.set(1 / 4.8, 1 / 6.4); t.offset.set(-FLOOR[area][0] / 4.8, 1 + FLOOR[area][1] / 6.4 - 1); } m.map = t; }
    else if (o.t) { const t = (await tex(`tex/${o.t}.webp`)).clone(); t.repeat.set(1 / o.s[0], 1 / o.s[1]); if (o.swap) { t.rotation = Math.PI / 2; } m.map = t; if (o.b) { m.bumpMap = t; m.bumpScale = o.b * 1.1; } }
    if (o.glass) { m.transparent = true; m.opacity = o.op; m.side = THREE.DoubleSide; m.depthWrite = false; }
    if (o.cut) m.side = THREE.DoubleSide; patch(m, o);
  }
  m.name = name; cache.set(key, m); return m;
}
// ---------- mirrors and shiny floor ----------
const rt = (s, mip) => new THREE.WebGLRenderTarget(s, s, { type: THREE.HalfFloatType, samples: small ? 2 : 4, generateMipmaps: !!mip, minFilter: mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter });
const mcam = new THREE.PerspectiveCamera(), BIAS = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
function mirrored(n, p, target, out) {                                          // draws the room as seen in the flat mirror through p with normal n
  const d = cam.position.clone().sub(p).dot(n); if (d < .02) return false;
  mcam.position.copy(cam.position).addScaledVector(n, -2 * d); const look = V(0, 0, -1).applyQuaternion(cam.quaternion).reflect(n), up = V(0, 1, 0).applyQuaternion(cam.quaternion).reflect(n); mcam.up.copy(up); mcam.lookAt(mcam.position.clone().add(look)); mcam.updateMatrixWorld(); mcam.projectionMatrix.copy(cam.projectionMatrix);
  out.copy(BIAS).multiply(mcam.projectionMatrix).multiply(mcam.matrixWorldInverse);
  const pl = new THREE.Plane().setFromNormalAndCoplanarPoint(n, p).applyMatrix4(mcam.matrixWorldInverse), c = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), e = mcam.projectionMatrix.elements, q = new THREE.Vector4((Math.sign(c.x) + e[8]) / e[0], (Math.sign(c.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
  c.multiplyScalar(2 / c.dot(q)); e[2] = c.x; e[6] = c.y; e[10] = c.z + 1 - .002; e[14] = c.w; mcam.projectionMatrixInverse.copy(mcam.projectionMatrix).invert();
  R.setRenderTarget(target); R.clear(); R.render(scene, mcam); R.setRenderTarget(null); return true;
}
const mirrorMat = (t, mat, tint) => new THREE.ShaderMaterial({ uniforms: { t: { value: t.texture }, k: { value: mat }, c: { value: new THREE.Color(tint) } }, vertexShader: 'uniform mat4 k; varying vec4 v; void main(){ vec4 w = modelMatrix * vec4(position, 1.); v = k * w; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: 'uniform sampler2D t; uniform vec3 c; varying vec4 v; void main(){ gl_FragColor = vec4(texture2DProj(t, v).rgb * c + .004, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
// ---------- one design ----------
let now = null, token = 0, doors = {}, meshes = [], mirrors = [], floorRT = rt(small ? 384 : 768, true), dirty = 3;
async function shapes(id) {
  const raw = await get(`data/${id}.bin`, 'arrayBuffer'), b = new Uint8Array(raw)[0] === 0x1f ? await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : raw, n = new DataView(b).getUint32(0, true); return [JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), b, 4 + n];
}
async function lightmap(u) { const t = await tl.loadAsync(url(u)).catch(() => null); if (t) { t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.channel = 1; t.anisotropy = 2; t.minFilter = THREE.LinearMipmapLinearFilter; } return t; }
// a design of the villa page, with the pictures it has there (light and colours together, doors shut): `v` is its folder, seen from this page
async function villa(o) {
  const g = await new GLTFLoader().loadAsync(url(o.v + '/room.glb')), G = new THREE.Group(), list = [], T = {}; G.position.y = -o.up; G.add(g.scene);
  await Promise.all(g.scene.children.flatMap(p => { const all = []; p.traverse(m => m.isMesh && all.push(m)); return all.map(async m => {
    const n = p.name, b = n.replace(/\d+$/, ''); m.userData = { m: '', side: /^(floor|hall)$/.test(b) ? 'F' : b === 'ceiling' ? 'C' : '' }; if (b === 'closed') return; if (o.on && /^[a-z]+1[0-3]\d$/.test(n) && !o.on.includes(n.slice(-3))) { m.visible = false; return; } list.push(m); if (b === 'metal') return;
    if (b === 'glass') { m.material = new THREE.MeshStandardMaterial({ color: '#c3d6cf', transparent: true, opacity: .13, roughness: .05, depthWrite: false }); return; }
    if (b === 'led') { m.material = new THREE.MeshBasicMaterial({ color: '#ffe9d0', toneMapped: false }); return; }
    const map = await (T[n] ??= tl.loadAsync(url(`${o.v}/${small ? 'phone/' : ''}${n}.webp`)).then(t => { t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; return t; })); m.material = new THREE.MeshBasicMaterial({ map, toneMapped: false, side: /^(plant|thin|curtain|glow)/.test(b) ? 2 : 0 }); }); }));
  g.scene.children.filter(p => /^closed/.test(p.name)).forEach(p => p.visible = false);
  if (o.door) { const [x, z0, z1, h] = o.door, d = new THREE.Mesh(new THREE.PlaneGeometry(z1 - z0, h), await material('walnutdoor', null, 'office')); d.position.set(x, h / 2 + o.up, (z0 + z1) / 2); d.rotation.y = -Math.PI / 2; d.material = new THREE.MeshBasicMaterial({ map: d.material.map, color: '#9a6844', toneMapped: false }); d.userData = { m: '', side: '' }; G.add(d); list.push(d); }      // the door belongs to the next room there
  G.updateMatrixWorld(true);
  return { G, list, lm: await Promise.all(Object.values(T)), h: { area: 'office', room: o.room, views: o.views, hinge: {}, boxes: {}, m: [] } };
}
async function load(area, k, keep) {
  const my = ++token, id = `${area}-${k}`, bar = $('thin'), P = f => { bar.style.opacity = 1; bar.style.transform = `scaleX(${f})`; }; P(.12); ui(area, k); if (!now) $('first').style.backgroundImage = `url(${url(pic(area, k))})`; history.replaceState(null, '', '#' + id);
  const O = TEXT.areas[area].options[k - 1], file = O.file || id, W = O.v && await villa(O), [[h, b, o0], l0, l1] = W ? [[W.h], ...W.lm] : await Promise.all([shapes(file).then(r => (P(.5), r)), lightmap(`data/${file}-out.webp`), lightmap(`data/${file}-in.webp`)]); if (my !== token) { W?.lm.forEach(t => t.dispose()); return; } P(.75);
  const G = W ? W.G : new THREE.Group(), D = {}, list = W ? W.list : [], mir = [];
  for (const [n, q] of Object.entries(h.hinge)) { const g = new THREE.Group(); g.position.set(q.at[0], 0, q.at[1]); D[n] = { g, ...q, now: 0, want: 0 }; G.add(g); }
  for (const e of h.m) {
    const A = (T, i, c) => new T(b, o0 + e.at[i], c), g = new THREE.BufferGeometry(), pos = new Float32Array(e.v * 3), p = A(Uint16Array, 0, e.v * 3), off = e.part ? D[e.part].at : [0, 0], uv = new Float32Array(e.v * 2), u = A(Uint16Array, 2, e.v * 2);
    for (let i = 0; i < e.v; i++) { pos[3 * i] = p[3 * i] / 65535 * e.d + e.o[0] - off[0]; pos[3 * i + 1] = p[3 * i + 1] / 65535 * e.d + e.o[1]; pos[3 * i + 2] = p[3 * i + 2] / 65535 * e.d + e.o[2] - off[1]; uv[2 * i] = u[2 * i] / 65535 * e.ud + e.uo[0]; uv[2 * i + 1] = u[2 * i + 1] / 65535 * e.ud + e.uo[1]; }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(A(Int8Array, 1, e.v * 3), 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('uv1', new THREE.BufferAttribute(A(Uint16Array, 3, e.v * 2), 2, true)); g.setAttribute('ao', new THREE.BufferAttribute(A(Uint8Array, 4, e.v), 1, true)); g.setIndex(new THREE.BufferAttribute(A(e.v < 65536 ? Uint16Array : Uint32Array, 5, e.i), 1));
    const bare = !e.m.startsWith('cl:') && (MATS[e.m].glow || MATS[e.m].glass || MATS[e.m].me === 1 || MATS[e.m].lit || e.m === 'blackm'), m = new THREE.Mesh(g, await material(e.m, bare ? null : e.set === 'in' ? l1 : l0, area)); m.userData = e; m.matrixAutoUpdate = false; if (MATS[e.m]?.glass) m.renderOrder = 2;
    (e.part ? D[e.part].g : G).add(m); list.push(m); if (e.m.startsWith('mirror')) mir.push(m);
  }
  if (my !== token) return; P(.95);
  if (now) { scene.remove(now.G); meshes.forEach(m => m.geometry.dispose()); mirrors.forEach(q => q.t.dispose()); for (const [k, m] of cache) if (m.lightMap && m.lightMap !== l0 && m.lightMap !== l1) { m.dispose(); cache.delete(k); } now.lm.forEach(t => t?.dispose()); }
  scene.add(G); meshes = list; doors = D; const R0 = h.room; U.room0.value.set(...R0[0]); U.room1.value.set(...R0[1]); U.probe.value.set((R0[0][0] + R0[1][0]) / 2, 1.45, (R0[0][2] + R0[1][2]) / 2);
  mirrors = []; const flat = [];                                               // mirrors that lie in one plane share a picture
  for (const m of mir) { m.updateWorldMatrix(true, false); const g = m.geometry, n = V().fromBufferAttribute(g.attributes.normal, 0).normalize(), p = V().fromBufferAttribute(g.attributes.position, 0).applyMatrix4(m.matrixWorld); g.computeBoundingBox(); const s = g.boundingBox.getSize(V()), a = Math.max(s.x, s.z) * s.y; let f = flat.find(q => q.n.dot(n) > .999 && Math.abs(q.p.clone().sub(p).dot(n)) < .012); if (!f) flat.push(f = { n, p, a: 0, m: [] }); f.a += a; f.m.push(m); m.userData.plain = m.material; }
  flat.sort((a, c) => c.a - a).slice(0, small ? 1 : 2).forEach(f => { if (f.a < .35) return; const t = rt(small ? 768 : 1280), k = new THREE.Matrix4(); f.t = t; f.k = k; f.live = f.m.map(m => mirrorMat(t, k, MATS[m.userData.m].c[0])); mirrors.push(f); });
  const old = now; now = { G, h, area, k, id, lm: W ? W.lm : [l0, l1] }; if (!old || old.area !== area) view(first(h), true); else if (!keep) { const v = h.views.find(q => q.n === curView) || h.views[0]; view(v, true); }
  U.lmGain.value = l0 ? 1 : 0; if (!l0) { for (const m of meshes) if (m.material.isMeshStandardMaterial) m.material.envMapIntensity = 1; }
  probe(); views(); $('open').hidden = !Object.keys(D).length; scene.background.set(W ? '#e8f0f6' : '#d9d3c9'); $('hint').textContent = `Drag to look, arrows or tap the floor to walk.${W ? '' : ' Tap a door to open it.'}`; P(1); bar.style.opacity = 0; opened(); dirty = 3; window.READY = id; const f = $('first'); if (f) { f.style.opacity = 0; setTimeout(() => f.remove(), 500); }
}
const cubeRT = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), cube = new THREE.CubeCamera(.05, 30, cubeRT), pm = new THREE.PMREMGenerator(R); let envT = null;
function probe() {                                                              // the room seen from its middle becomes the reflection; twice, so brass shows brass
  if (!now.lm[0]) { scene.environment = new THREE.DataTexture(new Uint8Array(64 * 32 * 4).map((_, i) => [225, 220, 210, 255][i % 4]), 64, 32); scene.environment.mapping = THREE.EquirectangularReflectionMapping; scene.environment.needsUpdate = true; return; }
  cut(true); for (let i = 0; i < 2; i++) { cube.position.copy(U.probe.value); cube.update(R, scene); const t = pm.fromCubemap(cubeRT.texture); envT?.dispose(); envT = t; scene.environment = t.texture; }
}
// ---------- walking and looking ----------
let yaw = 0, pitch = 0, fov = 60, curView = '', fly = null; const pos = V(), fwd = () => V(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
const ang = (a, b) => { const d = V(b[0] - a[0], b[2] - a[2], b[1] - a[1]); return [Math.atan2(d.x, d.z), Math.asin(d.y / d.length())]; };
function vfov(f) { const a = cam.aspect, t = Math.tan(f * Math.PI / 360); return Math.min(78, Math.max(f / Math.max(a, 1) , 2 * Math.atan(t / Math.max(a, .1) * .82) * 180 / Math.PI)); }      // f: how wide the view should be
function view(v, snap) {
  curView = v.n; const tall = cam.aspect < .95, at = tall && v.pat || v.at, to = tall && v.pto || v.to, [y, p] = ang(at, to), q = V(at[0], at[2], at[1]); let dy = (y - yaw) % (2 * Math.PI); if (dy > Math.PI) dy -= 2 * Math.PI; if (dy < -Math.PI) dy += 2 * Math.PI;
  const g = { p: q, y: yaw + dy, t: p, f: tall && v.pf || v.f || 60 }; if (snap) { pos.copy(q); yaw = g.y; pitch = p; fov = g.f; fly = null; } else fly = { a: { p: pos.clone(), y: yaw, t: pitch, f: fov }, b: g, s: performance.now() };
  if (v.open) swing(v.open, true); [...$('views').children].forEach(b => b.setAttribute('aria-pressed', b.textContent === v.n)); dirty = 3;
}
const first = h => h.views[cam.aspect < .95 && ['passage', 'child', 'guest'].includes(h.area) ? 1 : 0];      // on a phone a wide wall looks better from inside the room
function cut(all) { const c = cam.position, C = now.h.cut || {}; for (const m of meshes) { const q = C[m.userData.side]; const w = m.userData.k; if (w && (w === 'ajar') !== (doors[m.userData.part].now > .01)) { m.visible = false; continue; } m.visible = all || !q || (q[2] > 0 ? [c.x, c.z][q[0]] < q[1] : [c.x, c.z][q[0]] > q[1]); } }
const clash = () => now.h.clash || [];
function swing(box, on) { for (const n in doors) if (doors[n].box === box) doors[n].want = on ? 1 : 0; if (on) for (const [a, b] of clash()) { if (a === box) swing(b, false); if (b === box) swing(a, false); } opened(); dirty = 3; }
const isOpen = box => Object.values(doors).some(d => d.box === box && d.want), opened = () => { const any = Object.values(doors).some(d => d.want); $('open').textContent = any ? 'Close the doors' : 'Open a wardrobe'; $('open').setAttribute('aria-pressed', any); };
$('open').onclick = () => { const o = Object.values(doors).filter(d => d.want); if (o.length) { new Set(o.map(d => d.box)).forEach(b => swing(b, false)); const v = now.h.views.find(q => q.n === curView); if (v?.open) view(first(now.h)); } else view(now.h.views.find(v => v.open)); };
const ray = new THREE.Raycaster(); function tap(x, y) { const r = canvas.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2), cam); const h = ray.intersectObjects(meshes.filter(m => m.visible), false).find(q => q.object.material.side !== THREE.BackSide); if (!h) return; const e = h.object.userData; if (e.side === 'F' && walkTo(h.point)) return; let box = e.part && doors[e.part].box; if (!box && e.set === 'in') { let best = 9; for (const [n, q] of Object.entries(now.h.boxes)) { const d = Math.hypot(h.point.x - q.c[0], h.point.z - q.c[1]); if (d < best && d < 1.1) { best = d; box = n; } } } if (box) swing(box, !isOpen(box)); }
const pts = new Map(); let moved = 0, pinch = 0;
canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); moved = pts.size > 1 ? 99 : 0; pinch = 0; document.body.classList.add('drag'); $('hint').style.opacity = 0; try { localStorage['w-hint'] = 1; } catch {} });
canvas.addEventListener('pointermove', e => { const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; fly = null; dirty = 2; if (pts.size === 1) { moved += Math.abs(dx) + Math.abs(dy); const k = cam.fov / canvas.clientHeight * Math.PI / 180 * 1.15; yaw += dx * k; pitch = Math.max(-1.35, Math.min(1.35, pitch + dy * k)); } else { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) go((d - pinch) * .010, -dx * .0025, 0); pinch = d; } });
const up = e => { if (pts.delete(e.pointerId) && e.type === 'pointerup' && moved < 7) tap(e.clientX, e.clientY); if (!pts.size) document.body.classList.remove('drag'); pinch = 0; }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
canvas.addEventListener('wheel', e => { e.preventDefault(); fly = null; go(-Math.max(-60, Math.min(60, e.deltaY)) * .004, Math.max(-60, Math.min(60, e.deltaX)) * .003, 0); }, { passive: false });
function go(f, s, u) { if (inRoom()) { path = null; return walk(Math.sin(yaw) * f - Math.cos(yaw) * s, Math.cos(yaw) * f + Math.sin(yaw) * s); } const d = fwd(); pos.x += d.x * f - Math.cos(yaw) * s; pos.z += d.z * f + Math.sin(yaw) * s; pos.y += d.y * f + u; const w = now?.h.walk || [[-9, .3, -9], [30, 2.6, 30]]; pos.clamp(V(...w[0]), V(...w[1])); dirty = 2; }
const keys = new Set(); addEventListener('keydown', e => { if (e.target.tagName !== 'BUTTON' || e.key.startsWith('Arrow')) if (/^(Arrow|[wasd]$)/.test(e.key)) { keys.add(e.key); e.preventDefault(); } }); addEventListener('keyup', e => keys.delete(e.key)); addEventListener('blur', () => keys.clear());
// ---------- walking inside the room: eyes at 1.6 m, never through a wall, a wardrobe, a seat or an open door ----------
// a plan of the room in 5 cm squares: 1 where something stands between the floor and head height. Rebuilt for every design, the doors again when one opens or shuts
const EYE = 1.6, CELL = .05, BODY = .22; let grid = null, path = null;
const inRoom = (p = pos) => { const r = now?.h.room; return !!r && p.x > r[0][0] && p.x < r[1][0] && p.z > r[0][2] && p.z < r[1][2]; };
function plan() {
  const r = now.h.room, x0 = r[0][0] - .1, z0 = r[0][2] - .1, nx = Math.ceil((r[1][0] - x0 + .1) / CELL), nz = Math.ceil((r[1][2] - z0 + .1) / CELL);
  grid = { id: now.id, x0, z0, nx, nz, fixed: new Uint8Array(nx * nz), free: new Uint8Array(nx * nz), key: '' };
  for (const m of meshes) if (!m.userData.part) mark(grid.fixed, m); doorPlan();
}
function doorPlan() {      // doors count where they will be, so nobody walks into a door that is opening
  const g = grid, a = g.fixed.slice(), was = [];
  for (const n in doors) { const d = doors[n]; was.push([d, d.g.rotation.y, d.g.position.clone()]); pose(d, ease(d.want)); d.g.updateMatrixWorld(true); }
  for (const m of meshes) if (m.userData.part) mark(a, m);
  for (const [d, y, p] of was) { d.g.rotation.y = y; d.g.position.copy(p); d.g.updateMatrixWorld(true); }
  const k = Math.ceil(BODY / CELL), ring = []; for (let i = -k; i <= k; i++) for (let j = -k; j <= k; j++) if (i * i + j * j <= k * k) ring.push([i, j]);
  g.free.fill(1); for (let j = 0; j < g.nz; j++) for (let i = 0; i < g.nx; i++) if (a[j * g.nx + i] || i === 0 || j === 0 || i === g.nx - 1 || j === g.nz - 1) for (const [p, q] of ring) { const x = i + p, z = j + q; if (x >= 0 && z >= 0 && x < g.nx && z < g.nz) g.free[z * g.nx + x] = 0; }
  g.key = Object.values(doors).map(d => d.want).join();
}
const tri = [V(), V(), V()], bb = new THREE.Box3();
function mark(a, m) {
  const e = m.userData; if (e.side === 'F' || e.side === 'C') return; m.updateWorldMatrix(true, false); const g = grid, geo = m.geometry, P = geo.attributes.position, I = geo.index.array, W = m.matrixWorld;
  const cell = (x, z) => { const i = Math.floor((x - g.x0) / CELL), j = Math.floor((z - g.z0) / CELL); if (i >= 0 && j >= 0 && i < g.nx && j < g.nz) a[j * g.nx + i] = 1; };
  if (!geo.boundingBox) geo.computeBoundingBox(); bb.copy(geo.boundingBox).applyMatrix4(W); if (bb.max.y < .06 || bb.min.y > 1.85) return;
  if (e.set === 'in' && !e.part) { for (let x = bb.min.x; x <= bb.max.x + CELL; x += CELL) for (let z = bb.min.z; z <= bb.max.z + CELL; z += CELL) cell(Math.min(x, bb.max.x), Math.min(z, bb.max.z)); return; }      // shelves and clothes stand inside their wardrobe: their outline is enough
  const line = (p, q) => { const n = Math.ceil(Math.hypot(q.x - p.x, q.z - p.z) / (CELL * .5)) + 1; for (let s = 0; s <= n; s++) cell(p.x + (q.x - p.x) * s / n, p.z + (q.z - p.z) * s / n); };
  for (let t = 0; t < I.length; t += 3) {
    for (let k = 0; k < 3; k++) tri[k].fromBufferAttribute(P, I[t + k]).applyMatrix4(W); const [A, B, C] = tri; if (Math.max(A.y, B.y, C.y) < .06 || Math.min(A.y, B.y, C.y) > 1.85) continue;
    line(A, B); line(B, C); line(C, A); const ar = (B.x - A.x) * (C.z - A.z) - (C.x - A.x) * (B.z - A.z); if (Math.abs(ar) < CELL * CELL * 2) continue;      // upright faces are only their line
    const i0 = Math.floor((Math.min(A.x, B.x, C.x) - g.x0) / CELL), i1 = Math.floor((Math.max(A.x, B.x, C.x) - g.x0) / CELL), j0 = Math.floor((Math.min(A.z, B.z, C.z) - g.z0) / CELL), j1 = Math.floor((Math.max(A.z, B.z, C.z) - g.z0) / CELL);
    for (let j = Math.max(0, j0); j <= Math.min(g.nz - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(g.nx - 1, i1); i++) { const x = g.x0 + (i + .5) * CELL, z = g.z0 + (j + .5) * CELL, u = ((B.x - x) * (C.z - z) - (C.x - x) * (B.z - z)) * ar, v = ((C.x - x) * (A.z - z) - (A.x - x) * (C.z - z)) * ar, w = ((A.x - x) * (B.z - z) - (B.x - x) * (A.z - z)) * ar; if (u >= 0 && v >= 0 && w >= 0) a[j * g.nx + i] = 1; }
  }
}
const at = (x, z) => { const g = grid, i = Math.floor((x - g.x0) / CELL), j = Math.floor((z - g.z0) / CELL); return i >= 0 && j >= 0 && i < g.nx && j < g.nz ? j * g.nx + i : -1; }, ok = (x, z) => { const c = grid ? at(x, z) : -1; return c >= 0 && grid.free[c] === 1; };
function walk(dx, dz) {      // slides along a wall instead of stopping; someone standing in a blocked place may always step out
  if (!grid) return; const was = ok(pos.x, pos.z), go_ = (x, z) => (ok(x, z) || !was) && (pos.x = x, pos.z = z, true);
  go_(pos.x + dx, pos.z + dz) || go_(pos.x + dx, pos.z) || go_(pos.x, pos.z + dz); pos.y += (EYE - pos.y) * Math.min(1, Math.hypot(dx, dz) * 4); dirty = 2;
}
function clear(a, b) { const n = Math.ceil(a.distanceTo(b) / (CELL * .5)) + 1; for (let s = 0; s <= n; s++) if (!ok(a.x + (b.x - a.x) * s / n, a.z + (b.z - a.z) * s / n)) return false; return true; }
function walkTo(p) {      // a tap on the floor: the nearest free spot there, and a way round whatever is in between
  if (!grid || !inRoom(p)) return false; const g = grid; let goal = -1, best = .7;
  for (let j = 0; j < g.nz; j++) for (let i = 0; i < g.nx; i++) if (g.free[j * g.nx + i]) { const d = Math.hypot(g.x0 + (i + .5) * CELL - p.x, g.z0 + (j + .5) * CELL - p.z); if (d < best) { best = d; goal = j * g.nx + i; } }
  if (goal < 0) return false; const end = V(g.x0 + (goal % g.nx + .5) * CELL, EYE, g.z0 + (Math.floor(goal / g.nx) + .5) * CELL);
  fly = null; dirty = 2;
  if (!inRoom() || !ok(pos.x, pos.z)) { path = [end]; return true; }      // from a view outside the room, or from a tight spot: straight there
  const from = at(pos.x, pos.z), prev = new Int32Array(g.nx * g.nz).fill(-1), q = [from]; prev[from] = from;
  for (let h = 0; h < q.length && prev[goal] < 0; h++) { const c = q[h], i = c % g.nx, j = (c - i) / g.nx; for (const [p_, q_] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const x = i + p_, z = j + q_; if (x < 0 || z < 0 || x >= g.nx || z >= g.nz) continue; const n = z * g.nx + x; if (prev[n] < 0 && g.free[n] && (!p_ || !q_ || g.free[j * g.nx + x] && g.free[z * g.nx + i])) { prev[n] = c; q.push(n); } } }
  if (prev[goal] < 0) return false; const way = []; for (let c = goal; c !== from; c = prev[c]) way.push(V(g.x0 + (c % g.nx + .5) * CELL, EYE, g.z0 + (Math.floor(c / g.nx) + .5) * CELL)); way.reverse(); way[way.length - 1] = end;
  path = []; let a = pos.clone(); for (let k = 0; k < way.length;) { let f = k; while (f + 1 < way.length && clear(a, way[f + 1])) f++; path.push(way[f]); a = way[f]; k = f + 1; }      // straight lines where nothing is in the way
  return true;
}
function follow(dt) {
  if (!path?.length) return; const t = path[0], d = Math.hypot(t.x - pos.x, t.z - pos.z), s = quiet ? 99 : 1.5 * dt;
  if (d <= s) { pos.x = t.x; pos.z = t.z; path.shift(); } else { pos.x += (t.x - pos.x) / d * s; pos.z += (t.z - pos.z) / d * s; }
  pos.y += (EYE - pos.y) * Math.min(1, dt * 3); if (!path.length) path = null; dirty = 2;
}
function size() { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; R.setSize(w, h, false); cam.aspect = w / h; dirty = 2; } new ResizeObserver(size).observe($('stage')); size(); window.size = size;
const ease = t => t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2, quiet = matchMedia('(prefers-reduced-motion:reduce)').matches; let last = 0; const inv = new THREE.Matrix4(), UP = V(0, 1, 0), ZERO = V();
function frame(t) {
  requestAnimationFrame(frame); draw(t);
}
function draw(t) {
  const dt = Math.max(.001, Math.min(.05, (t - last) / 1000 || .016)); last = t; if (!now) return;
  if (!grid || grid.id !== now.id) plan(); else if (grid.key !== Object.values(doors).map(d => d.want).join()) doorPlan();
  if (fly) path = null; else follow(dt);
  if (keys.size) { const f = (keys.has('ArrowUp') || keys.has('w')) - (keys.has('ArrowDown') || keys.has('s')), s = (keys.has('d')) - (keys.has('a')), r = keys.has('ArrowRight') - keys.has('ArrowLeft'); fly = null; yaw -= r * dt * 1.3; go(f * dt * 1.5, s * dt * 1.3, 0); }
  if (fly) { const k = quiet ? 1 : Math.min(1, (performance.now() - fly.s) / 1100), e = ease(k), { a, b } = fly; pos.lerpVectors(a.p, b.p, e); yaw = a.y + (b.y - a.y) * e; pitch = a.t + (b.t - a.t) * e; fov = a.f + (b.f - a.f) * e; if (k === 1) fly = null; dirty = 2; }
  for (const n in doors) { const d = doors[n]; if (d.now !== d.want) { const s = dt / .8; d.now = quiet ? d.want : d.now < d.want ? Math.min(d.want, d.now + s) : Math.max(d.want, d.now - s); pose(d, ease(d.now)); dirty = 2; } }
  if (!dirty) return; dirty--;
  cam.position.copy(pos); cam.fov = vfov(fov); cam.updateProjectionMatrix(); cam.lookAt(pos.clone().add(fwd())); cam.updateMatrixWorld(); cut(false);
  U.floorOn.value = 0; for (const f of mirrors) f.m.forEach(m => { m.material = m.userData.plain; });
  const fl = mirrored(UP, ZERO, floorRT, U.floorMat.value);
  for (const f of mirrors) f.on = f.m.every(m => !m.userData.part || !doors[m.userData.part].now) && f.m.some(m => m.visible);
  cut(true); for (const f of mirrors) f.on = f.on && mirrored(f.n, f.p, f.t, f.k); cut(false);      // a mirror always sees the whole room, also walls taken away for the visitor
  U.floorTex.value = floorRT.texture; U.floorOn.value = fl ? 1 : 0; for (const f of mirrors) if (f.on) f.m.forEach((m, i) => { m.material = f.live[i]; });
  R.render(scene, cam);
}
const pose = (d, k) => { if (d.sl) d.g.position.set(d.at[0] + d.sl[0] * k, 0, d.at[1] + d.sl[1] * k); else d.g.rotation.y = turn(d) * k; };      // sliding doors move along the wall, the others turn on their hinge
const turn = d => { const a = Math.atan2(d.a[1] * d.s, d.a[0] * d.s), b = Math.atan2(d.d[1], d.d[0]); let q = b - a; if (q > Math.PI) q -= 2 * Math.PI; if (q < -Math.PI) q += 2 * Math.PI; return -q * .977; };
// ---------- words and buttons ----------
const el = (t, p = {}, ...c) => { const e = Object.assign(document.createElement(t), p); e.append(...c); return e; };
function views() { $('views').replaceChildren(...now.h.views.map(v => { const b = el('button', { type: 'button', textContent: v.n, onclick: () => view(v) }); b.setAttribute('aria-pressed', v.n === curView); return b; })); }
const pic = (area, k) => `data/${TEXT.areas[area].options[k - 1].pic || area + '-' + k}.webp`;
let shown = ''; function ui(area, k) {
  const A = TEXT.areas[area], O = A.options[k - 1]; $('name').textContent = `${O.tag || k}. ${O.name}`; $('where').textContent = A.name;
  if (!$('areas').children.length) $('areas').append(...Object.entries(TEXT.areas).map(([id, a]) => { const b = el('button', { type: 'button', onclick: () => load(id, a.order.includes(+localStorage['w-' + id]) ? +localStorage['w-' + id] : a.first || a.order[0]) }, el('span', { textContent: a.name }), el('small', { textContent: a.floor })); b.dataset.id = id; return b; }));
  for (const b of $('areas').children) { b.setAttribute('aria-pressed', b.dataset.id === area); if (b.dataset.id === area && shown !== area && small) b.scrollIntoView({ inline: 'center', block: 'nearest' }); }
  if (shown !== area) { $('opts').replaceChildren(...A.order.map(k => { const o = A.options[k - 1], i = k - 1, p = el('i'); p.style.backgroundImage = `url(${url(pic(area, k))})`; return el('button', { type: 'button', onclick: () => now?.id !== `${area}-${i + 1}` && load(area, i + 1) }, p, el('b', { textContent: `Option ${o.tag || i + 1}` }), el('br'), o.name, ...(o.theme ? [el('em', { textContent: 'Matches the house' })] : [])); })); $('opts').scrollLeft = 0; } shown = area; try { localStorage['w-' + area] = k; } catch {}
  [...$('opts').children].forEach((b, i) => { const on = A.order[i] === k; b.setAttribute('aria-pressed', on); if (on && small) $('opts').scrollTo({ left: b.offsetLeft - 60, behavior: 'smooth' }); });
  const d = el('dl'); for (const [t, w, m, link] of O.rows) { const sw = m && MATS[m] ? swatch(m) : el('i'); if (sw.tagName === 'I') sw.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3v18M9 7h3v10H9"/></svg>'; const dd = el('dd'); link ? dd.append(el('a', { href: link, target: '_blank', rel: 'noopener', textContent: w })) : dd.textContent = w; d.append(el('div', {}, sw, el('div', {}, el('dt', { textContent: t }), dd))); }
  $('text').replaceChildren(el('h2', { textContent: `Option ${O.tag || k}: ${O.name}` }), el('p', { textContent: O.idea }), d, el('div', { className: 'foot' }, ...[...(O.notes || []), ...(A.notes || []), ...TEXT.notes].map(n => el('p', { textContent: n }))));
}
function swatch(n) { const o = MATS[n], c = el('canvas', { width: 88, height: 88 }), x = c.getContext('2d'); x.fillStyle = o.c[1] || o.c[0]; x.fillRect(0, 0, 88, 88); if (o.t && o.t !== 'floor') tex(`tex/${o.t}.webp`).then(t => { const i = t.image, w = Math.min(i.width, i.width * .30 / o.s[0]); x.drawImage(i, 0, 0, w, w, 0, 0, 88, 88); const d = x.getImageData(0, 0, 88, 88), C = o.c.map(q => new THREE.Color(q)).map(q => { const e = q.clone().convertLinearToSRGB(); return [e.r * 255, e.g * 255, e.b * 255]; }); for (let j = 0; j < d.data.length; j += 4) { const g = d.data[j] / 255, a = g < .5 ? 0 : 1, f = g * 2 - a; for (let q = 0; q < 3; q++) d.data[j + q] = C[a][q] + (C[a + 1][q] - C[a][q]) * f; } x.putImageData(d, 0, 0); }); return c; }
$('more').onclick = () => { const o = document.body.classList.toggle('up'); $('more').setAttribute('aria-expanded', o); $('more').textContent = o ? 'Back to the picture' : 'Laminates, handles and inside'; $('side').scrollTop = 0; };
Object.assign(window, { load, view, swing, draw, THREE, scene, cam, R, U, G: () => ({ now, doors, meshes, mirrors, pos, grid, path, yaw, ok, inRoom }), walkTo, walk, shot: (p, y, t, f) => { pos.set(...p); yaw = y; pitch = t; fov = f; fly = null; dirty = 3; } });
const start = () => { const [a, k] = location.hash.slice(1).split('-'); return TEXT.areas[a] ? [a, TEXT.areas[a].order.includes(+k) ? +k : TEXT.areas[a].first || TEXT.areas[a].order[0]] : [Object.keys(TEXT.areas)[0], Object.values(TEXT.areas)[0].order[0]]; };
addEventListener('hashchange', () => { const [a, k] = start(); if (now?.id !== `${a}-${k}`) load(a, k); });
await load(...start()); requestAnimationFrame(frame); try { if (localStorage['w-hint']) $('hint').hidden = true; } catch {} setTimeout(() => $('hint').style.opacity = 0, 9000);
