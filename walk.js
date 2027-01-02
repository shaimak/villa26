import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { partitions, DESIGN_LIST, LOOK_LIST, LOOK_FIRST } from './partitions.js?s=97b9d9cb';
import * as L from './light.js?s=466f4512';
const LATE = [];      // what may wait until the house stands
const $ = id => document.getElementById(id), touch = matchMedia('(pointer: coarse)').matches, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, HINT = touch ? 'Drag to look. Tap the floor to walk.' : 'Drag to look. Click the floor to walk, or use the arrow keys.';
const note = t => { $('load').firstChild.textContent = t; $('msg').textContent = t; }, lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = k => k * k * (3 - 2 * k);
let gl; try { gl = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); } catch (e) { note('This browser cannot show 3D. Try Chrome or Safari on a newer device.'); throw e; }
const phone = false, pocket = Math.min(window.screen.width, window.screen.height) < 600;
gl.setPixelRatio(Math.min(devicePixelRatio, phone ? 1.5 : 2)); gl.toneMapping = THREE.NoToneMapping; document.body.prepend(gl.domElement); gl.domElement.className = 'view'; gl.domElement.setAttribute('aria-label', '3D view of Villa 26');
const V = '?v=' + Date.parse(document.lastModified);                       // new version, new addresses: a browser never mixes old pictures with a new model
const again = (f, n = 5) => f().catch(e => { if (n < 2) throw e; return new Promise(r => setTimeout(r, 400 * (6 - n) + Math.random() * 400)).then(() => again(f, n - 1)); });      // web servers drop a file now and then when many load at once
const get = u => again(() => L.get(u).then(r => { if (!r.ok) throw Error(u); return r.json(); })), fail = e => { console.error(e); note('Something did not load. Trying again.'); };
const [ZONES, VIEWS, DESIGNS, SPOTLIST] = await Promise.all([get('zones.json'), get('views.json'), L.get('options.json').then(r => r.ok ? r.json() : {}).catch(() => ({})), L.get('spots.json').then(r => r.ok ? r.json() : []).catch(() => [])]).catch(e => { fail(e); throw e; });
const icon = p => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg>`, SUN = { day: icon('M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.5 1.5M17.2 17.2l1.5 1.5M5.3 18.7l1.5-1.5M17.2 6.8l1.5-1.5'), evening: icon('M3 18h18M7 18a5 5 0 0 1 10 0M12 6v3M4.6 10.4l2 2M19.4 10.4l-2 2M8 21.5h8'), night: icon('M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z') };
const clock = () => { $('now').innerHTML = SUN[time] + `<span>${TIMES[time].label}</span>` + icon('M6 9.5l6 6 6-6'); $('now').setAttribute('aria-label', 'Time of day: ' + TIMES[time].label); };
const TIMES = {      // steps: how high in the sky (sine of the angle), colour. pane: window glass seen from outside, a mirror by day and clear when the lamps are on
  day: { label: 'Day', sky: [[0, '#dfe7ee'], [.19, '#bfd2e6'], [.59, '#86a9d3'], [1, '#5f88bf']], haze: '#c9dae9', pane: ['#5d6870', .9], room: '#6d655b' },
  evening: { label: 'Evening', sky: [[0, '#b18d7d'], [.10, '#7e7f97'], [.35, '#405884'], [.8, '#213761']], glow: '#e39a5e', haze: '#7e7f97', pane: ['#56647c', .3], room: '#9a7448', out: 1.8 },
  night: { label: 'Night', sky: [[0, '#2c282c'], [.10, '#181c25'], [.35, '#0d131f'], [.8, '#080c16']], haze: '#181c25', pane: ['#3a4250', .22], room: '#7d5c37', out: 1.8 } };
const VEHICLES = true;      // the Thar Roxx is in (owner, 26 Dec 2026); the bikes join vehicles.json when the owner likes them
const more = Object.fromEntries(['times', 'lift/lift', ...VEHICLES ? ['vehicles/vehicles'] : []].map(k => [k, L.get(k + '.json').then(r => r.ok ? r.json() : null).catch(() => null)])), have = await more.times || ['day']; let time = 'day';      // which times are finished
const CAB = await more['lift/lift'];      // the lift; without its files the page works as before, with its doors shut
const scene = new THREE.Scene(), root = new THREE.Group(); scene.add(root);
const skies = {}, sky = t => skies[t] ||= (() => {              // the same above and below the horizon, so the polished floor reflects it too; in the evening a glow where the sun went down
  const { sky: s, glow } = TIMES[t], w = glow ? 256 : 4, c = document.createElement('canvas'); c.width = w; c.height = 512; const g = c.getContext('2d'), d = g.createImageData(w, 512), col = s.map(k => new THREE.Color(k[1])), G = glow && new THREE.Color(glow), q = new THREE.Color();
  for (let y = 0; y < 512; y++) { const e = Math.abs(Math.cos((y + .5) / 512 * Math.PI)); let k = s.findIndex(v => v[0] > e); if (k < 0) k = s.length; for (let x = 0; x < w; x++) { q.copy(col[k - 1]); if (k < s.length) q.lerp(col[k], (e - s[k - 1][0]) / (s[k][0] - s[k - 1][0])); if (G) q.lerp(G, clamp((Math.cos(((x + .5) / w - .125) * 2 * Math.PI) - .1) / .9, 0, 1) * .9 * clamp(1 - e / .3, 0, 1)); const o = (y * w + x) * 4, v = q.getHex(); d.data.set([v >> 16, v >> 8 & 255, v & 255, 255], o); } }
  g.putImageData(d, 0, 0); const m = new THREE.CanvasTexture(c); m.mapping = THREE.EquirectangularReflectionMapping; m.colorSpace = THREE.SRGBColorSpace; m.wrapS = THREE.RepeatWrapping; return m; })();
scene.background = sky('day');
let SKY = scene.background; const PAPER = new THREE.Color('#f3f4f3');
const cam = new THREE.PerspectiveCamera(60, 1, .05, 90), maxAn = gl.capabilities.getMaxAnisotropy();

// ---------- reflections: the villa is drawn once more upside down below the floor you stand on, and polished floors show that picture, more of it the flatter you look
const mir = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, samples: pocket ? 0 : 2 }), U = { tR: { value: mir.texture }, res: { value: new THREE.Vector2() } };
const floorMat = (map, wood, h) => new THREE.ShaderMaterial({ uniforms: { map: { value: map }, ...U, on: { value: 0 }, wood: { value: wood ? 1 : 0 } }, userData: { h },
  clipping: true, vertexShader: `varying vec2 u; varying vec3 w;
#include <clipping_planes_pars_vertex>
  void main() { u = uv; vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; vec4 mvPosition = viewMatrix * p; gl_Position = projectionMatrix * mvPosition;
#include <clipping_planes_vertex>
  }`,
  fragmentShader: `uniform sampler2D map, tR; uniform vec2 res; uniform float on, wood; varying vec2 u; varying vec3 w;
#include <clipping_planes_pars_fragment>
  void main() {
#include <clipping_planes_fragment>
    vec3 c = texture2D(map, u).rgb; float g = 1. - clamp(normalize(cameraPosition - w).y, 0., 1.), f = on * mix(min(.75, .05 + .95 * pow(g, 5.)), min(.4, .03 + .6 * pow(g, 5.)), wood);
    if (f > .002) c = mix(c, texture2D(tR, gl_FragCoord.xy / res, wood * 3.5).rgb, f); gl_FragColor = vec4(c, 1.);
#include <colorspace_fragment>
  }` });
const cut = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
function reflect(h) {
  const hid = []; let any = false; root.traverseVisible(o => { if (o.material?.userData?.h !== undefined) { const m = Math.abs(o.material.userData.h - h) < .05; o.material.uniforms.on.value = m ? 1 : 0; if (m) { any = true; hid.push(o); } } else if (/^rug/.test(o.name)) hid.push(o); });
  if (!any) return; hid.forEach(o => o.visible = false); root.scale.y = -1; root.position.y = 2 * h; root.updateMatrixWorld(true); cut.constant = h; gl.clippingPlanes = [cut];
  gl.setRenderTarget(mir); gl.render(scene, cam); gl.setRenderTarget(null); gl.clippingPlanes = []; root.scale.y = 1; root.position.y = 0; root.updateMatrixWorld(true); hid.forEach(o => o.visible = true);
}

// ---------- a room that is not loaded shows as a dim room behind its windows, never as open sky
const dim = new THREE.Group(); for (const k in ZONES) for (const b of ZONES[k].boxes) { const m = new THREE.Mesh(new THREE.BoxGeometry(b[3] - b[0], b[5] - b[2], b[4] - b[1]), new THREE.MeshBasicMaterial({ color: '#6d655b', side: THREE.BackSide })); m.position.set((b[0] + b[3]) / 2, (b[2] + b[5]) / 2, (b[1] + b[4]) / 2); m.userData.k = k; dim.add(m); }
scene.add(dim); const dims = () => { dim.visible = !H.k; const store = me.x > 7550 && me.x < 9450 && me.y < 2300 && me.z > 2000 && me.z < 3000; for (const m of dim.children) m.material.color.set(time === 'day' && here === 'outside' ? '#46576b' : TIMES[time].room), m.visible =      /* from outside a room on its way looks like its finished window */ !Z[m.userData.k]?.root?.parent && !(store && m.userData.k === 'lounge'); };      // the lounge's stand-in reaches into the store
// ---------- glass: clear from inside; by day a window seen from outside is dark and mirrors the sky and trees, as on site. Railing and shower glass gets visible edges
const PANE = new THREE.MeshStandardMaterial({ color: '#5d6870', metalness: 1, roughness: .04, transparent: true, opacity: .9 }), RIM = new THREE.MeshBasicMaterial({ color: '#7c998f', transparent: true, opacity: .7 }), TINT = new THREE.MeshStandardMaterial({ color: '#b4d2c7', roughness: .04, metalness: .35, transparent: true, opacity: .2, side: 2, depthWrite: false }), STICK = new THREE.BoxGeometry(1, 1, 1);
const indoors = p => HOUSE.rooms.some(r => { const [x, z, y] = [p.x * 1000, p.y * 1000, p.z * 1000]; return !/Balcony|Terrace|Front door/.test(r.name) && x > r.r[0] - 60 && x < r.r[2] + 60 && y > r.r[1] - 60 && y < r.r[3] + 60 && z > LEVEL[r.f] - 100 && z < (r.name === 'Living' ? 7500 : LEVEL[r.f] + 3800); }) || p.x > 4.8 && p.x < 7.45 && p.z > 0 && p.z < 5.8;      // the last one is the stairwell
// the edge fades when the visitor stands right beside the glass, or it reads as a bright bar
function edge() { const m = RIM.clone(); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\n  gl_FragColor.a *= smoothstep(.5, 2., 1. / gl_FragCoord.w);'); }; return m; }
// what a pane mirrors depends on where it is: photographed once from the terrace, the balcony, the front, the lane and the back, and from the side garden for the rest
const SPOTS = { terrace: [13.2, 9, 9.3], balcony: [8.4, 12.9, 5.7], front: [13.5, 18, 3.2], lane: [-1.4, 8, 4.2], back: [7, -1.6, 4.5] }, spotAt = (p, n) => n.z > .5 ? p.z > 11.3 && p.z < 11.7 ? 'balcony' : 'front' : n.z < -.5 ? 'back' : n.x < -.5 ? 'lane' : p.x < 10.6 && p.y > 7.4 ? 'terrace' : '';
function glassy(o, z) {
  const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, P = g.attributes.position, a = new THREE.Vector3(), b = a.clone(), c = a.clone(), m = a.clone(), n = a.clone(), far = {}, rail = [], v = o.matrixWorld;
  for (let i = 0; i < P.count; i += 3) {
    [a, b, c].forEach((q, k) => q.fromBufferAttribute(P, i + k).applyMatrix4(v)); m.copy(a).add(b).add(c).divideScalar(3); n.copy(b).sub(a).cross(c.sub(a)).normalize(); c.fromBufferAttribute(P, i + 2);
    const front = indoors(m.clone().addScaledVector(n, .35)), back = indoors(m.clone().addScaledVector(n, -.35)); if (!front && back && Math.abs(n.y) < .3) (far[spotAt(m, n)] ||= []).push(i); else if (front === back && c.sub(a).cross(b.sub(a)).length() > .12) rail.push(i);      // the pane itself, not its thin edges
  }
  const part = list => { const q = new Float32Array(list.length * 9); list.forEach((i, k) => q.set(P.array.subarray(i * 3, i * 3 + 9), k * 9)); const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.BufferAttribute(q, 3)); f.computeVertexNormals(); return f; };
  for (const k in far) { const w = new THREE.Mesh(part(far[k]), PANE.clone()); w.material.userData.spot = k; w.name = 'glasswindow'; w.scale.setScalar(1); o.add(w); panes.push(w.material); }
  if (rail.length) {      // tinted pane, and an 11 mm solid edge along every long side
    const f = part(rail), w = new THREE.Mesh(f, TINT.clone()); w.name = 'glassrail'; o.add(w); z.env.push(w);
    const e = new THREE.EdgesGeometry(f, 20).attributes.position, seg = []; for (let i = 0; i < e.count; i += 2) { a.fromBufferAttribute(e, i); b.fromBufferAttribute(e, i + 1); if (a.distanceTo(b) > .25) seg.push([a.clone(), b.clone()]); }
    const s = new THREE.InstancedMesh(STICK, edge(), seg.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0); seg.forEach(([p, q], i) => { const d = q.clone().sub(p), l = d.length(); s.setMatrixAt(i, M.compose(p.add(q).multiplyScalar(.5), Q.setFromUnitVectors(X, d.divideScalar(l)), new THREE.Vector3(l, .011, .011))); }); s.name = 'glassrim'; s.frustumCulled = false; o.add(s);
  }
}
// ---------- glass doors. The model has their frames fixed and one half open, so the page takes out the posts that stand in the way and puts in real panels: they slide behind the fixed half when you come close. The living room's glass door swings out to the side yard
const GATES = []; for (const q of HOUSE.boxes) if (q.m === 'glass' && !q.ghost) { const X = q.x1 - q.x0 > q.y1 - q.y0, [lo, hi] = X ? [q.x0, q.x1] : [q.y0, q.y1], w = hi - lo, over = b => X ? b.y0 < q.y1 && b.y1 > q.y0 : b.x0 < q.x1 && b.x1 > q.x0, span = b => X ? [b.x0, b.x1] : [b.y0, b.y1], F = HOUSE.boxes.filter(b => b.m === 'frame' && b.f === q.f && over(b));
  if (!F.some(b => Math.abs(span(b)[0] - lo + w) < 3 && Math.abs(span(b)[1] - hi) < 3)) continue; const mid = lo - w / 2, two = F.some(b => { const [a, c] = span(b); return c - a < 70 && Math.abs((a + c) / 2 - mid) < 5; });
  GATES.push({ X, at: (X ? q.y0 + q.y1 : q.x0 + q.x1) / 2000, a: (lo - w) / 1000, b: lo / 1000, end: hi / 1000, z0: q.z0 / 1000, z1: q.z1 / 1000, n: two ? 2 : 1, k: 0 }); }
GATES.push({ swing: true, X: false, at: 15.8025, a: 2.55, b: 3.61, end: 3.61, z0: 0, z1: 2.75, n: 1, k: 0, inside: [[15100, 5250], [15100, 3080]] });      // the way in goes round the sofa
const PRUNE = GATES.flatMap(g => g.swing ? [[15.76, 2.54, 15.86, 3.62, -.01, .08], [15.76, 2.54, 15.86, 3.62, 2.65, 2.745], [15.79, 2.54, 15.825, 3.62, .06, 2.67]] : g.n < 2 ? [] : [[(g.a + g.b) / 2 - .04, g.at - .06, (g.a + g.b) / 2 + .04, g.at + .06, g.z0 - .01, g.z1 + .01]].map(([a, b, c, d, e, f]) => g.X ? [a, b, c, d, e, f] : [b, a, d, c, e, f]));
function prune(o) {
  const I = o.geometry.index, P = o.geometry.attributes.position, v = new THREE.Vector3(), keep = [], inside = (i, r) => { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); return v.x > r[0] && v.x < r[2] && v.z > r[1] && v.z < r[3] && v.y > r[4] && v.y < r[5]; };
  for (let i = 0; i < I.count; i += 3) { const t = [I.getX(i), I.getX(i + 1), I.getX(i + 2)]; if (!PRUNE.some(r => inside(t[0], r) && inside(t[1], r) && inside(t[2], r))) keep.push(...t); } if (keep.length < I.count) { o.userData.first ??= I; o.geometry.setIndex(keep); }
}
const BLACK = new THREE.MeshBasicMaterial({ color: '#0e0e0f' }), SHEEN = new THREE.MeshBasicMaterial({ color: '#dfe9e6', transparent: true, opacity: .07, depthWrite: false }), STEEL = new THREE.MeshBasicMaterial({ color: '#77736c' });
function sliding(to) {
  const bars = (list, m) => { const p = list.flatMap(([a, b, c, d, e, f]) => [...new THREE.BoxGeometry(d - a, e - b, f - c).translate((a + d) / 2, (b + e) / 2, (c + f) / 2).toNonIndexed().attributes.position.array]), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); const o = new THREE.Mesh(g, m); o.name = 'leaf'; return o; };
  for (const g of GATES) { const out = g.swing || !indoors(new THREE.Vector3(g.X ? (g.a + g.b) / 2 : g.at + .5, g.z0 + 1, g.X ? g.at + .5 : (g.a + g.b) / 2)) ? 1 : -1, w = (g.b - g.a) / g.n, h = g.z1 - g.z0; g.out = out; g.leaves = [];
    for (let i = 0; i < g.n; i++) {      // a leaf is drawn along x from 0 to w, its outer face towards +z
      const l = new THREE.Group(), t = g.swing ? .07 : .055, lead = !i || g.swing; l.add(bars([[0, .006, -.015, t, h - .004, .015], [w - t, .006, -.015, w, h - .004, .015], [t, h - .06, -.014, w - t, h - .004, .014], [t, .006, -.014, w - t, .07, .014]], BLACK));
      const p = new THREE.Mesh(new THREE.PlaneGeometry(w - 2 * t, h - .13), PANE.clone()); p.position.set(w / 2, h / 2 + .005, 0); p.name = 'glasswindow'; p.material.userData.spot = spotAt(new THREE.Vector3(g.X ? g.a : g.at, g.z0 + 1, g.X ? g.at : g.a), new THREE.Vector3(g.X ? 0 : out, 0, g.X ? out : 0)); if (out * (g.X ? 1 : -1) < 0) p.rotation.y = Math.PI; l.add(p); panes.push(p.material); const q = new THREE.Mesh(p.geometry, SHEEN); q.position.copy(p.position); q.rotation.y = p.rotation.y + Math.PI; q.name = 'glassleaf'; l.add(q);
      if (lead) { const x = g.swing ? w - t / 2 : t / 2; l.add(bars([1, -1].flatMap(s => [[x - .008, .9, s > 0 ? .045 : -.061, x + .008, 1.3, s > 0 ? .061 : -.045], [x - .006, .94, s > 0 ? .015 : -.045, x + .006, .955, s > 0 ? .045 : -.015], [x - .006, 1.245, s > 0 ? .015 : -.045, x + .006, 1.26, s > 0 ? .045 : -.015]]), STEEL)); }
      const from = g.a + w * i, side = g.swing ? 0 : -.057 * out; l.rotation.y = g.X ? 0 : -Math.PI / 2; l.position.set(g.X ? from : g.at + side, g.z0, g.X ? g.at + side : from); l.userData.from = from; to.add(l); g.leaves.push(l);
    } }
}
function gates(dt) {
  for (const g of GATES) if (g.leaves) { const gap = g.X ? me.y / 1000 - g.at : me.x / 1000 - g.at, along = (g.X ? me.x : me.y) / 1000, near = !H.on && Math.abs(me.z / 1000 - g.z0) < 1 && Math.abs(gap) < (at ? .5 : 1.9) && along > g.a - .6 && along < g.end + .6;
    if (Math.abs((near ? 1 : 0) - g.k) < .0005) continue; g.k += ((near ? 1 : 0) - g.k) * Math.min(1, dt * 4.5);
    for (const l of g.leaves) if (g.swing) l.rotation.y = -Math.PI / 2 + 1.45 * g.k; else l.position[g.X ? 'x' : 'z'] = l.userData.from + (g.b - g.a - .07) * g.k; }
}
// a tap on the far side of a glass door: walk through the opening, also when the tap went through the fixed half
function route(x, y) {
  const walk = pts => { const p = { x: me.x, y: me.y, z: me.z }; let l = 0; for (const [a, b] of pts) { const d = Math.hypot(a - p.x, b - p.y), n = Math.ceil(d / 60), dx = (a - p.x) / n, dy = (b - p.y) / n; for (let i = 0; i < n; i++) { HOUSE.step(p, dx, dy); if (!isFinite(p.z)) return 1e9; } if (Math.hypot(a - p.x, b - p.y) > 200) return 1e9; l += d; } return l; };
  const straight = [[x, y]], ways = []; for (const g of GATES) { if (Math.abs(me.z / 1000 - g.z0) > 1) continue; const s = Math.sign((g.X ? me.y : me.x) / 1000 - g.at), e = Math.sign((g.X ? y : x) / 1000 - g.at); if (s === e) continue; const c = (g.a + g.b) * 500, P = d => g.X ? [c, g.at * 1000 + d * 650] : [g.at * 1000 + d * 650, c], leave = s !== g.out;
    let hall = g.inside || []; if (hall.length && Math.abs((leave ? me.x : x) - hall[0][0]) < 500) hall = []; ways.push([...(leave ? hall : []), P(s), P(e), ...(leave ? [] : [...hall].reverse()), [x, y]]); }
  const door = GATES[GATES.length - 1], sofa = Math.abs(me.z) < 1000 && (me.x / 1000 - door.at) * (x / 1000 - door.at) < 0 && indoors(new THREE.Vector3(Math.min(x, me.x) / 1000, 1, (x < me.x ? y : me.y) / 1000)) && (x < me.x ? y : me.y) < 5700;      // never straight through the living room's sofa
  if (!sofa && walk(straight) < 1e9) return straight; const best = ways.map(p => [walk(p), p]).sort((a, b) => a[0] - b[0])[0]; return best && best[0] < 1e9 ? best[1] : straight;
}
// ---------- the lift. The cabin comes to the floor you are on and its doors open as you walk up. Inside you choose a floor; while it moves only the cabin is drawn, and the next floor loads behind the shut doors
const RIDE = CAB && { f: 0, k: 0, go: null, z: 0, group: new THREE.Group(), leaves: [], floors: CAB.floors.map(() => null) }, inCab = (x, y) => CAB && storey() < 3 && x > CAB.cabin.x[0] * 1000 - 20 && x < CAB.cabin.x[1] * 1000 + 20 && y > CAB.cabin.y[0] * 1000 - 20 && y < 4330, riding = () => !!RIDE?.go;
const looking = CAB && new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: pocket ? 0 : 2 }), MIRROR = CAB && new THREE.ShaderMaterial({ uniforms: { tR: { value: looking.texture }, res: U.res, on: { value: 0 } }, clipping: true, vertexShader: `#include <clipping_planes_pars_vertex>
  void main() { vec4 mvPosition = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * mvPosition;
#include <clipping_planes_vertex>
  }`, fragmentShader: `uniform sampler2D tR; uniform vec2 res; uniform float on;
