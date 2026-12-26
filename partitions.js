// Sliding partition between the living and the drawing room: several designs, drawn in code. Metres; x south to north, y height, z back to road
const X0 = 9.95, XW = 7.35, X1 = 15.69, H = 2.985, LAP = .04, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = k => k * k * (3 - 2 * k);
// tracks: which track each door hangs on. hide: how many doors go away at the wall, the others stay at the far end. deep: second row behind the wall
const SETS = {
  stay: [
    { name: '5 doors on 2 tracks, 3 slide away and 2 stay', tracks: [0, 1, 0, 1, 0], hide: 3, deep: [1, 0, 0], fin: 'fluted' },
    { name: '6 doors on 2 tracks, 4 slide away and 2 stay', tracks: [0, 1, 0, 1, 0, 1], hide: 4, deep: [1, 1, 0, 0], fin: 'slats' },
    { name: '6 doors on 3 tracks, 3 slide away and 3 stay', tracks: [0, 1, 2, 2, 1, 0], hide: 3, deep: [0, 0, 0], fin: 'bronze' },
    { name: '4 doors on 2 tracks, 2 slide away and 2 stay', tracks: [0, 1, 0, 1], hide: 2, deep: [0, 0], fin: 'walnut' }
  ]
};
export const DESIGN_LIST = SETS.stay.map((o, i) => ({ n: i + 1, name: o.name }));
export function sizes(o) {
  const T = o.tracks, n = o.doors = T.length, p = o.pitch || .048; o.hide ??= n; o.M = X0 + (o.ext || 0); o.n = Math.max(...T) + 1;
  const lap = T.slice(1).map((k, i) => k === T[i] ? 0 : LAP); o.w = (X1 - o.M + LAP + lap.reduce((s, v) => s + v, 0)) / n; o.closed = [o.M - LAP]; lap.forEach((l, i) => o.closed.push(o.closed[i] + o.w - l));
  o.open = T.map((_, i) => i >= o.hide ? X1 - o.w : o.lift ? XW + .01 : o.M - .01 - o.w - o.deep[i] * (o.w + .02));
  o.y = k => o.lift ? 5.75 - .035 - k * p : 5.95 + .035 + k * p; o.face = o.lift ? 5.95 : o.y((o.bay ? n : o.n) - 1) + .035 + .075; return o;
}
export function place(o, s) {      // where every door is; s = 1 shut, 0 open
  const t = 1 - s, h = o.hide, n = o.doors, c = o.closed, e = o.open, y = i => o.y(o.tracks[i]);
  if (o.linked) return c.map((x, i) => [x + (e[i] - x) * t, y(i)]);
  if (o.bay) return c.map((x, i) => { const k = clamp(t * n - i, 0, 1), a = ease(clamp(k / .8, 0, 1)), b = ease(clamp((k - .8) / .2, 0, 1)); return [x + (e[i] - x) * a, o.y((n - 1 - i) * b)]; });
  const L = c[h - 1] + (e[h - 1] - c[h - 1]) * t, R = h < n ? c[h] + (e[h] - c[h]) * t : 0; return c.map((x, i) => [i < h ? Math.min(x, L + e[i] - e[h - 1]) : Math.max(x, Math.min(R, X1 - o.w)), y(i)]);      // you push one door and it takes the next ones along
}
// THREE; root: group of the page the partition is put in; room: the loaded living and drawing rooms (their materials are shared, so new pictures reach the moved pieces too); env: [living, drawing] surroundings; plain: simpler glass for phones
export function partitions({ THREE, root, room, env, plain = false, aniso = 4 }) {
  const list = SETS.stay.map((o, i) => sizes({ ...o, n0: i + 1 })), group = new THREE.Group(), part = new THREE.Group(), deco = new THREE.Group(), cut = [], mats = new Set(), texs = []; group.name = 'partitions'; group.add(part, deco); root.add(group);
  let O = null, s = 0, leaves = [], leafMats = [];
  const canvas = (w, h, f, srgb = 1) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; texs.push(t); return t; };
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, made = {}, once = (k, f) => made[k] ||= f(), rep = (t, x, y) => { const c = t.clone(); c.repeat.set(x, y); c.needsUpdate = true; leafMats.push(c); return c; };
  const wood = (a, b, c) => canvas(1024, 1024, (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); for (let i = 0; i < 1500; i++) { const x = rnd() * w, q = rnd(); g.strokeStyle = rnd() < .5 ? b : c; g.globalAlpha = .05 + .16 * q; g.lineWidth = .5 + 2.2 * rnd(); g.beginPath(); g.moveTo(x, 0); const k = (rnd() - .5) * 26; g.bezierCurveTo(x + k, h * .3, x - k, h * .7, x, h); g.stroke(); } });
  const dark = () => once('dark', () => wood('#6d4a31', '#432a19', '#97704e')), oak = () => once('oak', () => wood('#b08d68', '#8a6747', '#d0b18c'));
  const flute = () => once('flute', () => canvas(64, 4, (g, w, h) => { for (let x = 0; x < w; x++) { const q = Math.cos(Math.PI * x / (w - 1)) * .75; g.fillStyle = `rgb(${128 + 127 * q},128,${Math.round(128 + 127 * Math.sqrt(1 - q * q))})`; g.fillRect(x, 0, 1, h); } }, 0));
  const weave = () => once('weave', () => canvas(512, 512, (g, w, h) => { g.fillStyle = '#cfc3b0'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const v = rnd() < .5, l = 20 + rnd() * 70; g.fillStyle = rnd() < .5 ? 'rgba(120,104,84,.10)' : 'rgba(255,248,236,.13)'; g.fillRect(rnd() * w, rnd() * h, v ? 1.4 : l, v ? l : 1.4); } }));
  const shade = () => once('shade', () => canvas(4, 64, (g, w, h) => { for (let i = 0; i < h; i++) { const d = Math.abs(i / (h - 1) * 2 - 1); g.fillStyle = `rgba(20,14,10,${.42 * (1 - d) ** 2})`; g.fillRect(0, i, w, 1); } }));
  const keep = (m, side) => { m.userData.side = side; mats.add(m); return m; }, std = (side, p) => keep(new THREE.MeshStandardMaterial({ envMap: env[side], envMapIntensity: 1.25, ...p }), side), six = p => { const a = std(1, p); return [a, a, a, a, a, std(0, p)]; };
  const box = (g, m, x0, y0, z0, x1, y1, z1) => { const o = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m); o.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); g.add(o); return o; };
  const frame = (w, color, bars) => g => { const m = six({ color, metalness: .65, roughness: .42 }), t = .028; box(g, m, .0015, .012, -.018, t, H, .018); box(g, m, w - t, .012, -.018, w - .0015, H, .018); box(g, m, t, .012, -.018, w - t, .062, .018); box(g, m, t, H - .035, -.018, w - t, H, .018); for (const b of bars) box(g, m, t, b, -.012, w - t, b + .022, .012); };
  const pane = (g, w, ribs) => { const bump = ribs ? { normalMap: rep(flute(), w / .024, 1), normalScale: new THREE.Vector2(.9, .9) } : {}, geo = new THREE.PlaneGeometry(w - .056, H - .097); for (const k of [1, 0]) {
    const m = keep(plain ? new THREE.MeshStandardMaterial({ envMap: env[k], envMapIntensity: ribs ? 1 : .4, color: ribs ? '#d9d5cc' : '#6b5440', roughness: ribs ? .5 : .1, transparent: true, opacity: ribs ? .8 : .32, depthWrite: false, ...bump })
      : new THREE.MeshPhysicalMaterial({ envMap: env[k], envMapIntensity: .8, transmission: 1, thickness: ribs ? .06 : .001, ior: ribs ? 1.35 : 1.05, roughness: ribs ? .34 : .02, color: ribs ? '#eef0ea' : '#c9ad90', ...bump }), k), o = new THREE.Mesh(geo, m); if (!k) o.rotation.y = Math.PI; o.position.set(w / 2, .062 + (H - .097) / 2, k ? .004 : -.004); g.add(o); } };
  const FIN = {
    fluted: (g, w) => { frame(w, '#6b5644', [1.05])(g); pane(g, w, 1); }, bronze: (g, w) => { frame(w, '#3b322b', [])(g); pane(g, w, 0); },
    walnut: (g, w) => { box(g, six({ map: rep(dark(), w / 1.1, 1), roughness: .5 }), .0015, .012, -.02, w - .0015, H, .02); const m = six({ color: '#2c2420', roughness: .6 }); for (const k of [1, -1]) box(g, m, w - .06, .95, k * .0192 - .0012, w - .042, 1.25, k * .0192 + .0012); },
    slats: (g, w) => { box(g, six({ color: '#4a3a2e', roughness: .9 }), .0015, .012, -.01, w - .0015, H, .01); const n = Math.floor((w - .01) / .042), q = (w - .003) / n, m = six({ map: rep(oak(), .06, 1), roughness: .6 }), geo = new THREE.BoxGeometry(q - .012, H - .012, .01), M = new THREE.Matrix4(); for (const k of [1, -1]) { const o = new THREE.InstancedMesh(geo, m, n); for (let i = 0; i < n; i++) o.setMatrixAt(i, M.makeTranslation(.0015 + q * (i + .5), (H + .012) / 2, k * .015)); o.frustumCulled = false; g.add(o); } },
    fabric: (g, w) => { box(g, six({ color: '#6b5644', metalness: .6, roughness: .45 }), .0015, .012, -.018, w - .0015, H, .018); for (const [a, b] of [[.03, .98], [.992, 1.98], [1.992, H - .018]]) box(g, six({ color: '#fff8ee', envMapIntensity: 1.75, map: rep(weave(), w / .5, (b - a) / .5), roughness: 1 }), .014, a, -.02, w - .014, b, .02); }
  };
  // what hangs on and stands before the wall beside the opening comes forward with it: those triangles leave the room's mesh and get their own, with the same material
  room.updateMatrixWorld(true); const v = new THREE.Vector3(), found = []; room.traverse(o => { if (!o.isMesh || !o.geometry.index) return; const base = o.name.replace(/\d+$/, ''); if (!/^(panel|hard|strip|metal)$/.test(base) && o.material?.metalness !== 1 && !/^metal/.test(base)) return; found.push(o); });
  for (const o of found) {
    const P = o.geometry.attributes.position, I = o.geometry.index, a = [], b = [], inn = i => { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); return v.x > 7.4 && v.x < 9.9 && v.z > 5.949 && v.z < 6.62 && v.y > -.1 && v.y < 3.02; };
    for (let i = 0; i < I.count; i += 3) { const t = [I.getX(i), I.getX(i + 1), I.getX(i + 2)]; (t.every(inn) ? a : b).push(...t); } if (!a.length) continue;
    const g = new THREE.BufferGeometry(); for (const k in o.geometry.attributes) g.setAttribute(k, o.geometry.attributes[k]); g.setIndex(a); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(8.65, 1.5, 6.3), 3).applyMatrix4(o.matrixWorld.clone().invert());
    const q = new THREE.Mesh(g, o.material); q.name = o.name; o.matrixWorld.decompose(q.position, q.quaternion, q.scale); q.onBeforeRender = () => { if (q.material !== o.material) q.material = o.material; }; cut.push([o, I]); o.geometry.setIndex(b); deco.add(q);
  }
  const wipe = () => { const G = new Set(), M = new Set(); part.traverse(o => { if (o.isMesh) { G.add(o.geometry); [].concat(o.material).forEach(m => M.add(m)); o.dispose?.(); } }); G.forEach(g => g.dispose()); M.forEach(m => m.dispose()); leafMats.forEach(t => t.dispose()); leafMats = []; mats.clear(); part.clear(); leaves = []; };
  function choose(n) {
    const o = list.find(q => q.n0 === n) || list[0]; if (o === O) return; wipe(); O = o; const wall = () => six({ color: '#e6e0d6', roughness: .95 }), th = .075;
    if (!o.lift) { box(part, wall(), XW, 0, o.face - th, o.M, 3, o.face); box(part, wall(), XW, 0, 5.951, XW + .03, 3, o.face - th); if (o.ext) box(part, wall(), X0, 0, 5.75, o.M, 3, 5.965); }
    else { box(part, wall(), XW, 3, o.y(o.n - 1) - .05, 15.7, 3.105, 5.749); box(part, wall(), X0, 3, 5.75, 15.7, 3.105, 5.934); }
    const line = new THREE.MeshBasicMaterial({ color: '#2b2724' }); for (const j of new Set(o.tracks)) box(part, line, o.lift ? XW : o.M, 2.99, o.y(j) - .009, 15.7, 2.9985, o.y(j) + .009);
    for (let i = 0; i < o.doors; i++) { const g = new THREE.Group(); FIN[o.fin](g, o.w); if (o.bay && i < o.doors - 1) box(g, six({ color: '#1f1a17', roughness: 1 }), o.w - .004, .012, -.008, o.w + .004, H, .008); const q = new THREE.Mesh(new THREE.PlaneGeometry(o.w, .34), new THREE.MeshBasicMaterial({ map: shade(), transparent: true, depthWrite: false })); q.rotation.x = -Math.PI / 2; q.position.set(o.w / 2, .0065, 0); g.add(q); part.add(g); leaves.push(g); }
    deco.position.z = o.face - 5.95; set(s);
  }
  function set(k) { s = k; if (O) place(O, k).forEach(([x, y], i) => leaves[i].position.set(x, 0, y)); }
  choose(1);
  return { group, list: list.map(o => ({ n: o.n0, name: o.name })), choose, set, get n() { return O.n0; },
    blocks: (x, a, b, gap = .1) => place(O, s).some(([X, Y]) => x > X - gap && x < X + O.w + gap && (a - Y) * (b - Y) <= 0), front: () => [XW, O.lift ? O.y(O.n - 1) - .02 : 5.75, O.M, O.face],      // the wall as it stands now, for walking
    env(e) { env = e; for (const m of mats) { m.envMap = e[m.userData.side]; m.needsUpdate = true; } },
    drop() { wipe(); deco.children.forEach(q => q.geometry.dispose()); texs.forEach(t => t.dispose()); cut.forEach(([o, I]) => o.geometry.setIndex(I)); root.remove(group); } };
}
