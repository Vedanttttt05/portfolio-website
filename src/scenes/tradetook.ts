import { FONT, WEIGHT, gauss, lerp, random, seg, sine, smooth, squash, toss, type DotPose, type Scene } from "./kit";

/**
 * The internship. Ticks fly in from two brokers and join into one live price, which
 * runs off to the left. While the dot is on the line, a trade is open: it jumps up
 * from the end of the job title to buy, rides the price, and hops off to sell. The
 * price repeats itself, so the last frame is the first one again.
 */

const T = { flow: 0.3, jump: 3, buy: 3.6, sell: 7.6, home: 8.3, plain: 9.2, calm: 11.4, end: 12 };
/** How long the market takes to get going, and to come to a stop */
const RAMP = { up: 0.8, down: 1.2 };
/** Market time. It stands still before and after, and one round of it is one round of the price. */
const PERIOD = T.calm - T.flow - (RAMP.up + RAMP.down) / 2;
const SAMPLES = 150;
const STEP = PERIOD / SAMPLES;
/** Ticks per broker in a round, and the market time they need from the edge of the page to the line */
const TICKS = 62;
const TRAVEL = 1.5;

function market(t: number) {
  const s = Math.min(Math.max(0, t - T.flow), T.calm - T.flow);
  const left = T.calm - T.flow - s;
  if (s < RAMP.up) return (s * s) / (2 * RAMP.up);
  if (left < RAMP.down) return PERIOD - (left * left) / (2 * RAMP.down);
  return s - RAMP.up / 2;
}
const BUY = market(T.buy);
const SELL = market(T.sell);

/** The price at certain moments, from -1 to 1 */
const COURSE: [at: number, price: number][] = [
  [0, 0],
  [BUY * 0.42, 0.34],
  [BUY, -0.78],
  [lerp(BUY, SELL, 0.42), 0.16],
  [lerp(BUY, SELL, 0.58), 0.02],
  [SELL, 0.92],
  [lerp(SELL, PERIOD, 0.5), 0.18],
  [PERIOD, 0],
];

type S = {
  w: number;
  h: number;
  /** Where the price is right now. What's left of it has been. */
  x: number;
  /** Pixels per second */
  speed: number;
  price: Float32Array;
  /** When each tick arrives, per broker */
  ticks: number[][];
  stop: { x: number; y: number; r: number };
  r: number;
  text: number;
};

const wrap = (i: number) => ((i % SAMPLES) + SAMPLES) % SAMPLES;