#include <clipping_planes_pars_fragment>
  void main() {
#include <clipping_planes_fragment>
    gl_FragColor = vec4(mix(vec3(.52, .55, .54), texture2D(tR, gl_FragCoord.xy / res).rgb * vec3(.93, .96, .95), on), 1.);
#include <colorspace_fragment>
  }` });
function landing(zone, meshes) {      // the painted lift door of a floor becomes two halves that keep their picture, so they follow the time of the day
  const f = ['main', 'lounge', 'fun'].indexOf(zone), h = CAB.floors[f], [a, b, c, d, e, g] = CAB.leaveOut.box, L = CAB.landingDoors, v = new THREE.Vector3();
  for (const o of meshes) if (/^(shell|hard3?)$/.test(o.name) && o.geometry.index) {
    const I = o.geometry.index, P = o.geometry.attributes.position, T = o.geometry.attributes.uv, keep = [], front = []; const at = i => v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld), inside = i => { at(i); return v.x > a && v.x < d && v.z > b && v.z < e && v.y > h + c && v.y < h + g; };
    for (let i = 0; i < I.count; i += 3) { const t = [I.getX(i), I.getX(i + 1), I.getX(i + 2)]; if (!t.every(inside)) keep.push(...t); else if (o.name === 'shell' && t.every(i => at(i).z > L.y - .004)) front.push(...t); }
    if (keep.length === I.count) continue; o.userData.first ??= I; o.geometry.setIndex(keep); if (!front.length) continue;
    const q = front.map(i => { at(i); return [v.x, v.y, T.getX(i), T.getY(i)]; }), pick = (X, Y) => q.reduce((m, p) => X * p[0] + Y * p[1] > X * m[0] + Y * m[1] ? p : m), A = pick(-1, -1), B = pick(1, -1), C = pick(-1, 1), uv = (x, y) => { const s = (x - A[0]) / (B[0] - A[0]), t = (y - A[1]) / (C[1] - A[1]); return [2, 3].map(i => A[i] + (B[i] - A[i]) * s + (C[i] - A[i]) * t); };
    RIDE.floors[f] = [[L.x[0], L.middle - .0015], [L.middle + .0015, L.x[1]]].map(([x0, x1], i) => {
      const l = new THREE.Group(), y0 = h + .004, y1 = h + L.height, w = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, y1 - y0), o.material), body = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, L.thickness), DARK), U2 = w.geometry.attributes.uv; for (let k = 0; k < 4; k++) U2.setXY(k, ...uv(k % 2 ? x1 : x0, k < 2 ? y1 : y0));
      w.position.set((x0 + x1) / 2, (y0 + y1) / 2, L.y); body.position.set((x0 + x1) / 2, (y0 + y1) / 2, L.y - L.thickness / 2 - .001); w.name = body.name = 'leaf'; w.userData.mat = body.userData.mat = 'lift'; l.add(w, body); l.userData.way = i ? 1 : -1; Z[zone].root.add(l); return l; });
  }
}
const SHAFT = new THREE.Color('#1a1a1a'), DARK = new THREE.MeshBasicMaterial({ color: '#3c3b39' }), SCREEN = CAB && Object.assign(document.createElement('canvas'), { width: 180, height: 200 }), SCREENMAP = CAB && new THREE.CanvasTexture(SCREEN), LAMPS = {};
function screen(txt, way = 0) { const key = txt + way; if (RIDE.shown === key) return; RIDE.shown = key; const c = SCREEN, g = c.getContext('2d'); g.fillStyle = '#0b0d10'; g.fillRect(0, 0, 180, 200); g.fillStyle = '#ffb37c'; g.font = '500 128px Hanken,Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, way ? 116 : 90, 106); if (way) { g.beginPath(); const y = 100, s = -way; g.moveTo(38, y + s * 24); g.lineTo(60, y - s * 14); g.lineTo(16, y - s * 14); g.fill(); } SCREENMAP.needsUpdate = true; }
async function cabin() {
  const g = await again(() => L.room(gltf, 'lift')), jobs = [], env = [], texOf = {}; g.scene.updateMatrixWorld(true); const all = []; g.scene.traverse(o => o.isMesh && all.push(o));
  for (const o of all) {
    let p = o; while (p.parent && p.parent !== g.scene) p = p.parent; const name = o.name = p.name, base = name.replace(/\d+$/, '');
    if (/^liftdoor/.test(name)) RIDE.leaves.push(Object.assign(p, { way: CAB.cabinDoors[name], from: p.position.x }));
    if (base === 'led' || base === 'glow' && !o.geometry.attributes.uv) { o.material = new THREE.MeshBasicMaterial({ color: '#fff4e6' }); continue; } if (base === 'metal') { const b = new THREE.Box3().setFromObject(o); if (b.min.z < CAB.mirror.y + .03 && b.max.x - b.min.x > .9) { o.material = MIRROR; o.name = 'mirror'; } else env.push(o); continue; }
    if (base === 'thin') { const N = o.geometry.attributes.normal, c = new Float32Array(N.count * 3), k = new THREE.Color(); for (let i = 0; i < N.count; i++) { const y = N.getY(i); k.set(y > .5 ? '#8b8984' : y < -.5 ? '#45433f' : Math.abs(N.getX(i)) > .5 ? '#66645f' : '#52504c').toArray(c, i * 3); } o.geometry.setAttribute('color', new THREE.BufferAttribute(c, 3)); o.material = new THREE.MeshBasicMaterial({ vertexColors: true, side: 2 }); continue; }      // the doorway between the two pairs of doors: plain steel, the lamp that lit it was hidden
    jobs.push((texOf[name] ||= tex('lift', name, !pocket, 'day')).then(map => { if (SHINE[base]) { o.material = new THREE.MeshStandardMaterial({ color: 0, emissive: '#fff', emissiveMap: map, roughness: SHINE[base] }); env.push(o); } else o.material = new THREE.MeshBasicMaterial({ map, side: TWO.test(base) ? 2 : 0 }); }));
  }
  await Promise.all(jobs); const P = CAB.panelInside, wall = (m, y, z) => { m.rotation.y = -Math.PI / 2; m.position.set(CAB.cabin.x[1] - .0145, z, y); m.name = 'leaf'; g.scene.add(m); return m; };
  wall(new THREE.Mesh(new THREE.PlaneGeometry(P.screen.y[1] - P.screen.y[0], P.screen.z[1] - P.screen.z[0]), new THREE.MeshBasicMaterial({ map: SCREENMAP })), (P.screen.y[0] + P.screen.y[1]) / 2, (P.screen.z[0] + P.screen.z[1]) / 2); SCREENMAP.colorSpace = THREE.SRGBColorSpace;
  for (const f of [0, 1, 2]) LAMPS[f] = wall(new THREE.Mesh(new THREE.RingGeometry(P.buttonRadius, P.buttonRadius + .0035, 48), new THREE.MeshBasicMaterial({ color: '#ff9a55' })), ...P.buttons[f]);
  RIDE.group.name = 'lift'; RIDE.group.add(g.scene); root.add(RIDE.group); RIDE.ready = true; const z = { env, root: RIDE.group }; const rt = around(z, [CAB.landingDoors.middle, (CAB.cabin.y[0] + CAB.cabin.y[1]) / 2, 1.5]); for (const o of env) { o.material.envMap = rt.texture; o.material.envMapIntensity = o.material.metalness > .5 ? 1.25 : .5; o.material.needsUpdate = true; } show();
}
function call(f) {      // a floor is chosen
  if (!RIDE?.ready || riding() || f === RIDE.f || !inCab(me.x, me.y)) return; fold('ctl', false); goal = null; trip = []; keys.clear(); RIDE.go = { to: f, from: RIDE.f, t: 0, turn: true }; load(['main', 'lounge', 'fun'][f]); picker();
}
const LIFTTIME = () => { const n = Math.abs(CAB.floors[RIDE.go.to] - CAB.floors[RIDE.go.from]); return calm ? .4 : 1.4 + n * .55; };
// Mirrors of the dressing rooms: place in metres (x, y, height), size, which way they look. Shape and place as in Facade's pictures
const GLASSES = CAB ? [['master', .160, 13.63, 5.19, .94, 0, 1, 0], ['child', 12.052, 5.982, 5.3525, .888, 2.865, 0, 1], ['guest', 3.5, 9.568, 8.95, .888, 2.86, 0, -1]].map(([zone, x, y, h, w, t, nx, ny]) => { const o = new THREE.Mesh(t ? new THREE.PlaneGeometry(w, t) : new THREE.CircleGeometry(w, 96), new THREE.ShaderMaterial({ uniforms: { tR: { value: looking.texture }, res: U.res }, clipping: true, vertexShader: MIRROR.vertexShader, fragmentShader: `uniform sampler2D tR; uniform vec2 res;
#include <clipping_planes_pars_fragment>
  void main() {
#include <clipping_planes_fragment>
  gl_FragColor = vec4(texture2D(tR, gl_FragCoord.xy / res).rgb * vec3(.95, .955, .95), 1.);
#include <colorspace_fragment>
  }` })); o.position.set(x, h, y); o.rotation.y = Math.atan2(nx, ny); o.visible = false; o.raycast = () => {}; o.name = 'roomglass'; scene.add(o); return { zone, o, nx, ny, x, y, h }; }) : [];
function roomMirror() {
  for (const q of GLASSES) q.o.visible = false; if (H.k || pic || RIDE.group.visible && inCab(me.x, me.y)) return;
  const X = me.x / 1000, Y = me.y / 1000, q = GLASSES.find(q => q.zone === here && Math.abs(me.z / 1000 + 1.2 - q.h) < 1.6 && (X - q.x) * q.nx + (Y - q.y) * q.ny > .05 && Math.hypot(X - q.x, Y - q.y) < 6 && (-Math.sin(yaw) * (q.x - X) - Math.cos(yaw) * (q.y - Y)) * Math.cos(pitch) > -1); if (!q) return;
  const W = innerWidth * gl.getPixelRatio() * (pocket ? .6 : 1) | 0, T = innerHeight * gl.getPixelRatio() * (pocket ? .6 : 1) | 0; if (looking.width !== W || looking.height !== T) looking.setSize(W, T);
  root.traverse(o => { if (o.material?.userData?.h !== undefined) o.material.uniforms.on.value = 0; }); const a = q.nx ? 'x' : 'z', at_ = q.nx ? q.x : q.y; root.scale[a] = -1; root.position[a] = 2 * at_; root.updateMatrixWorld(true);
  gl.clippingPlanes = [plane(-q.nx, 0, -q.ny, (q.nx + q.ny) * at_ - .004)]; gl.setRenderTarget(looking); gl.render(scene, cam); gl.setRenderTarget(null); gl.clippingPlanes = []; root.scale[a] = 1; root.position[a] = 0; root.updateMatrixWorld(true); q.o.visible = true;
}
function lift(dt) {
  if (!RIDE?.ready) return; const c = CAB.floors, g = RIDE.go, x = me.x / 1000 - CAB.landingDoors.middle, y = me.y / 1000, inn = inCab(me.x, me.y);
  if (g) { if (down?.far > 8 || keys.size) g.turn = false; if (g.turn) turn(Math.PI, -.03, dt * 2.2);
    if (RIDE.k < .002) { if (!g.t) { me.x = clamp(me.x, CAB.cabin.x[0] * 1000 + 260, CAB.cabin.x[1] * 1000 - 260); me.y = clamp(me.y, CAB.cabin.y[0] * 1000 + 280, CAB.cabin.y[1] * 1000 - 250); } g.t += dt; const T = LIFTTIME(), k = ease(clamp(g.t / T, 0, 1)), h = lerp(c[g.from], c[g.to], k), f = c.reduce((m, v, i) => Math.abs(v - h) < Math.abs(c[m] - h) ? i : m, 0); screen(f, k < 1 ? Math.sign(g.to - g.from) : 0);
      if (g.t > T / 2 && RIDE.f !== g.to) { RIDE.f = g.to; me.z = c[g.to] * 1000 + 12; eye = me.z / 1000 + EYE; enter(zoneAt(me.x / 1000, me.y / 1000, me.z / 1000 + 1.2)); show(); }
      if (g.t > T + .25 && (Z[here]?.root?.parent && RIDE.floors[g.to] || g.t > 25)) { RIDE.go = null; drawn = 1; show(); } } }
  else { if (RIDE.k < .002 && storey() < 3 && !inn) RIDE.f = storey(); screen(RIDE.f); }
  const near = !g && !H.on && !pic && storey() === RIDE.f && Math.abs(me.z / 1000 - c[RIDE.f]) < .5 && (inn || Math.abs(x) < (at ? .5 : 1) && y > 4.3 && y < (at ? 5 : 5.75)); RIDE.near = near; const s = calm ? 1 : dt / (near ? 1.15 : 1); RIDE.k = clamp(RIDE.k + (near ? s : -s), 0, 1); const e = ease(RIDE.k);
  RIDE.floors.forEach((l, f) => l?.forEach(o => o.position.x = o.userData.way * CAB.landingDoors.slide * (f === RIDE.f ? e : 0))); RIDE.leaves.forEach(o => o.position.x = o.from + o.way * CAB.cabinDoors.slide * e);
  const use = inn && !H.on; if (RIDE.inn !== use) { RIDE.inn = use; show(); }
  RIDE.group.position.y = c[H.k ? Math.min(H.f, 2) : RIDE.f]; RIDE.group.visible = !H.k && (RIDE.k > 0 || inn);      // on the floor plans it is drawn on its own, without its ceiling
  for (const f in LAMPS) LAMPS[f].visible = +f === (g ? g.to : RIDE.f);
}
function glassWall() {      // the mirror at the back of the cabin: the view once more, turned round behind it
  const on = RIDE?.ready && RIDE.group.visible && !H.k && (RIDE.k > 0 || inCab(me.x, me.y)) && Math.cos(yaw) * Math.cos(pitch) > -.75 && Math.abs(me.x / 1000 - CAB.landingDoors.middle) < 2.5 && me.z < 9000; if (MIRROR) MIRROR.uniforms.on.value = on ? 1 : 0; if (!on) return; const y = CAB.mirror.y, W = innerWidth * gl.getPixelRatio() * (pocket ? .6 : 1) | 0, h = innerHeight * gl.getPixelRatio() * (pocket ? .6 : 1) | 0; if (looking.width !== W || looking.height !== h) looking.setSize(W, h);
  const m = []; root.traverse(o => { if (o.name === 'mirror' && o.visible) { m.push(o); o.visible = false; } else if (o.material?.userData?.h !== undefined) o.material.uniforms.on.value = 0; }); root.scale.z = -1; root.position.z = 2 * y; root.updateMatrixWorld(true); gl.clippingPlanes = [plane(0, 0, -1, y - .004)]; gl.setRenderTarget(looking); gl.render(scene, cam); gl.setRenderTarget(null); gl.clippingPlanes = []; root.scale.z = 1; root.position.z = 0; root.updateMatrixWorld(true); m.forEach(o => o.visible = true);
}
function alone(f) { const o = root.children.filter(c => c !== RIDE.group && c.visible); o.forEach(c => c.visible = false); dim.visible = false; const s = scene.background; scene.background = riding() ? SHAFT : s; f(); scene.background = s; o.forEach(c => c.visible = true); }
function picker() { if (!RIDE) return; const on = RIDE.ready && inCab(me.x, me.y) && !H.on; $('lift').hidden = !on; document.querySelectorAll('#lift button').forEach(b => { b.setAttribute('aria-pressed', +b.dataset.f === (RIDE.go ? RIDE.go.to : RIDE.f)); b.disabled = riding(); }); }
if (CAB) { $('lift').innerHTML = [2, 1, 0].map(f => `<button type="button" data-f="${f}">${['Ground', 'First', 'Second'][f]}<s> floor</s></button>`).join(''); $('lift').onclick = e => { const b = e.target.closest('button'); if (b) call(+b.dataset.f); }; }
// ---------- the vehicles: not there until somebody asks for them. Every material keeps its own sharp colour; the light on it was rendered in Blender for each time of the day (tools/car-light.py), and the paint reflects the car park around it
const FLEET = window.DecompressionStream && await more['vehicles/vehicles'] || null, PARK = FLEET && { cars: {}, glow: { value: 1 }, group: new THREE.Group(), open: false, pick: {}, work: 0 };
// FLEET.slots: the parking places. FLEET.fleet: the vehicles, each with its shape and, per slot, the light that was rendered there (`at`: light, shadow, how far it is moved from where its shape was made). A vehicle stands in one slot at a time
try { localStorage.removeItem('parked'); } catch {}      // every visit starts with empty parking places; what you pick stays until the page is closed (owner, 31 Dec 2026)
const standing = () => PARK ? Object.values(PARK.cars).filter(k => k.o.visible).map(k => Object.assign([...k.box], { m: k.q.kind === 'bike' ? 120 : 180 })) : [], within = (b, x, y, m) => x > b[0] - m && x < b[2] + m && y > b[1] - m && y < b[3] + m;
const parked = (x, y, z) => PARK && z < 1500 && standing().some(b => within(b, x, y, b.m));
const unzip = f => again(() => L.get(`vehicles/${f}.bin.gz`).then(r => { if (!r.ok) throw Error(f + ' ' + r.status); return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); })).then(b => new Uint8Array(b));
const sums = a => { for (let i = 1; i < a.length; i++) a[i] += a[i - 1]; return a; };
function lit(q) {      // colour and shade come from the rendered light, reflections from the surroundings; closed-in corners reflect less
  const { opacity, n, flop = 0, ...o } = q; if (opacity) return new THREE.MeshStandardMaterial({ color: 0, emissive: q.color, emissiveIntensity: .25, roughness: .04, transparent: true, opacity, depthWrite: false, side: 2 });
  const m = new (o.clearcoat ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial)({ ...o, clearcoatRoughness: .03, vertexColors: true }); if (flop) { m.metalness = .92; m.roughness = .26; } if (!o.clearcoat) delete m.clearcoatRoughness;
  m.onBeforeCompile = s => { s.uniforms.glow = PARK.glow; s.uniforms.uFlop = { value: flop }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float open;varying float vOpen;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOpen=open;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vOpen;uniform float glow;uniform float uFlop;').replace('#include <color_fragment>', '').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=mix(pow((vColor+.055)/1.055,vec3(2.4)),vColor/12.92,vec3(lessThan(vColor,vec3(.04045))))*glow;if(uFlop>0.){float nv=saturate(dot(normal,normalize(vViewPosition)));totalEmissiveRadiance*=uFlop*mix(.40,1.14,nv*nv*nv);}').replace('#include <aomap_fragment>', `reflectedLight.indirectDiffuse=vec3(0.);float shut=smoothstep(.02,.75,vOpen);reflectedLight.indirectSpecular*=shut;
