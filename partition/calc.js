// All sums of this page, in millimetres. x runs from the end of the lift wall (0) to the far wall (W). Doors hide at x < 0
export const PLAN = { W: 5740, H: 2985, LAP: 40, SHEET_W: 1220, SHEET_H: 2440, LONG: 3050, WALL: 2600 };      // from the 2024 plan; the laps are ours
export const T = { door: 40, pitch: 48, track: 45, high: 50, air: 15, skin: 75, gap: 20, saw: 4, trim: 10, beam: 90 };           // door thickness, track to track, track width and height, air beside the doors, new thin wall, space between parked rows, saw cut, trimming in the height, steel beam with the track inside
// tracks: the track of each door, from the lift wall to the far wall. hide: how many go behind the wall; the rest stand at the far end. row: 1 = second row behind the wall
export const OPT = [
  { name: '3 + 2 on two tracks', short: '3 hide, 2 stay', tracks: [0, 1, 0, 1, 0], hide: 3, row: [1, 0, 0], good: 'Thinnest track for five doors.', bad: 'Needs almost the whole wall beside the lift to hide three doors.' },
  { name: '3 + 2 on three tracks', short: '3 hide, 2 stay', tracks: [0, 1, 2, 1, 0], hide: 3, row: [0, 0, 0], good: 'Same doors, but the hidden ones need only 1.2 m of wall.', bad: 'One more track, so the wall comes 5 cm further forward.' },
  { name: 'All 5 behind the wall, three tracks', short: '5 hide', tracks: [0, 1, 2, 1, 0], hide: 5, row: [1, 1, 0, 0, 0], good: 'The opening is completely free.', bad: 'Five doors to push, in two rows behind the wall.' },
  { name: 'All 5 behind the wall, five tracks', short: '5 hide', tracks: [0, 1, 2, 3, 4], hide: 5, row: [0, 0, 0, 0, 0], good: 'Completely free opening, and only 1.2 m of wall. The doors can be linked, so one pull moves all.', bad: 'Widest track, and the wall comes 34 cm forward.' },
  { name: 'All 5 at the far end', short: '4 slide, 1 fixed', tracks: [0, 1, 2, 3, 4], hide: 0, row: [], good: 'No new wall and nothing behind the lift wall. Kits with 4 sliding doors and 1 fixed door exist, but we have not found one long enough yet.', bad: 'Five tracks across the ceiling, and five doors standing together at the far end.' }
];
export const HOW = {
  low: { name: 'Lower doors', text: 'Each door comes out of one sheet, with no joint. A steel beam above the doors holds the tracks, and a fixed part closes the rest up to the ceiling.' },
  bar: { name: 'Full height, metal bar', text: 'One long piece below, a short piece above, a thin metal bar between them. The doors reach the ceiling.' },
  three: { name: 'Full height, three parts', text: 'Two bars and three equal pieces. Looks calm and planned, but wastes more of each sheet.' },
  one: { name: 'Full height, longer sheet', text: 'Laminate is also made in 10 x 4 feet (1,220 x 3,050 mm), and glass is sold longer than the door. No bar needed.' }
};
export const doorHeight = (how, m = PLAN) => how !== 'low' || m.H <= m.SHEET_H - T.trim ? m.H : Math.min(m.SHEET_H - T.trim, m.H - T.beam);      // m.H is the full height between floor and ceiling track
export const fixedHeight = (how, m = PLAN) => { const d = doorHeight(how, m); return d === m.H ? 0 : m.H - d - T.beam; };
export function solve(o, m = PLAN) {
  const n = o.tracks.length, t = Math.max(...o.tracks) + 1, stay = n - o.hide, laps = o.tracks.slice(1).map((k, i) => k === o.tracks[i] ? 0 : m.LAP);      // two doors on one track meet edge to edge
  const w = (m.W + (o.hide ? m.LAP : 0) + laps.reduce((a, b) => a + b, 0)) / n, closed = [o.hide ? -m.LAP : 0]; laps.forEach((l, i) => closed.push(closed[i] + w - l));      // the first door also reaches behind the wall end
  const open = o.tracks.map((_, i) => i >= o.hide ? m.W - w : -10 - w - (o.row[i] || 0) * (w + T.gap)), rows = o.hide ? Math.max(...o.row) + 1 : 0;
  const band = T.door + (t - 1) * T.pitch, wall = o.hide ? 2 * T.air + band + T.skin : 0;
  return { n, t, stay, w, closed, open, rows, band, wall, inside: o.hide ? 2 * T.air + band : 0, park: rows ? rows * w + (rows - 1) * T.gap + 10 : 0, clear: stay ? m.W - w : m.W, y: k => T.air + T.door / 2 + k * T.pitch };
}
export function place(o, s, k) {      // left edge of every door; k = 0 closed, 1 open. You push one door and it takes the next ones along
  const h = o.hide, c = s.closed, e = s.open, L = h ? c[h - 1] + (e[h - 1] - c[h - 1]) * k : 0, R = h < s.n ? c[h] + (e[h] - c[h]) * k : 0;
  return c.map((x, i) => i < h ? Math.min(x, L + e[i] - e[h - 1]) : Math.max(x, Math.min(R, e[i])));
}
export function sheets(o, s, how, m = PLAN) {      // 8 x 4 sheets (or 10 x 4 for `one`) for ONE face of all doors; big offcuts are used again
  const { SHEET_W: A, SHEET_H: B } = m, sheet = how === 'one' ? m.LONG : B, n = s.n, over = s.w - A, per = f => Math.max(1, Math.floor((sheet + T.saw) / (f + T.saw)));
  const cut = (count, f) => f <= 0 ? 0 : Math.ceil(count / per(f)) + (over > .5 ? Math.ceil(count / (per(f) * Math.floor((A + T.saw) / (over + T.saw)))) : 0);
  if (how === 'low') { const f = fixedHeight(how, m); return { total: cut(n, doorHeight(how, m)) + (f > 0 ? Math.ceil(Math.ceil(m.W / A) / per(f)) : 0), fixed: f > 0 ? Math.ceil(Math.ceil(m.W / A) / per(f)) : 0, fits: true, joint: over > .5 }; }
  if (m.H <= sheet && how !== 'three') return { total: cut(n, m.H), fits: true, joint: over > .5 };
  if (how === 'one') return { total: 0, fits: false, joint: over > .5 };
  const rest = m.H - B; let total = 0; if (how === 'bar') total = cut(n, B) + cut(n, rest); if (how === 'three') total = cut(3 * n, m.H / 3);
  return { total, fits: true, joint: over > .5 };
}
