// All sums of this page, in millimetres. x runs from the end of the lift wall (0) to the far wall (W). Doors hide at x < 0
export const PLAN = { W: 5740, H: 2985, LAP: 50, SHEET_W: 1220, SHEET_H: 2440, LONG: 3050, WALL: 2600 };      // from the 2024 plan; the laps are ours
export const T = { door: 40, pitch: 48, track: 45, high: 50, air: 15, skin: 75, gap: 20, saw: 4, trim: 10, beam: 90, gapTop: 10 };           // door thickness, track to track, track width and height, air beside the doors, new thin wall, space between parked rows, saw cut, trimming in the height, least space for the tracks and the steel, space above the doors
// tracks: the track of each door, from the lift wall to the far wall. hide: how many go behind the wall; the rest stand at the far end. row: 1 = second row behind the wall
export const OPT = [
  { name: 'All 5 behind the wall, three tracks', short: 'Everything free', tracks: [0, 1, 2, 1, 0], hide: 5, row: [1, 1, 0, 0, 0], good: 'The best one if the wall allows it: open, the whole opening is free and no door is left standing.', bad: 'The hidden doors need almost the whole wall beside the lift, so measure that wall first.' },
  { name: '3 + 2 on three tracks', short: '3 hide, 2 stay', tracks: [0, 1, 2, 1, 0], hide: 3, row: [0, 0, 0], good: 'The hidden doors need only 1.2 m of wall, so it fits easily.', bad: 'Two doors stay at the far end, one behind the other.' },
  { name: '3 + 2 on two tracks', short: '3 hide, 2 stay', tracks: [0, 1, 0, 1, 0], hide: 3, row: [1, 0, 0], good: 'The thinnest one with overlapping doors. The new wall comes 5 cm less forward.', bad: 'Needs almost the whole wall beside the lift, and two doors stay at the far end.' },
  { name: 'One track', short: '2 hide, 3 are fixed', tracks: [0, 0, 0, 0, 0], hide: 2, row: [1, 0], good: 'Thinnest and simplest. The doors meet edge to edge like one flat wall.', bad: 'Only two doors can move away. Three are fixed, so less than half of the opening gets free. There is no overlap, so small gaps show between the doors.' }
];
export const doorHeight = (m = PLAN) => Math.min(m.SHEET_H - T.trim, m.H - T.gapTop - T.beam);      // one 8 feet sheet high; m.H is floor to ceiling
export const stripFrom = (m = PLAN) => doorHeight(m) + T.gapTop, stripHeight = (m = PLAN) => m.H - stripFrom(m);      // the ceiling comes down to here along the tracks
export function solve(o, m = PLAN) {
  const n = o.tracks.length, t = Math.max(...o.tracks) + 1, stay = n - o.hide, laps = o.tracks.slice(1).map((k, i) => k === o.tracks[i] ? 0 : m.LAP);      // two doors on one track meet edge to edge
  const w = (m.W + (o.hide ? m.LAP : 0) + laps.reduce((a, b) => a + b, 0)) / n, closed = [o.hide ? -m.LAP : 0]; laps.forEach((l, i) => closed.push(closed[i] + w - l));      // the first door also reaches behind the wall end
  const gap = t === 1 ? 0 : T.gap, open = o.tracks.map((_, i) => i >= o.hide ? t === 1 ? closed[i] : m.W - w : -10 - w - (o.row[i] || 0) * (w + gap)), rows = o.hide ? Math.max(...o.row) + 1 : 0;
  const band = T.door + (t - 1) * T.pitch, wall = o.hide ? 2 * T.air + band + T.skin : 0;
  return { n, t, stay, w, closed, open, rows, band, wall, inside: o.hide ? 2 * T.air + band : 0, park: rows ? rows * w + (rows - 1) * gap + 10 : 0, clear: stay ? open[o.hide] : m.W, stays: stay ? m.W - open[o.hide] : 0, y: k => T.air + T.door / 2 + k * T.pitch };
}
export function place(o, s, k) {      // left edge of every door; k = 0 closed, 1 open. You push one door and it takes the next ones along
  const h = o.hide, c = s.closed, e = s.open, L = h ? c[h - 1] + (e[h - 1] - c[h - 1]) * k : 0, R = h < s.n ? c[h] + (e[h] - c[h]) * k : 0;
  return c.map((x, i) => i < h ? Math.min(x, L + e[i] - e[h - 1]) : Math.max(x, Math.min(R, e[i])));
}
export const sheets = (s, m = PLAN) => s.n * Math.ceil((s.w - .5) / m.SHEET_W);      // 8 x 4 sheets for one face of all doors: every door comes out of one sheet
export const four = (m = PLAN) => ({ covers: 4 * m.SHEET_W - 4 * m.LAP, each: (m.W + 4 * m.LAP) / 4 });      // why not four doors: the wall end and the three meetings each take one overlap
