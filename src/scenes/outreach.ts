import { FONT, WEIGHT, clamp, gauss, inOut, jumping, lerp, random, seg, smooth, toss, type Name, type Scene, type Stone } from "./kit";

/**
 * Outreach. 16,000 specks, one for each company indexed. They make up the name,
 * and every letter of it turns into one of the eight cities, seen from above. They
 * stream through the three lanes of the job queue and settle into one personal
 * sentence. The dot is the full stop of both.
 */

const COUNT = 16_000;
const T = { cities: 0.75, lanes: 5.7, text: 10.5, home: 15.6, end: 18.4 };
/** How long one speck takes, and how much later the last one sets off. */
const MOVE = { cities: [1.3, 0.75], lanes: [1.5, 0.8], text: [1.4, 0.7], home: [1.5, 0.8] } as const;
const LANES = [
  { label: "web", speed: 105, y: 0.27 },
  { label: "AI", speed: 44, y: 0.52 },
  { label: "mail", speed: 72, y: 0.77 },
];
const SENTENCE = ["Hi Asha,", "loved your docs"];
/** Cities the dot calls at, and when it lands there. */
const VISITS = [
  { city: 7, at: 1.85, time: 1.1, hop: 0.16 },
  { city: 4, at: 2.95, time: 0.75, hop: 0.13 },
  { city: 3, at: 3.95, time: 0.7, hop: 0.13 },
  { city: 0, at: 5, time: 0.8, hop: 0.13 },
];
/** By now every speck is in its lane. */
const SETTLED = T.lanes + MOVE.lanes[0] + MOVE.lanes[1];

const WIDE = [[0.118, 0.38], [0.232, 0.77], [0.343, 0.26], [0.452, 0.71], [0.567, 0.28], [0.678, 0.75], [0.786, 0.28], [0.889, 0.68]];
const NARROW = [[0.17, 0.2], [0.52, 0.14], [0.85, 0.23], [0.31, 0.49], [0.7, 0.53], [0.15, 0.8], [0.5, 0.85], [0.85, 0.83]];

type S = {
  w: number;
  h: number;
  /** Position in the name */
  nx: Float32Array;
  ny: Float32Array;
  /** Position in the city */
  cx: Float32Array;
  cy: Float32Array;
  /** Position along the lane once everyone has settled, the same as the sentence starts forming, and distance off the middle */
  la: Float32Array;
  lb: Float32Array;
  lj: Float32Array;
  /** Position in the sentence */
  tx: Float32Array;
  ty: Float32Array;
  /** Who sets off first: for the cities, the lanes, the sentence and the way home */
  dc: Float32Array;
  dl: Float32Array;
  dt: Float32Array;
  dh: Float32Array;
  sway: Float32Array;
  /** Position in the current frame, and the pixels it's drawn into */
  x: Float32Array;
  y: Float32Array;
  image?: ImageData;
  /** Height of each lane in the current frame, from 40px left of the screen to 40px right of it */
  waves: Float32Array[];
  cities: { x: number; y: number }[];
  /** The full stops of the name and of the sentence */
  stop: { x: number; y: number; r: number };
  end: { x: number; y: number; r: number };
  left: number;
  /** Size of a speck, usually and in the name */
  size: number;
  grain: number;
};

/** Indices from left to right. Sorting plain numbers is many times faster than sorting objects. */
function byX(x: Float32Array) {
  const keys = new Float64Array(COUNT);
  for (let i = 0; i < COUNT; i++) keys[i] = Math.floor((x[i] + 1000) * 16) * COUNT + i;
  keys.sort();
  const order = new Uint32Array(COUNT);
  for (let i = 0; i < COUNT; i++) order[i] = keys[i] % COUNT;
  return order;
}

/**
 * Draws all the specks in one go, by adding up in whole numbers how much of each
 * pixel they cover. Measured about a quarter faster than a fillRect for each.
 */
