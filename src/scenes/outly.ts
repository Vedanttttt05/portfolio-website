import { FONT, clamp, clear, gauss, inOut, lerp, out, random, seg, sine, smooth, squash, tint, type Colours, type Scene } from "./kit";

/**
 * Outly. The dot is you, among strangers strolling around the letters. A circle
 * spreads out and finds something on inside the O, people start heading over, they
 * chat on the way, and you join.
 */

const T = { look: 0.6, lit: 2, go: 2.6, chat: 4.1, you: 6.8, joined: 9, cheer: 9.1, home: 12.6, back: 15, end: 15.6 };
const PEOPLE = 78;
/** The O in thousandths of an em, straight from the font: around the outside, and around the room inside. */
const O = {
  outside: "M421 15Q246 15 153-71Q60-157 60-315V-324Q60-482 153-568Q246-654 421-654Q596-654 689-568Q783-482 782-324V-315Q782-157 689-71Q596 15 421 15Z",
  inside: "M421-59Q553-59 621-126Q689-194 689-315V-325Q689-445 621-513Q553-580 421-580Q288-580 221-513Q153-445 153-325V-315Q153-194 221-126Q288-59 421-59Z",
  middle: { x: 0.421, y: 0.32 },
};
const RINGS = [
  { seats: 8, r: 0.108 },
  { seats: 13, r: 0.187 },
];
/** On a phone the O only has room for one. */
const SMALL = [{ seats: 8, r: 0.165 }];
const LAMP = "#fffaea";
/** Seat in the inner ring that everyone leaves free for you. */
const MY_ANGLE = Math.PI * 0.14;

type Person = {
  x: number;
  y: number;
  r: number;
  phase: number;
  /** Set for the ones who come along */
  seat?: { angle: number; r: number; leaves: number; takes: number; bow: number };
};
type S = {
  w: number;
  h: number;
  em: number;
  /** The full stop, which is where you are */
  me: { x: number; y: number; r: number };
  event: { x: number; y: number };
  /** The room inside the O, and everything outside of the O */
  inside: Path2D;
  outside: Path2D;
  /** Distance from the event to your seat */
  near: number;
  others: { x: number; y: number }[];
  people: Person[];
  reach: number;
  r: number;
  chatty: { person: Person; text: string; at: number }[];
  /** Strongest in the middle, nothing at the top and bottom. A strip, to be stretched over the whole drawing */
  fade: HTMLCanvasElement;
  light?: ReturnType<typeof shine>;
};

/** A picture to use in the drawing. It isn't made by the graphics card, which takes far too long to get started with gradients. */
function picture(w: number, h: number) {
  const image = document.createElement("canvas");
  [image.width, image.height] = [w, h];
  return { image, ctx: image.getContext("2d", { willReadFrequently: true })! };
}