#ifdef USE_CLEARCOAT
clearcoatSpecularIndirect*=shut;
#endif`); }; return m;
}
async function shape(name) {      // the vehicle itself, once; it is moved from slot to slot
    const q = FLEET.fleet[name];
    const b = await unzip(q.file), P = q.points, g = new THREE.BufferGeometry(), at = i => b.subarray(i, i + P), v = new Int16Array(P * 4), n = new Int16Array(P * 4), c = new Uint8Array(P * 3), I = new Uint32Array(q.corners);
    for (let k = 0; k < 3; k++) { for (const [to, f] of [[v, k * 2], [n, 6 + k * 2]]) { const lo = at(f * P), hi = at((f + 1) * P); for (let i = 0, s = 0; i < P; i++) to[i * 4 + k] = s = s + (lo[i] | hi[i] << 8) & 65535; } }
    for (let i = 0, s = 0, o = 13 * P, C = q.corners; i < C; i++) I[i] = s = s + (b[o + i] | b[o + C + i] << 8 | b[o + 2 * C + i] << 16 | b[o + 3 * C + i] << 24) | 0;
    g.setAttribute('position', new THREE.BufferAttribute(v, 4)); g.setAttribute('normal', new THREE.BufferAttribute(n, 4, true)); g.setAttribute('color', new THREE.BufferAttribute(c, 3, true)); g.setAttribute('open', new THREE.BufferAttribute(new Uint8Array(at(12 * P)), 1, true)); g.setIndex(new THREE.BufferAttribute(I, 1)); let a = 0; const M = q.parts.map((p, i) => { g.addGroup(a, p.n, i); a += p.n; return lit(p); });
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 30000); const o = new THREE.Mesh(g, M); o.name = name; o.scale.setScalar(1e-4); 
    const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(q.card.flat(), 3)); f.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 1, 0, 0, 0], 2)); f.setIndex([0, 1, 2, 0, 2, 3]); const s = new THREE.Mesh(f, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: 2, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); s.renderOrder = -1; s.name = 'shadow' + name; PARK.group.add(o, s); o.visible = s.visible = false; return PARK.cars[name] = { name, q, o, s, c, M, slot: '' };
}
async function place(name, slot) {      // puts it into a slot with the light of that slot
  const k = await (PARK.cars[name] || ((PARK.wait ||= {})[name] ||= shape(name).catch(e => { delete PARK.wait[name]; throw e; }))); if (k.slot === slot) return k; const { q, o, s, c, M } = k, a = q.at[slot], P = q.points, [l, b] = await Promise.all([unzip(a.light), again(() => L.picture(`vehicles/${a.shadow}.webp`))]); if (PARK.pick[slot] !== name) return b.close?.(), k;
  for (let i = 0; i < 3; i++) { const d = sums(l.subarray(i * P, (i + 1) * P)); for (let j = 0; j < P; j++) c[j * 3 + i] = d[j]; } o.geometry.attributes.color.needsUpdate = true;
  const x = new THREE.Texture(b); x.flipY = false; x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = maxAn; x.needsUpdate = true; s.material.map?.dispose(); s.material.map = x; s.material.needsUpdate = true; const [mx, my, mz] = a.move; o.position.set(q.mid[0] + mx, q.mid[1] + my, q.mid[2] + mz); s.position.set(mx, my, mz); k.box = [q.x0 + mx * 1000, q.y0 + mz * 1000, q.x1 + mx * 1000, q.y1 + mz * 1000]; k.slot = slot;
  if (Z.outside?.root) { const e = around(Z.outside, [o.position.x, o.position.z, .95]); o.userData.rt?.dispose(); o.userData.rt = e; for (const m of M) { m.envMap = e.texture; m.envMapIntensity = 1; m.needsUpdate = true; } } return k;
}
async function park() {      // brings what stands in the car park in line with what is chosen
  if (!PARK.group.parent) { PARK.group.name = 'vehicles'; root.add(PARK.group); } PARK.glow.value = TIMES[time].out || 1; const go = Object.entries(PARK.pick), hide = () => { for (const k of Object.values(PARK.cars)) { const v = !!k.slot && PARK.pick[k.slot] === k.name; k.o.visible = k.s.visible = v; } }; hide(); apply();
  await Promise.all(go.filter(([s, n]) => PARK.cars[n]?.slot !== s).map(async ([s, n]) => { tick(1); PARK.work++; try { await place(n, s); $('msg').textContent = ''; } catch (e) { console.error(e); if (PARK.pick[s] === n) delete PARK.pick[s]; $('msg').textContent = 'This vehicle did not load. Try again.'; } PARK.work--; tick(-1); hide(); aside(s); apply(); }));
}
function look(s) { const [x, y, z, a, b] = s.look; goal = settle = null; trip = []; stand(x, y, z, a, b, 'outside'); }
function aside(id) { const k = Object.values(PARK.cars).find(k => k.slot === id && k.o.visible); if (k && !pic && me.z < 1500 && within(k.box, me.x, me.y, k.q.kind === 'car' ? 1200 : 500)) look(FLEET.slots.find(s => s.id === id)); }      // standing where the vehicle comes: a few steps back
function choosePark(id, name) {
  const s = FLEET.slots.find(s => s.id === id); if (!name) delete PARK.pick[id]; else { for (const k in PARK.pick) if (PARK.pick[k] === name) delete PARK.pick[k]; PARK.pick[id] = name; const alley = me.x < 0 && me.y < 14300; if (alley !== (s.group === 'alley')) look(s); }
  parkMenu(); return park();
}
function parkMenu() {      // one row per slot
  const T = $('park'), kinds = Object.entries(FLEET.fleet), key = JSON.stringify(PARK.pick); T.hidden = !PARK.open || $('cars').hidden; $('cars').setAttribute('aria-expanded', !T.hidden); if (T.hidden || T.key === key) return; T.key = key;
  const at = n => FLEET.slots.find(s => PARK.pick[s.id] === n);
  T.innerHTML = `<p id="parkh"><b>Vehicles</b> Space 1 is nearest the front door, alley 1 nearest the gate.</p><button type="button" class="x" aria-label="Close vehicles"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button>` + FLEET.slots.map(s => `<label><span>${s.name}</span><select data-slot="${s.id}"><option value="">Empty</option>${kinds.filter(([, q]) => q.kind === s.kind && q.at[s.id]).map(([n, q]) => { const o = at(n); return `<option value="${n}"${o === s ? ' selected' : ''}>${q.name}${o && o !== s ? ` (now in ${o.name.toLowerCase()})` : ''}</option>`; }).join('')}</select></label>`).join('');
}
const panes = [], seenFrom = {}, mirror = () => {
  const z = Z.outside, base = z?.rt; if (!base) return; if (seenFrom.base !== base) { for (const k in seenFrom) if (k !== 'base') { seenFrom[k].dispose(); delete seenFrom[k]; } seenFrom.base = base; }
  for (const m of panes) { const k = m.userData.spot, e = (k ? seenFrom[k] ||= around(z, SPOTS[k]) : base).texture; if (m.envMap !== e) { m.envMap = e; m.needsUpdate = true; } }
};
// two pale stone markers on the carport's back wall, in line with the parking lines on the floor, to aim for in the mirror (owner, 2 Jan 2027). 10 x 80 cm, 2 cm thick, from 50 cm up. Colours follow the light measured on the wall there; the left one catches the tip of the sun
function markers(o) {
  for (const x of [.97, 3.585]) {
    const c = document.createElement('canvas'), g = c.getContext('2d'), W = c.width = 64, H = c.height = 512, s = g.createLinearGradient(0, 0, 0, H); s.addColorStop(0, '#5f5d55'); s.addColorStop(1, '#504e47'); g.fillStyle = s; g.fillRect(0, 0, W, H);
    if (x < 2) { const X = v => (v - .92) / .1 * W, Y = h => (1.3 - h) / .8 * H; g.fillStyle = '#e6dfcf'; g.filter = 'blur(2px)'; g.beginPath(); g.moveTo(X(.8), Y(1.05)); g.lineTo(X(1.006), Y(1.05)); g.lineTo(X(.8), Y(1.37)); g.fill(); g.filter = 'none'; }
    for (let i = 0, r = 7; i < 900; i++) { const n = () => (r = r * 16807 % 2147483647) / 2147483647; g.fillStyle = n() < .5 ? 'rgba(0,0,0,.05)' : 'rgba(255,255,255,.035)'; g.fillRect(n() * W, n() * H, 1 + n() * 3, 1 + n() * 3); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAn; const face = new THREE.MeshBasicMaterial({ map: t }), side = new THREE.MeshBasicMaterial({ color: '#35342e' }), m = new THREE.Mesh(new THREE.BoxGeometry(.1, .8, .025), [side, side, face, side, face, side]);
    m.name = 'marker'; m.position.set(x, -.285 + .9, 14.407); o.add(m);
  }
}
// ---------- rooms load when you are near them: sharp pictures where you are, half-size ones next door
const gltf = new GLTFLoader(), img = new THREE.ImageBitmapLoader().setOptions({ imageOrientation: 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), Z = {}, doors = [];
const SHINE = { hard: .3, strip: .3, river: .25, stair: .2 }, TWO = /^(plant|thin|curtain|closed|glow|trees)/, BRIGHT = { led: 10, glow: 3, curtain: 2.2 };
// rooms with several designs (options.json). A design with `times` has its own folder and exists for those times only; the one without is the room as it stands in the zone's own folder
const chosen = (() => { try { return JSON.parse(localStorage.getItem('designs')) || {}; } catch { return {}; } })();
// ---------- a shared view: #at=zone/x/y/z/turn/tilt/zoom&d=design&s=place.choice. Whoever opens it stands on the same spot and sees the same design
const shared = () => { const q = new URLSearchParams(location.hash.slice(1)), [zone, ...n] = (q.get('at') || '').split('/'), v = n.map(Number); if (!ZONES[zone] || v.length < 6 || !v.every(Number.isFinite)) return null; const b = [[-60000, 80000], [-60000, 80000], [-1000, 14000], [-1e3, 1e3], [-1.5, 1.5], [.35, 1.25]]; if (v.some((x, i) => b[i] && (x < b[i][0] || x > b[i][1]))) return null; return { zone, v, d: +q.get('d') || 0, s: Object.fromEntries((q.get('s') || '').split(',').map(x => x.split('.')).filter(x => SPOTLIST.some(o => o.id === x[0] && (x[1] === '0' || o.list.some(l => l.n === +x[1])))).map(x => [x[0], +x[1]])) }; };
const LINK = shared(); if (LINK && DESIGNS[LINK.zone]?.list.some(o => o.n === LINK.d)) chosen[LINK.zone] = LINK.d;
// `first` is the design shown before anybody chooses; a room without a name (`room`) has no buttons: its new daylight pictures simply take over by day
const design = zone => { const d = DESIGNS[zone]?.list; return !d ? null : d.find(o => o.n === (chosen[zone] ?? DESIGNS[zone].first) && (!o.times || o.times.includes(time))) || d.find(o => o.n === DESIGNS[zone].first && o.times?.includes(time)) || d.find(o => !o.times) || d.find(o => o.n === DESIGNS[zone].first); }, dir = zone => { const c = design(zone); return c?.times ? `${zone}/options/${c.dir || c.n}` : zone; };
// Large pictures reach the graphics chip in strips, about 5 ms of them per frame: in one piece each of them stops the page for about a tenth of a second. Pictures that only sharpen a room (`soft`) also wait until the camera has landed
const BITS = { imageOrientation: 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }, STRIP = 1 << 19, moving = () => H.k > 0 && H.k < 1 || H.on && H.f !== H.want || started && (trip.length > 0 || !!settle); let beat = 0, beatOf = -1, spent = 0;
async function pace(soft) { for (;;) { if (document.hidden) return; if (!(soft && moving())) { if (beatOf !== beat) { beatOf = beat; spent = 0; } if (spent < 5) { spent += 2.5; return; }      /* books a usual strip at once, or several slip into the same frame */ } await Promise.race([new Promise(requestAnimationFrame), nap(300)]); } }
async function strip(b, big, soft) {
  const w = b.width, h = b.height; if (!started && !drawn || w * h <= 1100000) { if (started || drawn) await pace(soft); const t0 = performance.now(), t = asTex(b, big); spent += performance.now() - t0 - 2.5; return t; }      // before the house shows speed counts, and small ones do no harm
  const t = new THREE.FramebufferTexture(w, h), at = new THREE.Vector2(), n = Math.max(16, Math.floor(STRIP / w)); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = big ? maxAn : 2; t.needsUpdate = true;
  try { for (let y = 0; y < h; y += n) { const c = await createImageBitmap(b, 0, y, w, Math.min(n, h - y), BITS); await pace(soft); const t0 = performance.now(); if (!y) gl.initTexture(t); t.generateMipmaps = y + n >= h; gl.copyTextureToTexture(at.set(0, y), { image: c }, t); c.close(); spent += performance.now() - t0 - 2.5; } } catch (e) { console.warn(e); t.dispose(); return asTex(b, big); } b.close();
  return t;
}
const tex = (zone, name, big, t = time, soft = false) => again(() => L.picture(`${Z[zone]?.dir || zone}/${t === 'day' ? '' : t + '/'}${big ? '' : 'phone/'}${name}.webp`)).then(b => strip(b, big, soft));
const asTex = (b, big) => { const t = new THREE.Texture(b); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = big ? maxAn : 2; t.needsUpdate = true; gl.initTexture(t); b.close(); return t; }, firstTex = (z, zone, f, tiny) => { z.has.set(f, tiny ? 0 : 1); return tiny ? tiny().then(b => strip(b)) : tex(zone, f, false, z.time); };
let busy = 0, done = 0, swaps = 0; const count = p => { tick(1); return p.finally(() => tick(-1)); }, swapping = async p => { swaps++; say(); try { return await p; } finally { swaps--; say(); } };      // swaps: a design you chose is on its way
const tick = n => { if (n > 0) busy += n; else done -= n; if (done >= busy) busy = done = 0; say(); };
const share = k => { const z = Z[k]; return !z ? 0 : z.root?.parent ? 1 : .9 * z.glb + .08 * (z.n ? z.d / z.n : 0); };      // how much of a zone has arrived
function lidOff(o) {      // the closed top of the store is part of the lounge and only showed as a black square on the first floor plan
  const p = new THREE.Vector3(), P = o.geometry.attributes.position, I = o.geometry.index, k = []; const top = i => { p.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); return p.x > 7.4 && p.x < 9.5 && p.z < 2.4 && p.y > 5.6 && p.y < 5.85; };
  for (let i = 0; i < I.count; i += 3) { const t = [I.getX(i), I.getX(i + 1), I.getX(i + 2)]; if (!t.every(top)) k.push(...t); } o.userData.first ??= I; o.geometry.setIndex(k);
}
// ---------- kitchen cupboards: each door, drawer and flap is a piece of its own (cabs.json: pivot, axis, how far it goes; written with the model). What cannot stand open together shuts by itself
let CABS = []; const cabSoft = k => k * k * (3 - 2 * k);
function cupboards(z, list, scene) {
  const at = {}; for (const o of scene.children) if (/^cab[a-z]\d+$/.test(o.name)) (at[+o.name.slice(4)] ||= []).push(o);
  const dark = new THREE.MeshBasicMaterial({ color: '#0c0907', side: 2 }), pane = new THREE.MeshStandardMaterial({ color: '#c3d6cf', transparent: true, opacity: .13, roughness: .05, metalness: .2, depthWrite: false, side: 2 });
  const quad = (p, m, name) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p.flat(), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals(); return Object.assign(new THREE.Mesh(g, m), { name }); };
  CABS = list.map(c => { const o = at[c.n] || [], q = { ...c, o, k: 0, go: 0, home: o.map(p => p.position.clone()) }; if (c.seal) scene.add(q.dark = quad(c.seal, dark, 'cabs' + c.n)); if (c.glass && o[0]) { const g = quad(c.glass.map(p => p.map((v, i) => v - c.at[i])), pane, 'cabg' + c.n); o[0].add(g); z.env.push(g); } return q; });      // dark sheet behind the gaps while a door is shut
}
const cabGo = (c, on) => { c.go = +on; if (on) for (const n of c.off) { const q = CABS.find(q => q.n === n); if (q) q.go = 0; } apply(); };
function cabTap(h) {      // the front you tap opens or shuts; a tap into an open cupboard shuts the nearest one
  if (h.distance > 5 || !CABS.length) return false; const n = +h.object.name.slice(4), c = n ? CABS.find(q => q.n === n) : CABS.filter(q => q.go).map(q => [Math.hypot(...q.o[0].getWorldPosition(new THREE.Vector3()).sub(h.point).toArray()), q]).sort((a, b) => a[0] - b[0])[0]?.[1]; if (!c) return false; cabGo(c, !c.go); return true;
}
function cabMove(dt) {
  for (const c of CABS) if (c.k !== c.go) { c.k = calm ? c.go : c.go > c.k ? Math.min(1, c.k + dt / .75) : Math.max(0, c.k - dt / .75); const e = cabSoft(c.k); c.o.forEach((o, i) => { if (c.ax === 's') o.position.set(...[0, 1, 2].map(j => c.home[i].getComponent(j) + c.to[j] * e)); else o.rotation[c.ax] = c.to * e; }); if (c.dark) c.dark.visible = c.k < .01; }
}
function cabAll() { const on = !CABS.some(c => c.go); for (const c of CABS) c.go = 0; if (on) for (const c of CABS) if (c.l === 'i' && !c.off.some(n => CABS.find(q => q.n === n)?.go)) c.go = 1; apply(); }
function cabWeave(o, c, size = .6) {      // the pressed pattern of the lower fronts, laid flat as in Blender
  const g = o.geometry, P = g.attributes.position, v = [], x = Math.abs(c.face[0]) > .5; for (let i = 0; i < P.count; i++) v.push((x ? -(P.getZ(i) + o.position.z) * c.face[0] : (P.getX(i) + o.position.x) * c.face[2]) / size, 1 - (P.getY(i) + o.position.y) / size, 1); g.setAttribute('_lam', new THREE.Float32BufferAttribute(v, 3));
}
// ---------- pieces of one room that take turns (`turns` in options.json): layers with a number from 100 up. Office: 101 to 108 are the walls with their mouldings, 111 and 112 the ceiling, 121 and 122 the white surface on the west wall. Entertainment, option 12: 131 is the stand with the statue, 132 with the projector. Only what is shown is loaded
let setN = (() => { try { return JSON.parse(localStorage.getItem('sets')) || {}; } catch { return {}; } })(); const setV = k => DESIGNS.office?.sets?.some(q => q.k === k) ? +(setN[k] || 0) : 0;      // a choice that is no longer offered does not live on in somebody's browser
const ceilV = () => +(setN.ceil || 0), turnOf = (zone, name) => (zone === 'main' || DESIGNS[zone]?.turns) && /^[a-z]+1[0-4]\d$/.test(name) ? name.slice(-3) : '', turnsOn = zone => zone === 'main' ? [String(141 + ceilV())] : zone === 'office' ? [String(101 + setV('metal') + 2 * setV('double') + 4 * setV('five')), setV('nine') ? '112' : '111', setV('white') ? setV('five') ? '122' : '121' : ''] : ['131', '132'];
const skin = (base, map) => SHINE[base] ? new THREE.MeshStandardMaterial({ color: 0, emissive: '#fff', emissiveMap: map, roughness: SHINE[base] }) : new THREE.MeshBasicMaterial({ map });
async function takeTurns(zone) {
  const z = Z[zone], on = turnsOn(zone); if (!z?.turn) return; await z.ready; const same = () => Z[zone] === z && turnsOn(zone).join() === on.join(), T = {}, want = z.turn.filter(q => on.includes(q.t) && !q.got && q.base !== 'metal'); await Promise.all(want.map(q => T[q.name] ||= (z.has.set(q.name, 1), tex(zone, q.name, false))));
  if (!same()) { (await Promise.all(Object.values(T))).forEach(t => t.dispose()); return; }      // another setting was picked meanwhile
  for (const q of want) { q.o.material.dispose(); q.o.material = skin(q.base, await T[q.name]); q.got = true; z.pics.push({ o: q.o, file: q.name }); if (SHINE[q.base]) z.env.push(q.o); }
  for (const q of z.turn) { const v = on.includes(q.t); q.o.visible = v; if (v || !q.got || q.base === 'metal') continue; (q.o.material.emissiveMap || q.o.material.map)?.dispose(); q.o.material.dispose(); q.o.material = new THREE.MeshBasicMaterial(); q.got = false; z.pics = z.pics.filter(p => p.o !== q.o); z.env = z.env.filter(o => o !== q.o); }
  z.rt?.dispose(); z.rt2?.dispose(); shoot(zone); work();
}
async function setCeil(v) {
  if (ceilV() === v) return; const old = ceilV(), save = () => { try { localStorage.setItem('sets', JSON.stringify(setN)); } catch {} }; setN.ceil = v; save(); options(); freeze();
  try { await swapping(takeTurns('main')); } catch (e) { console.error(e); setN.ceil = old; save(); note('This did not load. Try again.'); } apply(); for (let i = 0; i < 3; i++) await Promise.race([new Promise(requestAnimationFrame), nap(300)]); melt(500);
}
async function setTurn(k, v) {
  if (setV(k) === v) return; const old = setV(k); setN[k] = v; const save = () => { try { localStorage.setItem('sets', JSON.stringify(setN)); } catch {} }; save(); options(); freeze(); const l = DESIGNS[here].sets.find(q => q.k === k).look;
  if (l && !(Math.abs(Math.atan2(Math.sin(yaw - l[2]), Math.cos(yaw - l[2]))) < .8 && Math.hypot(me.x / 1000 - l[0], me.y / 1000 - l[1]) < 1.8)) { stand(l[0] * 1000, l[1] * 1000, LEVEL[ZONES[here].floor], l[2], l[3], here); hold(); }      // whoever changes a wall wants to see it
  try { await swapping(takeTurns(here)); } catch (e) { console.error(e); setN[k] = old; save(); note('This did not load. Try again.'); } apply(); for (let i = 0; i < 3; i++) await Promise.race([new Promise(requestAnimationFrame), nap(300)]); melt(500);
}
function load(zone) {
  if (Z[zone]) return Z[zone].ready; const z = Z[zone] = { dir: dir(zone), big: false, time, pics: [], env: [], shut: [], root: null, glb: 0, n: 0, d: 0 };
  tick(1); z.ready = again(() => L.room(gltf, z.dir, k => { z.glb = k; if (zone === here) say(); })).then(async g => { const dj = g.doors, cj = g.cabs; z.has = new Map(); z.on = new Set(); z.tiny = g.tiny;
    z.root = g.scene; const jobs = []; g.scene.updateMatrixWorld(true);
    const meshes = []; g.scene.traverse(o => o.isMesh && meshes.push(o)); const texOf = {};
    for (const o of meshes) {
      let p = o; while (p.parent && p.parent !== g.scene) p = p.parent; const name = p.name, base = name.replace(/\d+$/, ''); o.name = name; if (/^(shell|glass)$/.test(name) && (zone === 'main' || zone === 'fun' || zone === 'outside') && o.geometry.index) prune(o);
      const t_ = turnOf(zone, name), on_ = !t_ || turnsOn(zone).includes(t_); if (t_) { (z.turn ||= []).push({ o, name, base, t: t_, got: on_ }); o.visible = on_; if (!on_ && base !== 'metal') { o.material = new THREE.MeshBasicMaterial(); continue; } }
      if (base === 'led') { o.material = new THREE.MeshBasicMaterial({ color: '#ffe9d0' }); continue; }
      if (base === 'glass') { o.material = new THREE.MeshStandardMaterial({ color: '#c3d6cf', transparent: true, opacity: .13, roughness: .05, metalness: .2, depthWrite: false }); z.env.push(o); glassy(o, z); continue; }
      if (base === 'cabo') { const c = cj.find(c => c.n === +name.slice(4)); if (c?.face) cabWeave(o, c); }
      if (base === 'metal') { z.env.push(o); continue; }
      const file = base === 'door' ? 'doors' : base === 'slide' ? 'slides' : /^cab[a-z]$/.test(base) ? base : name;
      z.pics.push({ o, file }); tick(1); z.n++; z.glb = 1; jobs.push((texOf[file] ||= firstTex(z, zone, file, g.tiny[file])).then(map => {
        if (base === 'hall' || base === 'floor') { o.geometry.computeBoundingBox(); o.material = floorMat(map, base === 'floor', o.geometry.boundingBox.max.y + (o.parent?.position.y || 0) < 2.3 && zone === 'service' ? 0 : ZH(zone)); }
        else if (base === 'trees') o.material = new THREE.MeshBasicMaterial({ map, side: 2, alphaTest: .35, alphaToCoverage: true });
        else if (/^(panel|hard)7$/.test(name)) { if (!o.geometry.attributes.normal) { if (o.geometry.index) o.geometry = o.geometry.toNonIndexed(); o.geometry.computeVertexNormals(); } o.material = new THREE.MeshStandardMaterial({ color: 0, emissive: '#fff', emissiveMap: map, roughness: .16 }); (z.wet ||= []).push(o); }      // polished bathroom marble
        else if (SHINE[base]) { o.material = new THREE.MeshStandardMaterial({ color: 0, emissive: '#fff', emissiveMap: map, roughness: SHINE[base] }); z.env.push(o); }
        else o.material = new THREE.MeshBasicMaterial({ map, side: TWO.test(base) ? 2 : 0, transparent: base === 'slide' || name === 'closed', opacity: base === 'slide' ? .92 : name === 'closed' ? .86 : 1 });
        if (o.geometry.attributes._lam && LAMINATE[zone]) weave(o.material, LAMINATE[zone]); else if (name === 'panel8' && DOORLAM[zone] && z.time === 'day') doorWeave(o, zone);
        z.d++; tick(-1);
      }));
      if (base === 'slide') { p.userData.i = +name.slice(5); p.visible = false; (z.slides ||= []).push(p); } if (base === 'closed') { p.visible = false; z.shut.push(p); }
      const d = dj.find(d => d.name === name); if (d && !(CLOSED.length && d.at < 16 && Math.abs(d.z + .1) < .3 && isServant(d))) doors.push({ ...d, o: p, a: 0 });
    }
    await Promise.all(jobs); if (Z[zone] === z && CAB && /^(main|lounge|fun)$/.test(zone)) landing(zone, meshes); if (Z[zone] !== z) { (await Promise.all(Object.values(texOf))).forEach(m => m.dispose()); return tick(-1); }      // left the room before it had arrived
    if (zone === 'lounge') for (const o of meshes) if (o.name === 'shell') lidOff(o);
    await fetchSpots(zone).catch(console.error); if (cj.length) cupboards(z, cj, g.scene); root.add(g.scene); if (zone === 'outside') { sliding(g.scene); dusk(); markers(g.scene); } if (!fitSpots(zone)) shoot(zone); desk(true); dropScreen(true); if (zone === 'main' && z.time === time) syncPart(); mirror(); apply(); tick(-1); if (z.time !== time || z.dir !== dir(zone)) recolour(zone); work();
  }).catch(e => { if (Z[zone] !== z) return tick(-1); if (z.root) drop(zone); else delete Z[zone]; REST[zone] = performance.now() + 6000; setTimeout(work, 6100); busy = done = 0; fail(e); setTimeout(() => { if (here === zone) { here = ''; enter(zone); } }, 3000); }); return z.ready;      // room failed: start it over
}
// Laminates: a rendered picture cannot hold lines a millimetre or two wide, so the pattern lies over the light as its own repeating picture (tools/laminate.py). Smaller copies for far away keep their contrast, so it still reads from across the room
// Per area: pattern, strength, how much contrast the smaller copies keep, and a new colour (new laminate divided by the rendered one)
const BOLD = [1, 1, .9, .7, .45, .25, .1], CALM = [1, .8, .55, .4, .3, .2, .1], LAMINATE = { service: ['lamkit', .45, CALM], master: ['lammaster', 1, [1, .6, .32, .2, .12, .08, .05]], child: ['lamchild', 1, BOLD], guest: ['lamchild', 1, BOLD] }, WEAVE = {};
// The pressed pattern of the wardrobe doors: laid flat on every upright face of the wardrobes, size in metres per repeat
const DOORLAM = { master: ['lammaster', .55, [1, .9, .7, .5, .35, .2, .1], .85], child: ['lamchild', .5, [1, .9, .7, .5, .35, .2, .1], .36], guest: ['lamchild', .5, [1, .9, .7, .5, .35, .2, .1], .36] };
function doorWeave(o, zone) {
  const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, P = g.attributes.position, v = [], k = DOORLAM[zone][3], q = [0, 1, 2].map(() => new THREE.Vector3()), n = new THREE.Vector3(), e = new THREE.Vector3(); o.updateWorldMatrix(true, false);
  for (let i = 0; i < P.count; i += 3) { q.forEach((p, j) => p.fromBufferAttribute(P, i + j).applyMatrix4(o.matrixWorld)); n.crossVectors(e.subVectors(q[1], q[0]), q[2].clone().sub(q[0])).normalize(); const flat = Math.abs(n.y) > .5, l = Math.hypot(n.x, n.z) || 1; for (const p of q) v.push((p.x * n.z - p.z * n.x) / l / k, p.y / k, flat ? 0 : 1); }
  g.setAttribute('_lam', new THREE.Float32BufferAttribute(v, 3)); o.geometry = g; weave(o.material, DOORLAM[zone]);
}
const PLAIN = { value: new THREE.Vector3(1, 1, 1) };
function weave(m, [name, strong, KEEP]) {
  const u = WEAVE[name] ||= { value: Object.assign(new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1), { needsUpdate: true }) };
  if (!u.wait) (u.wait = (async () => { while (!fine(here)) await nap(300); return again(() => L.picture(`detail/${name}.webp`, true)); })()).then(b => {
    let n = b.width, c = Object.assign(document.createElement('canvas'), { width: n, height: n }), g = c.getContext('2d', { willReadFrequently: true }), dev0 = 0; g.drawImage(b, 0, 0); let a = Float32Array.from({ length: n * n }, ((d) => (_, i) => d[i * 4] / 127.5 - 1)(g.getImageData(0, 0, n, n).data)); const maps = [];
    for (let l = 0; ; l++) {
      const dev = Math.sqrt(a.reduce((q, x) => q + x * x, 0) / a.length) || 1; dev0 ||= dev; const k = Math.min(4, Math.max(1, dev0 * (KEEP[l] || 0) / dev)), d = new Uint8Array(n * n * 4); for (let i = 0; i < a.length; i++) { d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = Math.max(0, Math.min(255, (a[i] * k + 1) * 127.5)); d[i * 4 + 3] = 255; } maps.push({ data: d, width: n, height: n });
      if (n === 1) break; const h = n / 2, q = new Float32Array(h * h); for (let y = 0; y < h; y++) for (let x = 0; x < h; x++) { const i = (y * n + x) * 2; q[y * h + x] = (a[i] + a[i + 1] + a[i + n] + a[i + n + 1]) / 4; } a = q; n = h;
    }
    const t = new THREE.DataTexture(maps[0].data, b.width, b.width); t.mipmaps = maps; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = maxAn; t.needsUpdate = true; u.value = t;
  }).catch(e => { u.wait = null; console.warn(e); });
  m.onBeforeCompile = s => { s.uniforms.weave = u; s.uniforms.weaveStrong = { value: strong }; s.uniforms.weaveColour = PLAIN; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 _lam;varying vec3 vLam;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLam=_lam;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLam;uniform sampler2D weave;uniform float weaveStrong;uniform vec3 weaveColour;').replace('#include <map_fragment>', '#include <map_fragment>\nif(vLam.z>.5)diffuseColor.rgb*=laid;').replace('void main() {', 'void main() {\nvec3 laid=weaveColour*max(0.,1.+(texture2D(weave,vLam.xy).r*2.-1.)*weaveStrong);'); };
}
// ---------- other designs for one spot of a room (spots.json): a bathroom, one wall, the pillar, the sofas. 0 is the room as rendered. A new piece is a small model with its own pictures, by day only; where it stands, today's pieces are taken out of the room's meshes (`cut`: boxes in metres x, y, height; `hide`: whole layers)
let spotN = (() => { try { return JSON.parse(localStorage.getItem('spots')) || {}; } catch { return {}; } })(), spotAt_ = {}; if (LINK) Object.assign(spotN, LINK.s);
const spotNow = q => time === 'day' && q.list.some(o => o.n === spotN[q.id]) ? spotN[q.id] : time === 'day' && q.first || 0, spotsOf = zone => SPOTLIST.filter(q => q.zone === zone), FIXED = /^(shell|hall|floor|slide|door|ceiling|glass|closed)/;
const SWING = new Set();      // door skins that come with a spot: each turns with its door
async function fetchSpots(zone) {      // what is chosen and not here yet
  await Promise.all(spotsOf(zone).map(async q => {
    const n = spotNow(q); if (!n || q.part?.n === n && q.part.z === Z[zone] ) return; if (q.next?.n === n) return q.next.ready; const d = q.list.find(o => o.n === n).dir, next = q.next = { n, env: [], wet: [] };      // already on its way: wait for it
    return next.ready = count((async () => {
    const g = await count(again(() => L.room(gltf, d))), T = {}, jobs = []; next.root = g.scene; g.scene.traverse(o => { if (!o.isMesh) return; let p = o; while (p.parent && p.parent !== g.scene) p = p.parent; const name = o.name = p.name, base = name.replace(/\d+$/, ''); o.userData.spot = true; if (base === 'leaf') (next.leaves ||= new Set()).add(p);
      if (base === 'led') { o.material = new THREE.MeshBasicMaterial({ color: '#ffe9d0' }); return; } if (base === 'metal') { next.env.push(o); return; } (next.pics ||= []).push([o, name]);
      jobs.push((T[name] ||= count(again(() => L.picture(`${d}/${pocket ? 'phone/' : ''}${name}.webp`)).then(b => { const t = new THREE.Texture(b); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAn; t.needsUpdate = true; gl.initTexture(t); b.close(); return t; }))).then(map => {
        const wet = /^(panel|hard)7$/.test(name); if ((wet || SHINE[base]) && !o.geometry.attributes.normal) { if (o.geometry.index) o.geometry = o.geometry.toNonIndexed(); o.geometry.computeVertexNormals(); }
        o.material = wet || SHINE[base] ? new THREE.MeshStandardMaterial({ color: 0, emissive: '#fff', emissiveMap: map, roughness: wet ? .3 : SHINE[base] }) : new THREE.MeshBasicMaterial({ map, side: TWO.test(base) ? 2 : 0 }); (wet ? next.wet : SHINE[base] ? next.env : []).push(o); })); });
    await Promise.all(jobs); for (const p of next.leaves || []) { const d = doors.find(d => d.name === q.swing); if (!d) continue; const h = new THREE.Group(); h.position.copy(d.o.position); p.position.sub(d.o.position); next.root.add(h); h.add(p); h.userData.d = d; SWING.add(h); } if (q.next !== next) scrap(next); else next.done = true; })()).catch(e => { if (q.next === next) q.next = null; throw e; });
  }));
}
function scrap(p) { p?.root?.traverse(o => { SWING.delete(o); if (o.isMesh) { o.geometry.dispose(); (o.material.emissiveMap || o.material.map)?.dispose(); o.material.dispose(); } }); }
function fitSpots(zone, always) {      // puts the chosen pieces in and takes today's out. Says whether the room was photographed again for its reflections
  const z = Z[zone]; if (!z?.root) return false; const L = spotsOf(zone); let changed = false;
  for (const q of L) { const n = spotNow(q); if (q.next && q.next.n !== n) { scrap(q.next); q.next = null; } if (q.part && (q.part.z !== z || q.part.n !== n && (!n || q.next?.done))) { const p = q.part; if (p.z === z) { z.root.remove(p.root); z.env = z.env.filter(o => !p.env.includes(o)); if (z.wet) z.wet = z.wet.filter(o => !p.wet.includes(o)); scrap(p); } q.part = null; changed = true; }
    if (q.next?.done && !q.part) { const p = q.part = q.next; q.next = null; p.z = z; z.root.add(p.root); z.env.push(...p.env); if (p.wet.length) (z.wet ||= []).push(...p.wet); changed = true; } }
  if (!changed) { if (always && z.root.parent) shoot(zone); return always && !!z.root.parent; }
  if (PT?.room === z.root) unpart(); for (const [o, I] of z.cuts || []) o.geometry.setIndex(I); for (const o of z.hid || []) o.visible = true; z.cuts = []; z.hid = []; const on = L.filter(q => q.part), hide = new Set(on.flatMap(q => q.hide || [])), boxes = on.flatMap(q => (q.cut || []).map(b => [b, q.keep && RegExp('^(' + q.keep + ')')])); z.root.updateMatrixWorld(true); const v = new THREE.Vector3(), B = new THREE.Box3();
  z.root.traverse(o => {
    if (!o.isMesh || o.userData.spot) return; if (hide.has(o.name)) { o.visible = false; z.hid.push(o); return; } if (FIXED.test(o.name) || !o.geometry.index) return; o.geometry.boundingBox || o.geometry.computeBoundingBox(); B.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
    const b = boxes.filter(([b, keep]) => !keep?.test(o.name) && B.min.x < b[3] && B.max.x > b[0] && B.min.z < b[4] && B.max.z > b[1] && B.min.y < b[5] && B.max.y > b[2]); if (!b.length) return;
    const P = o.geometry.attributes.position, I = o.geometry.index, inn = new Uint16Array(P.count), k = [], e = .002; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); b.forEach(([q], j) => { if (v.x > q[0] - e && v.x < q[3] + e && v.z > q[1] - e && v.z < q[4] + e && v.y > q[2] - e && v.y < q[5] + e) inn[i] |= 1 << j; }); }
    for (let i = 0; i < I.count; i += 3) { const a = I.getX(i), c = I.getX(i + 1), d = I.getX(i + 2); if (!(inn[a] & inn[c] & inn[d])) k.push(a, c, d); } if (k.length < I.count) { z.cuts.push([o, I]); o.userData.first ??= I; o.geometry.setIndex(k); }
  });
  z.rt?.dispose(); z.rt2?.dispose(); shoot(zone); if (zone === 'main' && z.time === time && z.root.parent) syncPart(); return true;
}
async function chooseSpot(q, n) {
  spotN[q.id] = n; try { localStorage.setItem('spots', JSON.stringify(spotN)); } catch {} apply(); freeze(); try { await swapping(fetchSpots(q.zone)); } catch (e) { console.error(e); q.next = null; spotN[q.id] = q.part?.n || 0; note('This design did not load. Try again.'); }
  fitSpots(q.zone); apply(); for (let i = 0; i < 4; i++) await Promise.race([new Promise(requestAnimationFrame), nap(300)]); melt(700);
}
// a desk that stands up: the layers named in options.json (`raise`) glide up
let deskUp = false, deskK = 0; const riser = () => DESIGNS[here]?.raise && design(here).raise && DESIGNS[here].raise;
function desk(now) { const zone = Object.keys(DESIGNS).find(k => DESIGNS[k].raise), z = zone && Z[zone]; if (!z?.root) return; const R = DESIGNS[zone].raise, L = z.root.children.filter(o => R.layers.includes(o.name)); if (!L.length) return; for (const o of L) o.userData.y ??= o.position.y; const set = () => { const k = deskK * deskK * (3 - 2 * deskK); for (const o of L) o.position.y = o.userData.y + R.up * k; }; if (now) { deskK = +deskUp; return set(); } let t0 = 0; const go = t => { const d = t0 ? Math.min(.05, (t - t0) / 1000) : 0; t0 = t; deskK = Math.max(0, Math.min(1, deskK + (deskUp ? d : -d) / 2.4)); set(); if (deskK !== +deskUp && z.root.parent) requestAnimationFrame(go); }; requestAnimationFrame(go); }
// a projector screen that drops from its slot in the ceiling (`screen` in options.json: x of the sheet, middle along the wall, width, top, bottom, in metres)
let scrOn = false, scrK = 0, SCR = null; const screenHere = () => !!DESIGNS[here]?.screen && !!design(here).screen;
const scrBox = () => design(SCRZONE).scr || DESIGNS[SCRZONE].screen;
function sheet() {                                                                 // white picture in a black border, black above it, a drawn evening scene, a bottom bar
  const c = document.createElement('canvas'), g = c.getContext('2d'), [, , w, top, low] = scrBox(), H = top - low; c.width = 1200; const s = c.width / w; c.height = Math.round(H * s); g.fillStyle = '#141312'; g.fillRect(0, 0, c.width, c.height);
  const iw = (w - .15) * s, ih = iw * 9 / 16, x0 = (c.width - iw) / 2, y0 = c.height - ih - .07 * s; g.save(); g.beginPath(); g.rect(x0, y0, iw, ih); g.clip(); g.translate(x0, y0); const sky = g.createLinearGradient(0, 0, 0, ih); [[0, '#24344f'], [.45, '#8d7f8f'], [.7, '#f0b889'], [1, '#f6d9ae']].forEach(q => sky.addColorStop(...q)); g.fillStyle = sky; g.fillRect(0, 0, iw, ih); g.fillStyle = '#fff1d2'; g.beginPath(); g.arc(iw * .64, ih * .56, ih * .07, 0, 7); g.fill();
  [['#a98b86', .66, .10, 2.1], ['#6d6470', .75, .08, 3.3], ['#3b3f4c', .85, .06, 4.7]].forEach(([m, h, a, f]) => { g.fillStyle = m; g.beginPath(); g.moveTo(0, ih); for (let i = 0; i <= 60; i++) g.lineTo(iw * i / 60, ih * (h - a * Math.sin(i / 60 * f * Math.PI + f) * .6 - a * .3 * Math.sin(i * .9 + f))); g.lineTo(iw, ih); g.fill(); }); g.restore();
  const m = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = maxAn; return m;
}
const SCRZONE = Object.keys(DESIGNS).find(k => DESIGNS[k].screen);
function dropScreen(now) {
  const z = SCRZONE && Z[SCRZONE]; if (!z?.root || !design(SCRZONE).screen) { SCR?.parent?.remove(SCR); return; } const [x, y, w, top, low] = scrBox(), H = top - low; if (SCR && SCR.low !== low) { SCR.parent?.remove(SCR); SCR.children[0].material.map.dispose(); SCR = null; }
  if (!SCR) { const map = sheet(), a = new THREE.Mesh(new THREE.PlaneGeometry(w, 1).translate(0, -.5, 0), new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide, toneMapped: false })), b = new THREE.Mesh(new THREE.BoxGeometry(w + .04, .035, .03), new THREE.MeshBasicMaterial({ color: '#1b1a19' })); SCR = new THREE.Group(); SCR.add(a, b); for (const o of [a, b]) o.userData.spot = true; SCR.low = low; SCR.position.set(x, top, y); SCR.rotation.y = Math.PI / 2; }
  if (SCR.parent !== z.root) z.root.add(SCR); const [a, b] = SCR.children;
  const st = (z.turn || []).filter(q => q.base !== 'metal'), go_ = design(SCRZONE).stand, ease = k => (k = Math.min(1, Math.max(0, k))) * k * (3 - 2 * k);
  const set = () => { const k = st.length ? ease((scrK - .4) / .6) : ease(scrK); for (const q of st) { const a = q.t === '131'; q.o.visible = a === scrK < .45; if (a) { q.home ||= q.o.position.clone(); const e = ease(scrK / .45); q.o.position.set(q.home.x + go_[0] * Math.min(1, e * 3), q.home.y, q.home.z + go_[1] * e); } } SCR.visible = k > 0; a.scale.y = Math.max(.001, k * H); a.material.map.repeat.y = k; b.position.y = -k * H; }; if (now) { scrK = +scrOn; return set(); }
  let t0 = 0; const go = t => { const d = t0 ? Math.min(.05, (t - t0) / 1000) : 0; t0 = t; scrK = Math.max(0, Math.min(1, scrK + (scrOn ? d : -d) / (st.length ? 5 : 3))); set(); if (scrK !== +scrOn && z.root.parent) requestAnimationFrame(go); }; requestAnimationFrame(go);
}
// ---------- sliding partition: 0 is the one in the model, as rendered, and what opens first. The others are drawn in code (partitions.js), by day only, and built when somebody picks one
const PART_ROOMS = /^(Living room|Drawing room)$/, SEEN = [[12.6, 3, 1.6], [12.4, 9.5, 1.6]]; let PT = null, partN = 0;      // the Partition menu opens with the first design
let partL = (() => { try { return localStorage.getItem('look') || ''; } catch { return ''; } })(); if (!LOOK_LIST.some(o => o.id === partL)) partL = LOOK_FIRST;      // the look of the new doors: the same one on every way of sliding
const partShown = () => time === 'day' ? partN : 0, partHere = () => !pic && here === 'main' && PART_ROOMS.test($('place').textContent);
function unpart() { if (!PT) return; PT.drop(); PT.rts.forEach(r => r.dispose()); PT = null; liftWall(); }      // a partition design brings the wall behind the lift forward: another design for that wall comes along as one piece
function liftWall() { const p = SPOTLIST.find(q => q.id === 'lift')?.part; if (p) p.root.position.z = PT ? PT.front()[3] - 5.95 : 0; }
function syncPart() {
  const z = Z.main, n = partShown(); if (!z?.root?.parent) return; if (!n || PT?.room !== z.root) unpart(); if (!n) return;
  if (!PT) { for (const p of z.slides || []) p.visible = false; const rts = SEEN.map(e => around(z, e)); const own = SPOTLIST.flatMap(q => q.part?.z === z ? [q.part.root] : []); own.forEach(o => z.root.remove(o)); PT = partitions({ THREE, root, room: z.root, env: rts.map(r => r.texture), plain: pocket, aniso: maxAn }); own.forEach(o => z.root.add(o)); PT.room = z.root; PT.rts = rts; } PT.choose(n, partL, gateOn, partTop); PT.set(part * part * (3 - 2 * part)); liftWall();
}
let gateOn = (() => { try { return localStorage.getItem('gate') !== '0'; } catch { return true; } })();      // the double door in the gap beside the lift
const partTop = 'wall';
function partGate() { gateOn = !gateOn; try { localStorage.setItem('gate', gateOn ? 1 : 0); } catch {} syncPart(); apply(); }
function partLook(id) { partL = id; try { localStorage.setItem('look', id); } catch {} syncPart(); facePart(); apply(); }
function partOption(n) { partN = n; if (n && time !== 'day') setTime('day'); else syncPart(); facePart(); apply(); }
function facePart() { sw.slides = true; settle = [Math.atan2(me.x - 12820, me.y - 5850), -.05]; }      // whoever picks doors wants to see them: they close and you turn to them
const ZH = zone => [0, 3.9, 7.5][ZONES[zone].floor];
// pictures come in three sizes: the first small ones inside the room's file (0), the phone's (1), the computer's (2). work() always fetches what you need most: the room you are in, then what you see from there, then the rest of the house
const REST = {}; let slots = 0, bringing = 0; const files = z => [...new Set(z.pics.map(p => p.file))], level = (z, f) => z.has?.get(f) ?? 1, fine = (k, v = 1) => !!Z[k]?.root?.parent && files(Z[k]).every(f => level(Z[k], f) >= v), sharp = () => work();
async function finer(zone, z, f, v) {
  z.on.add(f); try { const t = await tex(zone, f, v === 2, z.time, !(v === 1 && trip.length)); if (Z[zone] !== z || !z.root || v === 2 && zone !== here) return t.dispose(); const was_ = level(z, f); swap(z, f, t); z.has.set(f, v); if (!was_ && z.env.length && fine(zone)) { z.rt?.dispose(); z.rt2?.dispose(); shoot(zone); } } catch (e) { console.warn(e); await nap(8000); } finally { z.on.delete(f); }
}
const FR = new THREE.Frustum(), FM = new THREE.Matrix4(); function first(z, l) {      // of these pictures, the one that is in view and nearest
  if (l.length < 2) return l[0]; FR.setFromProjectionMatrix(FM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); let best = 1e9, out; for (const { o, file } of z.pics) if (l.includes(file) && o.visible) { const b = o.userData.box_ ||= new THREE.Box3().setFromObject(o), s = (FR.intersectsBox(b) ? 0 : 60) + b.distanceToPoint(cam.position); if (s < best) { best = s; out = file; } } return out || l[0];
}
async function finerSpot(p, d) { p.fine = 1; for (const n of new Set(p.pics.map(q => q[1]))) { const b = await again(() => L.picture(`${d}/${n}.webp`, true)); if (!p.z?.root?.parent) return b.close(); const t = await strip(b, true, true); if (!p.z?.root?.parent) return t.dispose(); for (const [o, k] of p.pics) if (k === n) { const m = o.material, old = m.emissiveMap || m.map; if (m.emissiveMap) m.emissiveMap = t; else m.map = t; if (old !== t) old?.dispose(); } } }
function nextJob() {
  const up = (k, v) => { const z = Z[k]; if (!z?.root?.parent || z.time !== time) return; const f = first(z, files(z).filter(f => !z.on.has(f) && (v === 2 ? f !== 'trees' && level(z, f) < 2 : level(z, f) < 1))); return f && (() => finer(k, z, f, v)); }, bring = k => !bringing && k && !(started && (trip.length || settle)) &&      /* other rooms wait until you have walked in and turned to the room */ (() => { bringing++; return load(k).finally(() => bringing--); });
  if (!here || !Z[here]?.root?.parent) return; const near = here === 'outside' ? ['main', 'lounge', 'fun', 'service', 'servant'] : ['outside', ...ZONES[here].near], missing = l => l.find(k => ZONES[k] && !Z[k] && !(REST[k] > performance.now())); let j;
  if (!started && !Z.main?.root?.parent) return; if (pocket) return pocketJob(near, missing, bring); if (trip.length && (j = up('main', 1))) return j; if (j = up(here, 1)) return j; if (!started && (j = up('main', 1))) return j;
  if (j = bring(missing(near))) return j; for (const k of near) if (j = up(k, 1)) return j; if (H.on) for (const k in Z) if (j = up(k, 1)) return j;
  if (j = up(here, 2)) return j; for (const k in Z) if (k !== here) { const z = Z[k], f = z.root?.parent && files(z).find(f => !z.on.has(f) && level(z, f) === 2); if (f) return () => finer(k, z, f, 1); }
  if (j = bring(missing(Object.keys(ZONES)))) return j; for (const k in Z) if (j = up(k, 1)) return j;
}
// phones: a page that takes too much memory is closed by the phone. The room you stand in (in the floor views: the outside) always gets the phone's pictures (1), all others start small (0). What is left of LIMIT goes to what you see, nearest first; what is out of sight goes back to small
const LIMIT = 330e6, cost = (z, f, v) => { const [w, h] = L.size(`${z.dir}/phone/${f}.webp`) || [1024, 1024]; return w * h * 16 / 3 / (v ? 1 : w >= 2048 ? 9 : 4); };
async function coarser(zone, z, f) { z.on.add(f); try { const t = asTex(await z.tiny[f]()); if (Z[zone] !== z || !z.root) return t.dispose(); swap(z, f, t); z.has.set(f, 0); } finally { z.on.delete(f); } }
function pictures() {      // every picture in the house now: its size, whether it is in view and how far away
  FR.setFromProjectionMatrix(FM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const out = [];
  for (const k in Z) { const z = Z[k], l = {}; if (!z.root?.parent || z.time !== time) continue; for (const { o, file } of z.pics) { const q = l[file] ||= { k, z, f: file, v: level(z, file), on: z.on.has(file), seen: false, d: 1e9 }; if (!o.visible) continue; const b = o.userData.box_ ||= new THREE.Box3().setFromObject(o); q.seen ||= FR.intersectsBox(b); q.d = Math.min(q.d, b.distanceToPoint(cam.position)); } out.push(...Object.values(l)); }
  return out.sort((a, b) => b.seen - a.seen || a.d - b.d);
}
const holds = l => l.reduce((n, q) => n + cost(q.z, q.f, q.v || q.on), 0);
function pocketJob(near, missing, bring) {
  const floors = H.on && !H.bye, M = floors ? 'outside' : here, P_ = pictures(), sum = holds(P_), up = q => () => finer(q.k, q.z, q.f, 1), down = q => q && (() => coarser(q.k, q.z, q.f)), spare = P_.filter(q => q.k !== M && q.v && !q.on && q.z.tiny?.[q.f]).reverse(), more = q => cost(q.z, q.f, 1) - cost(q.z, q.f, 0); let j;
  const must = P_.find(q => q.k === M && !q.v && !q.on); if (sum + (must ? more(must) : 0) > LIMIT && spare.length) return down(spare[0]); if (must) return up(must);
  if (!floors && (j = bring(missing(near)))) return j;
  if (!floors || H.dist < .8) { const q = P_.find(q => q.seen && q.k !== M && !q.v && !q.on); if (q) { if (sum + more(q) <= LIMIT) return up(q); if (j = down(spare.find(s => !s.seen))) return j; } }
  const k = started && !navigator.connection?.saveData && Object.keys(ZONES).find(k => !Z[k] && !KEPT.has(dir(k))); if (k) { KEPT.add(dir(k)); return () => L.prefetch(dir(k)) || Promise.resolve(); }      // the far rooms wait on the device, packed
}
if (pocket) setInterval(() => started && !document.hidden && work(), 500);      // you turned round or zoomed in
const KEPT = new Set(); let swept = 0, readying = false;
// The house view cuts the villa open with 4 or 5 planes, and the graphics chip needs its own program for each number. They are made while you walk in, one part of the house per frame, or the first opening stops the page
const NOTHING = new THREE.Scene(), CUTS = [0, 4, 5].map(n => Array.from({ length: n }, () => new THREE.Plane(new THREE.Vector3(0, 1, 0), 1e3)));
async function warm() {
  for (const k in Z) for (const c of CUTS) {
    const z = Z[k]; if (!z?.root?.parent || (z.warm ||= new Set()).has(c)) continue; z.warm.add(c); await Promise.race([new Promise(requestAnimationFrame), nap(300)]); if (Z[k] !== z || !z.root?.parent) continue;
    const a = gl.autoClear, p = gl.clippingPlanes; gl.autoClear = false; gl.clippingPlanes = c; try { gl.render(NOTHING, cam); gl.compile(z.root, cam, scene); } finally { gl.autoClear = a; gl.clippingPlanes = p; }
  }
}
// Nothing left to do: the sharp pictures of all rooms go onto the device one by one, not into memory. Not on a slow line, mobile data (where the phone says so) or with data saving on
async function ready() {
  if (readying) return; readying = true; try { await warm(); const n = navigator.connection; if (n && (n.saveData || n.type === 'cellular' || /2g|3g/.test(n.effectiveType))) return;
    for (const k of Object.keys(ZONES)) { const d = dir(k); if (KEPT.has('sharp ' + d)) continue; for (const p of L.sharp(d, pocket)) { while (slots || document.hidden) await nap(300); await L.keep(p); } KEPT.add('sharp ' + d); }
  } catch (e) { console.warn(e); await nap(20000); } finally { readying = false; }
}
function work() { while (slots < 4) { const j = nextJob(); if (!j) break; slots++; j().catch(e => console.warn(e)).then(() => { slots--; work(); }); } if (!slots && started) { if (!swept++) L.sweep(); ready(); } }
function swap(z, f, t) { for (const { o, file } of z.pics) if (file === f) { const m = o.material, old = m.uniforms ? m.uniforms.map.value : m.emissiveMap || m.map; if (m.uniforms) m.uniforms.map.value = t; else if (m.emissiveMap) m.emissiveMap = t; else m.map = t; if (old !== t) old.dispose(); } }
async function recolour(zone, tell = () => {}) {      // same room, pictures of another time of the day. Computers change a room in one go, phones picture by picture to save memory
  const z = Z[zone], t = time; if (!z) return; await z.ready; if (Z[zone] === z && z.dir !== dir(zone)) return remake(zone); if (Z[zone] !== z || z.time === t) return; const files = [...new Set(z.pics.map(p => p.file))]; let n = 0; const one = f => tex(zone, f, false, t).then(m => { tell(++n / files.length); return [f, m]; }), ok = () => Z[zone] === z && time === t;
  if (phone) { for (const f of files) { const [, m] = await one(f); if (!ok()) return m.dispose(); swap(z, f, m); } } else { const all = await Promise.all(files.map(one)); if (!ok()) return all.forEach(a => a[1].dispose()); all.forEach(a => swap(z, ...a)); }
  z.time = t; z.big = false; await fetchSpots(zone).catch(console.error); if (!ok()) return; z.rt?.dispose(); z.rt2?.dispose(); fitSpots(zone, true); if (zone === 'main') syncPart(); return true;
}
// from one time of the day to the next the old picture lies over the view and melts away once the new one is complete. Whoever walks or looks round meanwhile is not held up: it goes at once
let veiled = '', veilOff = 0; const stance = () => [me.x, me.y, me.z, yaw, pitch, zoom, pic, H.on, innerWidth].join();
function freeze() {
  clearTimeout(veilOff); const v = $('veil'), still = $('still'), src = pic && still.naturalWidth ? still : gl.domElement, W = gl.domElement.width, h = gl.domElement.height; if (src !== still) frame(performance.now());
  if (v.hidden || v.style.opacity === '0') { v.width = W; v.height = h; const w = src.naturalWidth || W, q = src.naturalHeight || h, k = Math.max(W / w, h / q); v.getContext('2d').drawImage(src, (W - w * k) / 2, (h - q * k) / 2, w * k, q * k); }
  v.style.transition = 'none'; v.style.opacity = 1; v.hidden = false; veiled = stance();
}
function melt(ms) { const v = $('veil'); if (v.hidden) return; veiled = ms > 300 ? veiled : ''; clearTimeout(veilOff); void v.offsetWidth; v.style.transition = `opacity ${ms}ms ${ms > 300 ? 'ease-in-out' : 'linear'}`; v.style.opacity = 0; veilOff = setTimeout(() => { v.hidden = true; v.width = v.height = 1; veiled = ''; }, ms + 60); }
const nap = ms => new Promise(r => setTimeout(r, ms));
async function setTime(t) {
  if (t === time) return; freeze(); time = t; for (const b of $('time').children) b.setAttribute('aria-pressed', b.dataset.t === t); clock(); apply(); if (pic) { show(); $('still').decode().catch(() => {}).then(() => time === t && pic && melt(1100)); } stills(); const bar = k => { if (time === t) { $('thin').hidden = k >= 1; $('thin').style.transform = `scaleX(${k})`; } }; bar(.02);
  try {
    const first = here; await recolour(first, k => bar(Math.max(.02, k * (first === 'outside' ? 1 : .6)))); if (time !== t) return; light(); if (first !== 'outside') await recolour('outside', k => bar(.6 + k * .4)); if (time !== t) return; bar(1); shoot('outside'); mirror(); if (Z[first]?.root) shoot(first); if (!pic) { for (let i = 0; i < 4; i++) await Promise.race([new Promise(requestAnimationFrame), nap(300)]); if (time !== t) return; melt(1100); await nap(1100); if (time !== t) return; } sharp(here, true);
    for (const k of Object.keys(Z)) if (time === t && await recolour(k) && Z[k]?.root) shoot(k);
  } catch (e) { console.error(e); bar(1); melt(200); if (time === t) { $('msg').textContent = 'This time of the day did not load. Try again.'; } }
}
function light() { const T = TIMES[time]; SKY = scene.background = sky(time); HAZE.set(T.haze); for (const m of [PANE, ...panes]) { m.color.set(T.pane[0]); m.opacity = T.pane[1]; } dim.children.forEach(m => m.material.color.set(T.room)); dusk(); was = ''; }
const dusk = () => Z.outside?.root?.traverse(o => { const m = o.isMesh && o.material; if (m && m.isMeshBasicMaterial && m.map) m.color.setScalar(TIMES[time].out || 1); });      // eyes open up outside after sunset
async function remake(zone) {      // the same room in another design. The old one stays standing until the new one is complete
  const z = Z[zone]; if (!z) return; await z.ready; if (Z[zone] !== z || !z.root || z.dir === dir(zone)) return; const mine = doors.filter(d => d.zone === zone), out = l => l.forEach(d => { const i = doors.indexOf(d); if (i >= 0) doors.splice(i, 1); }); delete Z[zone]; await load(zone);
  if (!Z[zone]?.root?.parent) { out(doors.filter(d => d.zone === zone && !mine.includes(d))); Z[zone] = z; const o = DESIGNS[zone].list.find(o => (o.times ? `${zone}/options/${o.dir || o.n}` : zone) === z.dir); if (o) chosen[zone] = o.n; apply(); return false; }
  for (const d of doors) { const o = d.zone === zone && mine.find(m => m.name === d.name && m !== d); if (o) { d.a = o.a; d.way = o.way; d.on = o.on; } } out(mine); wipe(z); if (here === zone) sharp(zone, true); return true;
}
async function choose(n) {
  const zone = here, l = DESIGNS[zone]?.list || [], c = l.find(o => o.n === n && (!o.times || o.times.includes(time))) || l.find(o => o.n === n); if (!c || c === design(zone)) return; chosen[zone] = n; try { localStorage.setItem('designs', JSON.stringify(chosen)); } catch {} apply(); if (c.times && !c.times.includes(time)) return setTime(c.times[0]);
  freeze(); const q = at && c.at?.[cur]; if (q) Object.assign(me, { x: q[0] * 1000, y: q[1] * 1000 });      // the usual standing place is inside this design's wardrobe
  await swapping(remake(zone)); for (let i = 0; i < 4; i++) await Promise.race([new Promise(requestAnimationFrame), nap(300)]); if (design(zone) === c) melt(700);
}
function wipe(z) { if (PT?.room === z.root) unpart(); for (const q of SPOTLIST) if (q.part?.z === z) q.part = null; root.remove(z.root); z.root.traverse(o => { if (o.isMesh) { o.geometry.dispose(); const m = o.material; (m.uniforms ? m.uniforms.map.value : m.emissiveMap || m.map)?.dispose(); m.dispose(); const i = panes.indexOf(m); if (i >= 0) panes.splice(i, 1); } }); z.rt?.dispose(); z.rt2?.dispose(); }
function drop(zone) { const z = Z[zone]; if (!z?.root) return; wipe(z); for (let i = doors.length; i--;) if (doors[i].zone === zone) doors.splice(i, 1); if (RIDE) { const f = ['main', 'lounge', 'fun'].indexOf(zone); if (f >= 0) RIDE.floors[f] = null; } delete Z[zone]; }
const pm = new THREE.PMREMGenerator(gl), WOOD = new THREE.Color('#3a271a');
function shoot(zone) {                                                              // photograph the room once from its middle; metal and polished things reflect that. Bathrooms get their own, from inside the bathroom
  const z = Z[zone], b = Object.values(VIEWS).find(v => v.zone === zone && /bath|powder/i.test(v.name)); z.rt = around(z, ZONES[zone].eye); z.rt2 = z.wet && b && around(z, [b.at[0], b.at[1], ZH(zone) + 1.7], /powder/i.test(b.name));
  z.env.forEach(o => { o.material.envMap = z.rt.texture; o.material.envMapIntensity = o.material.metalness > .5 ? 1.25 : /^metal/.test(o.name) ? .2 : .5; o.material.needsUpdate = true; });
  for (const o of z.rt2 ? z.wet : []) { o.material.envMap = z.rt2.texture; o.material.envMapIntensity = 1.6; o.material.needsUpdate = true; }
}
function around(z, e, closed) {      // closed: a room without a window, whose door belongs to the part next to it. Dark wood stands where the door is
  const out0 = closed && Z.outside?.root, back = scene.background; if (closed) { scene.background = WOOD; if (out0) out0.visible = false; }
  const live = z.env.filter(o => o.visible && (o.material.metalness > .5 || /^glass/.test(o.name))); live.forEach(o => o.visible = false); const others = root.children.filter(c => c !== z.root && c !== Z.outside?.root && c.visible); others.forEach(c => c.visible = false);
  const rt = new THREE.WebGLCubeRenderTarget(pocket ? 128 : 256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), cc = new THREE.CubeCamera(.05, 60, rt); cc.position.set(e[0], e[2], e[1]); scene.add(cc);
  dim.visible = false; const lamps = []; z.root.traverse(o => { const k = o.isMesh && BRIGHT[o.name.replace(/\d+$/, '')]; if (k && o.material.color) lamps.push([o.material.color, o.material.color.clone(), k]); }); lamps.forEach(([c, , k]) => c.multiplyScalar(k)); cc.update(gl, scene); lamps.forEach(([c, old]) => c.copy(old));   // real lamps are far brighter than a picture can hold, which is what makes metal sparkle
  const out = pm.fromCubemap(rt.texture); rt.dispose(); scene.remove(cc); others.forEach(c => c.visible = true); live.forEach(o => o.visible = true); if (closed) { scene.background = back; if (out0) out0.visible = true; }
  return out;
}
let here = null;
const zoneAt = (x, y, z) => { for (const k in ZONES) for (const b of ZONES[k].boxes) if (x > b[0] && x < b[3] && y > b[1] && y < b[4] && z > b[2] && z < b[5]) return k; return 'outside'; };
function enter(k) {
  if (k === here) return; here = k; const want = new Set([k, 'outside', ...(k === 'outside' ? (pocket ? ['main', 'lounge', 'service', 'fun', 'servant'].filter(z => ZONES[z]) : Object.keys(ZONES)) : ZONES[k].near)]);
  load(k).then(() => k === 'outside' && load('main')).then(work); if (pocket && !H.on) for (const n in Z) if (!want.has(n)) drop(n); work();
}

// ---------- walking: only walls stop you; the eye is high enough to pass over furniture. Doors open as you come near
const EYE = 1.9, me = { x: 0, y: 0, z: 0 }; let eye = EYE, zoom = 1, yaw = 0, pitch = 0, goal = null, down = null, cur = 'front', pic = false, at = true; const keys = new Set(), sw = { slides: false, closed: false };
const LEVEL = [0, 3900, 7500, 10955];
// the servant room and toilet: while their inside is not baked (no `servant` in zones.json) both doors stay shut and nothing offers to go in
const CLOSED = ZONES.servant ? [] : HOUSE.rooms.filter(r => r.name.startsWith('Servant')).map(r => r.r.map((v, i) => v + (i < 2 ? -210 : 210))); HOUSE.rooms = HOUSE.rooms.filter(r => ZONES.servant || !r.name.startsWith('Servant')).concat({ name: 'Store', f: 1, z: 2250, r: [7550, 100, 9350, 2250], look: [1, 0] });      // the store on the stair landing, half a floor up
// places outdoors the model file has no stop for. bare: no realistic picture of it yet
for (const [k, v] of Object.entries({ roof: { name: 'Roof', floor: 3, z: 10.955, at: [6.6, 9.4, -2.5, -.1] }, roof2: { name: 'Roof, towards the front', floor: 3, z: 10.955, at: [5.2, 8.2, 2.9, -.08] }, side: { name: 'Side yard', floor: 0, z: -.28, at: [18.1, 15.4, .12, .02] }, side2: { name: 'Side yard, from the back', floor: 0, z: -.28, at: [19.2, -1.6, 2.72, .04] }, alley: { name: 'Side alley', floor: 0, z: -.17, at: [-1.15, 12.9, -.06, .02] }, yard: { name: 'Back yard', floor: 0, z: -.24, at: [-1.2, -1.7, -1.62, .1] }, porch: { name: 'Front door', floor: 0, z: -.288, at: [8.8, 19.7, 0, .03] }, cars: { name: 'Carport', floor: 0, z: -.285, at: [6.1, 20.2, .78, .02] }, garden: { name: 'Garden', floor: 0, z: -.28, at: [18.2, 18.95, 1.15, .03] }, walkin: { name: 'Master walk-in', zone: 'master', floor: 1, at: [1.0, 12.6, -2.35, -.12] }, walkin2: { name: 'Master walk-in, mirror and shoes', zone: 'master', floor: 1, at: [3.9, 15.2, .75, -.14] }, passage: { name: 'Master passage', zone: 'master', floor: 1, at: [3.2, 10.6, -.75, -.12] },
  cdress: { name: "Children's dressing", zone: 'child', floor: 1, at: [12.6, 9.5, .95, -.12] }, gdress: { name: 'Guest dressing', zone: 'guest', floor: 2, at: [3.1, 9.2, -.75, -.12] }, store: { name: 'Store', zone: 'service', floor: 1, z: 2.25, at: [9.1, 1.95, 1.0, -.12] } })) VIEWS[k] ||= { zone: 'outside', bare: true, ...v };
const SPOT = { back: [12.7, 5.45, 0, .09], front: [5.5, 28.2, -.2, .12] };      // starting spots on foot that differ from where the render was taken: inside the living room itself, and clear of the tree in front
function view(k) { const v = VIEWS[k], q = design(v.zone)?.at?.[k] || SPOT[k] || v.at; cur = k; stand(q[0] * 1000, q[1] * 1000, v.z !== undefined ? v.z * 1000 : LEVEL[v.floor] - (k === 'terrace' ? 75 : k === 'front' ? 290 : 0), q[2], q[3], v.zone); at = true; show(); }
const standAt = q => { const [x, y, z, a, p, f] = q.v; pic = false; stand(x, y, z, a, p, q.zone); zoom = f; size(); show(); };
addEventListener('hashchange', () => { if (shared()) location.reload(); });
function stand(x, y, z, a, p, zone) { Object.assign(me, { x, y, z }); eye = z / 1000 + EYE; yaw = a; settle = null; pitch = p; goal = null; trip = []; zoom = 1; size(); if (!Z[zone]) here = null; enter(zone); at = false; }
const FLOORS = ['Ground floor', 'First floor', 'Second floor', 'Roof'], NAMES = { Living: 'Living room', Drawing: 'Drawing room', Puja: 'Puja room', Powder: 'Powder room', 'Powder (second floor)': 'Powder room', 'Master closet': 'Master walk-in', "Children's dress": "Children's dressing", 'Guest dress': 'Guest dressing' }, named = n => NAMES[n] || n.replace('toilet', 'bathroom');
const group = k => VIEWS[k].name.split(',')[0], ROOMS = HOUSE.rooms.filter(r => r.name !== 'Front door').map(r => r.name === 'Terrace' ? Object.assign(r, { top: 7.425 }) : r).concat(CAB ? [0, 1, 2].map(f => ({ name: 'Lift', f, r: [7550, 2450, 9350, 4200] })) : [], { name: 'Stairs', f: 0, r: [4900, 100, 7350, 5700] }, { name: 'Side yard', f: 0, top: -.28, r: [15900, -2900, 20750, 16300] }, { name: 'Side alley', f: 0, top: -.17, r: [-1950, 100, -650, 14000] }, { name: 'Back yard', f: 0, top: -.24, r: [-1950, -2900, 5800, -650] }, { name: 'Front door', f: 0, top: 1.4, r: [7000, 16400, 10200, 20300] }, { name: 'Carport', f: 0, top: 3, r: [-1950, 16400, 6000, 20300] }, { name: 'Garden', f: 0, top: -.28, r: [10300, 16400, 20750, 20300] }, { name: 'Roof', f: 3, top: 10.955, r: [100, 100, 10100, 14150] }).map(r => ({ ...r, name: named(r.name), v: Object.keys(VIEWS).filter(k => group(k) === named(r.name) && VIEWS[k].floor === r.f) }));
// phones: the map and the controls fold into round buttons. The map stays as you left it from room to room; the time and the controls fold when the view is tapped. On computers the time is a small list at the top right
const small = matchMedia('(max-width:860px),(max-height:560px)'), fold = (k, on) => { document.body.classList.toggle(k, on); $({ map: 'where', when: 'now', ctl: 'more' }[k]).setAttribute('aria-expanded', on); was = ''; };
function dock() { if (small.matches) { $('sw').prepend($('ang')); $('more').before($('when')); } else { $('msg').before($('ang')); $('bar').before($('when')); } fold('ctl', false); fold('when', false); }
$('where').onclick = () => { const on = !document.body.classList.contains('map'); fold('ctl', false); fold('map', on); }; $('more').onclick = () => { const on = !document.body.classList.contains('ctl'); if (on) { fold('map', false); matShut(); } fold('ctl', on); }; $('all').onclick = () => { fold('ctl', false); house(true); };
$('full').hidden = !document.fullscreenEnabled; $('full').onclick = () => { fold('ctl', false); document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}); }; addEventListener('fullscreenchange', () => { const on = !!document.fullscreenElement; $('full').setAttribute('aria-pressed', on); $('full').lastChild.textContent = on ? 'Leave full screen' : 'Full screen'; });
// no realistic picture to show here: the kitchen has new ones by day only, and a room showing another design has none
const noPic = () => SPOTLIST.some(q => q.zone === here && spotNow(q) && q.rooms.includes($('place').textContent)) || PT && partHere() || /^(Living|Drawing|Dining|Puja|Parents|Family lounge|Guest bedroom)/.test($('place').textContent) || $('place').textContent === 'Kitchen' || /walk-in|passage|dressing/i.test($('place').textContent) || DESIGNS[here]?.own && $('place').textContent === DESIGNS[here].room || DESIGNS[here]?.room && design(here).n !== (DESIGNS[here].first ?? design(here).n);
function say() { const q = busy && swaps && !pic, w = !q && here && !Z[here]?.root?.parent, n = w ? Math.round(share(here) * 100) : busy && Math.round(done / busy * 100); $('msg').textContent = w ? `Loading this room, ${n}%` : riding() ? 'The lift is moving.' : inCab(me.x, me.y) ? 'Choose a floor.' : pic ? innerWidth < innerHeight ? 'Realistic render. Turn the phone sideways to see it larger.' : 'Realistic render, a still picture from this spot.' : inKitchen() ? (touch ? 'Tap' : 'Click') + ' a cupboard, a drawer or the fridge to open it.' : HINT; $('thin').hidden = !w && !q || started < 1; $('thin').style.transform = `scaleX(${Math.max(q ? .04 : 0, n / 100)})`; $('head').classList.toggle('w', !!w); if (w && (innerWidth < 1181 || small.matches)) $('floor').textContent = `Loading, ${n}%`; else if (q) $('floor').textContent = small.matches ? `Loading, ${n}%` : `Loading the new design, ${n}%`; else if (started) $('floor').textContent = 'Facing ' + facing(); }
const storey = () => me.z > 9000 ? 3 : me.z > 5700 ? 2 : me.z > 2000 ? 1 : 0;
function show() {
  const name = pic || at ? group(cur) : nameHere(), like = Object.keys(VIEWS).filter(k => group(k) === name && (VIEWS[k].zone === here));
  $('place').textContent = name; { const d_ = WARD[name]; $('ward').hidden = !d_; if (d_) $('ward').href = 'wardrobes/#' + d_ + '-1'; } $('rooms').setAttribute('aria-label', 'See all floors. You are here: ' + name); document.querySelectorAll('#ang button').forEach(b => { b.hidden = like.length < 2 || !like.includes(b.dataset.v); b.setAttribute('aria-current', at && b.dataset.v === cur); }); document.querySelectorAll('#pins button').forEach(b => b.setAttribute('aria-current', ROOMS[b.dataset.r].name === name && +b.dataset.f === storey()));
  $('pic').setAttribute('aria-pressed', pic); $('pic').lastChild.textContent = pic ? 'Back to 3D' : 'Realistic render'; if (pic) { $('still').src = `${pics()}blender-${cur}.webp${V}`; $('still').alt = 'Realistic render: ' + VIEWS[cur].name; } $('still').hidden = !pic; picker(); $('climb').hidden = pic || !/^(Roof|Terrace)$/.test(name); $('climb').lastChild.textContent = small.matches ? name === 'Roof' ? 'To the terrace' : 'To the roof' : name === 'Roof' ? 'Down to the terrace' : 'Up to the roof'; apply(); say();
}
function nameHere() { if (me.z > 9000) return 'Roof'; if (inCab(me.x, me.y) && me.y < 4200) return 'Lift'; const f = me.z > 5700 ? 2 : me.z > 2000 ? 1 : 0, r = HOUSE.rooms.find(r => r.f === f && me.x >= r.r[0] && me.x <= r.r[2] && me.y >= r.r[1] && me.y <= r.r[3]); return r && r.name !== 'Front door' ? named(r.name) : here === 'outside' ? me.y > 20600 ? 'Lane' : me.x > 15900 && me.y < 16300 ? 'Side yard' : me.y < 0 ? 'Back yard' : me.x < 0 && me.y < 14400 ? 'Side alley' : me.x > 10300 && me.y > 16300 ? 'Garden' : me.x < 7000 ? 'Carport' : 'Front door' : me.x > 4900 && me.x < 7350 && me.y < 4650 ? 'Stairs' : ZONES[here]?.name || 'Villa 26'; }
const inKitchen = () => here === 'service' && $('place').textContent === 'Kitchen' && CABS.length > 0;
function apply() {      // a switch belongs to the house, so rooms that load later follow it too
  for (const k in Z) for (const c of Z[k].shut) c.visible = sw.closed; $('slides').lastChild.textContent = partWays() ? 'Partition' : (sw.slides ? 'Open' : 'Close') + ' partition'; $('closed').lastChild.textContent = (sw.closed ? 'Open' : 'Close') + (DESIGNS[here] && design(here).blinds ? ' blinds' : ' curtains');
  const cab = !pic && inCab(me.x, me.y); $('cars').hidden = !PARK || pic || time !== 'day' || here !== 'outside' || storey() > 0; if (PARK) { $('cars').lastChild.textContent = 'Vehicles'; if ($('cars').hidden) PARK.open = false; parkMenu(); if (PARK.want && here === 'outside' && Z.outside?.root) { PARK.want = false; park(); } } $('slides').hidden = pic || cab || !partHere(); $('closed').hidden = pic || cab || !Z[here]?.shut.length; { const on = !pic && !cab && started && !!MATS?.rooms[Z[here]?.dir]; $('mats3').hidden = !on; if (!on && matOn) matMode(false); } $('share').hidden = pic || cab || !started; { const on = CABS.some(c => c.go); $('cabs').hidden = pic || !inKitchen(); $('cabs').lastChild.textContent = (on ? 'Shut' : 'Open') + ' cupboards'; $('cabs').setAttribute('aria-pressed', on); } options(); $('pic').hidden = cab || !havePics || noPic(); for (const k in sw) $(k).setAttribute('aria-pressed', sw[k] && !(k === 'slides' && partWays()));
}
const WARD = { 'Master walk-in': 'closet', 'Master passage': 'passage', "Children's dressing": 'child', 'Guest dressing': 'guest', "Parents' bedroom": 'parents' };      // places whose wardrobe has its own designs on the wardrobe page
const sets_ = q => SPOTLIST.filter(o => o.zone === q.zone && o.rooms.some(r => q.rooms.includes(r))).length > 1 || q.zone === 'main'; let optOpen = false, optAt = '', optKeep = 0, held = null;      // the panel opens only with its button; it closes with the button, Escape, a click beside it, or when you walk into another room
// which of these places you look at: the panel opens on it, until you pick another one yourself. That choice holds until you walk on or turn away
const middle = E => { const c = E.q?.cut?.[0], l = E.q?.look; return c ? [(c[0] + c[3]) / 2, (c[1] + c[4]) / 2] : l && [l[0] - 2.5 * Math.sin(l[2]), l[1] - 2.5 * Math.cos(l[2])]; };
const off = E => { const m = middle(E); if (!m) return 9; const a = Math.atan2(me.x / 1000 - m[0], me.y / 1000 - m[1]) - yaw; return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); };
function ahead(sets, p) { if (held || sets.length < 2) return; const best = sets.reduce((a, b) => off(b) < off(a) ? b : a), now = sets.find(e => e.id === spotAt_[p]); if (best !== now && off(best) < .6 && (!now || off(best) < off(now) - .12)) spotAt_[p] = best.id; }
function hold() { held = { t: performance.now(), x: me.x, y: me.y, yaw, p: $('place').textContent }; }
let looked = 0; function lookOut(t) {
  if (t - looked < 350) return; looked = t; if (held) { if (t - held.t < 1500 || settle) Object.assign(held, { x: me.x, y: me.y, yaw }); else if (held.p !== $('place').textContent || Math.hypot(me.x - held.x, me.y - held.y) > 1500 || Math.abs(Math.atan2(Math.sin(yaw - held.yaw), Math.cos(yaw - held.yaw))) > .8) held = null; }
  if (!held && !pic && !H.on && !settle && !goal && ($('opt').sets || []).length > 1 && document.activeElement?.tagName !== 'SELECT') options();
}
const PART_NOW = 'Fluted glass, 6 doors';
function options() {      // the designs to choose from: only by day, and only while you stand in the room they belong to. Evening and night show the first one
  const p = $('place').textContent, d = DESIGNS[here]; let l = null, now, at_, of = 'Design: ';
  if (optOpen && optAt !== p) { if (performance.now() < optKeep) optAt = p; else optOpen = false; } $('slides').setAttribute('aria-expanded', !!partMenu()); if (partOpen) return;
  if (pic || time !== 'day') ; else if (d && p === d.room && (d.screen || d.list.some(o => o.n !== d.list[0].n))) { at_ = 'n'; now = design(here).n; l = d.list.filter((o, i, a) => a.findIndex(q => q.n === o.n) === i).map(o => ({ n: o.n, name: o.name, label: o.short ? 'New: ' + o.short.toLowerCase() : 'Option ' + (o.tag || o.n) })); }
  // every place of the room that has other designs, by name side by side
  const S = pic || time !== 'day' ? [] : SPOTLIST.filter(q => q.zone === here && q.rooms.includes(p) && Z[here]?.root).sort((a, b) => (b.rooms[0] === p) - (a.rooms[0] === p)), sets = [...(l ? [{ id: at_, name: of.slice(0, -2), l, now, at_ }] : []), ...S.map(q => ({ id: q.id, name: q.name, q, at_: 's', now: spotNow(q), l: [...(q.lead ? [{ n: 0, name: q.today }] : []), ...q.list, ...(q.first || q.lead ? [] : [{ n: 0, name: q.today || "Today's design" }])].map((o, i) => ({ ...o, label: q.lead ? 'Option ' + 'ABC'[i] : sets_(q) ? (o.n ? o.tag || String(o.n) : 'Original') : 'Option ' + (i + 1) })) }))]; if (!pic && time === 'day' && here === 'main' && p === 'Living room' && Z.main?.turn) sets.push({ id: 'ceil', name: 'Ceiling', at_: 'c', now: ceilV() + 1, l: [{ n: 1, name: 'Two black tracks', label: 'Option A' }, { n: 2, name: '2 ft boxes', label: 'Option B' }, { n: 3, name: 'Boxes on the whole ceiling', label: 'Option C' }, { n: 4, name: '53 cm boxes', label: 'Option D' }, { n: 5, name: '43 cm boxes', label: 'Option E' }, { n: 6, name: '36 cm boxes', label: 'Option F' }] }); ahead(sets, p); let k_ = Math.max(0, sets.findIndex(e => e.id === spotAt_[p])); const E = sets[k_]; if (E) ({ l, now, at_ } = E); if (E) of = E.name + ': ';
  $('des').hidden = !l; $('opt').hidden = !l || !optOpen; $('des').setAttribute('aria-expanded', !!l && optOpen); if (!l) { $('opt').sets = null; return; } const lift_ = at_ === 'n' && riser(), scr_ = at_ === 'n' && screenHere(), key = [here, p, E.id, now, sets.length, small.matches, lift_ && deskUp, scr_ && scrOn, at_ === 'n' && d.sets && JSON.stringify(setN)].join(); if ($('opt').dataset.k === key) return; $('opt').dataset.k = key; was = ''; $('opt').classList.remove('part', 'sets'); $('opt').style.left = '';
  if (at_ === 'n' && d.sets && design(here).short) {      // a room with settings: one line for each, any mix goes
    const row = (name, l) => `<div class="row tops" role="group" aria-label="${name}"><span>${name}</span>${l.map(([a, on, t, f]) => `<button type="button" ${a} aria-pressed="${on}"${f ? ` aria-label="${f}" title="${f}"` : ''}>${t}</button>`).join('')}</div>`;
    $('opt').classList.add('part', 'sets'); $('opt').innerHTML = row('Colour', d.list.filter(o => o.short).map(o => [`data-n="${o.n}"`, o.n === now, o.short, o.name])) + d.sets.map(q => row(q.name, q.of.map((t, i) => [`data-set="${q.k}" data-v="${i}"`, setV(q.k) === i, t]))).join('') + (d.list.some(o => !o.short) ? row('Earlier', d.list.filter(o => !o.short).map(o => [`data-n="${o.n}"`, false, o.tag, `Option ${o.tag}: ${o.name}`])) : '') + (lift_ ? `<div class="more"><button type="button" data-up role="switch" aria-checked="${deskUp}"><i></i>Desk raised</button></div>` : ''); $('opt').sets = sets; $('opt').k = k_; return;
  }
  $('opt').innerHTML = (sets.length > 1 ? `<div class="tabs" role="group" aria-label="Places in this room">${sets.map(e => `<button type="button" data-go="${e.id}" aria-pressed="${e === E}">${e.q?.tab || e.name}</button>`).join('')}</div>` : '') + `<p>${of}<b>${l.find(o => o.n === now).name}</b></p>` + (l.length > 1 ? l : []).map(o => `<button type="button" data-${at_}="${o.n}" aria-pressed="${o.n === now}" aria-label="${o.full || o.label}: ${o.name}" title="${o.name}">${o.label}</button>`).join('') + (lift_ ? `<button type="button" data-up aria-pressed="${deskUp}">${deskUp ? 'Lower desk' : 'Raise desk'}</button>` : '') + (scr_ ? `<button type="button" data-scr aria-pressed="${scrOn}">${scrOn ? 'Raise screen' : 'Lower screen'}</button>` : ''); $('opt').sets = sets; $('opt').k = k_; const tab_ = $('opt').querySelector('.tabs [aria-pressed=true]'); if (tab_) tab_.parentNode.scrollLeft = tab_.offsetLeft - (tab_.parentNode.clientWidth - tab_.offsetWidth) / 2;
}
// the partition: one button in the bar opens this small menu. It closes with the same button, Escape, or when you leave the room
let partOpen = false; const partWays = () => !pic && time === 'day' && Z.main?.root && partHere();
function partMenu() {
  const T = $('opt'), p = $('place').textContent, now = partShown(); if (partOpen && (partOpen !== p || !partWays())) { partOpen = false; T.dataset.k = ''; } if (!partOpen) return false;
  const key = ['part', p, now, partL, gateOn, partTop, sw.slides, small.matches, innerWidth].join(), way = DESIGN_LIST.find(o => o.n === now); $('des').setAttribute('aria-expanded', false); T.hidden = false; T.sets = null; if (T.dataset.k === key) return true; T.dataset.k = key; was = '';
  const left = T.querySelector('.looks')?.scrollTop, name = LOOK_LIST.find(o => o.id === partL).name; T.classList.add('part');
  T.innerHTML = `<div class="row"><button type="button" data-shut>${sw.slides ? 'Open' : 'Close'} doors</button>${DESIGN_LIST.map(o => `<button type="button" data-p="${o.n}" aria-pressed="${o.n === now}" aria-label="Partition ${o.n}: ${o.name}" title="${o.name}">${o.n}. ${o.short}</button>`).join('')}</div>${way ? `<p><b>${name}</b>, ${way.short.toLowerCase()}, ${way.sub}</p>` : ''}`
    + (way && LOOK_LIST.length > 1 ? `<div class="looks">${[...new Set(LOOK_LIST.map(o => o.level))].reverse().flatMap(v => LOOK_LIST.filter(o => o.level === v)).map(o => `<button type="button" data-l="${o.id}" aria-label="${o.name}" title="${o.name}" aria-pressed="${o.id === partL}"><img src="partition/looks/${o.id}.webp" width="900" height="600" loading="lazy" alt=""></button>`).join('')}</div>` : '')
    + `<div class="more">${way ? `<button type="button" data-gate role="switch" aria-checked="${gateOn}"><i></i>Door by the lift</button>` : `<p><b>${PART_NOW}</b></p>`}<a href="partition/">Sizes and details</a></div>`;
  const row = T.querySelector('.looks'), on = row?.querySelector('[aria-pressed=true]'); if (row) row.scrollTop = left ?? 0; if (row && left === undefined && on.offsetTop + on.offsetHeight > row.clientHeight) row.scrollTop = on.offsetTop + on.offsetHeight - row.clientHeight + 6;
  T.style.left = small.matches ? '' : Math.max(28, Math.min($('slides').getBoundingClientRect().left, innerWidth - 240 - T.offsetWidth)) + 'px'; return true;
}
function slide() { sw.slides = !sw.slides; if (sw.slides && here === 'main' && me.x > 9700 && me.y > 5980 && me.y < 8000 && Math.abs(yaw) < .8) me.y = 5300; apply(); }      // stay on the living room side when the partition closes in front of you
function shutPart(focus) { partOpen = false; $('opt').dataset.k = ''; options(); if (focus) (small.matches ? $('more') : $('slides')).focus({ preventScroll: true }); }
const openMenu = () => !H.on && !$('opt').hidden, shutMenu = focus => { if (partOpen) return shutPart(focus); optOpen = false; options(); if (focus) (small.matches ? $('more') : $('des')).focus({ preventScroll: true }); };
addEventListener('keydown', e => { if (e.key === 'Escape' && openMenu()) shutMenu(true); });
addEventListener('click', e => { if (openMenu() && e.target !== gl.domElement && !e.target.closest('#opt,#des,#slides')) shutMenu(); }, true);
$('des').onclick = () => { fold('ctl', false); optOpen = partOpen || !optOpen; optAt = $('place').textContent; if (partOpen) shutPart(); options(); if (optOpen) $('opt').querySelector('[aria-pressed=true]')?.focus({ preventScroll: true }); };
$('opt').onpointerdown = hold; $('opt').onclick = e => { const b_ = e.target.closest('button'), T = $('opt'), p = $('place').textContent; if (!b_) return; if ('shut' in b_.dataset) { slide(); T.querySelector('[data-shut]')?.focus({ preventScroll: true }); return; } if (b_.dataset.l) { partLook(b_.dataset.l); T.querySelector(`[data-l="${b_.dataset.l}"]`)?.focus({ preventScroll: true }); return; } if ('gate' in b_.dataset) { partGate(); T.querySelector('[data-gate]')?.focus({ preventScroll: true }); return; }
  hold(); if (b_.dataset.set) { const k = b_.dataset.set, v = +b_.dataset.v; setTurn(k, v); T.querySelector(`[data-set="${k}"][data-v="${v}"]`)?.focus({ preventScroll: true }); return; } if (b_.dataset.go) { const E = T.sets.find(e => e.id === b_.dataset.go); spotAt_[p] = E.id; optKeep = performance.now() + 1500; if (E.q?.look) { const [x, y, a, b] = E.q.look; freeze(); stand(x * 1000, y * 1000, LEVEL[ZONES[here].floor], a, b, here); requestAnimationFrame(() => melt(600)); } options(); T.querySelector(`[data-go="${E.id}"]`)?.focus({ preventScroll: true }); return; }
  if (b_.dataset.scr !== undefined) { scrOn = !scrOn; const [x, y] = DESIGNS[SCRZONE].screen; settle = [Math.atan2(me.x - x * 1000, me.y - y * 1000), .02]; options(); dropScreen(); T.querySelector('[data-scr]')?.focus({ preventScroll: true }); return; }
  if (b_.dataset.up !== undefined) { deskUp = !deskUp; options(); desk(); T.querySelector('[data-up]')?.focus({ preventScroll: true }); return; } if (b_.dataset.c) { setCeil(+b_.dataset.c - 1); T.querySelector(`[data-c="${b_.dataset.c}"]`)?.focus({ preventScroll: true }); return; } if (b_.dataset.s !== undefined) { const q = T.sets[T.k].q, n = +b_.dataset.s; if (n !== spotNow(q)) chooseSpot(q, n); T.querySelector(`[data-s="${n}"]`)?.focus({ preventScroll: true }); return; }
  const q = e.target.closest('button')?.dataset.p; if (q !== undefined) { partOption(+q); $('opt').querySelector(`[data-p="${q}"]`)?.focus({ preventScroll: true }); return; } const n = +e.target.closest('button')?.dataset.n; if (n) { choose(n); $('opt').querySelector(`[data-n="${n}"]`)?.focus({ preventScroll: true }); } };
