import { FONT, TOP, clamp, inOut, jumping, lerp, out, seg, sine, smooth, squash, toss, type Colours, type DotPose, type Letter, type Scene, type Stone } from "./kit";

/**
 * nodemailer-outbox. The dot is the wax seal on an email, and there's only one of
 * it. The server crashes mid-flight, the seal falls onto the name below, and
 * instead of sealing a second copy it goes and looks in the Sent folder.
 */

const T = { go: 0.6, seal: 2.4, lift: 2.85, crash: 4.25, look: 5.3, power: 6.5, check: 6.8, found: 7.8, drop: 10.4, stop: 11, end: 12 };
const GRAVITY = 2600;
/** How many envelopes there are in a pile. */
const PILE = 4;

type S = {
  /** Envelope size */
  ew: number;
  eh: number;
  /** The outbox and the Sent folder, each on top of two letters */
  ax: number;
  bx: number;
  y: number;
  lift: number;
  /** When the envelope would have arrived */
  land: number;
  /** What the seal falls on */
  ledge: { x: number; y: number; w: number };
  /** The way from the full stop to the first envelope */
  path: Stone[];
  stop: { x: number; y: number; r: number };
  r: number;
};

const arc = (s: S, p: number) => ({ x: lerp(s.ax, s.bx, p), y: s.y - 4 * s.lift * p * (1 - p) });
const flight = (s: S, t: number) => sine(seg(t, T.lift, s.land));

/** An envelope with its shadow, drawn once per size and theme. Blurring it anew on every frame is slow. */
let sprite: { key: string; canvas: HTMLCanvasElement } | undefined;