function scatter(ctx: CanvasRenderingContext2D, s: S, colour: string, size: number, solid: number) {
  const { width, height } = ctx.canvas;
  const scale = ctx.getTransform().a;
  if (s.image?.width !== width || s.image.height !== height) s.image = ctx.createImageData(width, height);
  const bytes = s.image.data;
  // Every pixel has the right colour from the start (0xAABBGGRR, fully see-through), so only alpha is left to set
  const hex = parseInt(colour.slice(1), 16);
  new Uint32Array(bytes.buffer).fill(((hex & 255) << 16) | (hex & 0xff00) | (hex >> 16));
  // In 256ths of a pixel. Where pixels are small, whole ones will do, which leaves fewer to touch
  const exact = size * scale * 256;
  const whole = scale >= 1.5;
  const side = whole ? Math.max(256, Math.round(exact / 256) * 256) : Math.round(exact);
  const grid = whole ? ~255 : ~0;
  const strength = (exact / side) ** 2;
  const [usual, bold] = [lerp(128, 225, solid), 225].map((alpha) => Math.min(255, Math.round(alpha * strength)));

  for (let i = 0; i < COUNT; i++) {
    const left = (s.x[i] * scale * 256) & grid;
    const top = (s.y[i] * scale * 256) & grid;
    const right = left + side;
    const bottom = top + side;
    if (left < 0 || top < 0 || right >> 8 >= width || bottom >> 8 >= height) continue;
    const alpha = i & 15 ? usual : bold;
    const u0 = left >> 8;
    const u1 = (right - 1) >> 8;
    const v1 = (bottom - 1) >> 8;
    for (let v = top >> 8; v <= v1; v++) {
      const from = v << 8;
      const rows = (bottom < from + 256 ? bottom : from + 256) - (top > from ? top : from);
      const ink = (alpha * rows) >> 8;
      let at = (v * width + u0) * 4 + 3;
      for (let u = u0; u <= u1; u++, at += 4) {
        const edge = u << 8;
        const cols = (right < edge + 256 ? right : edge + 256) - (left > edge ? left : edge);
        const before = bytes[at];
        bytes[at] = before + (((255 - before) * ((ink * cols) >> 8)) >> 8);
      }
    }
  }
  ctx.putImageData(s.image, 0, 0);
}

/** Specks strung along the streets of an invented city. */
function buildCity(rand: () => number, x: number, y: number, R: number, count: number, add: (x: number, y: number) => void) {
  const turn = rand() * Math.PI;
  const bend = [rand() * 6.28, rand() * 6.28];
  const edge = (a: number) => R * (0.84 + 0.1 * Math.sin(2 * a + bend[0]) + 0.07 * Math.sin(3 * a + bend[1]));
  const streets: { cos: number; sin: number; off: number; bow: number; a: number; b: number; weight: number }[] = [];
  const lay = (angle: number, off: number, weight: number, trim: number, bow = 0) => {
    const half = Math.sqrt(Math.max(0, R * R - off * off));
    const a = -half * (1 - trim * rand());
    const b = half * (1 - trim * rand());
    streets.push({ cos: Math.cos(angle), sin: Math.sin(angle), off, bow, a, b, weight: weight * (b - a) });
  };
  const blocks = 11 + Math.floor(rand() * 5);
  const curve = gauss(rand) * 0.1;
  for (const side of [0, Math.PI / 2])
    for (let i = 0; i < blocks; i++)
      lay(turn + side, ((2 * (i + 0.5)) / blocks - 1) * R * 0.95 + gauss(rand) * R * 0.03, rand() < 0.18 ? 1.8 : 0.8, 0.7, side ? 0 : curve);
  // Two older roads that ignore the grid
  lay(turn + 0.5 + rand() * 0.5, gauss(rand) * R * 0.25, 1.5, 0.15, gauss(rand) * 0.35);
  lay(turn + 2 + rand() * 0.5, gauss(rand) * R * 0.3, 1.3, 0.15, gauss(rand) * 0.35);

  // Every street appears in the lottery as often as it's busy
  const total = streets.reduce((sum, s) => sum + s.weight, 0);
  const lottery = streets.flatMap((s) => Array<typeof s>(Math.ceil((s.weight / total) * 600)).fill(s));
  for (let placed = 0; placed < count; ) {
    let dx: number;
    let dy: number;
    const kind = rand();
    if (kind < 0.07) {
      // Ring road
      const a = rand() * Math.PI * 2;
      const r = edge(a) * 0.62 + gauss(rand) * 0.6;
      [dx, dy] = [Math.cos(a) * r, Math.sin(a) * r];
    } else if (kind < 0.2) {
      // And a few out in the fields
      [dx, dy] = [gauss(rand) * R * 0.5, gauss(rand) * R * 0.5];
    } else {
      const s = lottery[Math.floor(rand() * lottery.length)];
      const along = s.a + rand() * (s.b - s.a);
      const off = s.off + s.bow * R * (along / R) ** 2 + gauss(rand) * 0.6;
      dx = s.cos * along - s.sin * off;
      dy = s.sin * along + s.cos * off;
    }
    const far = Math.sqrt(dx * dx + dy * dy) / edge(Math.atan2(dy, dx));
    // Busier in the middle, thinning out towards the edge
    if (far > 1.12 || rand() < far * far * Math.sqrt(far) * 0.87) continue;
    add(x + dx, y + dy);
    placed++;
  }
}