const over = o => { if (!o.shot) { o.shot = new Image(); o.shot.onload = () => was = ''; o.shot.src = o.plan + V; } return o.shot.naturalWidth && o.shot; };      // the small plan shows the chosen design too
const shutPark = focus => { PARK.open = false; parkMenu(); if (focus) (small.matches || !document.body.classList.contains('ctl') ? $('more') : $('cars')).focus({ preventScroll: true }); };      // closes with its cross, Escape, a tap on the view or any other button, Details too: both lists use the same place
if (PARK) { addEventListener('click', e => { if (PARK.open && e.target.isConnected && e.target !== gl.domElement && !e.target.closest?.('#park,#cars')) shutPark(); }, true); addEventListener('keydown', e => { if (e.key === 'Escape' && PARK.open) shutPark(true); }); $('park').onclick = e => { if (e.target.closest('.x')) shutPark(true); };
  $('cars').onclick = () => { fold('ctl', false); PARK.open = !PARK.open; parkMenu(); }; $('park').onchange = e => { const s = e.target.dataset.slot; if (!s) return; choosePark(s, e.target.value); $('park').querySelector(`[data-slot="${s}"]`)?.[PARK.hand ? 'blur' : 'focus']({ preventScroll: true }); }; $('park').onpointerdown = () => { PARK.hand = true; }; $('park').onkeydown = e => { PARK.hand = false; if (e.key !== 'Escape') e.stopPropagation(); if (e.key === 'Escape') { e.stopPropagation(); shutPark(true); } }; }
