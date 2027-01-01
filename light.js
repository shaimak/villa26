// Light loading: one small packed file per room first, the sharp pictures after it. Every file has an address with its own number (files.js), and what has arrived once stays on the device, so only what changed is fetched again
import { FILES, PAKS } from './files.js?s=79bd7024';
const DAY = [], url = p => p + (FILES[p] ? '?s=' + FILES[p][0] : ''), again = async (f, n = 5) => { for (let i = 0; ; i++) try { return await f(); } catch (e) { if (i >= n - 1 || e.gone) throw e; await new Promise(r => setTimeout(r, 500 * (i + 1) + Math.random() * 400)); } };
const store = self.caches ? caches.open('villa26').catch(() => null) : Promise.resolve(null), flying = new Map();
export const count = { net: 0, kept: 0 }, size = p => FILES[p]?.slice(2);      // width and height, only listed for the phone's pictures
async function fetched(p, tell, low) {
  const a = url(p), s = FILES[p] && await store, old = s && await s.match(a).catch(() => null); if (old) { const b = await old.blob(); count.kept += b.size; tell?.(1); return b; }
  return again(async () => {
    const r = await fetch(a, low ? { priority: 'low' } : { priority: 'high' }); if (!r.ok) throw Object.assign(Error(p + ' ' + r.status), { gone: r.status === 404 }); let b; const total = FILES[p]?.[1];
    if (tell && total && r.body) { const R = r.body.getReader(), l = []; let n = 0; for (;;) { const { done, value } = await R.read(); if (done) break; l.push(value); n += value.length; tell(Math.min(1, n / total)); } b = new Blob(l, { type: r.headers.get('content-type') || '' }); } else b = await r.blob();
    count.net += b.size; if (s && b.size === total) s.put(a, new Response(b, { headers: { 'content-type': b.type || 'application/octet-stream' } })).catch(() => {}); return b;
  });
}
export const file = (p, tell, low) => { const f = flying.get(p); if (f) { if (tell) f.tell.push(tell); return f.job; } const q = { tell: tell ? [tell] : [] }; q.job = fetched(p, k => q.tell.forEach(t => t(k)), low).finally(() => flying.delete(p)); flying.set(p, q); return q.job; };
export const get = async p => { const b = await file(p); return { ok: true, status: 200, body: b.stream(), json: async () => JSON.parse(await b.text()) }; };      // like fetch, for the small lists
const bitmap = b => createImageBitmap(b, { imageOrientation: 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
export const picture = async (p, low) => bitmap(await file(p, null, low));
const plain = async b => new Uint8Array(await new Response(b.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
export const packed = d => self.DecompressionStream && PAKS[d];
export const prefetch = d => packed(d) ? file(PAKS[d], null, true) : null;
// the sharp pictures of a room, and putting one on the device without opening it
export const sharp = (d, phone) => { const a = d + (phone ? '/phone/' : '/'); return Object.keys(FILES).filter(p => p.startsWith(a) && p.endsWith('.webp') && !p.slice(a.length).includes('/')); };
export const keep = async p => { const s = await store; if (s && !await s.match(url(p)).catch(() => null)) await file(p, null, true); };
// the packed shape back into the file three.js knows
export function unpack(head, raw) {
  const text = new TextEncoder().encode(JSON.stringify(head.gltf)), jl = text.length + 3 & ~3, out = new ArrayBuffer(28 + jl + head.bin), v = new DataView(out), o = 28 + jl; [0x46546C67, 2, out.byteLength, jl, 0x4E4F534A].forEach((x, i) => v.setUint32(i * 4, x, true)); const u8 = new Uint8Array(out); u8.fill(32, 20, 20 + jl); u8.set(text, 20); v.setUint32(20 + jl, head.bin, true); v.setUint32(24 + jl, 0x004E4942, true);
  const f4 = new Float32Array(out, 0, out.byteLength >> 2), u4 = new Uint32Array(out, 0, out.byteLength >> 2), u2 = new Uint16Array(out, 0, out.byteLength >> 1); let q = 0;
  for (const [kind, at, step, n, c, m, size, k] of head.parts) {
    const N = n * c, one = m > 1 ? q + N : -1, two = m > 2 ? q + 2 * N : -1, three = m > 3 ? q + 3 * N : -1, big = size === 4, W = kind === 1 ? f4 : big ? u4 : u2, s = step / size;
    for (let j = 0; j < c; j++) {
      let sum = 0, w = (o + at) / size + j; const end = (j + 1) * n;
      for (let i = j * n; i < end; i++, w += s) {
        let x = raw[q + i]; if (one >= 0) x |= raw[one + i] << 8; if (two >= 0) x |= raw[two + i] << 16; if (three >= 0) x |= raw[three + i] << 24; const d = x >>> 1 ^ -(x & 1);
        if (kind === 0) { const I = sum - d; W[w] = I; if (I >= sum) sum = I + 1; } else { sum = sum + d | 0; W[w] = kind === 1 ? sum / k : sum; }
      }
    }
    q += N * m;
  }
  return out;
}
export async function room(gltf, d, tell) {      // the model with .tiny (first pictures), .doors and .cabs
  if (!packed(d)) { const g = await gltf.parseAsync(await (await file(d + '/room.glb', tell)).arrayBuffer(), ''); g.tiny = {}; if (FILES[d + '/doors.json']) g.doors = await (await get(d + '/doors.json')).json(); return g; }
  const b = await file(PAKS[d], tell), h = new DataView(await b.slice(0, 12).arrayBuffer()), hl = h.getUint32(4, true), gl = h.getUint32(8, true), [head, raw] = await Promise.all([plain(b.slice(12, 12 + hl)), plain(b.slice(12 + hl, 12 + hl + gl))]), H = JSON.parse(new TextDecoder().decode(head)), g = await gltf.parseAsync(unpack(H, raw), '');
  g.tiny = Object.fromEntries(Object.entries(H.tiny).map(([k, [a, l]]) => [k, () => bitmap(b.slice(12 + hl + gl + a, 12 + hl + gl + a + l, 'image/webp'))])); g.doors = H.doors; g.cabs = H.cabs || []; return g;
}
export async function sweep() { const s = await store; if (s) for (const r of await s.keys()) { const u = new URL(r.url), p = Object.keys(FILES).find(f => u.pathname.endsWith('/' + f)); if (!p || '?s=' + FILES[p][0] !== u.search) s.delete(r); } }      // old versions leave the device
if (packed('outside')) file(PAKS.outside).then(() => file(PAKS.main)).catch(() => {});      // the front of the house is on its way before anything else is ready