/** A canvas to try out letters on. `inside` lists the pixels they cover. */
function sheet(w: number, h: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(w);
  canvas.height = Math.ceil(h);
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  const inside = () => {
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    return (x: number, y: number) => data[(Math.floor(y) * canvas.width + Math.floor(x)) * 4 + 3] > 110;
  };
  return { ctx, inside, width: canvas.width, height: canvas.height };
}

/** The name out of evenly spread specks: their positions, and where each letter's begin. */
function buildName(w: number, h: number, { em, letters }: Name, rand: () => number) {
  const { ctx, inside, width, height } = sheet(w, h);
  ctx.font = `${WEIGHT} ${em}px ${FONT}`;
  for (const l of letters) {
    // Letter by letter, because not every browser can draw wide ones. Then they're stretched
    const own = ctx.measureText(l.c).width - 0.035 * em;
    ctx.setTransform(l.w / own, 0, 0, 1, l.x, l.base);
    ctx.fillText(l.c, 0, 0);
  }
  const hit = inside();
  let area = 0;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (hit(x, y)) area++;
  // Rows like bricks, each speck a little out of place
  const pitch = Math.sqrt(area / COUNT / 0.985);
  const found = letters.map(() => [] as [number, number][]);
  let n = 0;
  const edges = letters.map((l) => l.x + l.w);
  for (let row = 0; row * pitch < height; row++)
    for (let x = row % 2 ? pitch / 2 : 0; x < width; x += pitch) {
      const y = row * pitch;
      if (!hit(x, y)) continue;
      const letter = Math.max(0, edges.findIndex((edge) => x < edge));
      found[letter].push([x + (rand() - 0.5) * pitch * 0.6, y + (rand() - 0.5) * pitch * 0.6]);
      n++;
    }
  // Now exactly the right number
  while (n > COUNT) {
    const l = found[Math.floor(rand() * found.length)];
    if (l.length > 1) l.splice(Math.floor(rand() * l.length), 1), n--;
  }
  for (; n < COUNT; n++) {
    const l = found[n % found.length];
    const [x, y] = l[Math.floor(rand() * l.length)] ?? [w / 2, h / 2];
    l.push([x + gauss(rand) * pitch * 0.4, y + gauss(rand) * pitch * 0.4]);
  }
  return { found, pitch };
}