$('cabs').onclick = cabAll; $('closed').onclick = () => { sw.closed = !sw.closed; apply(); }; $('slides').onclick = () => { if (!partWays()) return slide(); fold('ctl', false); if (partOpen) return shutPart(true); optOpen = false; partOpen = $('place').textContent; if (!partN) partOption(1); options(); $('opt').querySelector('button')?.focus({ preventScroll: true }); };
let havePics = false; const pics = () => 'stills/' + (time === 'day' ? '' : time + '/'); function stills() { const t = time; fetch(pics() + 'blender-back.webp', { method: 'HEAD' }).then(r => { if (t !== time) return; havePics = r.ok; $('pic').hidden = !r.ok || inCab(me.x, me.y) || noPic(); if (!r.ok && pic) { pic = false; show(); } }); } stills();      // no button until the pictures of this time are rendered
if (have.length > 1) { $('time').innerHTML = have.map(t => `<button type="button" data-t="${t}" aria-pressed="${t === time}">${SUN[t]}${TIMES[t].label}</button>`).join(''); clock(); $('time').onclick = e => { const t = e.target.closest('button')?.dataset.t; if (t) { fold('when', false); $('now').focus({ preventScroll: true }); setTime(t); } }; $('now').onclick = () => { const on = !document.body.classList.contains('when'); if (on && small.matches) { fold('ctl', false); fold('map', false); } fold('when', on); };
  addEventListener('click', e => { if (document.body.classList.contains('when') && e.target !== gl.domElement && !$('when').contains(e.target)) fold('when', false); }); addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('when')) { fold('when', false); $('now').focus({ preventScroll: true }); } }); }      // no choice until a second time is finished
