// NS Villa. All sizes in mm, read from the June 2024 plans; where the site video differs, the video wins.
// x = south to north, y = west (back) to east (road), z = up from ground floor level. Origin = back left wall corner.
const HOUSE = (() => {
  const L = [0, 3900, 7500], CEIL = [3500, 3350, 3200], ROOF = 10700, ROAD = -300;
  const boxes = [], rails = [], prisms = [];
  // f = floor shown in the cut view (3 = roof). walk: feet can stand on it. ghost: no collision.
  const box = (f, m, [x0, y0, x1, y1], z0, z1, o = {}) => boxes.push({ f, m, x0, y0, z0, x1, y1, z1, ...o });

  // A wall with openings [from, to, sill, head, kind] along its long side; sill and head are measured from floor f.
  // kinds: w window, s sliding (half left open), d door, o plain opening, g glass only, x one fixed pane, m milky glass; b or t after x and m = bottom or top part of a window that crosses a floor
  function wall(f, m, r, z0, z1, ops = [], o = {}) {
    const [x0, y0, x1, y1] = r, alongX = x1 - x0 > y1 - y0, b = L[f];
    const [s, e] = alongX ? [x0, x1] : [y0, y1];
    const at = (a, c, d0 = 0, d1 = 1) => {
      const [p, q] = alongX ? [y0, y1] : [x0, x1], w = q - p;
      return alongX ? [a, p + w * d0, c, p + w * d1] : [p + w * d0, a, p + w * d1, c];
    };
    const cuts = [...new Set([s, e, ...ops.flatMap(q => [q[0], q[1]])])].filter(v => v >= s && v <= e).sort((a, c) => a - c);
    for (let i = 0; i < cuts.length - 1; i++) {
      const [a, c] = [cuts[i], cuts[i + 1]];
      let z = z0;
      for (const q of ops.filter(q => q[0] <= a && q[1] >= c).sort((p, q) => p[2] - q[2])) {
        if (b + q[2] > z) box(f, m, at(a, c), z, b + q[2], o);
        z = Math.max(z, b + q[3]);
      }
      if (z < z1) box(f, m, at(a, c), z, z1, o);
    }
    for (const [a, c, sill, head, kind] of ops) {
      const k = kind[0], part = kind[1]; if (k === 'o') continue;
      const s0 = b + sill, h = b + head, t = 55, mat = k === 'd' ? 'teak' : 'frame';
      const bar = (p, q, u, v) => box(f, mat, k === 'd' ? at(p, q, -.05, 1.05) : at(p, q, .3, .7), u, v, { ghost: 1 });
      if (k === 'g') { box(f, mat, at(a, c, .42, .58), h - 38, h, { ghost: 1 }); for (const p of [a, c - 25]) box(f, mat, at(p, p + 25, .36, .64), h - 55, h + 12, { ghost: 1 }); box(f, 'glass', at(a, c, .48, .52), s0, h - 38); continue; }      // plain glass with one slim black rail and two brackets (photo 349)
      bar(a, a + t, s0, h); bar(c - t, c, s0, h); if (part !== 'b') bar(a, c, h - t, h);
      if (k === 'd') continue;
      if (part !== 't') bar(a, c, s0, s0 + (k === 's' ? 15 : t));
      const mid = (a + c) / 2;
      if (c - a >= 1200 && 'ws'.includes(k)) bar(mid - (c - a > 4000 ? 60 : 25), mid + (c - a > 4000 ? 60 : 25), s0, h);
      if (c - a > 4000) for (const q of [(a + mid) / 2, (mid + c) / 2]) bar(q - 30, q + 30, s0, h);      // front sliding door: four panels, double post in the middle
      if (part === '4') for (const q of [(a + mid) / 2, (mid + c) / 2]) bar(q - 25, q + 25, s0, h);      // big terrace door: four panels (not used now: the terrace door beside the ladder has two wide leaves, photos 338, 360, 366)
      if (k === 'w' && f && head - sill > 1500 && a !== 6010) bar(a, c, s0 + 550, s0 + 610);                           // bedroom and office windows: fixed glass below, opening part above
      box(f, k === 'm' ? 'milky' : 'glass', at(k === 's' ? mid : a, c, .48, .52), s0, h);
    }
  }
  const W = (f, r, ops, m = 'white') => wall(f, m, r, L[f], f === 2 ? ROOF : f === 1 && r[0] >= 9350 ? 7300 : L[f + 1] - 5, ops); // stops just under the floor above

  // ---------- floors and ceilings ----------
  box(0, 'floor', [-100, -100, 15900, 14350], ROAD, 0, { walk: 1 });
  box(0, 'floor', [10300, 14350, 15897, 16347], ROAD, 0, { walk: 1 });            // front deck
  box(0, 'paving', [6600, 14390, 10100, 16020], ROAD, 0, { walk: 1 });             // entrance: landing and three steps of 100 mm down to the path (builder's plan, photos 22, 41, 481)
  for (const [y0, y1, z] of [[16020, 16730, -100], [16730, 17230, -200]]) box(0, 'paving', [7800, y0, 10280, y1], ROAD, z, { walk: 1 });
  box(0, 'paving', [15900, 700, 20100, 6300], ROAD, -50, { walk: 1 });            // side deck
  const slab = (f, list) => list.forEach(r => {
    box(f, 'floor', r, L[f] - 100, L[f], { walk: 1 });
    box(f, 'ceiling', r, L[f - 1] + CEIL[f - 1], L[f] - 100);
  });
  slab(1, [[-90, -90, 4890, 16340], [4890, 4100, 7350, 14340], [7350, 4400, 9550, 14340], [9550, 5750, 10110, 14340], [10110, 5750, 15900, 16340]]);
  slab(2, [[-90, -90, 4890, 16340], [4890, 4100, 7350, 14340], [7360, -90, 10290, 4100], [7350, 4100, 10290, 14340]]);      // 7360: the slab edge stays inside the stair wall
  box(2, 'paving', [10290, -90, 16200, 16340], 7330, 7425, { walk: 1 }); box(2, 'ceiling', [10290, -90, 16200, 16340], 7180, 7330);           // terrace
  box(3, 'ceiling', [-90, -90, 4890, 16340], ROOF, 10950);
  box(3, 'ceiling', [4890, -90, 10290, 14340], ROOF, 10950);
  box(3, 'white', [7350, 2250, 9550, 4400], 10950, 11900);                         // lift top: white, its rim is in walls.py (photos 389, 392, 415, 417)

  // ---------- stairs: 150 mm risers, 275 mm treads ----------
  function flight(f, x0, x1, y, dir, z, n, gx) {
    for (let i = 0; i < n; i++) {
      const a = y + dir * 275 * i, c = a + dir * 275, top = z + 150 * (i + 1);
      const r = [x0, Math.min(a, c), x1, Math.max(a, c)];
      box(f, 'floor', r, top - 150, top, { walk: 1 }); box(f, 'under', r, top - 300, top - 150, { ghost: 1 });      // folded marble, white stepped underside
      box(f, 'glass', [gx, r[1], gx + 15, r[3]], top - 100, top + 820);
    }
    rails.push({ f, x: gx + 7, y0: y, z0: z + 975, y1: y + dir * 275 * n, z1: z + 150 * n + 975 });
  }
  const landing = (f, z) => { box(f, 'floor', [4900, 100, 7350, 1350], z - 50, z, { walk: 1 }); box(f, 'under', [4900, 100, 7350, 1350], z - 200, z - 50, { ghost: 1 }); };
  flight(0, 4900, 6050, 5200, -1, 0, 14, 6060); landing(0, 2250);
  flight(0, 6200, 7350, 1350, 1, 2250, 10, 6175);
  flight(1, 4900, 6050, 4650, -1, 3900, 12, 6060); landing(1, 5850);
  flight(1, 6200, 7350, 1350, 1, 5850, 10, 6175);
  const guard = (f, r, z) => { box(f, 'glass', r, z, z + 1000); box(f, 'frame', r.map((v, i) => v + (i < 2 ? -15 : 15)), z + 1000, z + 1040); };
  guard(2, [4900, 4100, 6190, 4115], 7500);
  guard(1, [9440, 4400, 9455, 5750], 3900);                                        // lounge looking into the living room

  // ---------- lift, on every floor ----------
  for (const f of [0, 1, 2]) {
    W(f, [7350, 2250, 9550, 2450]); W(f, [7350, 2450, 7550, 4400]); W(f, [9350, 2450, 9550, 4400]);
    W(f, [7550, 4200, 9350, 4400], [[8050, 8850, 0, 2300, 'o']]);
    box(f, 'metal', [8050, 4260, 8850, 4300], L[f], L[f] + 2300);
    W(f, [4700, 100, 4900, f ? 16150 : 5950], [
      [[4930, 5530, 950, 2400, 'o']],
      [[5990, 6990, 0, 2750, 'd']],
      [[4750, 5750, 0, 2750, 'd'], [10650, 11500, 0, 2750, 'd'], [11850, 12830, 0, 2750, 'd']]][f]);
  }

  // ---------- ground floor ----------
  const DH = f => [[1100, 5050, f ? 0 : 0, f ? 2750 : 3900, 'o']];
  W(0, [-100, -100, 15900, 100], [[890, 3890, 1000, 2750, 'w'], [5370, 6870, 2500, 3900, 'xb'], [8200, 8800, 1400, 2000, 'm'], [8200, 8800, 3550, 3900, 'mb']]);
  W(0, [-100, 100, 100, 14150], [[3250, 3850, 1000, 2750, 'w'], [4600, 5200, 1200, 2750, 'm'], [6175, 9675, 750, 2750, 'w'], [10650, 11150, 1200, 2750, 'm'], [12550, 13400, 0, 2750, 'd']]);
  W(0, [15700, 100, 15900, 14150], [...DH(0), [6930, 8930, 0, 3000, 's']]);
  W(0, [-100, 14150, 10300, 14350], [[1860, 4410, 1100, 1700, 'w'], [8200, 9400, 0, 3000, 'd']]);
  W(0, [10300, 14150, 15900, 14350], [[10300, 15700, 0, 3000, 's']]);
  box(0, 'teak', [9340, 12960, 9390, 14140], 0, 2950, { ghost: 1 });                             // main door, open
  W(0, [100, 4150, 4700, 4300], [[1100, 1950, 0, 2750, 'd'], [3500, 4500, 0, 2750, 'd']]);
  W(0, [3350, 4300, 3500, 5950]); W(0, [100, 5800, 3350, 5950]);
  const store = [250, 1100, 2250, 3900, 'o'];                                       // store door on the stair landing
  W(0, [7350, 100, 7550, 2250], [[250, 1100, 0, 2050, 'd'], store]);
  W(0, [9350, 100, 9550, 2250]); wall(0, 'white', [7550, 1100, 7850, 2250], 0, 2100);                   // second one is the electrical shaft
  box(0, 'floor', [7550, 100, 9350, 2250], 2100, 2250, { walk: 1 });
  W(0, [7350, 5750, 9950, 5950]);                                                   // site video: closed between the columns; no wall beside the lift
  W(0, [100, 9900, 8010, 10100], [[4900, 5850, 0, 2750, 'd'], [6500, 7300, 0, 2750, 'd']]);        // kitchen door: on site it is beside the column, next to the puja room (photos 74, 80, 90, 98), not where the 2024 plan has it
  box(0, 'white', [4700, 10100, 4900, 10650], 0, 3500);                              // column that stands out into the kitchen
  W(0, [1610, 10100, 1760, 14150], [[12550, 13400, 0, 3500, 'o']]);
  W(0, [5910, 10100, 6060, 14150], [[12550, 13400, 0, 2750, 'd']]);
  W(0, [6060, 12050, 7860, 12200]); W(0, [7860, 10100, 8010, 14150]);
  W(0, [10100, 14350, 10300, 16050]);
  box(0, 'white', [15700, 14350, 15900, 16350], ROAD, 3000); box(0, 'white', [15900, 16060, 16350, 16350], ROAD, 3000);      // north side of the front porch: wall in line with the villa, thick end post (photos 27, 38)
  // three-bay glazing of the double-height room, one door in the middle
  for (const [f, z0, z1] of [[0, 0, 3900], [1, 3900, 6650]]) {
    for (const y of [1100, 2400, 3700, 4990]) box(f, 'frame', [15770, y, 15850, y + 60], z0, z1);
    for (const z of f ? [6590] : [0, 2750]) box(f, 'frame', [15770, 1100, 15850, 5050], z, z + 60, { ghost: 1 });
    for (const [y0, y1] of [[1100, 2400], [2400, 3700], [3700, 5050]]) box(f, 'glass', [15800, y0, 15815, y1], y0 === 2400 && !f ? 2750 : z0, z1);
  }
  for (const y of [2460, 3610]) box(0, 'frame', [15775, y, 15845, y + 90], 0, 2750, { ghost: 1 });     // black glass door in the middle
  box(0, 'frame', [15775, 2550, 15845, 3610], 2660, 2750, { ghost: 1 }); box(0, 'frame', [15775, 2550, 15845, 3610], 0, 70, { ghost: 1 }); box(0, 'glass', [15800, 2550, 15815, 3610], 70, 2660, { ghost: 1 });

  // ---------- first floor ----------
  W(1, [-100, -100, 15900, 100], [[890, 3890, 300, 2750, 'w'], [5370, 6870, 0, 1050, 'xt'], [5370, 6870, 2250, 3600, 'xb'], [8200, 8800, 0, 900, 'mt']]);
  const S1 = [[5950, 6650, 300, 2750], [7830, 8590, 1200, 2750, 'm'], [14840, 15440, 300, 2750]], N1 = [[8390, 9140, 1200, 2750, 'm'], [11400, 12600, 300, 2750], [14600, 15800, 300, 2750]];
  const S2 = [[4150, 4750, 300, 2750], [6640, 7400, 1200, 2750, 'm'], [10650, 11150, 1200, 2750, 'm'], [12600, 13500, 300, 2750], [14350, 15240, 300, 2750]];
  const as = (l, k) => l.map(q => [...q.slice(0, 4), k === 'w' ? q[4] || 'w' : k]);
  W(1, [-100, 100, 100, 16150], as(S1, 'w'));
  W(1, [15700, 100, 15900, 16150], [...DH(1), ...as(N1, 'w')]);
  wall(1, 'white', [-100, 16150, 4900, 16350], 3500, 7500);
  wall(1, 'white', [10100, 16150, 15900, 16350], 3500, 7500, [[14400, 15300, 300, 2750, 'w']]);
  W(1, [100, 6990, 2900, 7140]); W(1, [3900, 6990, 4700, 7140]);
  W(1, [2750, 7140, 2900, 11140], [[7840, 8690, 0, 2750, 'd']]);
  W(1, [100, 11140, 4700, 11290], [[2900, 3900, 0, 2750, 'd']]);
  W(1, [7350, 100, 7550, 2250], [[250, 1100, 0, 1100, 'o']]); W(1, [9350, 100, 9550, 2250]);
  box(1, 'white', [7550, 100, 9350, 2250], 5600, 5750);
  W(1, [9350, 5750, 15700, 5950]);
  W(1, [10100, 5950, 10300, 16150], [[10290, 11290, 0, 2750, 'd']]);
  W(1, [12950, 5950, 13100, 9900], [[8300, 9150, 0, 2750, 'd']]);
  W(1, [10300, 9900, 15700, 10100], [[11900, 12800, 0, 3350, 'o']]);
  W(1, [4900, 11400, 10100, 11600], [[5800, 9400, 0, 2750, 's']]);
  box(1, 'white', [4900, 14150, 10100, 14350], 3900, 4700);                         // balcony wall; the ledge on top runs out over the entrance

  // ---------- second floor ----------
  const SFW = [[890, 3890, 300, 2750, 'w'], [5370, 6870, 0, 1050, 'xt']];                              // laundry has no window (owner)
  wall(2, 'white', [-100, -100, 4900, 100], 7500, 11600, SFW.slice(0, 1));
  wall(2, 'white', [4900, -100, 11500, 100], 7500, 11300, SFW.slice(1));
  wall(2, 'white', [-100, 100, 100, 16150], 7500, 10950, as(S2, 'w'));
  wall(2, 'white', [-100, 16150, 4900, 16350], 7500, 11600, [[3150, 4050, 300, 2750, 'w']]);
  box(2, 'white', [4700, 14150, 4900, 16150], ROOF, 11600);                        // the roof is one open floor; only this short piece at the front (photos 381, 391, 415)
  const W4 = [6010, 9010, 1000, 2750], SD = [[5950, 9550, 0, 2750], [10520, 13520, 0, 2750]], LD = [1300, 2150, 0, 2750];
  wall(2, 'white', [4900, 14150, 10300, 14350], 7100, 11300, [[...W4, 'w']]);
  wall(2, 'white', [10100, 4400, 10300, 14150], 7500, 11300, [[...SD[0], 's'], [...SD[1], 's']]);
  wall(2, 'white', [10100, 100, 10300, 2250], 7500, 11300, [[...LD, 'd']]);
  box(2, 'white', [10100, 2250, 10300, 4400], 10250, 11300);
  W(2, [100, 5750, 2900, 5950]); W(2, [3900, 5750, 4700, 5950]);
  W(2, [2750, 5950, 2900, 9600], [[6650, 7500, 0, 2750, 'd']]);
  W(2, [100, 9600, 4700, 9800]); W(2, [100, 11600, 4700, 11750]);
  W(2, [7350, 100, 7550, 2250]); W(2, [9550, 2250, 10300, 2450]); W(2, [9550, 4200, 10300, 4400]);
  box(2, 'white', [11500, -100, 15900, 100], 7495, 8500);                           // starts where the wall below ends, or both faces lie in the same place and show a stripe
  for (const r of [[15900, -100, 16200, 100], [16200, -100, 16350, 16350], [10100, 14350, 10300, 16150]]) box(2, 'white', r, 7425, 8500);
  wall(2, 'white', [10100, 16150, 15900, 16350], 7500, 8500, [[14400, 15300, 0, 1000, 'g']]); box(2, 'white', [15900, 16150, 16200, 16350], 7425, 8500);      // starts on top of the wall below

  // ---------- outside skin and finishes ----------
  const skin = (f, r, z0, z1, ops) => wall(f, 'white', r, z0, z1, as(ops, 'o'));
  skin(1, [-550, -100, -100, 16350], 3000, 7500, S1); skin(2, [-550, -100, -100, 16350], 7500, 10950, S2);
  for (const r of [[-550, -100, -250, 16350], [-250, -100, -100, 100], [-250, 16150, -100, 16350]]) box(2, 'white', r, 10950, 11600);      // low wall round the roof: 30 cm thick, so the roof floor runs on over the wall below (photos 396, 413, 415)
  skin(1, [15900, -100, 16350, 16350], 3000, 7425, [[1100, 5050, -900, 2750], ...N1]);      // the upper floors hang down to 3.0 m (measured on photos 22, 56, 58)
  for (const r of [[-548, 14352, 4898, 16348], [10102, 14352, 16348, 16348], [10302, 14282, 15698, 14352]]) box(1, 'white', r, 3001, 3060);      // the last one runs into the wall, so no 1 mm line can open above the glass doors                 // their undersides at the front
  for (const x of [4700, 10100]) { box(1, 'white', [x, x < 5000 ? 14350 : 16050, x + 200, 16150], 3000, 3900); box(1, 'white', [x, 16150, x + 200, 16350], 3000, 3500); }
  const clad = (f, m, r, z0, z1, ops = []) => wall(f, m, r, z0, z1, as(ops, 'o'), { ghost: 1 });
  clad(1, 'flute', [-550, 16350, 4900, 16390], 3000, 7500);
  clad(2, 'flute', [-550, 16350, 4900, 16390], 7500, 11600, [[3150, 4050, 300, 2750]]);
  clad(1, 'flute', [10100, 16350, 16350, 16390], 3000, 7500, [[14400, 15300, 300, 2750]]);
  clad(2, 'flute', [10100, 16350, 16350, 16390], 7500, 8500, [[14400, 15300, 0, 1000]]);
  clad(0, 'stone', [-100, 14350, 4900, 14390], ROAD, 2650, [[1860, 4410, 1100, 1700]]); clad(0, 'grey', [-100, 14350, 4900, 14370], 2650, 3000); clad(0, 'stone', [4900, 14350, 10100, 14390], ROAD, 4700, [[8200, 9400, -300, 4700]]);
  box(0, 'teak', [8200, 14330, 9400, 14370], 3000, 4700, { ghost: 1 });
  clad(2, 'grey', [4900, 14350, 10340, 14390], 7100, 11300, [W4]);
  clad(2, 'grey', [10300, 4400, 10340, 14350], 7425, 11300, SD);
  clad(2, 'grey', [10300, 100, 10340, 2450], 7425, 11300, [LD]);
  box(2, 'grey', [10300, 2450, 10340, 4400], 10250, 11300, { ghost: 1 });
  box(2, 'white', [4900, 14390, 11500, 14950], 10250, 10420);                       // ledge under the roof, from the south block round to the terrace (photo 22), with a hole for the ladder (376, 380)
  for (const r of [[10340, 100, 11500, 4550], [10340, 4550, 10480, 5450], [11280, 4550, 11500, 5450], [10340, 5450, 11500, 14390]]) box(2, 'white', r, 10250, 10420);
  const frameBox = (x0, x1, z0, z1, f) => {
    for (const x of [x0, x1 - 100]) box(f, 'white', [x, 16390, x + 100, 17100], z0, z1);
    for (const z of [z0, z1 - 100]) box(f, 'white', [x0 + 100, 16390, x1 - 100, 17100], z, z + 100);
  };
  frameBox(3050, 4150, 7600, 10500, 2); frameBox(14300, 15400, 4000, 9700, 1);
  prisms.push({ f: 1, m: 'white', z0: 4700, z1: 4900, pts: [[4900, 14150], [4900, 15050], [7170, 15050], [7830, 15650], [10100, 15650], [10100, 14150]] });

  // ---------- car porch and plot ----------
  box(0, 'grey', [-2000, 15660, 7470, 20370], 2290, 2500);                          // roof and columns measured from photos 21 and 22
  for (const [x, y] of [[-1750, 16620], [6320, 16620], [-1750, 19680], [6320, 19680]]) boxes.push({ f: 0, m: 'grey', cyl: 1, x0: x - 110, x1: x + 110, y0: y - 110, y1: y + 110, z0: ROAD, z1: 2290 });
  boxes.push({ f: 0, m: 'white', cyl: 1, x0: 10050, x1: 10350, y0: 9980, y1: 10280, z0: 0, z1: 3500 });   // round column
  box(0, 'lawn', [-40000, -40000, 60000, 60000], -900, ROAD, { walk: 1 });
  box(0, 'paving', [-2000, 14390, 6300, 20600], ROAD, ROAD + 15, { walk: 1 });
  box(0, 'paving', [6300, 14390, 10100, 20600], ROAD, ROAD + 12, { walk: 1 });
  box(0, 'road', [-40000, 20600, 60000, 29600], ROAD, ROAD + 10, { walk: 1 });
  for (const r of [[-2200, -3100, -2000, 20300], [20800, -3100, 21000, 20300], [-2000, -3100, 20800, -2950]]) box(0, 'boundary', r, ROAD, 1300);
  box(0, 'paving', [-2000, 9870, -100, 14330], ROAD, -170, { walk: 1 }); box(0, 'paving', [-2000, 14180, -890, 14420], ROAD, -120, { walk: 1 });      // tiled yard outside the utility door, and the gate step
  // new paving (26 Dec, same heights for all three options): the alley falls evenly from -170 at the front tiles to -240, the back yard lies at -240. Ten strips, so the feet are never more than 4 mm off
  for (let i = 0; i < 10; i++) box(0, 'paving', [-2000, -100 + i * 997, -100, 897 + i * 997], ROAD, -236.5 + 7 * i, { walk: 1 });
  for (const r of [[-2000, -2950, 4800, -100], [4800, -750, 5000, -100], [5000, -1950, 9410, -100], [9410, -790, 15480, -100], [15480, -800, 15900, -100]]) box(0, 'paving', r, ROAD, -240, { walk: 1 });
  box(0, 'paving', [4800, -2940, 5860, -1950], ROAD, -100, { walk: 1 }); box(0, 'paving', [4800, -1950, 5000, -750], ROAD, -120, { walk: 1 });      // cement round the electricity cabinet, as in the model
  box(0, 'boundary', [-890, 14130, -100, 14330], ROAD, 1450);                        // grey wall beside the gate
  box(0, 'boundary', [5860, -2945, 9410, -1995], ROAD, 2450); // servant quarters (plan of 25 Dec; height assumed): the electrical room is closed, the servant's room and its toilet can be walked into
  box(0, 'paving', [8950, -1975, 9410, -790], ROAD, -200, { walk: 1 }); box(0, 'paving', [9410, -2945, 15480, -790], ROAD, -100, { walk: 1 });      // step and floor
  for (const r of [[9410, -2945, 15480, -2745], [9410, -2745, 9610, -1820], [9410, -1000, 9610, -790], [9610, -990, 10770, -790], [11970, -990, 14230, -790], [14970, -990, 15480, -790], [15280, -2745, 15480, -990], [13970, -2745, 14120, -990]]) box(0, 'boundary', r, ROAD, 2450);
  box(0, 'boundary', [10770, -990, 11970, -790], ROAD, 800); box(0, 'boundary', [10770, -990, 11970, -790], 2000, 2450);      // under and over the window
  box(0, 'hedge', [10700, 19550, 20800, 20150], ROAD, 500);
  for (let i = 0; i < 17; i++) box(0, 'paving', [17600, 6300 + i * 780, 18600, 6850 + i * 780], ROAD, ROAD + 20, { walk: 1 });

  // name, floor, inside of the room, and the way you face when you jump there
  const rooms = [
    ['Front door', 0, [7000, 16500, 10000, 19500], [0, -1]],
    ['Living', 0, [9550, 100, 15700, 5750], [1, -.35]], ['Drawing', 0, [8010, 5950, 15700, 14150], [.35, -1]], ['Dining', 0, [100, 5950, 8010, 9900], [-1, 0]],
    ["Parents' bedroom", 0, [100, 100, 4700, 4150], [-.4, -1]], ["Parents' toilet", 0, [100, 4300, 3350, 5800], [-1, 0]], ['Kitchen', 0, [1760, 10100, 5910, 14150], [0, 1]], ['Utility', 0, [100, 10100, 1610, 14150], [0, 1]],
    ['Puja', 0, [6060, 10100, 7860, 12050], [0, 1]], ['Pantry', 0, [6060, 12200, 7860, 14150], [1, 0]], ['Powder', 0, [7550, 100, 9350, 2250], [1, 0]],
    ['Servant room', 0, [9610, -2745, 13970, -990], [1, -.12]], ['Servant toilet', 0, [14120, -2745, 15280, -990], [.55, -1]],
    ['Family lounge', 1, [4900, 4650, 10100, 11400], [0, 1]], ['Balcony', 1, [4900, 11600, 10100, 14150], [0, 1]],
    ['Master bedroom', 1, [100, 100, 4700, 6990], [-.3, -1]], ['Master closet', 1, [100, 11290, 4700, 16150], [0, 1]], ['Master passage', 1, [2900, 7140, 4700, 11140], [0, 1]], ['Master toilet', 1, [100, 7140, 2750, 11140], [0, -1]],
    ["Children's bedroom", 1, [10300, 10100, 15700, 16150], [1, .6]], ["Children's dress", 1, [10300, 5950, 12950, 9900], [0, -1]], ["Children's toilet", 1, [13100, 5950, 15700, 9900], [0, -1]],
    ['Entertainment', 2, [4900, 4400, 10100, 14150], [.2, 1]], ['Guest bedroom', 2, [100, 100, 4700, 5750], [-.3, -1]], ['Guest dress', 2, [2900, 5950, 4700, 9600], [0, 1]], ['Guest toilet', 2, [100, 5950, 2750, 9600], [0, -1]],
    ['Office', 2, [100, 11750, 4700, 16150], [.4, 1]], ['Powder (second floor)', 2, [100, 9800, 4700, 11600], [-1, 0]], ['Laundry', 2, [7550, 100, 10100, 2250], [-1, 0]], ['Terrace', 2, [10340, 100, 16200, 16150], [0, 1]],
  ].map(([name, f, r, look]) => ({ name, f, r, look }));

  // ---------- walking ----------
  const R = 200, STEP = 320;
  const solid = boxes.filter(b => !b.ghost && b.x1 > b.x0 && b.z1 > b.z0), walk = boxes.filter(b => b.walk);
  // highest surface under the feet that a person could step onto
  const ground = (x, y, z) => walk.reduce((g, b) => x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1 && b.z1 <= z + STEP && b.z1 > g ? b.z1 : g, -Infinity);
  const hits = (x, y, z) => solid.some(b => x + R > b.x0 && x - R < b.x1 && y + R > b.y0 && y - R < b.y1 && b.z1 > z + STEP + 30 && b.z0 < z + 1700);
  function step(p, dx, dy) {                                                       // slides along walls
    if (!hits(p.x + dx, p.y, p.z)) p.x += dx;
    if (!hits(p.x, p.y + dy, p.z)) p.y += dy;
    p.z = ground(p.x, p.y, p.z);
    return p;
  }
  return { boxes: boxes.filter(b => b.z1 > b.z0), rails, prisms, rooms, L, step, ground, hits };
})();
if (typeof module !== 'undefined') module.exports = HOUSE;