/** Points inside the letters of the sentence, plus where its full stop goes. */
function buildSentence(w: number, h: number, narrow: boolean, rand: () => number) {
  const { ctx, inside, width, height } = sheet(w, h);
  const lines = narrow ? SENTENCE : [SENTENCE.join(" ")];
  const measure = (px: number) => {
    ctx.font = `${WEIGHT} ${px}px ${FONT}`;
    return lines.map((line) => ctx.measureText(line).width);
  };
  const px = Math.min((100 * Math.min(w * 0.84, 1180)) / Math.max(...measure(100)), h * 0.3);
  const widths = measure(px);
  const last = lines.length - 1;
  const at = (i: number) => ({ x: (w - widths[i] - px * 0.12) / 2, y: h * 0.52 + px * (0.24 + (i - last / 2) * 1.08) });
  lines.forEach((line, i) => ctx.fillText(line, at(i).x, at(i).y));

  const hit = inside();
  const spots: number[] = [];
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (hit(x, y)) spots.push(y * width + x);
  const point = (): [number, number] => {
    const i = spots.length ? spots[Math.floor(rand() * spots.length)] : 0;
    // A few grains of sand miss the letters
    const spill = rand() < 0.14 ? px * 0.13 : 0.35;
    return [(i % width) + rand() + gauss(rand) * spill, Math.floor(i / width) + rand() + gauss(rand) * spill];
  };
  const r = Math.max(3.2, px * 0.08);
  return { point, end: { x: at(last).x + widths[last] + px * 0.05 + r, y: at(last).y - r, r } };
}

/** Leaves on the right, comes back in on the left, both just out of sight. */
const wrap = (x: number, w: number) => ((((x + 40) % (w + 80)) + w + 80) % (w + 80)) - 40;

const laneY = (h: number, lane: number, x: number, t: number) => h * LANES[lane].y + Math.sin(x * 0.0062 + t * 0.7 + lane * 2.1) * h * 0.028;