let telling = 0; const tell = t => { $('tell').textContent = t; $('tell').hidden = false; clearTimeout(telling); telling = setTimeout(() => $('tell').hidden = true, 3200); };
const linkHere = () => { const r = (x, n = 3) => +x.toFixed(n), d = DESIGNS[here] && design(here), s = SPOTLIST.filter(q => q.zone === here && spotN[q.id] !== undefined).map(q => `${q.id}.${spotNow(q)}`); return `${location.origin}${location.pathname}#at=${[here, r(me.x, 0), r(me.y, 0), r(me.z, 0), r(Math.atan2(Math.sin(yaw), Math.cos(yaw))), r(pitch), r(zoom)].join('/')}${d ? '&d=' + d.n : ''}${s.length ? '&s=' + s.join() : ''}`; };
$('share').onclick = async () => { fold('ctl', false); const url = linkHere(), name = $('place').textContent; if (touch && navigator.share) { try { await navigator.share({ title: 'Villa 26, ' + name, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(url); tell('Link copied. It opens on this exact view.'); } catch { prompt('Copy this link:', url); } };
// ---------- close-ups: with "Materials" on, a tap on a surface shows what it is and a sharp picture at true size. materials/ holds, per finished room, the material of every triangle (villa26-options/closeups)
let matOn = false, matAt = null; const LABELS = {}; let MATS = null; L.get('materials/index.json').then(r => r.json()).then(j => { MATS = j; apply(); }).catch(() => {});
const labels = d => LABELS[d] ||= L.get(`materials/${MATS.rooms[d]}`).then(r => r.json()).catch(e => { delete LABELS[d]; throw e; });
const matShut = () => { $('mat').hidden = $('big').hidden = true; matAt = null; };
function matMode(on) { matOn = on; document.body.classList.toggle('mats', on); $('mats3').setAttribute('aria-pressed', on); $('matx').hidden = !on; if (on) { labels(Z[here].dir).catch(() => {}); tell((touch ? 'Tap' : 'Click') + ' a wall, door, floor or cupboard to see its material.'); } else { matShut(); $('tell').hidden = true; } }
async function matTap() {
  const seen = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; }, hit = ray.intersectObject(root, true).find(h => (h.object.userData.mat || !/^(glass|leaf|trees|glow)/.test(h.object.name)) && seen(h.object)); if (!hit) return matShut();
  const o = hit.object, z = Object.values(Z).find(z => { for (let p = o; p; p = p.parent) if (p === z.root) return true; }), none = () => { matShut(); tell('No close-up for this yet.'); }; if (!z || !MATS.rooms[z.dir]) return none();
  let l; try { l = await labels(z.dir); } catch { return tell('This did not load. Try again.'); } if (!matOn) return;
  const g = o.geometry, I = o.userData.first, n = ((I || g.index)?.count ?? g.attributes.position.count) / 3, q = l.parts[o.parent && o.parent !== z.root && o.parent.name === o.name ? `${o.name}_${o.parent.children.indexOf(o) + 1}` : o.name]; if (!o.userData.mat && (!q || q[0] !== n)) return none();
  let k = -1, at = 0, face = hit.faceIndex; if (I) { const { a, b, c } = hit.face; for (face = 0; face < n && !(I.getX(face * 3) === a && I.getX(face * 3 + 1) === b && I.getX(face * 3 + 2) === c); face++); }      // the page cut openings into this part: find the triangle in the part as it was made
  if (!o.userData.mat) for (let i = 0; i < q[1].length; i += 2) if (face < (at += q[1][i + 1])) { k = q[1][i]; break; } const id = o.userData.mat || l.names[k], m = MATS.mats[id]; if (!m) return none();
  matAt = id; $('mat').querySelector('h3').textContent = m.n; const [a, b] = $('mat').querySelectorAll('p'); a.textContent = m.w; b.textContent = m.s; $('mat').querySelector('.pic').hidden = !m.cm; const i = $('mat').querySelector('img'), src = f => `materials/pics/${id}${f}.webp?s=${m.h}`; if (m.cm) i.src = src('-s'); i.alt = $('big').querySelector('img').alt = 'Close-up: ' + m.n; $('big').dataset.src = src(''); $('big').querySelector('p').textContent = `${m.n}. The picture is ${m.cm} cm wide in the house.`; $('mat').querySelector('figcaption').textContent = `${m.cm} cm across`; $('tell').hidden = true; $('mat').hidden = false;
}
$('mats3').onclick = () => { fold('ctl', false); matMode(!matOn); }; $('matx').onclick = () => matMode(false); $('mat').querySelector('.x').onclick = matShut; $('mat').querySelector('.pic').onclick = () => { const i = $('big').querySelector('img'); i.src = $('mat').querySelector('img').src; const f = new Image(), s = $('big').dataset.src; f.onload = () => { if ($('big').dataset.src === s) i.src = s; }; f.src = s; $('big').hidden = false; $('big').querySelector('button').focus({ preventScroll: true }); };
$('big').onclick = () => { $('big').hidden = true; $('mat').querySelector('.pic').focus({ preventScroll: true }); }; addEventListener('keydown', e => { if (e.key !== 'Escape' || !matOn) return; if (!$('big').hidden) $('big').click(); else if (!$('mat').hidden) matShut(); else matMode(false); });
$('climb').onclick = () => view(storey() === 3 ? 'terrace' : 'roof');
$('pic').onclick = () => { fold('ctl', false); if (!pic) cur = nearest(); pic = !pic; sw.slides = sw.closed = false; view(cur); };
const nearest = () => Object.entries(VIEWS).filter(([, v]) => !v.bare).map(([k, v]) => { const t = Math.atan2(Math.sin(v.at[2] - yaw), Math.cos(v.at[2] - yaw)); return [(v.zone === here ? 0 : 20) + Math.abs(LEVEL[v.floor] - me.z) / 400 + Math.hypot(v.at[0] - me.x / 1000, v.at[1] - me.y / 1000) + Math.abs(t), k]; }).sort((a, b) => a[0] - b[0])[0][1];
const MOVE = { ArrowUp: [1, 0], KeyW: [1, 0], ArrowDown: [-1, 0], KeyS: [-1, 0], KeyA: [0, -1], KeyD: [0, 1] };
addEventListener('keydown', e => { if (H.on || pic) return; if ((MOVE[e.code] || /Arrow(Left|Right)/.test(e.code)) && !e.metaKey && !e.ctrlKey) { keys.add(e.code); goal = null; trip = []; begin(); e.preventDefault(); } });
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
const el = gl.domElement, ray = new THREE.Raycaster();
const pts = new Map(); let gap = 0; const spread = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y); }, near = f => { if (H.on) H.dist = clamp(H.dist * f, .35, 1.3); else { zoom = clamp(zoom * f, .35, 1.25); size(); } };
el.addEventListener('pointerdown', e => { pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); el.setPointerCapture?.(e.pointerId); document.body.classList.add('drag'); if (pts.size > 1) { gap = spread(); down = null; } else down = { x: e.clientX, y: e.clientY, far: 0 }; });
el.addEventListener('pointermove', e => { const p = pts.get(e.pointerId); if (!p) return; p.x = e.clientX; p.y = e.clientY; if (pts.size > 1) { const g = spread(); near(gap / g); gap = g; return; } if (!down) return; const dx = e.clientX - down.x, dy = e.clientY - down.y; down.far += Math.abs(dx) + Math.abs(dy); down.x = e.clientX; down.y = e.clientY; if (trip.length) return; if (H.on) { H.az -= dx * .005; H.tilt = 0; H.el = clamp(H.el + dy * .004, H.f === ALL ? .12 : .5, 1.5); } else { yaw += dx * .004; pitch = clamp(pitch + dy * .004, -1.3, 1.3); } });
const letgo = e => { pts.delete(e.pointerId); if (!pts.size) document.body.classList.remove('drag'); }; el.addEventListener('pointercancel', e => { letgo(e); down = null; });
addEventListener('wheel', e => { const T = !e.ctrlKey && e.target.closest?.('#opt,#sw,#park'), row = T && e.target.closest('.tabs'); if (T) { if (row && row.scrollWidth > row.clientWidth && Math.abs(e.deltaY) > Math.abs(e.deltaX)) { row.scrollLeft += e.deltaY; e.preventDefault(); } return; }      // a list scrolls by itself
  e.preventDefault(); near(Math.exp(e.deltaY * .002)); }, { passive: false });   // scroll or pinch looks closer instead of scaling the page
