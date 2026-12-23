import { gauss, inOut, jumping, lerp, random, seg, sine, smooth, squash, toss, type DotPose, type Scene } from "./kit";

/**
 * Momentum. Price lines grow out of the full stop. First only the companies that
 * survived, and everything looks brilliant. Then the delisted ones are put back and
 * the average (the dot) sinks to where it really was. Then a replay at the old speed
 * and at the new one, which takes a true 0.3 seconds. The prices are made up; the
 * caption says so.
 */

const T = { go: 0.6, draw: 1.1, drawn: 3.7, delisted: 4.7, honest: 7.1, back: 9.4, start: 10.2, dash: 12.8, fade: 15.8, home: 17, end: 17.6 };
const DASH = 0.3;
const SURVIVORS = 44;
const DELISTED = 26;
const STEPS = 170;

type Line = { y: Float32Array; end: number };
type S = {
  w: number;
  /** The start of all lines, and the height of the scale */
  x0: number;
  y0: number;
  unit: number;
  /** Where the dot stops. The lines carry on to the edge of the screen. */
  x1: number;
  survivors: Line[];
  delisted: Line[];
  rosy: Float32Array;
  honest: Float32Array;
  stop: { x: number; y: number; r: number };
  r: number;
};

function walk(rand: () => number, drift: number, noise: number, end: number): Line {
  const y = new Float32Array(STEPS + 1);
  let v = 0;
  let pull = 0;
  for (let k = 1; k <= STEPS; k++) {
    if (k <= end) {
      pull = pull * 0.72 + gauss(rand) * noise;
      v += drift / STEPS + pull;
      // A company on its way out goes quickly at the end
      if (end < STEPS) v -= 0.012 * (k / end) ** 9;
    }
    y[k] = v;
  }
  return { y, end };
}

const mean = (lines: Line[]) => Float32Array.from({ length: STEPS + 1 }, (_, k) => lines.reduce((sum, l) => sum + l.y[k], 0) / lines.length);