export const tradetook: Scene<S> = {
  duration: T.end,
  still: T.sell - 0.5,
  firsts: [T.buy + 1, T.sell + 0.5],
  story:
    "Prices fly in from two brokers and join into one line that moves like a live chart. When the price dips, the dot jumps up from the end of the job title onto the line, which is marked as a buy. It rides the price upwards, hops off near the top, which is marked as a sell, and drops back to where it came from.",
  captions: [
    [0, "Prices stream in from 2 brokers. (These are made up too.)"],
    [T.jump, "A strategy says buy, so the engine buys."],
    [T.sell, "Then it sells. Nobody had to click anything."],
    [T.calm - 0.6, "Prices stream in from 2 brokers. (These are made up too.)"],
  ],

  *setup(w, h, { stop }) {
    const rand = random(7);
    const price = new Float32Array(SAMPLES);
    let wobble = 0;
    for (let i = 0; i < SAMPLES; i++) {
      const at = i * STEP;
      const k = COURSE.findIndex(([to]) => to > at);
      const [[a, from], [b, to]] = [COURSE[k - 1], COURSE[k]];
      wobble = wobble * 0.8 + gauss(rand) * 0.045;
      // Without the wobble at both ends, so that they fit together
      price[i] = lerp(from, to, sine(seg(at, a, b))) + wobble * seg(at, 0, 0.5) * (1 - seg(at, PERIOD - 0.5, PERIOD));
    }
    // Right above the full stop, if that leaves enough room on both sides
    const x = Math.min(Math.max(stop.x, w * 0.5), w * 0.68);
    return {
      w,
      h,
      x,
      speed: x / 8.5,
      price,
      ticks: [0, 1].map(() => Array.from({ length: TICKS }, (_, i) => ((i + rand() * 0.8) / TICKS) * PERIOD)),
      stop,
      r: Math.max(6, Math.min(8, h * 0.034)),
      text: Math.max(14, Math.min(18, w * 0.0115)),
    };
  },

  draw(ctx, t, s, c) {
    const now = market(t);
    const Y = (v: number) => s.h * (0.52 - 0.36 * v);
    const priceAt = (time: number) => {
      const i = Math.floor(time / STEP);
      return Y(lerp(s.price[wrap(i)], s.price[wrap(i + 1)], time / STEP - i));
    };
    const X = (time: number) => s.x - (now - time) * s.speed;
    ctx.lineJoin = ctx.lineCap = "round";

    const plot = (from: number, to: number) => {
      ctx.beginPath();
      ctx.moveTo(X(from), priceAt(from));
      for (let i = Math.floor(from / STEP) + 1; i * STEP < to; i++) ctx.lineTo(X(i * STEP), priceAt(i * STEP));
      ctx.lineTo(X(to), priceAt(to));
      ctx.stroke();
    };

    ctx.strokeStyle = c.ink;
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 1.6;
    plot(now - s.x / s.speed - STEP, now);

    // What the brokers send, each from its own corner
    const busy = smooth(seg(t, T.flow, T.flow + 0.7)) * (1 - smooth(seg(t, T.calm - 1, T.calm - 0.1)));
    if (busy > 0) {
      const room = s.w - s.x;
      const path = (q: number, end: number, lane: number) => lerp(end, s.h * (lane ? 0.86 : 0.14), smooth(Math.min(1, q)));
      ctx.lineWidth = 2;
      s.ticks.forEach((ticks, lane) => {
        for (const tick of ticks) {
          const at = tick > now ? tick : tick + PERIOD;
          const q = (at - now) / TRAVEL;
          if (q > 1.02) continue;
          const end = priceAt(at);
          const tail = q + 7 / room;
          ctx.globalAlpha = 0.6 * busy * seg(q, 0, 0.08);
          ctx.beginPath();
          ctx.moveTo(s.x + q * room, path(q, end, lane));
          ctx.lineTo(s.x + tail * room, path(tail, end, lane));
          ctx.stroke();
        }
      });
    }

    // The trade
    const shown = 1 - smooth(seg(t, T.plain, T.calm - 0.4));
    if (t > T.buy && shown > 0) {
      ctx.strokeStyle = ctx.fillStyle = c.accent;
      ctx.globalAlpha = shown;
      ctx.lineWidth = 2.6;
      plot(BUY, Math.min(now, SELL));
      ctx.font = `${WEIGHT} ${s.text}px ${FONT}`;
      ctx.textAlign = "center";
      const mark = (time: number, since: number, word: string, side: number) => {
        if (since < 0) return;
        const [x, y] = [X(time), priceAt(time)];
        ctx.globalAlpha = shown * smooth(seg(since, 0.1, 0.5));
        ctx.fillStyle = c.accent;
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = c.muted;
        ctx.fillText(word, x, y + side * s.text * 1.15 + s.text * 0.3);
      };
      mark(BUY, t - T.buy, "buy", 1);
      mark(SELL, t - T.sell, "sell", -1);
    }

    const on = (time: number): DotPose => ({ x: s.x, y: priceAt(time), r: s.r });
    if (t < T.jump || t >= T.home) {
      const sx = t < T.home ? 1 : squash(t - T.home, 0.26);
      return { ...s.stop, y: s.stop.y + s.stop.r * (1 - 1 / sx), sx, sy: 1 / sx };
    }
    if (t < T.buy || t >= T.sell) {
      const up = t < T.buy;
      const line = on(up ? BUY : SELL);
      const [a, b] = up ? [s.stop, line] : [line, s.stop];
      const p = up ? seg(t, T.jump, T.buy) : seg(t, T.sell, T.home);
      return { ...toss(p, a.x, a.y, b.x, b.y, s.h * 0.12), r: lerp(a.r, b.r, smooth(p)) };
    }
    const sx = squash(t - T.buy, 0.28);
    return { ...on(now), sx, sy: 1 / sx };
  },
};