el.addEventListener('pointerup', e => {
  letgo(e); if (!down) return; const tap = down.far < 8, list = document.body.classList.contains('when'); down = null; if (list) fold('when', false); if (!tap || list) return; if (document.body.classList.contains('ctl')) return fold('ctl', false); if (openMenu()) return shutMenu(); if (PARK?.open) return shutPark(); ray.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), cam);
  if (H.on) { if (H.f === ALL) { if (H.k < .95) return; const on = y => ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -y), new THREE.Vector3());      // from above: the roof, then the terrace, then the ground around the house
    const p = on(LEVEL[3] / 1000), t = on(7.425), g = on(-.28), place = n => into(ROOMS.find(r => r.name === n)); if (p && p.x > 0 && p.x < 10.2 && p.z > 0 && p.z < (p.x < 4.8 ? 16.3 : 14.3)) { view('roof'); if (top(p.x * 1000, p.z * 1000)) { me.x = p.x * 1000; me.y = p.z * 1000; at = false; show(); } house(false); } else if (t && t.x > 10.2 && t.x < 16.3 && t.z > -.1 && t.z < 16.4) place('Terrace'); else if (g && !behind(g)) { const r = ROOMS.find(r => r.f === 0 && r.top !== undefined && g.x * 1000 > r.r[0] && g.x * 1000 < r.r[2] && g.z * 1000 > r.r[1] && g.z * 1000 < r.r[3]); if (r) into(r); } return; } const p = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -LEVEL[H.f] / 1000), new THREE.Vector3()), r = p && ROOMS.find(r => r.f === H.f && p.x * 1000 > r.r[0] && p.x * 1000 < r.r[2] && p.z * 1000 > r.r[1] && p.z * 1000 < r.r[3]); if (r && H.k > .95) into(r); return; }
  if (riding()) return; if (RIDE?.ready && inCab(me.x, me.y)) { const p = CAB.panelInside, q = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(1, 0, 0), -CAB.cabin.x[1]), new THREE.Vector3()), f = q && [0, 1, 2].map(f => [Math.hypot(q.z - p.buttons[f][0], q.y - LEVEL[RIDE.f] / 1000 - p.buttons[f][1]), f]).sort((a, b) => a[0] - b[0])[0]; if (f && f[0] < .055) return call(f[1]); }
  if (matOn && drawn === 1) return matTap();
  if (trip.length || drawn < 1) return; const h = ray.intersectObject(root, true).find(h => !/^(glass|leaf|trees|curtain|closed)/.test(h.object.name) && h.object.visible && h.object.parent.visible); if (h && /^cab/.test(h.object.name) && cabTap(h)) return; if (h && storey() === 2 && h.point.x > 10.4 && h.point.x < 11.2 && h.point.z > 4.6 && h.point.z < 5.4 && h.point.y > 7.55) return view('roof'); if (h) { walkTo(h.point.x * 1000, h.point.z * 1000); begin(); } });
const walkTo = (x, y) => { const [[a, b], ...next] = route(x, y); goal = { x: a, y: b, d: 1e9, t: 0, next }; };
function size() { gl.setSize(innerWidth, innerHeight); const p = gl.getPixelRatio(); U.res.value.set(innerWidth * p, innerHeight * p); mir.setSize(innerWidth * p * .6 | 0, innerHeight * p * .6 | 0); cam.aspect = innerWidth / innerHeight; cam.fov = (innerWidth < innerHeight ? 78 : 62) * zoom; cam.updateProjectionMatrix(); H.move = true; } addEventListener('resize', size);
const TOP = { floor: [[150, 550, 9650, 13700], [150, 13000, 4250, 15700]], boxes: [[-250, 100, 280, 1400], [-250, 2800, 280, 4000], [-250, 11230, 280, 12430], [7350, 2250, 9550, 4400]] };      // the roof: stay half a metre from every edge, and walk round the white boxes and the lift box
const top = (x, y) => TOP.floor.some(q => x >= q[0] && x <= q[2] && y >= q[1] && y <= q[3]) && !TOP.boxes.some(q => x > q[0] - 250 && x < q[2] + 250 && y > q[1] - 250 && y < q[3] + 250);
const isServant = d => { const m = (d.hinge + d.other) * 500, [x, y] = d.axis === 'x' ? [d.at * 1000, m] : [m, d.at * 1000]; return CLOSED.some(q => x > q[0] - 60 && x < q[2] + 60 && y > q[1] - 60 && y < q[3] + 60); };
function inside(dx, dy) {      // in the cabin and its doorway the cabin's own walls count
  const C = CAB.cabin, r = 210, d = CAB.landingDoors.x, open = RIDE.k > .72 && !riding(), door = x => open && x > d[0] * 1000 + r && x < d[1] * 1000 - r, ox = me.x, oy = me.y, free = (x, y) => y > C.y[1] * 1000 - r ? door(x) : x > C.x[0] * 1000 + r && x < C.x[1] * 1000 - r && y > C.y[0] * 1000 + r;
  if (dy < 0 && me.y > 3800 && open) dx += clamp(CAB.landingDoors.middle * 1000 - me.x, -Math.abs(dy), Math.abs(dy)) * .6;
  if (free(me.x + dx, me.y)) me.x += dx; if (free(me.x, me.y + dy)) me.y += dy; me.z = LEVEL[RIDE.f] + (me.y < 4180 ? 12 : 0); return Math.hypot(me.x - ox, me.y - oy);
}
const doorway = (x, y) => RIDE?.ready && RIDE.k > .72 && Math.abs(me.z - LEVEL[RIDE.f]) < 400 && y > 4000 && y < 4700 && Math.abs(x - CAB.landingDoors.middle * 1000) < 190;
function step(dx, dy) { const ox = me.x, oy = me.y, oz = me.z; if (RIDE?.ready && (inCab(ox, oy) || doorway(ox, oy) && (dy < 0 || oy < 4640) || doorway(ox + dx, oy + dy))) return inside(dx, dy); if (me.z > 9000) { if (top(me.x + dx, me.y)) me.x += dx; if (top(me.x, me.y + dy)) me.y += dy; me.z = LEVEL[3]; return Math.hypot(me.x - ox, me.y - oy); } HOUSE.step(me, dx, dy); if (oz > 2200 && oz < 2600 && me.z < 2000 && me.x > 7300 && me.x < 7600 && me.y < 1150) me.z = 2250; if (parked(me.x, me.y, me.z) && !parked(ox, oy, oz)) for (const [a, b] of [[0, dy], [ox < 0 && Math.abs(dy) > Math.abs(dx) ? Math.hypot(dx, dy) : dx, 0]]) { Object.assign(me, { x: ox, y: oy, z: oz }); HOUSE.step(me, a, b); if (Math.hypot(me.x - ox, me.y - oy) > .01 && !parked(me.x, me.y, me.z)) break; }      /* along a parked vehicle; in the alley round it, on the side of the house */ if (!isFinite(me.z) || parked(me.x, me.y, me.z) && !parked(ox, oy, oz) || CLOSED.some(q => me.x > q[0] - 150 && me.x < q[2] + 150 && me.y > q[1] - 150 && me.y < q[3] + 150) && !CLOSED.some(q => ox > q[0] - 150 && ox < q[2] + 150 && oy > q[1] - 150 && oy < q[3] + 150) || (PT ? here === 'main' && me.z < 500 && me.y !== oy && PT.blocks(me.x / 1000, oy / 1000, (me.y + Math.sign(me.y - oy) * 250) / 1000) : sw.slides && here === 'main' && me.z < 500 && me.x > 9700 && (oy - 5980) * (me.y - 5980) <= 0)) Object.assign(me, { x: ox, y: oy, z: oz }); return Math.hypot(me.x - ox, me.y - oy); }

// ---------- the drawing: the villa's own measurements as lines on paper. It is what you see while something is loading
const CUT = 2.28, ink = new THREE.Scene(), caps = []; ink.background = PAPER;
const flat = (pos, mat) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); return new (mat.isLineBasicMaterial ? THREE.LineSegments : THREE.Mesh)(g, mat); };
const LINE = new THREE.LineBasicMaterial({ color: '#1d2326' }), FINE = new THREE.LineBasicMaterial({ color: '#1d2326', transparent: true, opacity: .3 }), FACE = new THREE.MeshBasicMaterial({ color: PAPER, side: 2, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }), SLATE = new THREE.MeshBasicMaterial({ color: '#39434a', side: 2 });
const EDGE = [0, 1, 1, 3, 3, 2, 2, 0, 4, 5, 5, 7, 7, 6, 6, 4, 0, 4, 1, 5, 2, 6, 3, 7], SIDE = [0, 1, 3, 0, 3, 2, 4, 6, 7, 4, 7, 5, 0, 4, 5, 0, 5, 1, 2, 3, 7, 2, 7, 6, 0, 2, 6, 0, 6, 4, 1, 5, 7, 1, 7, 3], WALL = /white|stone|flute|grey|boundary/;
const BOXES = [...HOUSE.boxes, { f: 2, m: 'white', x0: 10100, x1: 10300, y0: 14350, y1: 16350, z0: 7300, z1: 7425 }, { f: 0, m: 'door', x0: 8200, x1: 9400, y0: 14330, y1: 14386, z0: 0, z1: 2956 }];      // the floor's edge between two walls, plastered over on the real house; the shut front door
const SOLID = BOXES.filter(b => b.m !== 'glass' && b.m !== 'hedge'), SKIN = m => /white|flute|ceiling|under/.test(m) ? 'white' : m;
function creases(b, line, seam) {      // the villa is measured in boxes. Of a box's twelve edges only those are drawn where the house really turns or changes material, not where two boxes lie flat beside each other. seam: flat with the storey below or above, only drawn when a storey is shown alone
  const near = SOLID.filter(o => o.x0 < b.x1 + 20 && o.x1 > b.x0 - 20 && o.y0 < b.y1 + 20 && o.y1 > b.y0 - 20 && o.z0 < b.z1 + 20 && o.z1 > b.z0 - 20);
  for (const [a, u, v] of [['x', 'y', 'z'], ['y', 'x', 'z'], ['z', 'x', 'y']]) for (const i of [0, 1]) for (const j of [0, 1]) {
    const U = b[u + i], W = b[v + j], lo = b[a + 0], hi = b[a + 1], by = near.filter(o => o[u + 0] < U + 13 && o[u + 1] > U - 13 && o[v + 0] < W + 13 && o[v + 1] > W - 13), cuts = [...new Set([lo, hi, ...by.flatMap(o => [o[a + 0], o[a + 1]]).filter(t => t > lo && t < hi)])].sort((p, q) => p - q);
    for (let n = 1; n < cuts.length; n++) {
      if (cuts[n] - cuts[n - 1] < 12) continue; const t = (cuts[n] + cuts[n - 1]) / 2, at = (du, dv) => by.filter(o => o[a + 0] < t && o[a + 1] > t && (o === b ? (du < 0) === !!i && (dv < 0) === !!j : o[u + 0] < U + du && o[u + 1] > U + du && o[v + 0] < W + dv && o[v + 1] > W + dv)), q = [at(-12, -12), at(12, -12), at(12, 12), at(-12, 12)], full = q.filter(o => o.length);
      if (full.length === 4) continue; const flat = full.length === 2 && !(q[0].length && q[2].length) && !(q[1].length && q[3].length) && full[0].some(o => full[1].some(p => SKIN(o.m) === SKIN(p.m)));
      const to = flat ? full.flat().some(o => o.f !== b.f) ? seam : null : line; if (to) for (const w of [cuts[n - 1], cuts[n]]) { const c = { [a]: w, [u]: U, [v]: W }; to.push(c.x / 1000, c.z / 1000, c.y / 1000); }
    }
  }
}
const INK = [0, 1, 2, 3].map(f => {
  const line = [], fine = [], face = [], seam = [], top = [], y = LEVEL[f] / 1000 + CUT - .004, lid = (a, b, c, d) => top.push(a, y, b, c, y, d, c, y, b, a, y, b, a, y, d, c, y, d);
  for (const b of BOXES) if (b.f === f && b.m !== 'hedge') { const c = [0, 1, 2, 3, 4, 5, 6, 7].map(i => [i & 1 ? b.x1 : b.x0, i & 4 ? b.z1 : b.z0, i & 2 ? b.y1 : b.y0].map(v => v / 1000)); if (b.m === 'glass') EDGE.forEach(i => fine.push(...c[i])); else if (b.m === 'floor') creases(b, fine); else creases(b, line, seam); if (b.m !== 'glass') SIDE.forEach(i => face.push(...c[i])); if (WALL.test(b.m) && b.z0 / 1000 < y && b.z1 / 1000 > y) lid(b.x0 / 1000, b.y0 / 1000, b.x1 / 1000, b.y1 / 1000); }
  const g = new THREE.Group(); g.add(flat(face, FACE), flat(line, LINE), flat(fine, FINE), flat(seam, LINE)); g.children[3].visible = false; ink.add(g); if (f < 3) { if (CAB) { const [a, b] = CAB.cabin.x, [c, d] = CAB.cabin.y; lid(7.55, 2.45, a, 4.2); lid(b, 2.45, 9.35, 4.2); lid(a, 2.45, b, c); lid(a, d, b, 4.2); } else lid(7.55, 2.45, 9.35, 4.2); caps[f] = flat(top, SLATE); caps[f].visible = false; scene.add(caps[f]); } return g;       // caps close the cut walls and the lift shaft
});