export const momentum: Scene<S> = {
  duration: T.end,
  still: T.honest + 0.8,
  firsts: [0.4, 4.3, 4.35],
  story:
    "Dozens of made-up price lines fan out from the full stop after the word Momentum, and climb. Then the lines of delisted companies are added, most of them falling and stopping early, and the average sinks to its true level. Finally the dot replays the average line: slowly at first, then in 0.3 seconds.",
  captions: [
    [0, "20 years of prices for 3,000+ stocks. (These\u00a0squiggles\u00a0are\u00a0made\u00a0up.)"],
    [T.delisted, "Now with the 1,022 companies that didn't make it. Leave them out and every strategy looks brilliant."],
    [T.back + 0.3, "Replaying one day used to take about 16 seconds."],
    [T.dash, "Now it takes 0.3. That was it."],
    [T.fade + 0.6, "20 years of prices for 3,000+ stocks. (These\u00a0squiggles\u00a0are\u00a0made\u00a0up.)"],
  ],

  *setup(w, h, { em, letters, stop }) {
    const rand = random(20);
    const survivors = Array.from({ length: SURVIVORS }, () => walk(rand, 0.62 + gauss(rand) * 0.24, 0.0062, STEPS));
    const delisted = Array.from({ length: DELISTED }, () => walk(rand, -0.36 + gauss(rand) * 0.16, 0.0062, Math.round(STEPS * lerp(0.2, 0.82, rand()))));
    // Without room for it beside the name, it all happens underneath
    const beside = stop.x < w * 0.6;
    const x0 = beside ? stop.x : letters[0].x + em * 0.15;
    const y0 = beside ? stop.y : h * 0.7;
    // How deep the unluckiest one falls
    const low = Math.max(...delisted.map((l) => -Math.min(...l.y)));
    const above = beside ? y0 : y0 - stop.y - em * 0.25;
    return {
      w,
      x0,
      y0,
      unit: Math.min(above / 0.9, (h - y0 - 6) / low),
      x1: w * 0.9,
      survivors,
      delisted,
      rosy: mean(survivors),
      honest: mean([...survivors, ...delisted]),
      stop,
      r: Math.max(5.5, stop.r),
    };
  },

  draw(ctx, t, s, c) {
    const dx = (s.w - s.x0) / STEPS;
    const X = (k: number) => s.x0 + k * dx;
    // The highest flyers are squeezed a little so they stay on the page
    const Y = (v: number) => s.y0 - (v > 0.45 ? 0.45 + 0.42 * Math.tanh((v - 0.45) / 0.42) : v) * s.unit;
    const sink = inOut(seg(t, T.delisted + 0.7, T.honest));
    const average = (k: number) => {
      const i = Math.min(STEPS - 1, Math.floor(k));
      const f = k - i;
      return lerp(lerp(s.rosy[i], s.rosy[i + 1], f), lerp(s.honest[i], s.honest[i + 1], f), sink);
    };
    const kEnd = (s.x1 - s.x0) / dx;
    const shown = 1 - smooth(seg(t, T.fade, T.fade + 0.9));
    ctx.lineJoin = "round";

    const plot = (value: (k: number) => number, upTo: number) => {
      ctx.beginPath();
      ctx.moveTo(X(0), Y(value(0)));
      for (let k = 1; k <= upTo; k++) ctx.lineTo(X(k), Y(value(k)));
      if (upTo % 1) ctx.lineTo(X(upTo), Y(value(upTo)));
      ctx.stroke();
    };
    const at = (l: Line) => (k: number) => {
      const i = Math.min(STEPS - 1, Math.floor(k));
      return lerp(l.y[i], l.y[i + 1], k - i);
    };

    // The front runs a little past the dot, off the right edge
    const front = sine(seg(t, T.draw, T.drawn)) * kEnd;
    const tail = seg(t, T.drawn - 0.5, T.drawn + 0.5) * (STEPS - kEnd);
    const upTo = front + tail;
    if (upTo > 0 && shown > 0) {
      ctx.strokeStyle = c.ink;
      ctx.lineWidth = 1;
      ctx.globalAlpha = lerp(0.24, 0.15, sink) * shown;
      for (const l of s.survivors) plot(at(l), upTo);

      const fall = sine(seg(t, T.delisted, T.honest - 0.2)) * STEPS;
      if (fall > 0) {
        for (const l of s.delisted) {
          const k = Math.min(fall, l.end);
          ctx.globalAlpha = 0.34 * shown;
          plot(at(l), k);
          const closed = seg(fall, l.end, l.end + 6);
          if (closed > 0) {
            ctx.globalAlpha = 0.65 * closed * shown;
            ctx.fillStyle = c.ink;
            ctx.beginPath();
            ctx.arc(X(l.end), Y(l.y[l.end]), 2.3, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      ctx.globalAlpha = 0.95 * shown;
      ctx.lineWidth = 2.2;
      plot(average, upTo);
    }

    const on = (k: number): DotPose => ({ x: X(k), y: Y(average(k)), r: s.r });
    const home = on(0);
    if (t < T.draw)
      return jumping(t, [
        { ...s.stop, at: 0, time: 0, hop: 0 },
        { x: home.x, y: home.y, r: s.r, at: T.draw, time: T.draw - T.go, hop: s.r * 4 },
      ]);
    if (t < T.drawn) {
      const sx = squash(t - T.draw, 0.25);
      return { ...on(front), sx, sy: 1 / sx };
    }
    if (t < T.back) return on(kEnd);

    if (t < T.start) {
      const e = on(kEnd);
      return { ...toss(seg(t, T.back, T.start), e.x, e.y, home.x, home.y, s.unit * 0.3), r: s.r };
    }

    // The old replay creeps along in small, tired steps. The new one doesn't.
    const creep = (() => {
      const n = 5;
      const step = seg(t, T.start + 0.25, T.dash) * n;
      const i = Math.floor(step);
      return ((Math.min(n, i + smooth(seg(step - i, 0.35, 1))) / n) * kEnd) * 0.075;
    })();
    const dash = seg(t, T.dash, T.dash + DASH);
    const k = lerp(creep, kEnd, dash);

    if (dash > 0 && shown > 0) {
      ctx.globalAlpha = (1 - smooth(seg(t, T.dash + DASH, T.dash + 1.5))) * shown;
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 3;
      ctx.beginPath();
      const a = kEnd * 0.075;
      ctx.moveTo(X(a), Y(average(a)));
      for (let i = Math.ceil(a); i <= k; i++) ctx.lineTo(X(i), Y(average(i)));
      ctx.lineTo(X(k), Y(average(k)));
      ctx.stroke();
    }

    if (t < T.fade) {
      const stop = squash(t - T.dash - DASH, 0.35);
      return { ...on(k), sx: 2 - stop, sy: 1 / (2 - stop) };
    }
    const e = on(kEnd);
    return jumping(t, [
      { x: e.x, y: e.y, r: s.r, at: 0, time: 0, hop: 0 },
      { ...s.stop, at: T.home, time: T.home - T.fade - 0.2, hop: s.unit * 0.3 },
    ]);
  },
};