function drawEnvelope(c: Colours, { ew, eh }: S, scale: number) {
  const key = [c.paper, c.ink, c.shadow, ew, scale].join();
  if (sprite?.key === key) return sprite.canvas;
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(ew * 2 * scale);
  canvas.height = Math.ceil((eh + ew) * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.scale(scale, scale);
  ctx.translate(ew, (eh + ew) / 2);
  ctx.shadowColor = c.shadow;
  // Unlike everything else, shadows don't follow the scale
  ctx.shadowBlur = ew * 0.2 * scale;
  ctx.shadowOffsetY = ew * 0.05 * scale;
  ctx.fillStyle = c.paper;
  ctx.beginPath();
  ctx.roundRect(-ew / 2, -eh / 2, ew, eh, ew * 0.045);
  ctx.fill();
  ctx.shadowColor = "transparent";
  // The flap is only a fold in the paper
  ctx.globalAlpha = 0.22;
  ctx.strokeStyle = c.ink;
  ctx.lineWidth = 1.2;
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(-ew * 0.47, -eh * 0.44);
  ctx.lineTo(0, eh * 0.08);
  ctx.lineTo(ew * 0.47, -eh * 0.44);
  ctx.stroke();
  sprite = { key, canvas };
  return canvas;
}

function envelope(
  ctx: CanvasRenderingContext2D,
  c: Colours,
  s: S,
  x: number,
  y: number,
  { alpha = 1, rotate = 0, scale = 1, seal = 0 }: { alpha?: number; rotate?: number; scale?: number; seal?: number } = {},
) {
  if (alpha <= 0.01) return;
  const { ew, eh } = s;
  const image = drawEnvelope(c, s, ctx.getTransform().a);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(rotate);
  ctx.scale(scale, scale);
  ctx.drawImage(image, -ew, -(eh + ew) / 2, ew * 2, eh + ew);
  if (seal > 0) {
    ctx.globalAlpha = alpha * seal * 0.32;
    ctx.fillStyle = c.ink;
    ctx.beginPath();
    ctx.arc(0, eh * 0.08, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** An envelope's place in a pile: the further back, the smaller, higher and paler. */
function piled(ctx: CanvasRenderingContext2D, c: Colours, s: S, x: number, back: number, power: number, seal = 0) {
  const scale = 1 - 0.075 * back;
  const y = s.y - s.eh * (0.19 * back - (1 - scale) / 2);
  envelope(ctx, c, s, x, y, { alpha: clamp(1 - back / PILE) * power, scale, seal });
}

function trail(ctx: CanvasRenderingContext2D, c: Colours, s: S, to: number, alpha: number) {
  if (alpha <= 0.01 || to <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = c.muted;
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  ctx.setLineDash([0.1, 10]);
  ctx.beginPath();
  for (let i = 0; i <= 80; i++) {
    const a = arc(s, (to * i) / 80);
    if (i) ctx.lineTo(a.x, a.y);
    else ctx.moveTo(a.x, a.y);
  }
  ctx.stroke();
  ctx.restore();
}

/** The seal after the crash: falls onto the name, bounces twice, then looks around for its envelope. */
function lost(s: S, t: number): DotPose {
  const start = arc(s, flight(s, T.crash));
  const ground = s.ledge.y - s.r;
  const since = t - T.crash;
  const fall = Math.sqrt((2 * (ground - start.y)) / GRAVITY);
  const v1 = GRAVITY * fall * 0.36;
  const v2 = v1 * 0.38;
  const t1 = fall + (2 * v1) / GRAVITY;
  const t2 = t1 + (2 * v2) / GRAVITY;

  let y = ground;
  let landed = since - t2;
  if (since < fall) {
    y = start.y + (GRAVITY / 2) * since * since;
    landed = -1;
  } else if (since < t1) {
    const k = since - fall;
    y = ground - v1 * k + (GRAVITY / 2) * k * k;
    landed = k;
  } else if (since < t2) {
    const k = since - t1;
    y = ground - v2 * k + (GRAVITY / 2) * k * k;
    landed = k;
  }
  // To the left, to the right, and back
  const side = Math.min(s.ledge.w * 0.36, s.r * 2.2);
  const look = -side * smooth(seg(t, T.look, T.look + 0.2)) + 2 * side * smooth(seg(t, T.look + 0.45, T.look + 0.75)) - side * smooth(seg(t, T.look + 1, T.look + 1.2));
  const sx = squash(landed, since < t1 ? 0.34 : 0.14);
  return { x: lerp(start.x, s.ledge.x, clamp(since / fall)) + look, y: y + s.r * (1 - 1 / sx), r: s.r, sx, sy: 1 / sx };
}

const middle = (l: Letter) => l.x + l.w / 2;

export const outbox: Scene<S> = {
  duration: T.end,
  still: 9,
  firsts: [0.1, 2.8],
  story:
    "Envelopes wait on top of the word nodemailer-outbox. Its full stop hops onto one of them and becomes the seal, and they fly off towards the Sent folder. On the way, the server crashes and the seal falls onto the hyphen. When the power is back, it checks the Sent folder, finds the email already there, and no second copy is sent.",
  captions: [
    [0, "An email is saved before it's sent."],
    [T.crash, "On the way, the server crashes."],
    [T.look, "Did it go out? Hard to say from here."],
    [T.power + 0.1, "So it checks the Sent folder first."],
    [T.found + 0.2, "It's there. No second copy goes out."],
    [T.stop + 0.4, "An email is saved before it's sent."],
  ],

  *setup(_w, _h, { em, letters, stop }) {
    const word = letters.map((l) => l.c).join("");
    // On a phone the name takes two lines. Everything happens on top of the first
    const line = letters.filter((l) => Math.abs(l.base - letters[0].base) < em / 4);
    const whole = line.length === letters.length;
    const on = (i: number, top = TOP.x) => ({ x: middle(letters[i]), y: letters[i].base - top * em });

    const ew = clamp(em * 0.62, 56, 190);
    const eh = ew * 0.66;
    const r = Math.max(5, ew * 0.072);
    const y = line[0].base - TOP.x * em - eh / 2;
    const ax = (middle(letters[0]) + middle(letters[1])) / 2;
    const to = whole ? word.length - 2 : word.indexOf("er");
    // The letter before them is a tall one, and on a small phone the pile would cover it
    const tall = letters[to - 1];
    const bx = Math.max((middle(letters[to]) + middle(letters[to + 1])) / 2, tall.x + tall.w + ew / 2);

    const hyphen = word.indexOf("-");
    const at = whole ? hyphen : word.indexOf("m");
    const ledge = { ...on(at, whole ? TOP.hyphen : TOP.x), w: letters[at].w * 0.7 };
    // It's flung a little further before it lands
    const p = clamp((ledge.x - ew * 0.14 - ax) / (bx - ax), 0.2, 0.8);
    const land = T.lift + ((T.crash - T.lift) * Math.PI) / Math.acos(1 - 2 * p);

    // Only letters with nothing standing on them
    const steps = whole ? [word.lastIndexOf("u"), hyphen - 2, word.indexOf("m")] : [word.indexOf("a"), word.indexOf("e")];
    const time = (T.seal - T.go) / (steps.length + 1);
    const path: Stone[] = [
      { ...stop, at: 0, time: 0, hop: 0 },
      ...steps.map((i, k) => ({ x: on(i).x, y: on(i).y - r, r, at: T.go + time * (k + 1), time, hop: em * (k ? 0.36 : 0.42) })),
      { x: ax, y: y + eh * 0.08, r, at: T.seal, time, hop: em * 0.3 },
    ];
    // As high as there's room for, but not so steep that the trail runs into the label
    const lift = Math.min(y - eh * 0.72 - 8, (bx - ax) * 0.38);
    return { ew, eh, ax, bx, y, lift, land, ledge, path, stop, r };
  },

  draw(ctx, t, s, c) {
    // Everything but the seal goes dark while the server is down
    const power = t < T.crash ? 1 : t < T.power ? lerp(1, 0.1, out(seg(t, T.crash, T.crash + 0.22))) : lerp(0.1, 1, smooth(seg(t, T.power, T.power + 0.5)));
    const sealY = s.eh * 0.08;
    /** One leaves the outbox, and later one joins the Sent folder */
    const next = inOut(seg(t, T.lift + 0.15, T.lift + 0.9));
    const more = inOut(seg(t, T.check, T.found - 0.15));

    ctx.globalAlpha = 0.95 * power;
    ctx.fillStyle = c.muted;
    ctx.font = `400 ${clamp(s.ew * 0.13, 14, 19)}px ${FONT}`;
    ctx.textAlign = "center";
    const label = s.y - s.eh * 1.22;
    ctx.fillText("Outbox", s.ax, label);
    ctx.fillText("Sent", s.bx, label);

    // Where the email went, or must have gone. Behind the piles, so before them
    const crashed = flight(s, T.crash);
    if (t < T.crash + 0.3) trail(ctx, c, s, flight(s, Math.min(t, T.crash)), 0.75 * (1 - out(seg(t, T.crash, T.crash + 0.22))));
    else trail(ctx, c, s, lerp(crashed, 1, smooth(seg(t, T.check, T.found - 0.1))), 0.75 * seg(t, T.power, T.check) * (1 - smooth(seg(t, T.drop - 0.6, T.drop))));

    for (let i = PILE; i >= 1; i--) {
      piled(ctx, c, s, s.ax, i - next, power);
      piled(ctx, c, s, s.bx, i - 1 + more, power, 1);
    }

    if (t < T.lift) {
      // It gives a little when the seal lands
      const press = 2 - squash(t - T.seal, 0.06);
      envelope(ctx, c, s, s.ax, s.y, { scale: press });
      return jumping(t, s.path);
    }
    if (t < T.crash + 0.3) {
      const p = flight(s, Math.min(t, T.crash));
      const a = arc(s, p);
      const slope = Math.atan2(-4 * s.lift * (1 - 2 * p), s.bx - s.ax);
      const rotate = slope * 0.3 * smooth(seg(p, 0, 0.12));
      const gone = 1 - out(seg(t, T.crash, T.crash + 0.22));
      envelope(ctx, c, s, a.x, a.y, { rotate, alpha: gone });
      if (t < T.crash) return { x: a.x - Math.sin(rotate) * sealY, y: a.y + Math.cos(rotate) * sealY, r: s.r };
    }
    if (t < T.check) return lost(s, t);

    // It did arrive
    const arrived = smooth(seg(t, T.check + 0.25, T.found));
    envelope(ctx, c, s, s.bx, s.y, {
      alpha: arrived,
      scale: lerp(0.94, 1, arrived) * (t < T.found ? 1 : 2 - squash(t - T.found, 0.06)),
      seal: seg(t, T.drop, T.drop + 0.12),
    });

    const from = lost(s, T.check);
    const sent = { x: s.bx, y: s.y + sealY, r: s.r };
    if (t < T.found) return { ...toss(seg(t, T.check, T.found), from.x, from.y, sent.x, sent.y, s.eh * 1.4), r: s.r };
    // Job done, back to being a full stop
    return jumping(t, [
      { ...sent, at: T.found, time: 0, hop: 0 },
      { ...s.stop, at: T.stop, time: T.stop - T.drop, hop: s.eh * 0.7 },
    ], t < T.drop ? 0.12 : 0.26);
  },
};
