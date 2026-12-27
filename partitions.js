// Sliding partition between the living and the drawing room: several designs, drawn in code. Metres; x south to north, y height, z back to road
import { LOOKS, LEVELS, lookKit } from './looks.js?s=061a10b8';
const X0 = 9.95, XW = 7.35, X1 = 15.69, H = 2.43, DOWN = 2.44, TOP = 2.997, LAP = .05, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = k => k * k * (3 - 2 * k);
// tracks: which track each door hangs on. hide: how many doors go away at the wall, the others stay at the far end. deep: second row behind the wall
const SETS = {
  stay: [      // five doors, 1.2 m wide and one 8 feet sheet high. The numbers are the same as on the partition page
    { name: 'all 5 behind the wall, three tracks', short: 'All 5 hide', sub: '3 tracks', tracks: [0, 1, 2, 1, 0], hide: 5, deep: [1, 1, 0, 0, 0], look: 'woodvein' },
    { name: '3 + 2 on three tracks', short: '3 hide, 2 stay', sub: '3 tracks', tracks: [0, 1, 2, 1, 0], hide: 3, deep: [0, 0, 0], look: 'woodvein' },
    { name: '3 + 2 on two tracks', short: '3 hide, 2 stay', sub: '2 tracks', tracks: [0, 1, 0, 1, 0], hide: 3, deep: [1, 0, 0], look: 'woodvein' },
    { name: 'one track, 3 doors fixed', short: '2 hide, 3 fixed', sub: '1 track', tracks: [0, 0, 0, 0, 0], hide: 2, deep: [1, 0], look: 'woodvein' }
  ]
};
// small plan for the buttons: the lift wall, and where the doors are when open
function icon(o) { const q = sizes({ ...o }), X = v => ((v - XW) / (X1 - XW) * 58 + 1).toFixed(1), W = (q.w / (X1 - XW) * 58 - .8).toFixed(1); return `<svg viewBox="0 0 60 18" aria-hidden="true"><path d="M1 1h18v4H1z" fill="#59646a"/>${place(q, 0).map(([x], i) => `<rect x="${X(x)}" y="${7 + o.tracks[i] * 3.6}" width="${W}" height="2.4" fill="${i < o.hide ? '#bf4319' : '#8a969b'}"/>`).join('')}</svg>`; }
export const DESIGN_LIST = SETS.stay.map((o, i) => ({ n: i + 1, name: o.name, short: o.short, sub: o.sub, look: o.look, icon: icon(o) })), LOOK_LIST = LOOKS.map(({ id, name, level }) => ({ id, name, level: LEVELS[level] })), LOOK_FIRST = 'woodvein';
export function sizes(o) {
  const T = o.tracks, n = o.doors = T.length, p = o.pitch || .048; o.hide ??= n; o.M = X0 + (o.ext || 0); o.n = Math.max(...T) + 1;
  const lap = T.slice(1).map((k, i) => k === T[i] ? 0 : LAP); const first = o.hide ? LAP : 0; o.w = (X1 - o.M + first + lap.reduce((s, v) => s + v, 0)) / n; o.closed = [o.M - first]; lap.forEach((l, i) => o.closed.push(o.closed[i] + o.w - l));
  o.open = T.map((_, i) => i >= o.hide ? o.n === 1 ? o.closed[i] : X1 - o.w : o.lift ? XW + .01 : o.M - .01 - o.w - o.deep[i] * (o.w + (o.n === 1 ? 0 : .02)));
  o.y = k => o.lift ? 5.75 - .035 - k * p : 5.95 + .035 + k * p; o.face = o.lift || !o.hide ? 5.95 : o.y((o.bay ? n : o.n) - 1) + .035 + .075; return o;
}
export function place(o, s) {      // where every door is; s = 1 shut, 0 open
  const t = 1 - s, h = o.hide, n = o.doors, c = o.closed, e = o.open, y = i => o.y(o.tracks[i]);
  if (o.linked) return c.map((x, i) => [x + (e[i] - x) * t, y(i)]);
  if (o.bay) return c.map((x, i) => { const k = clamp(t * n - i, 0, 1), a = ease(clamp(k / .8, 0, 1)), b = ease(clamp((k - .8) / .2, 0, 1)); return [x + (e[i] - x) * a, o.y((n - 1 - i) * b)]; });
  const L = h ? c[h - 1] + (e[h - 1] - c[h - 1]) * t : 0, R = h < n ? c[h] + (e[h] - c[h]) * t : 0; return c.map((x, i) => [i < h ? Math.min(x, L + e[i] - e[h - 1]) : Math.max(x, Math.min(R, X1 - o.w)), y(i)]);      // you push one door and it takes the next ones along
}
// THREE; root: group of the page the partition is put in; room: the loaded living and drawing rooms (their materials are shared, so new pictures reach the moved pieces too); env: [living, drawing] surroundings; plain: simpler glass for phones
export function partitions({ THREE, root, room, env, plain = false, aniso = 4 }) {
  const list = SETS.stay.map((o, i) => sizes({ ...o, n0: i + 1 })), group = new THREE.Group(), part = new THREE.Group(), deco = new THREE.Group(), cut = [], mats = new Set(), texs = []; group.name = 'partitions'; group.add(part, deco); root.add(group);
  let O = null, L = '', tp = '', s = 0, leaves = [], gt = null, gated = null, auto = true;
  const canvas = (w, h, f, srgb = 1) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; texs.push(t); return t; };
  const shade = () => made.shade ||= canvas(4, 64, (g, w, h) => { for (let i = 0; i < h; i++) { const d = Math.abs(i / (h - 1) * 2 - 1); g.fillStyle = `rgba(20,14,10,${.42 * (1 - d) ** 2})`; g.fillRect(0, i, w, 1); } }), made = {};
  const keep = (m, side) => { m.userData.side = side; mats.add(m); return m; }, std = (side, p) => keep(new THREE.MeshStandardMaterial({ envMap: env[side], envMapIntensity: 1.25, ...p }), side), six = p => { const a = std(1, p); return [a, a, a, a, a, std(0, p)]; };
  const box = (g, m, x0, y0, z0, x1, y1, z1) => { const o = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m); o.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); g.add(o); return o; };
  const kit = lookKit({ THREE, std, phys: (side, p) => keep(new THREE.MeshPhysicalMaterial({ envMap: env[side], envMapIntensity: .8, ...p }), side), plain, aniso });
  // what hangs on and stands before the wall beside the opening comes forward with it: those triangles leave the room's mesh and get their own, with the same material
  room.updateMatrixWorld(true); const v = new THREE.Vector3(), found = []; room.traverse(o => { if (!o.isMesh || !o.geometry.index) return; const base = o.name.replace(/\d+$/, ''); if (!/^(panel|hard|strip|metal)$/.test(base) && o.material?.metalness !== 1 && !/^metal/.test(base)) return; found.push(o); });
  for (const o of found) {
    const P = o.geometry.attributes.position, I = o.geometry.index, a = [], b = [], inn = i => { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); return v.x > 7.4 && v.x < 9.9 && v.z > 5.949 && v.z < 6.62 && v.y > -.1 && v.y < 3.02; };
    for (let i = 0; i < I.count; i += 3) { const t = [I.getX(i), I.getX(i + 1), I.getX(i + 2)]; (t.every(inn) ? a : b).push(...t); } if (!a.length) continue;
    const g = new THREE.BufferGeometry(); for (const k in o.geometry.attributes) g.setAttribute(k, o.geometry.attributes[k]); g.setIndex(a); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(8.65, 1.5, 6.3), 3).applyMatrix4(o.matrixWorld.clone().invert());
    const q = new THREE.Mesh(g, o.material); q.name = o.name; o.matrixWorld.decompose(q.position, q.quaternion, q.scale); q.onBeforeRender = () => { if (q.material !== o.material) q.material = o.material; }; cut.push([o, I]); o.geometry.setIndex(b); deco.add(q);
  }
  const wipe = () => { const G = new Set(), M = new Set(); part.traverse(o => { if (o.isMesh) { G.add(o.geometry); [].concat(o.material).forEach(m => M.add(m)); o.dispose?.(); } }); G.forEach(g => g.dispose()); M.forEach(m => m.dispose()); mats.clear(); part.clear(); leaves = []; gt = null; };
  function choose(n, look, gate = true, top = 'wall') {      // look: one of LOOK_LIST; without it every way of sliding has its own. gate: with the double door in the gap beside the lift. top: what fills the height above the doors, 'wall' or 'beam'
    const o = list.find(q => q.n0 === n) || list[0], id = LOOKS.some(l => l.id === look) ? look : o.look; if (o === O && id === L && gate === gated && top === tp) return; const was = gt?.k; wipe(); gated = gate; tp = top; O = o; L = id; const wall = () => six({ color: '#e6e0d6', roughness: .95 }), th = .075;
    if (!o.hide) ; else if (!o.lift) { box(part, wall(), XW, 0, o.face - th, o.M, 3, o.face); box(part, wall(), XW, 0, 5.951, XW + .03, 3, o.face - th); box(part, new THREE.MeshBasicMaterial({ color: '#8f8173' }), XW + .03, 0, 5.9505, X0, 3, 5.953); if (o.ext) box(part, wall(), X0, 0, 5.75, o.M, 3, 5.965); }
    else { box(part, wall(), XW, 3, o.y(o.n - 1) - .05, 15.7, 3.105, 5.749); box(part, wall(), X0, 3, 5.75, 15.7, 3.105, 5.934); }
    // the ceiling comes down to 2.44 m along the tracks only: a finished strip, level with the living room wall behind and with the new thin wall in front. Tracks and steel are inside
    const line = new THREE.MeshBasicMaterial({ color: '#1a1614' }), glow = new THREE.MeshBasicMaterial({ color: '#ffe9cb' }), flat = c => new THREE.MeshBasicMaterial({ color: c }), side = flat('#bcae9f'), under = flat('#a39485'), strip = [side, side, side, under, flat('#c8bbae'), flat('#d9c6b9')], z0 = 5.751, z1 = o.face;
    if (top !== 'beam') { box(part, strip, o.M, DOWN + .016, z0, 15.7, TOP, z1); box(part, strip, o.M, DOWN, z0 + .03, 15.7, DOWN + .016, z1 - .03); for (const [a, b] of [[z0 + .012, z0 + .03], [z1 - .03, z1 - .012]]) box(part, glow, o.M, DOWN + .008, a, 15.7, DOWN + .016, b); }
    else {      // or a slim beam in the warm wood that carries the tracks, with fixed panels above it in the look of the doors, up to the ceiling and in line with the new thin wall. Their joints line up with the doors when shut
      const B = DOWN + .12, wood = six({ color: '#7a6857', roughness: .55 }), brass = six({ color: '#a48a62', metalness: 1, roughness: .42 }); box(part, wood, o.M, DOWN, z0, 15.7, B, z1); for (const z of [z0, z1 - .006]) box(part, brass, o.M, DOWN - .001, z - .0005, 15.7, DOWN + .006, z + .0065);
      const zp = z1 - .03, xs = [o.M, ...o.closed.slice(1), X1]; for (let i = 0; i < xs.length - 1; i++) { const g = new THREE.Group(); kit.draw(g, L, { w: xs[i + 1] - xs[i], y0: B, y1: TOP - .002, u0: xs[i] - X0, fixed: 1 }); g.position.set(xs[i], 0, zp); part.add(g); }
    }
    for (const j of new Set(o.tracks)) box(part, line, o.M, DOWN - .001, o.y(j) - .009, 15.7, DOWN, o.y(j) + .009);
    for (let i = 0; i < o.doors; i++) { const g = new THREE.Group(); kit.draw(g, L, { w: o.w, y0: .012, y1: H, u0: o.closed[i] - X0 }); if (o.bay && i < o.doors - 1) box(g, six({ color: '#1f1a17', roughness: 1 }), o.w - .004, .012, -.008, o.w + .004, H, .008); const q = new THREE.Mesh(new THREE.PlaneGeometry(o.w, .34), new THREE.MeshBasicMaterial({ map: shade(), transparent: true, depthWrite: false })); q.rotation.x = -Math.PI / 2; q.position.set(o.w / 2, .0065, 0); g.add(q); part.add(g); leaves.push(g); }
    if (gate) {      // two hinged doors close the 1.35 m gap between the lift and the wall. They fold back flat into the passage, clear of the lift door. Whoever comes near finds them open
      const w = .648, A = new THREE.Group(), B = new THREE.Group(), jamb = flat('#cdbfb1'), head = box(part, [flat('#dccabd'), flat('#e2d9ce'), jamb, flat('#b3a597'), jamb, jamb], 9.452, DOWN + .006, 4.402, 9.549, 3.449, 5.748); for (const [a, b] of [[4.402, 4.424], [5.726, 5.748]]) box(part, jamb, 9.49, 0, a, 9.549, DOWN + .006, b);
      kit.draw(A, L, { w, y0: .012, y1: H, u0: 1.9 }); kit.draw(B, L, { w, y0: .012, y1: H, su: -5.9, u0: -(1.9 + 2 * w) }); A.position.set(9.52, 0, 4.4255); B.position.set(9.52, 0, 5.7245); part.add(A, B); gt = { A, B, k: was ?? s, t: 0 }; turn(gt.k);
      head.frustumCulled = false; head.onBeforeRender = (_, __, c) => { if (!auto || !gt || c.parent?.isCubeCamera || c.type === 'CubeCamera') return; const e = c.matrixWorld.elements, near = Math.hypot(e[12] - 9.5, e[14] - 5.07) < 1.9 && Math.abs(e[13]) < 3.4, now = performance.now(), d = Math.min(.05, (now - gt.t) / 1000) / .9; gt.t = now; const to = near ? 0 : s; if (gt.k !== to) turn(Math.abs(to - gt.k) <= d ? to : gt.k + Math.sign(to - gt.k) * d); };
    }
    deco.position.z = o.face - 5.95; set(s);
  }
  function turn(k) { if (!gt) return; gt.k = k; const a = (1 - ease(k)) * Math.PI / 2; gt.A.rotation.y = -Math.PI / 2 - a; gt.B.rotation.y = Math.PI / 2 + a; }
  function set(k) { s = k; if (O) place(O, k).forEach(([x, y], i) => leaves[i].position.set(x, 0, y)); }
  choose(1);
  return { group, list: list.map(o => ({ n: o.n0, name: o.name })), choose, set, gate(k) { auto = false; turn(k); }, get gateK() { return gt?.k; }, get n() { return O.n0; }, get look() { return L; }, get top() { return tp; },
    blocks: (x, a, b, gap = .1) => place(O, s).some(([X, Y]) => x > X - gap && x < X + O.w + gap && (a - Y) * (b - Y) <= 0), front: () => [XW, O.lift ? O.y(O.n - 1) - .02 : 5.75, O.M, O.face],      // the wall as it stands now, for walking
    env(e) { env = e; for (const m of mats) { m.envMap = e[m.userData.side]; m.needsUpdate = true; } },
    drop() { wipe(); deco.children.forEach(q => q.geometry.dispose()); texs.forEach(t => t.dispose()); kit.drop(); cut.forEach(([o, I]) => o.geometry.setIndex(I)); root.remove(group); } };
}