// ---------- the whole house: everything above the chosen floor lifts off and you look down into the furnished rooms
const H = { on: false, k: 0, f: 0, want: 0, open: 1, az: .27, el: .95, dist: 1, y: 0, bye: false }, floorZones = f => Object.keys(ZONES).filter(z => z !== 'outside' && ZONES[z].floor === f), ALL = 3, BASE = [0, 3.9, 7.5, 4.4], whole = f => f === ALL || floorZones(f).every(z => Z[z]?.root?.parent);
$('tabs').innerHTML = [ALL, 2, 1, 0].map(f => { const [a, b] = FLOORS[f].split(' '); return f === ALL ? `<button type="button" data-f="${f}" aria-label="Whole villa"><s>Whole villa</s><i>Villa</i></button>` : `<button type="button" data-f="${f}" aria-label="${FLOORS[f]}">${a}<s> ${b}</s></button>`; }).join('') + '<button type="button" class="out" id="out">Outside</button>';
$('pins').innerHTML = ROOMS.map((r, i) => `<button type="button" data-r="${i}" data-f="${r.f}" class="${/Utility|Pantry/.test(r.name) ? 'bare' : ''}" ${r.v[0] ? `data-v="${r.v[0]}"` : ''}>${r.label || r.name}</button>`).join('');
$('ang').innerHTML = Object.keys(VIEWS).map(k => `<button type="button" data-v="${k}" aria-label="Stand here: ${VIEWS[k].name}" title="${VIEWS[k].name}"></button>`).join('');
$('ang').onclick = e => { const k = e.target.dataset?.v; if (k) { pic = false; view(k); } };
$('pins').onclick = e => { const r = e.target.dataset?.r; if (r) into(ROOMS[r]); };
$('tabs').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'out') { view('front'); house(false); } else pick(+b.dataset.f); };
const pins = [...document.querySelectorAll('#pins button')];
function pick(f) { H.want = f; H.tilt = f === ALL ? .62 : H.el < .8 ? .95 : 0; const below = f === 1 ? ['main', 'service'] : []; if (pocket && f !== ALL) for (const z in Z) if (z !== 'outside' && ZONES[z].floor !== f && !below.includes(z)) drop(z); (f === ALL ? ['lounge'] : [...floorZones(f), ...below]).forEach(load);      // from the first floor you look down into the living room and the store      // the lounge holds the front balcony
  document.querySelectorAll('#tabs [data-f]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.f === f)); }
function into(r) { if (r.name === 'Lift') { if (!RIDE.ready) return; Object.assign(RIDE, { f: r.f, go: null, k: 0 }); stand(8450, 3330, LEVEL[r.f] + 12, Math.PI, -.03, ['main', 'lounge', 'fun'][r.f]); show(); } else if (r.v.length) view(r.v[0]); else { const [x0, y0, x1, y1] = r.r, long = y1 - y0 > x1 - x0, z = r.z ?? LEVEL[r.f], cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; let look = r.look, x = cx, y = cy, best = 0;      // no set viewpoint: stand at the end of the room with the longest free view down it
    for (const d of [1, -1]) { let k = (long ? y1 - y0 : x1 - x0) / 2 - 450; const at = k => long ? [cx, cy - d * k] : [cx - d * k, cy]; while (k > 0 && HOUSE.hits(...at(k), z)) k -= 100; let f = k; while (f > -9000 && !HOUSE.hits(...at(f), z)) f -= 100; if (k > 0 && k - f > best) { best = k - f; look = long ? [0, d] : [d, 0]; [x, y] = at(k); } }
    stand(x, y, z, Math.atan2(-look[0], -look[1]), -.1, zoneAt(x / 1000, y / 1000, z / 1000 + 1.2)); show(); } house(false); }
function house(on) {
  const first = !started; if (on) { if (matOn) matMode(false); begin(); if (pic) { pic = false; show(); } H.on = true; H.bye = false; Object.assign(H, { f: H.k ? H.f : first || here === 'outside' && storey() !== 2 ? ALL : storey(), az: .27, el: .95, dist: 1 }); trip = []; goal = null; pick(H.k ? H.want : H.f); }
  else { H.want = H.f === ALL && here === 'outside' && storey() !== 2 ? ALL : storey(); H.bye = true; if (!Z[here]?.root) { const h = here; here = null; enter(h); } }
  $('menu').hidden = !on; $('rooms').hidden = $('bar').hidden = on; $('when').hidden = on || have.length < 2; $('rooms').setAttribute('aria-expanded', on); $(on ? 'shut' : small.matches ? 'all' : 'rooms').focus({ preventScroll: true });
}
$('rooms').onclick = $('see').onclick = () => house(true); $('shut').onclick = () => house(false); addEventListener('keydown', e => { if (e.key === 'Escape' && H.on && !H.bye) house(false); });
const pose = { p: new THREE.Vector3(), q: new THREE.Quaternion(), m: new THREE.Matrix4(), t: new THREE.Vector3() }, UP = new THREE.Vector3(0, 1, 0);
function fly(dt) {
  if (H.tilt) { H.el += (H.tilt - H.el) * Math.min(1, dt * 4); if (Math.abs(H.tilt - H.el) < .01) H.tilt = 0; }      // the closed villa is seen from lower down, so its walls show too                                                                    // blends the camera between standing in a room and looking down on the house
  if (H.bye && H.f === H.want && H.open > .99) H.on = H.bye = false;
  const v = calm ? 99 : 1; H.k = clamp(H.k + (H.on ? 1 : -1) * v * dt / 1.7, 0, 1); H.open = H.f === ALL && H.want !== ALL ? 0 : clamp(H.open + (H.f === H.want ? 1 : -1) * v * dt / .55, 0, 1); if (!H.open) H.f = H.want; H.y += (BASE[H.f] - H.y) * Math.min(1, dt * 6);
  if (!H.k) { H.y = BASE[H.f]; if (cam.view) { cam.clearViewOffset(); size(); } return; }
  const e = ease(H.k), tall = innerWidth < innerHeight, fov = tall ? 45 : 30, h = Math.tan(fov * Math.PI / 360), W = innerWidth, side = tall ? 0 : Math.min(260, W * .2), d = Math.max(12.2 / h, (tall ? 11.8 : 13.6) / (h * (W - side) / innerHeight)) * H.dist * 1.1; pose.t.set(8.4, H.y, 8.6);
  pose.p.set(Math.cos(H.el) * Math.sin(H.az), Math.sin(H.el), Math.cos(H.el) * Math.cos(H.az)).multiplyScalar(d).add(pose.t); pose.q.setFromRotationMatrix(pose.m.lookAt(pose.p, pose.t, UP)); H.up = (d * Math.sin(H.el) + 7) * e * ease(H.open);
  cam.position.lerp(pose.p, e); cam.quaternion.slerp(pose.q, ease(clamp(H.k * 2.1, 0, 1)));      // turns level only near the floor, so you never look at empty air on the way
  cam.fov = lerp((tall ? 78 : 62) * zoom, fov, e); cam.near = .05 + e * 4; cam.far = 90 + e * 160; cam.setViewOffset(W, innerHeight, -side / 2 * e, (tall ? 24 : 0) * e, W, innerHeight); cam.updateMatrixWorld();
}
const plane = (x, y, z, c) => new THREE.Plane(new THREE.Vector3(x, y, z), c);
const HAZE = new THREE.Color('#c9dae9'), back = new THREE.Color();
function drawHouse() {
  const e = ease(H.k), m = 70 * (1 - ease(clamp(H.k * 1.5, 0, 1))), c = LEVEL[H.f] / 1000 + CUT, full = whole(H.f), plot = [plane(1, 0, 0, 1.9 + m), plane(-1, 0, 0, 20.9 + m), plane(0, 0, 1, 3.12 + m), plane(0, 0, -1, 20.6 + 70 * (1 - ease(clamp(H.k * 4, 0, 1))))];      // the garden is trimmed to the plot, like a model on its base
  root.traverseVisible(o => { if (o.material?.uniforms) o.material.uniforms.on.value = 0; }); const set = (f, land) => { for (const z in Z) if (Z[z].root) Z[z].root.visible = f(z); Z.outside?.root?.traverse(o => { if (o.isMesh) o.visible = /^(garden|trees|door)/.test(o.name) === land; }); };
  scene.background = back.lerpColors(HAZE, PAPER, clamp(H.k * 2, 0, 1)); const quarters = H.f === 0 && Z.servant?.root, only = re => Z.outside?.root?.traverse(o => { if (o.isMesh) o.visible = re.test(o.name); });
  set(z => z === 'outside', true); Z.outside?.root?.traverse(o => { if (/^trees/.test(o.name) || quarters && o.name === 'gardenroom') o.visible = false; }); gl.clippingPlanes = plot; gl.render(scene, cam); gl.autoClear = false; scene.background = null;
  if (quarters) { only(/^gardenroom$/); gl.clippingPlanes = [...plot, plane(0, -1, 0, CUT + .3 * (1 - e))]; gl.render(scene, cam); }      // on the ground floor the roof of the servant quarters comes off too
  // the rest:      // garden first, whole; then the house up to the cut
  { scene.background = null; Z.outside?.root?.traverse(o => { if (o.isMesh) o.visible = /^trees/.test(o.name); }); gl.clippingPlanes = [plot[0], plot[1], plane(0, 0, 1, -.2 + m), plot[3]]; gl.render(scene, cam); gl.clippingPlanes = plot; }      // no slices of the neighbour's palms behind the house
  if (H.f === ALL) { set(() => true, false); dims(); dim.visible = true; gl.render(scene, cam); dim.visible = false; gl.autoClear = true; gl.clippingPlanes = []; scene.background = SKY; Z.outside?.root?.traverse(o => { if (o.isMesh) o.visible = true; }); return; }      // closed, roof on, with the servant quarters behind it
  set(z => z === 'outside' || ZONES[z].floor < H.f || ZONES[z].floor === H.f && full, false); caps[H.f].visible = H.up > .05; gl.clippingPlanes = [...plot, plane(0, -1, 0, c)]; gl.render(scene, cam); caps[H.f].visible = false; if (RIDE?.ready) { const y = LEVEL[H.f] / 1000 + CAB.cabin.ceiling - .02; alone(() => { RIDE.group.visible = true; gl.clippingPlanes = [plane(0, -1, 0, y)]; gl.render(scene, cam); }); RIDE.group.visible = false; }
  if (!full) { ink.background = null; INK.forEach((g, f) => { g.visible = f === H.f; g.children[3].visible = true; }); gl.render(ink, cam); INK.forEach(g => { g.visible = true; g.children[3].visible = false; }); ink.background = PAPER; }
  if (c + H.up < cam.position.y + 3 || H.k < .5) { set(() => true, false); root.position.y = H.up; gl.clippingPlanes = [...plot, plane(0, 1, 0, -c - H.up)]; gl.render(scene, cam); root.position.y = 0; root.updateMatrixWorld(true); }
  gl.autoClear = true; gl.clippingPlanes = []; scene.background = SKY; set(() => true, true); Z.outside?.root?.traverse(o => { if (o.isMesh) o.visible = true; });
}
const spot = new THREE.Vector3();
function label() { if (H.on) point(needles[1], -compass(H.az));
  const on = H.on && !H.bye && H.k > .97 && H.open > .97; $('pins').classList.toggle('off', !on); if (!H.on) return; const n = busy && Math.round(done / busy * 100); $('tip').textContent = H.f === ALL ? (touch ? 'Tap a place to go there. Drag to turn, pinch to zoom.' : 'Click a place to go there. Drag to turn, scroll to zoom.') : whole(H.f) ? 'Choose a place to go there.' : `Loading this floor, ${n}%`;
  const m = $('menu'), o = H.bye ? 0 : clamp((H.k - .45) * 3, 0, 1); m.style.opacity = o; if (!on) return; const put = [];
  for (const b of pins) { const r = ROOMS[b.dataset.r]; const all = H.f === ALL; b.hidden = all ? r.top === undefined : r.f !== H.f; if (b.hidden || !b.offsetWidth) continue; spot.set((r.r[0] + r.r[2]) / 2000, (all ? r.top : (r.z ?? LEVEL[r.f]) / 1000) + .4, (r.r[1] + r.r[3]) / 2000); const back = all && behind(spot); b.style.visibility = back ? 'hidden' : ''; if (back) continue; spot.project(cam); const w = b.offsetWidth / 2 + 3, h = b.offsetHeight / 2 + 3; let x = clamp((spot.x + 1) / 2 * innerWidth, w + 4, innerWidth - w - 4), y = (1 - spot.y) / 2 * innerHeight; for (let i = 0; i < put.length; i++) { const q = put[i]; if (Math.abs(q.x - x) < q.w + w - .1 && Math.abs(q.y - y) < q.h + h - .1) { y = q.y + q.h + h; i = -1; } }
    const free = (X, Y) => put.every(q => Math.abs(q.x - X) >= q.w + w - .1 || Math.abs(q.y - Y) >= q.h + h - .1), end = innerHeight - h - 4; if (y > end || y - (1 - spot.y) / 2 * innerHeight > 2 * h || innerHeight < 560 && !free(x, (1 - spot.y) / 2 * innerHeight)) { let best = 1e9; const [X, Y] = [x, clamp((1 - spot.y) / 2 * innerHeight, h + 60, end)]; for (let Q = h + 60; Q <= end; Q += 4) for (let P = w + 4; P <= innerWidth - w - 4; P += 8) { const d = (P - X) ** 2 + (Q - Y) ** 2; if (d < best && free(P, Q)) { best = d; x = P; y = Q; } } }      // a low, wide phone screen: the nearest free place instead of below the edge
    put.push({ x, y, w, h }); b.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`; }
}

// ---------- the small plan: each floor photographed from straight above (tools/plans.json), your room, where you stand and which way you look
const NORTH = 20, WIND = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];      // the plan's right-hand side points 20 degrees east of true north (satellite view)
const map = $('map').getContext('2d'), BOX = [-1000, -3200, 22000, 21000], shots = [0, 1, 2, 3].map(f => { const i = new Image(); i.onload = () => was = ''; LATE.push(() => i.src = `plans/floor-${f}.webp${V}`); return i; }); let was = '';
const needles = [...document.querySelectorAll('.north g')], point = (g, deg) => { if (g.dataset.a === (g.dataset.a = deg.toFixed(0))) return; g.setAttribute('transform', `rotate(${deg} 22 22)`); g.lastChild.setAttribute('transform', `rotate(${-deg} 22 4) translate(0 -5)`); };
const compass = a => ((Math.atan2(-Math.cos(a), -Math.sin(a)) * 180 / Math.PI + NORTH) % 360 + 360) % 360, facing = () => WIND[Math.round(compass(yaw) / 45) % 8]; needles.forEach(g => { g.lastChild.textContent = 'N'; point(g, -compass(0)); });
function drawMap() {
  const key = [me.x | 0, me.y | 0, storey(), yaw.toFixed(2), innerWidth, $('place').textContent].join(); if (key === was || $('rooms').hidden) return; was = key; const c = $('map'), px = c.clientWidth, r = Math.min(devicePixelRatio, 2); if (!px) { was = ''; return; } if (c.width !== px * r) c.width = c.height = px * r;
  const f = storey(), out = here === 'outside' && !f, x0 = out ? Math.min(-16000, me.x - 3000) : -500, y0 = out ? Math.min(-7000, me.y - 3000) : here === 'servant' ? -3400 : -500, size = out ? Math.max(48000, me.x + 3000 - x0, me.y + 3000 - y0) : 16800, s = px * r / size, g = r / s, name = $('place').textContent;
  $('level').textContent = out ? 'Around the villa' : FLOORS[f]; map.setTransform(1, 0, 0, 1, 0, 0); map.clearRect(0, 0, c.width, c.height); map.setTransform(s, 0, 0, s, -x0 * s, -y0 * s); map.imageSmoothingQuality = 'high'; if (out) { map.fillStyle = '#dde2e2'; map.fillRect(-9e4, 21000, 112500, 9400); map.fillRect(26000, -9e4, 10000, 18e4); map.font = `500 ${13 * g}px Hanken,Arial`; map.textAlign = 'center'; map.textBaseline = 'middle'; for (const [n, , , , a, b, c, d] of NEAR) { map.fillStyle = '#aeb8bb'; map.fillRect(a, b, c - a, d - b); map.fillStyle = '#1d2326'; const [l, t, u, v] = [Math.max(a, x0), Math.max(b, y0), Math.min(c, x0 + size), Math.min(d, y0 + size)]; if (u - l > 5000 && v - t > 3000) map.fillText(n.slice(6), (l + u) / 2, (t + v) / 2); } } if (shots[f].naturalWidth) map.drawImage(shots[f], BOX[0], BOX[1], BOX[2] - BOX[0], BOX[3] - BOX[1]); for (const k in DESIGNS) { const o = design(k), q = DESIGNS[k].box, i = ZONES[k].floor === f && o.plan && over(o); if (i) map.drawImage(i, q[0], q[1], q[2] - q[0], q[3] - q[1]); }
  const now = ROOMS.find(q => q.f === f && q.name === name); if (now) { const q = now.r; map.fillStyle = 'rgb(191 67 25/.08)'; map.strokeStyle = '#bf4319'; map.lineWidth = 2 * g; map.beginPath(); map.rect(q[0], q[1], q[2] - q[0], q[3] - q[1]); map.fill(); map.stroke(); }
  const a = -Math.PI / 2 - yaw; map.fillStyle = 'rgb(191 67 25/.55)'; map.beginPath(); map.moveTo(me.x, me.y); map.arc(me.x, me.y, 40 * g, a - .5, a + .5); map.fill(); map.beginPath(); map.arc(me.x, me.y, 7 * g, 0, 7); map.fillStyle = '#fff'; map.fill(); map.beginPath(); map.arc(me.x, me.y, 5 * g, 0, 7); map.fillStyle = '#bf4319'; map.fill(); say();
}

// ---------- the neighbours: a name on each villa you can see from the road, the terrace or the balcony
const NEAR = [['Villa 27', 10, 34, 4.6, -600, 33700, 18000, 46000], ['Villa 28', -13, 34, 4.6, -23600, 33700, -5000, 46000], ['Villa 29', -36, 34, 4.6, -46600, 33700, -28000, 46000], ['Villa 25', -14.5, 15, 4.6, -23100, 0, -6800, 16300], ['Villa 24', -37.5, 15, 4.6, -46100, 0, -29800, 16300], ['Villa 21', 7, -9.6, 5, -600, -24000, 15100, -9700], ['Villa 22', -16, -9.6, 5, -23600, -24000, -7900, -9700], ['Villa 23', -39, -9.6, 5, -46600, -24000, -30900, -9700]],      // builder's site plan, page 4 of the presentation
  tags = NEAR.map(([n]) => { const p = document.createElement('p'); p.textContent = n; $('near').append(p); return p; }), solid = HOUSE.boxes.filter(b => b.m !== 'glass' && b.m !== 'hedge' && b.x1 - b.x0 + b.y1 - b.y0 > 900 && b.z1 - b.z0 > 100).map(b => new THREE.Box3(new THREE.Vector3(b.x0, b.z0, b.y0).divideScalar(1000), new THREE.Vector3(b.x1, b.z1, b.y1).divideScalar(1000))), next = NEAR.map(([, , , , a, b, c, d]) => new THREE.Box3(new THREE.Vector3(a / 1000, 0, b / 1000), new THREE.Vector3(c / 1000, 8, d / 1000))), sight = new THREE.Ray(), hitAt = new THREE.Vector3();
const behind = p => { const far = p.distanceTo(cam.position); sight.origin.copy(cam.position); sight.direction.copy(p).sub(cam.position).normalize(); return solid.some(b => sight.intersectBox(b, hitAt) && hitAt.distanceTo(cam.position) < far - .6); };      // is a wall in the way
function neighbours() {
  const on = started && !H.k && !pic && (here === 'outside' || /^(Balcony|Terrace)$/.test($('place').textContent)); $('near').hidden = !on; if (!on) return;
  NEAR.forEach(([, x, y, z], i) => { const p = spot.set(x, z, y), far = p.distanceTo(cam.position); sight.origin.copy(cam.position); sight.direction.copy(p).sub(cam.position).normalize(); const blocked = [...solid, ...next.filter((_, n) => n !== i)].some(b => sight.intersectBox(b, hitAt) && hitAt.distanceTo(cam.position) < far - 1); p.project(cam); tags[i].hidden = blocked || p.z > 1 || Math.abs(p.x) > .97 || Math.abs(p.y) > .97; tags[i].style.transform = `translate(${((p.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - p.y) / 2 * innerHeight).toFixed(1)}px) translate(-50%,-50%)`; });
}

// ---------- opening: the drawing rises while the villa loads, then the real house is uncovered
const shown = () => ease(Math.min(1, drawn / .85));                                    // how much of the real house is uncovered; the last moment holds still at 100%
// ---------- the guided tour: a slow move through each place, a soft fade to the next one. Dragging or Pause stops it and you can look around; Continue goes on
const STOPS = ['front', 'porch', 'entry', 'back', 'dining', 'puja', 'kitchen', 'parents', 'lounge', 'master', 'Master walk-in', 'child', 'fun', 'guest', 'office', 'terrace', 'front'], TOUR = { on: false, i: 0, t: 0, run: false, pose: null, wait: false, id: 0 }, STAY = 9;
const spotOf = i => { const s = STOPS[i], v = VIEWS[s]; if (v) return { zone: v.zone, name: group(s) }; const r = ROOMS.find(r => r.name === s); return { r, zone: r && zoneAt((r.r[0] + r.r[2]) / 2000, (r.r[1] + r.r[3]) / 2000, LEVEL[r.f] / 1000 + 1.2), name: s }; };
const ready_ = z => !!Z[z]?.root?.parent;
async function tourGo(i, first) {
  const id = ++TOUR.id; i = clamp(i, 0, STOPS.length - 1); const q = spotOf(i); TOUR.wait = true; tourBar(i); if (!ready_(q.zone)) { load(q.zone); for (let n = 0; n < 600 && !ready_(q.zone); n++) { await nap(50); if (TOUR.id !== id) return; } }
  if (!TOUR.on) return; if (!first) { freeze(); veiled = ''; } if (q.r) into(q.r); else view(STOPS[i]); trip = []; goal = settle = null; const out = q.zone === 'outside', a = yaw;
  TOUR.pose = { x: me.x, y: me.y, a, p: pitch, far: calm ? 0 : out ? 1800 : 520, turn: calm ? 0 : (i % 2 ? 1 : -1) * (out ? .05 : .13) }; Object.assign(TOUR, { i, t: 0, wait: false, run: true }); tourStep(0); eye = me.z / 1000 + EYE; tourBar(i); if (!first) requestAnimationFrame(() => requestAnimationFrame(() => { veiled = ''; melt(1200); }));
  setTimeout(() => { const n = STOPS[i + 1] && spotOf(i + 1).zone; if (TOUR.on && TOUR.id === id && n && !Z[n]) load(n); }, 2500);
}
function tourStep(dt) {
  if (!TOUR.run || TOUR.wait || !TOUR.pose) return; TOUR.t += dt; const q = TOUR.pose, k = Math.min(1, TOUR.t / (STAY + 1.5)), d = (k - .5) * q.far; me.x = q.x - Math.sin(q.a) * d; me.y = q.y - Math.cos(q.a) * d; yaw = q.a + (k - .5) * q.turn; pitch = q.p;
  $('tline').firstChild.style.transform = `scaleX(${(TOUR.i + Math.min(1, TOUR.t / STAY)) / STOPS.length})`; if (TOUR.t >= STAY) { if (TOUR.i + 1 < STOPS.length) tourGo(TOUR.i + 1); else { TOUR.run = false; tourBar(TOUR.i, true); } }
}
function tourBar(i, end) { const q = spotOf(i), f = q.r ? q.r.f : VIEWS[STOPS[i]].zone === 'outside' ? -1 : VIEWS[STOPS[i]].floor; $('tname').textContent = end ? 'Villa 26' : q.name; $('tfloor').textContent = end ? 'That was the tour' : f < 0 ? 'Outside' : FLOORS[f]; $('tback').disabled = !i; $('tour').classList.toggle('end', !!end); $('tnext').hidden = !!end; $('tgo').lastChild.textContent = end ? 'Play again' : TOUR.run || TOUR.wait ? 'Pause' : 'Continue'; $('tgo').dataset.end = end ? 1 : ''; $('tend').lastChild.textContent = end ? 'Walk around yourself' : 'End tour'; $('ttip').hidden = !!end || TOUR.run || TOUR.wait; }
function tour(on) { if (on) { begin(); if (pic) { pic = false; show(); } if (matchMedia('(pointer: coarse)').matches) document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {}); fold('ctl', false); optOpen = false; if ($('mats3')?.getAttribute('aria-pressed') === 'true') $('mats3').click(); TOUR.on = true; document.body.classList.add('touring'); $('tour').hidden = false; tourGo(0, true); $('tgo').focus({ preventScroll: true }); try { navigator.wakeLock?.request('screen').then(l => { TOUR.on ? TOUR.lock = l : l.release(); }).catch(() => {}); } catch {} } else { TOUR.on = TOUR.run = TOUR.wait = false; TOUR.id++; TOUR.lock?.release?.(); TOUR.lock = null; document.body.classList.remove('touring'); $('tour').hidden = true; at = false; show(); } }
const tourPause = () => { if (!TOUR.on || !TOUR.run) return; TOUR.run = false; tourBar(TOUR.i); };
// the film: the whole walk as a video, for slow phones and for watching only. The house rests while it plays; nothing of it loads before somebody opens it
function film(on) { const f = $('film'), v = f.querySelector('video'); f.hidden = !on; if (on) { v.src ||= 'film/villa26-hd.mp4'; gl.setAnimationLoop(null); v.play().catch(() => {}); f.querySelector('button').focus({ preventScroll: true }); } else { v.pause(); gl.setAnimationLoop(frame); $('watch').focus({ preventScroll: true }); } }
$('watch').onclick = () => film(true); $('film').querySelector('button').onclick = () => film(false); $('film').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') film(false); });
$('take').onclick = () => tour(true); $('tend').onclick = () => tour(false); $('tnext').onclick = () => tourGo(TOUR.i + 1); $('tback').onclick = () => tourGo(TOUR.i - 1);
$('tgo').onclick = () => { if ($('tgo').dataset.end) return tourGo(0); if (TOUR.run) return tourPause(); const t = TOUR.t; if (TOUR.wait) return; tourGo(TOUR.i).then(() => { TOUR.t = Math.min(t, STAY - 3); }); };
addEventListener('keydown', e => { if (!TOUR.on) return; if (e.key === 'Escape') tour(false); else if (e.key === 'ArrowRight' && TOUR.run) { tourGo(TOUR.i + 1); } else if (e.key === 'ArrowLeft' && TOUR.run) { tourGo(TOUR.i - 1); } }); gl.domElement.addEventListener('pointerdown', tourPause, true); addEventListener('visibilitychange', () => { if (document.hidden) tourPause(); });
// the opening: the camera drifts slowly in front of the villa until somebody chooses
let filmT = 7, filmOn = 0; function opening(dt) { if (calm) return; filmOn += dt; filmT += dt * ease(Math.min(1, filmOn / 1.5));      /* moves from the first line of the drawing on, at a pace you can see */ const k = (1 - Math.cos(filmT * .11)) / 2, x = 5.5 + 4.2 * k, y = 28.2 - 2.6 * k; me.x = x * 1000; me.y = y * 1000; yaw = Math.atan2(-(8 - x), -(16.2 - y)); pitch = .12 + .03 * k; }
let porch = 0; const balcony = dt => Z.lounge?.root?.parent || REST.lounge || (porch += dt) > 8;      // the balcony over the door belongs to the lounge: the real house shows only with it, before that it would be a blue box. Not when it fails or takes too long
let started = 0, drawn = 0, seen = 0, trip = [], settle = null;
function begin() { if (started || drawn < 1) return; started = 1; warm().catch(console.warn); work();
  $('open').hidden = true; if (!H.on) { $('bar').hidden = $('rooms').hidden = false; $('when').hidden = have.length < 2; } show(); }
$('door').onclick = () => { begin(); $(small.matches ? 'all' : 'rooms').focus({ preventScroll: true }); if (calm) return view('entry'); trip = [[8800, 21500], [8800, 17800], [8800, 15300], [8850, 13350], [8950, 12500]]; };       // walks you from the road through the front door
const parkIn = () => { begin(); if (!PARK) return view('cars'); if (time !== 'day') setTime('day'); trip = []; goal = settle = null; small.matches ? stand(5500, 28200, -285, .28, .12, 'outside') : stand(5500, 28200, -285, .42, .02, 'outside'); at = false; PARK.open = true; show(); };      // straight to the car park from the road, with the list of vehicles open. Also villa26/#cars
$('parkin').onclick = () => { parkIn(); $('cars').focus({ preventScroll: true }); };

let last = performance.now(), part = 0;
const turn = (a, b, k) => { const d = Math.atan2(Math.sin(a - yaw), Math.cos(a - yaw)); k = Math.min(1, k); yaw += d * k; pitch += (b - pitch) * k; return Math.abs(d); };
function frame(t) {
  beat++;
  if (veiled && veiled !== stance()) melt(200);
  const dt = Math.max(0, Math.min(.05, (t - last) / 1000)); last = t; if (keys.has('ArrowLeft')) yaw += 1.6 * dt; if (keys.has('ArrowRight')) yaw -= 1.6 * dt;
  if (TOUR.on) tourStep(dt); else if (!started) opening(dt);
  if (!goal && trip.length) goal = { x: trip[0][0], y: trip[0][1], d: 1e9, t: 0 };
  let f = 0, s = 0; for (const k of keys) if (MOVE[k]) { f += MOVE[k][0]; s += MOVE[k][1]; }
  let dx = -Math.sin(yaw) * f + Math.cos(yaw) * s, dy = -Math.cos(yaw) * f - Math.sin(yaw) * s; if (goal) { dx = goal.x - me.x; dy = goal.y - me.y; if (trip.length) turn(Math.atan2(-dx, -dy), -.04, dt * 3); if (Math.hypot(dx, dy) < 60) { const [n, ...next] = goal.next || []; goal = n ? { x: n[0], y: n[1], d: 1e9, t: 0, next } : null; if (trip.length && !(trip.shift(), trip.length)) { settle = [-.72, -.06]; work(); } } }
  lookOut(t); if (settle) { if (down || keys.size || goal || H.on || turn(...settle, dt * 2.5) < .01) { settle = null; work(); } }
  const l = Math.hypot(dx, dy); if (l > 0) { const d = Math.min((trip.length ? trip.length > 1 ? 4600 : 2300 : 2100) * dt, goal ? l : 1e9), m = step(dx / l * d, dy / l * d); if (goal) { const r = Math.hypot(goal.x - me.x, goal.y - me.y); goal.t = r < goal.d - 1 ? 0 : goal.t + dt; goal.d = Math.min(goal.d, r); if (goal.t > .5) { goal = null; if (trip.length) view('entry'); } } const k = zoneAt(me.x / 1000, me.y / 1000, me.z / 1000 + 1.2); if (k !== here) { enter(k); } if (m > 0) { at = false; const n = nameHere(); if (!pic && $('place').textContent !== n) show(); } }
  eye += (me.z / 1000 + EYE - eye) * Math.min(1, dt * 9); cam.position.set(me.x / 1000, eye, me.y / 1000); cam.rotation.set(pitch, yaw, 0, 'YXZ'); fly(dt);
  gates(dt); lift(dt); cabMove(dt);
  for (const d of doors) {                                                          // each leaf opens the one way it does in the house
    const mid = (d.hinge + d.other) / 2, px = me.x / 1000, py = me.y / 1000, [gap, along] = d.axis === 'x' ? [px - d.at, py - mid] : [py - d.at, px - mid], near = Math.abs(me.z / 1000 - d.z) < 1 && Math.abs(gap) < (at ? .5 : 1.5) && Math.abs(along) < 1.1; if (near && !d.on) d.way = d.side || (gap > 0 ? -1 : 1); d.on = near;
    const aim = near ? 1.5 * d.way * Math.sign(d.other - d.hinge) * (d.axis === 'x' ? 1 : -1) : 0; d.a += (aim - d.a) * Math.min(1, dt * 5); d.o.rotation.y = d.a;
  }
  for (const h of SWING) h.rotation.y = h.userData.d.a;
  const w = sw.slides ? 1 : 0; if (Math.abs(part - w) > .001) part += Math.sign(w - part) * Math.min(Math.abs(w - part), dt / (PT ? 2.6 : 1.6)); const e = part * part * (3 - 2 * part); PT?.set(e); if (!PT) for (const p of Z.main?.slides || []) { p.visible = part > .001; p.position.x = -(1 - e) * (p.userData.i + 1) * .957; }
  if (pic) return; label(); drawMap(); neighbours(); if (H.k) { dim.visible = false; return drawHouse(); }
  if (riding() && RIDE.k < .002) { picker(); alone(() => { glassWall(); gl.render(scene, cam); }); return; }
  const ready = Z[here]?.root?.parent, part1 = share('outside'); if (!started) { seen = Math.min(1, seen + Math.max(0, part1 - seen) * Math.min(1, dt * 4) + (ready ? dt : 0)); }
  if (!ready) drawn = 0; else if (drawn < 1 && (started || drawn || seen > .995 && balcony(dt))) { drawn = Math.min(1, drawn + (calm ? 1 : dt / (started ? .8 : 1.8))); } if (drawn === 1 && !started && $('take').hidden) { if (!Z.main?.root?.parent) $('load').firstChild.textContent = 'Loading the rooms'; else { LATE.splice(0).forEach(f => f()); $('wait').hidden = true; $('take').hidden = false; $('parkin').hidden = !PARK; $('door').hidden = location.hash === '#tour'; if (location.hash === '#tour') $('take').firstChild.textContent = 'Start the tour '; const to = location.hash.slice(1); if (to === 'cars') parkIn(); else if (VIEWS[to]) { begin(); view(to); } else if (LINK) { begin(); standAt(LINK); } } }      // villa26/#kitchen opens in the kitchen
  if (!started) { const p = seen * .36 + shown() * .04 + share('main') * .6; $('pct').textContent = Math.floor(p * 100 + 1e-6) + '%'; $('line').firstChild.style.transform = `scaleX(${p})`; }      // 100% only when the real house has replaced the drawing
  if (drawn < 1) { gl.clippingPlanes = started ? [] : [plane(0, -1, 0, .3 + seen * 12.5)]; gl.render(ink, cam); gl.clippingPlanes = []; if (!drawn) return; gl.setScissorTest(true); gl.setScissor(0, 0, innerWidth * shown(), innerHeight); }
  dim.visible = false; for (const q of GLASSES) q.o.visible = false; glassWall(); roomMirror(); reflect(Math.max(...[0, 3.9, 7.5].filter(h => h < me.z / 1000 + .4), 0)); dims(); gl.render(scene, cam); gl.setScissorTest(false);
}
dock(); small.addEventListener('change', dock); load('outside').then(() => { load('lounge'); return load('main'); }).then(() => CAB && cabin()).catch(e => console.error(e)); size(); view('front'); say(); gl.setAnimationLoop(frame);
window.room = { TOUR, tour, tourGo, STOPS, L, level, files, fine, get held() { return Math.round(holds(pictures()) / 1e6); }, LIMIT, get slots() { return slots; }, spots: SPOTLIST, get partition() { return PT; }, partOption, partLook, partGate, choose, design, ink, THREE, setTime, get time() { return time; }, caps, cam, facing, view, me, gl, scene, root, Z, sw, doors, apply, frame, H, ROOMS, VIEWS, into, house, pick, get started() { return started; }, get drawn() { return drawn; }, GATES, RIDE, PARK, choosePark, call, walkTo, get goal() { return goal; }, get here() { return here; }, look: (a, b) => { yaw = a; pitch = b; } };