export const outreach: Scene<S> = {
  duration: T.end,
  still: 0,
  firsts: [0.85, 2.7, 2.75],
  heavy: true,
  gone: [T.cities + 0.5, T.home + 1.9],
  story:
    "The word Outreach is made of sixteen thousand specks, one per company. Its eight letters turn into eight cities seen from above. The specks stream into three lanes, for web, AI and mail jobs, and then settle into a single sentence: Hi Asha, loved your docs. The dot is its full stop.",
  captions: [
    [0, "16,000+ companies from 8 cities so far. One\u00a0speck\u00a0each."],
    [T.lanes + 0.3, "Finding, checking and sending run side by side."],
    [T.text + 0.4, "And at the end, one personal first line."],
    [T.home + 0.7, "16,000+ companies from 8 cities so far. One\u00a0speck\u00a0each."],
  ],

  *setup(w, h, name) {
    const rand = random(8);
    const narrow = w < 700;
    const cities = (narrow ? NARROW : WIDE).map(([x, y]) => ({ x: x * w, y: y * h }));
    const R = narrow ? Math.min(w * 0.17, h * 0.2) : Math.min(w * 0.092, h * 0.25);
    const { found, pitch } = buildName(w, h, name, rand);
    yield;

    const make = () => new Float32Array(COUNT);
    const s: S = {
      w, h, cities,
      nx: make(), ny: make(), cx: make(), cy: make(), la: make(), lb: make(), lj: make(), tx: make(), ty: make(),
      dc: make(), dl: make(), dt: make(), dh: make(), sway: make(), x: make(), y: make(),
      waves: LANES.map(() => new Float32Array(Math.ceil(w) + 82)),
      stop: name.stop, end: name.stop,
      left: name.letters[0].x + name.em * 0.05,
      size: narrow ? 1.15 : 1.4,
      grain: Math.max(narrow ? 1.15 : 1.4, pitch * 0.96),
    };

    // A letter with more ink makes for a bigger city. Its specks keep their order from left to right
    const px = make();
    const py = make();
    const qx = make();
    const qy = make();
    let n = 0;
    for (const [i, c] of cities.entries()) {
      const letter = found[i].sort((a, b) => a[0] - b[0]);
      const spots: [number, number][] = [];
      buildCity(rand, c.x, c.y, R * Math.sqrt((letter.length * cities.length) / COUNT), letter.length, (x, y) => spots.push([x, y]));
      spots.sort((a, b) => a[0] - b[0]);
      for (const [k, [x, y]] of letter.entries()) {
        [px[n], py[n]] = spots[k];
        [qx[n], qy[n]] = [x, y];
        n++;
      }
      yield;
    }

    // Everyone keeps roughly their place from left to right, so the crowd flows instead of tangling
    byX(px).forEach((from, i) => {
      const x = px[from];
      s.cx[i] = x;
      s.cy[i] = py[from];
      s.nx[i] = qx[from];
      s.ny[i] = qy[from];
      // The letters come apart from the full stop on, and are written again from the left
      const along = clamp((s.nx[i] - s.left) / (s.stop.x - s.left));
      s.dc[i] = clamp(0.75 * (1 - along) + 0.25 * rand());
      s.dh[i] = clamp(0.75 * along + 0.25 * rand());
      s.dl[i] = clamp(0.62 * (1 - x / w) + 0.38 * rand());
      s.sway[i] = gauss(rand);
      s.lj[i] = gauss(rand) * h * 0.016 + (rand() < 0.12 ? gauss(rand) * h * 0.035 : 0);
      // Even out the crowd along the lane
      s.la[i] = wrap(((i + rand() * 900) / COUNT) * (w + 80) - 40, w);
      s.lb[i] = wrap(s.la[i] + LANES[i % 3].speed * (T.text - SETTLED), w);
      s.dt[i] = clamp(0.72 * (s.lb[i] / w) + 0.28 * rand());
    });
    yield;
    const text = buildSentence(w, h, narrow, rand);
    yield;
    for (let i = 0; i < COUNT; i++) [px[i], py[i]] = text.point();
    yield;
    const points = byX(px);
    byX(s.lb).forEach((i, k) => {
      s.tx[i] = px[points[k]];
      s.ty[i] = py[points[k]];
    });
    s.end = text.end;
    return s;
  },

  draw(ctx, t, s, c) {
    const { w, h } = s;
    const toCities = t >= T.cities;
    const toLanes = t >= T.lanes;
    const toText = t >= T.text;
    const toHome = t >= T.home;

    // The most recent landing sends a ripple through the city
    let ripple = -1;
    let rx = 0;
    let ry = 0;
    if (!toLanes)
      for (const v of VISITS)
        if (t >= v.at) {
          ripple = t - v.at;
          rx = s.cities[v.city].x;
          ry = s.cities[v.city].y;
        }
    const front = ripple * 150;
    const push = ripple >= 0 ? 7 * Math.exp(-2.6 * ripple) : 0;

    // This runs 16,000 times a frame, so anything that's the same for many specks is worked out up front
    s.waves.forEach((wave, lane) => {
      for (let k = 0; k < wave.length; k++) wave[k] = laneY(h, lane, k - 40, t);
    });
    const breath = Math.sin(t * 1.4) * 0.3;
    const arriving = toCities && t < T.cities + MOVE.cities[0] + MOVE.cities[1];

    for (let i = 0; i < COUNT; i++) {
      let x = s.nx[i];
      let y = s.ny[i];

      if (toHome) {
        const e = inOut(clamp((t - T.home - s.dh[i] * MOVE.home[1]) / MOVE.home[0]));
        const swirl = 4 * e * (1 - e) * s.sway[i];
        const calm = breath * (1 - e) * s.sway[i];
        x = s.tx[i] + (x - s.tx[i]) * e + swirl * 14 + calm;
        y = s.ty[i] + (y - s.ty[i]) * e + swirl * 24 - calm;
      } else if (toLanes) {
        const lane = i % 3;
        const { speed } = LANES[lane];
        // Specks only re-enter on the left while nobody is mid-move, so none ever jumps across the screen
        let lx = toText ? s.lb[i] + speed * (t - T.text) : s.la[i] + speed * (t - SETTLED);
        if (!toText && lx > w + 40) lx -= w + 80;
        const wave = s.waves[lane];
        const ly = wave[clamp(Math.round(lx) + 40, 0, wave.length - 1)] + s.lj[i];
        if (!toText) {
          const e = inOut(clamp((t - T.lanes - s.dl[i] * MOVE.lanes[1]) / MOVE.lanes[0]));
          const swirl = 4 * e * (1 - e) * s.sway[i];
          x = s.cx[i] + (lx - s.cx[i]) * e + swirl * 10;
          y = s.cy[i] + (ly - s.cy[i]) * e + swirl * 16;
        } else {
          const e = inOut(clamp((t - T.text - s.dt[i] * MOVE.text[1]) / MOVE.text[0]));
          const swirl = 4 * e * (1 - e) * s.sway[i];
          const calm = breath * e * s.sway[i];
          x = lx + (s.tx[i] - lx) * e + swirl * 12 + calm;
          y = ly + (s.ty[i] - ly) * e + swirl * 18 - calm;
        }
      } else if (toCities) {
        if (arriving) {
          const e = inOut(clamp((t - T.cities - s.dc[i] * MOVE.cities[1]) / MOVE.cities[0]));
          const swirl = 4 * e * (1 - e) * s.sway[i];
          x += (s.cx[i] - x) * e + swirl * 9;
          y += (s.cy[i] - y) * e + swirl * 9;
        } else {
          x = s.cx[i];
          y = s.cy[i];
        }
        if (push > 0.08) {
          const dx = x - rx;
          const dy = y - ry;
          const d2 = dx * dx + dy * dy;
          if (d2 < 40_000 && d2 > 1) {
            const d = Math.sqrt(d2);
            const k = (push * Math.exp(-(((d - front) / 22) ** 2))) / d;
            x += dx * k;
            y += dy * k;
          }
        }
      }

      s.x[i] = x;
      s.y[i] = y;
    }
    // Coarser and darker in the name, so that it reads as one
    const named = 1 - smooth(seg(t, T.cities + 0.1, T.cities + 1.5)) + smooth(seg(t, T.home + 0.9, T.home + 2.2));
    const written = smooth(seg(t, T.text + 0.9, T.text + 2)) * (1 - smooth(seg(t, T.home, T.home + 0.9)));
    scatter(ctx, s, c.speck, lerp(s.size, s.grain, named), Math.max(named, written * 0.5));

    const labels = smooth(seg(t, T.lanes + 1.2, T.lanes + 2)) * (1 - smooth(seg(t, T.text - 0.3, T.text + 0.3)));
    if (labels > 0) {
      ctx.globalAlpha = labels * 0.95;
      ctx.fillStyle = c.muted;
      ctx.font = `400 ${clamp(w * 0.0125, 14, 19)}px ${FONT}`;
      ctx.textAlign = "left";
      LANES.forEach((l) => ctx.fillText(l.label, s.left, h * l.y - h * 0.075));
    }

    const small = clamp(w * 0.0065, 5.5, 11);
    if (t < T.lanes + 0.2) {
      const calls: Stone[] = VISITS.map((v) => ({ ...s.cities[v.city], r: small, at: v.at, time: v.time, hop: v.hop * h }));
      return jumping(t, [{ ...s.stop, at: 0, time: 0, hop: 0 }, ...calls], 0.3);
    }
    const last = s.cities[VISITS[VISITS.length - 1].city];
    const ride = { x: w / 2, y: laneY(h, 1, w / 2, t) };
    if (t < T.lanes + 1.9) return { ...toss(smooth(seg(t, T.lanes + 0.2, T.lanes + 1.9)), last.x, last.y, ride.x, ride.y, h * 0.05), r: small };
    if (t < T.text + 0.9) return { ...ride, r: small };
    return jumping(t, [
      { ...ride, r: small, at: 0, time: 0, hop: 0 },
      { ...s.end, at: T.text + 2.2, time: 1.3, hop: h * 0.2 },
      { ...s.stop, at: T.home + 2.35, time: 1.5, hop: h * 0.16 },
    ], 0.3);
  },
};