/** The light inside the O and around it. It stays off the letter itself, which would turn a muddy colour. */
function shine({ em, event, outside, inside }: Pick<S, "em" | "event" | "outside" | "inside">, scale: number, glow: string) {
  const size = Math.ceil(2 * 0.56 * em * scale) + 1;
  const [x, y] = [event.x, event.y].map((v) => Math.floor((v - 0.56 * em) * scale));
  const { image, ctx } = picture(size, size);
  ctx.setTransform(scale, 0, 0, scale, -x, -y);
  const fill = (room: Path2D, rule: CanvasFillRule, reach: number, middle: number, rim: number) => {
    const g = ctx.createRadialGradient(event.x, event.y, 0, event.x, event.y, em * reach);
    g.addColorStop(0, tint(glow, middle));
    g.addColorStop(1, tint(glow, rim));
    ctx.save();
    ctx.clip(room, rule);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(event.x, event.y, em * reach, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  fill(outside, "evenodd", 0.56, 0.9, 0);
  fill(inside, "nonzero", 0.4, 1, 0.78);
  return { image, glow, x: x / scale, y: y / scale, size: size / scale };
}

/** Strolling in place. Everyone is back where they began when the scene starts over. */
const wander = (p: Person, t: number) => {
  const a = (t / T.end) * Math.PI * 2;
  return {
    x: p.x + Math.sin(a + p.phase) * 13 + Math.sin(2 * a + p.phase * 2.3) * 7,
    y: p.y + Math.cos(a + p.phase * 1.7) * 10 + Math.sin(2 * a + p.phase) * 6,
  };
};

/** A little jump that runs around the circle once you've arrived. */
const cheer = (t: number, angle: number, em: number) => {
  const turn = (((angle - MY_ANGLE) / (Math.PI * 2)) % 1 + 1) % 1;
  const p = seg(t, T.cheer + turn * 0.7, T.cheer + turn * 0.7 + 0.42);
  return -4 * em * 0.055 * p * (1 - p);
};

function position(s: S, p: Person, t: number) {
  const home = wander(p, t);
  if (!p.seat) return home;
  const { angle, r, leaves, takes, bow } = p.seat;
  const there = smooth(seg(t, leaves, leaves + takes));
  const back = inOut(seg(t, T.home + (leaves - T.go) * 0.4, T.home + (leaves - T.go) * 0.4 + 1.6));
  const k = there * (1 - back);
  // The circle turns very slowly
  const a = angle + Math.sin((t - T.joined) * 0.35) * 0.05;
  const seat = { x: s.event.x + Math.cos(a) * r, y: s.event.y + Math.sin(a) * r * 0.94 + cheer(t, angle, s.em) };
  const side = Math.sin(Math.PI * k) * bow;
  return { x: lerp(home.x, seat.x, k) + side, y: lerp(home.y, seat.y, k) + side * 0.6 };
}

function bubble(ctx: CanvasRenderingContext2D, x: number, y: number, text: string, p: number, size: number, c: Colours, w: number) {
  if (p <= 0) return;
  ctx.save();
  ctx.font = `400 ${size}px ${FONT}`;
  const wide = ctx.measureText(text).width + size * 1.6;
  const high = size * 2.1;
  // Keep it on the screen
  const cx = clamp(x, wide / 2 + 10, w - wide / 2 - 10);
  ctx.globalAlpha = p;
  ctx.translate(cx, y - size * 0.95);
  const pop = lerp(0.8, 1, p);
  ctx.scale(pop, pop);
  // Shadows don't follow the scale of the canvas
  const scale = ctx.getTransform().a;
  ctx.shadowColor = c.shadow;
  ctx.shadowBlur = 18 * scale;
  ctx.shadowOffsetY = 5 * scale;
  ctx.fillStyle = c.paper;
  ctx.beginPath();
  ctx.roundRect(-wide / 2, -high, wide, high, high / 2);
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.beginPath();
  ctx.moveTo(x - cx - 5, -1);
  ctx.lineTo(x - cx, 6);
  ctx.lineTo(x - cx + 5, -1);
  ctx.fill();
  ctx.fillStyle = c.ink;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 0, -high * 0.47);
  ctx.restore();
}

export const outly: Scene<S> = {
  duration: T.end,
  still: 11,
  firsts: [0.7, 2.2, 4.15, 4.5],
  story:
    "People stroll around the giant letters of the word Outly. Its full stop is you. A circle spreads out from it and a light goes on inside the O. People start walking over and chat on the way: on my way, saved you a spot, bring chai. Then the dot walks over too and joins the circle around the light.",
  captions: [
    [0, "Look around for something nearby."],
    [T.go, "See who's going."],
    [T.chat, "Talk it over."],
    [T.you, "Then put the phone away and go."],
    [T.home + 0.8, "Look around for something nearby."],
  ],

  *setup(w, h, { em, letters, stop }) {
    const rand = random(41);
    const narrow = w < 700;
    const o = letters[0];
    const event = { x: o.x + O.middle.x * em, y: o.base - O.middle.y * em };
    const place = new DOMMatrix([em / 1000, 0, 0, em / 1000, o.x, o.base]);
    const inside = new Path2D();
    inside.addPath(new Path2D(O.inside), place);
    const outside = new Path2D();
    outside.rect(0, 0, w, h);
    outside.addPath(new Path2D(O.outside), place);
    const rings = narrow ? SMALL : RINGS;
    const others = [{ x: w * 0.6, y: h * 0.09 }, { x: w * 0.93, y: h * 0.9 }];

    // Spread people out: of a few random spots, take the one with the most room
    const count = narrow ? 42 : PEOPLE;
    const people: Person[] = [];
    while (people.length < count) {
      let best = { x: 0, y: 0, d: -1 };
      for (let k = 0; k < 12; k++) {
        const x = rand() * w;
        const y = lerp(h * 0.04, h * 0.96, rand());
        const d = Math.min(...people.map((q) => Math.hypot(q.x - x, q.y - y)), Math.hypot(stop.x - x, stop.y - y) * 0.8, Math.hypot(event.x - x, event.y - y) * 0.7);
        if (d > best.d) best = { x, y, d };
      }
      people.push({ x: best.x, y: best.y, r: narrow ? lerp(1.8, 2.8, rand()) : lerp(2.8, 4.6, rand()), phase: rand() * 6.28 });
    }

    const seats: { angle: number; r: number }[] = [];
    rings.forEach(({ seats: n, r }, ring) => {
      for (let i = 0; i < n; i++) {
        const angle = MY_ANGLE + ((i + (ring ? 0.5 : 0)) / n) * Math.PI * 2;
        if (ring === 0 && i === 0) continue;
        seats.push({ angle, r: r * em });
      }
    });
    // The nearest people come, each to the nearest free seat
    const near = [...people].sort((a, b) => Math.hypot(a.x - event.x, a.y - event.y) - Math.hypot(b.x - event.x, b.y - event.y)).slice(0, seats.length);
    for (const p of near) {
      seats.sort((a, b) => {
        const d = (q: typeof a) => Math.hypot(event.x + Math.cos(q.angle) * q.r - p.x, event.y + Math.sin(q.angle) * q.r - p.y);
        return d(b) - d(a);
      });
      const seat = seats.pop()!;
      const dist = Math.hypot(p.x - event.x, p.y - event.y);
      p.seat = { ...seat, leaves: T.go + rand() * 1.5, takes: 1.4 + dist / 240, bow: gauss(rand) * 12 };
    }
    // Whoever sits closest to that direction, on the outside so nothing hides behind the bubble
    const outermost = rings[rings.length - 1].r * em * 0.99;
    const pick = (degrees: number) => {
      const a = (degrees * Math.PI) / 180;
      const off = (p: Person) => 1 - Math.cos(p.seat!.angle - a);
      return near.filter((p) => p.seat!.r > outermost).sort((p, q) => off(p) - off(q))[0];
    };
    const { image: fade, ctx } = picture(1, 256);
    const strip = ctx.createLinearGradient(0, 0, 0, 256);
    for (const [at, alpha] of [[0, 0], [0.3, 0.8], [0.5, 1], [0.7, 0.8], [1, 0]]) strip.addColorStop(at, `rgb(0 0 0 / ${alpha})`);
    ctx.fillStyle = strip;
    ctx.fillRect(0, 0, 1, 256);
    return {
      w, h, em, me: stop, event, inside, outside, others, people, fade,
      near: rings[0].r * em,
      reach: Math.hypot(event.x - stop.x, event.y - stop.y) + em * 0.4,
      r: clamp(em * 0.024, 4.6, 13),
      chatty: [
        { person: pick(-15), text: "on my way", at: T.chat },
        { person: pick(-165), text: "saved you a spot", at: T.chat + 1.3 },
        { person: pick(-90), text: "bring chai", at: T.chat + 2.9 },
      ],
    };
  },

  draw(ctx, t, s, c) {
    const { w, h, em, me, event } = s;
    const dot = (x: number, y: number, r: number) => {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    };

    // The circle that goes looking: a soft front, nearly nothing behind it
    const grow = sine(seg(t, T.look, T.look + 2.2));
    const wave = s.reach * grow;
    const strength = 1 - smooth(seg(t, T.look + 1.6, T.chat));
    if (wave > 1 && strength > 0) {
      const g = ctx.createRadialGradient(me.x, me.y, 0, me.x, me.y, wave);
      g.addColorStop(0, clear(c.accent));
      g.addColorStop(Math.max(0, 1 - (em * 0.42) / wave), clear(c.accent));
      g.addColorStop(Math.max(0, 1 - (em * 0.03) / wave), tint(c.accent, 0.18 * strength));
      g.addColorStop(1, clear(c.accent));
      ctx.fillStyle = g;
      dot(me.x, me.y, wave);
      // It gets far bigger than the drawing is high, so it thins out towards the top and bottom instead of being cut off
      ctx.globalCompositeOperation = "destination-in";
      ctx.drawImage(s.fade, 0, 0, w, h);
      ctx.globalCompositeOperation = "source-over";
    }

    // Lights: far-off ones stay faint, the one in reach fills the room inside the O
    const lit = smooth(seg(t, T.lit, T.lit + 0.7)) * (1 - smooth(seg(t, T.home + 0.6, T.home + 1.9)));
    ctx.fillStyle = c.glow;
    for (const o of s.others) {
      ctx.globalAlpha = 0.55;
      dot(o.x, o.y, em * 0.016);
    }
    if (lit > 0) {
      if (s.light?.glow !== c.glow) s.light = shine(s, ctx.getTransform().a, c.glow);
      ctx.globalAlpha = lit;
      ctx.drawImage(s.light.image, s.light.x, s.light.y, s.light.size, s.light.size);
    }
    ctx.fillStyle = LAMP;
    ctx.globalAlpha = 0.9 * lit;
    dot(event.x, event.y, em * 0.036 * (1 + 0.04 * Math.sin(t * 2.4)));
    ctx.fillStyle = c.glow;
    ctx.globalAlpha = 0.55 * (1 - lit);
    dot(event.x, event.y, em * 0.016);

    const grown = em > 200 ? 4.8 : 2.7;
    for (const p of s.people) {
      const at = position(s, p, t);
      const coming = p.seat ? smooth(seg(t, p.seat.leaves - 0.4, p.seat.leaves + 0.4)) * (1 - smooth(seg(t, T.home + 0.8, T.home + 2))) : 0;
      const found = strength * smooth(seg(wave - Math.hypot(at.x - me.x, at.y - me.y), 0, 30));
      ctx.globalAlpha = lerp(0.34 + 0.3 * found, 0.85, coming);
      ctx.fillStyle = lit > 0.5 && Math.hypot(at.x - event.x, at.y - event.y) < em * 0.27 ? c.shade : c.ink;
      dot(at.x, at.y, lerp(p.r, grown, coming));
    }

    for (const b of s.chatty) {
      const at = position(s, b.person, t);
      const p = out(seg(t, b.at, b.at + 0.25)) * (1 - smooth(seg(t, b.at + 1.5, b.at + 1.75)));
      bubble(ctx, at.x, at.y, b.text, p, clamp(em * 0.038, 14, 20), c, w);
    }

    // You: a pause to think, then along a gentle curve under the letters to the free spot
    const a = MY_ANGLE + Math.sin((t - T.joined) * 0.35) * 0.05;
    const seat = { x: event.x + Math.cos(a) * s.near, y: event.y + Math.sin(a) * s.near * 0.94 + cheer(t, MY_ANGLE, em) };
    const k = sine(seg(t, T.you, T.joined)) * (1 - inOut(seg(t, T.home + 0.3, T.back)));
    const bow = Math.sin(Math.PI * k) * em * 0.26;
    const sx = squash(t - T.back, 0.25);
    return { x: lerp(me.x, seat.x, k), y: lerp(me.y, seat.y, k) + bow, r: lerp(me.r, s.r, smooth(clamp(k * 5))), sx, sy: 1 / sx };
  },
};
