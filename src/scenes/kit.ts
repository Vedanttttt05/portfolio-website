/** Shared by the animations of the projects and by the travelling dot (see lib/dot.ts). */

export type Colours = {
  ink: string;
  muted: string;
  accent: string;
  /** Envelopes and speech bubbles */
  paper: string;
  /** Event lights, and people standing in them */
  glow: string;
  shade: string;
  /** Companies, seen from above */
  speck: string;
  shadow: string;
};

/** Where the dot is, how big it is, and how squashed. */
export type DotPose = { x: number; y: number; r: number; sx?: number; sy?: number };

/** A letter of the project's name: where it starts, how wide it is, and the line it stands on. */
export type Letter = { c: string; x: number; w: number; base: number };
/** The name as it's set on the page, in the coordinates of the drawing. The dot is its full stop. */
export type Name = { em: number; letters: Letter[]; stop: { x: number; y: number; r: number } };

/** Heights of the letters above their line, in em. The drawings stand on them. */
export const TOP = { x: 0.5, hyphen: 0.297, capital: 0.656 };

/**
 * An animation as a pure function of time: `draw` paints the moment `t` and says
 * where the dot belongs in it. That makes every frame repeatable and testable.
 * It's played on and around the project's name. The dot is the full stop of that
 * name when it begins, leaves to act something out, and is back in time for the end.
 */
export interface Scene<S = unknown> {
  /** Seconds from the start until it starts over. */
  duration: number;
  /** The frame that explains the most, for when motion is off. */
  still: number;
  /**
   * Moments that show something in a way that hasn't come up before, like the first soft
   * light. A graphics card can take half a second to work out how to draw that, so these
   * are rehearsed out of sight.
   */
  firsts: readonly number[];
  /** For a scene that works pixel by pixel: a bit less sharp on very large screens, and fewer frames on very fast ones. */
  heavy?: boolean;
  /** From when until when the name is in pieces and can't be read. */
  gone?: readonly [from: number, to: number];
  /** The whole story in words, for anyone who can't see it. */
  story: string;
  /** What's happening, from the given second on. */
  captions: readonly (readonly [from: number, text: string])[];
  /**
   * Works out whatever stays the same from frame to frame. Every `yield` is a chance
   * to pause, so that a lot of work can be done ahead of time without holding up the page.
   */
  setup(w: number, h: number, name: Name): Generator<undefined, S>;
  draw(ctx: CanvasRenderingContext2D, t: number, s: S, c: Colours): DotPose;
}

/** The same colour, fully see-through. ("transparent" would fade through grey.) Takes #rrggbb. */
export const clear = (hex: string) => `${hex}00`;
/** The same colour, partly see-through. Takes #rrggbb. */
export const tint = (hex: string, alpha: number) => hex + Math.round(alpha * 255).toString(16).padStart(2, "0");

/** One weight for everything that's drawn or set large. */
export const WEIGHT = 390;
export const FONT = '"Anek Latin", ui-sans-serif, system-ui, sans-serif';

export const clamp = (v: number, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
/** 0 until `from`, 1 after `to`, and a straight line in between. */
export const seg = (t: number, from: number, to: number) => clamp((t - from) / (to - from));

export const smooth = (p: number) => p * p * (3 - 2 * p);
export const inOut = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - 4 * (1 - p) * (1 - p) * (1 - p));
export const out = (p: number) => 1 - (1 - p) * (1 - p) * (1 - p);
export const sine = (p: number) => 0.5 - 0.5 * Math.cos(Math.PI * p);

/** A throw from one point to another under constant gravity, `hop` px above the higher of the two. */
export function toss(p: number, x0: number, y0: number, x1: number, y1: number, hop: number) {
  const top = Math.min(y0, y1) - hop;
  const up = Math.sqrt(y0 - top);
  const down = Math.sqrt(y1 - top);
  const turn = up / (up + down || 1);
  // With nothing to fall at the end (`turn` is 1), the second half would divide by zero
  const y = p < turn || turn === 1 ? top + (y0 - top) * (1 - p / turn) ** 2 : top + (y1 - top) * ((p - turn) / (1 - turn)) ** 2;
  return { x: lerp(x0, x1, p), y };
}

/** Width factor of something soft that landed `since` seconds ago. Height is 1 / width. */
export const squash = (since: number, amount = 0.3) =>
  since < 0 || since > 0.7 ? 1 : 1 + amount * Math.exp(-8 * since) * Math.cos(24 * since);

/** Somewhere to land: when, how long the jump there takes, and how high it goes. `at: 0` is where it already was. */
export type Stone = { x: number; y: number; r: number; at: number; time: number; hop: number };

/** Jumping from stone to stone, and sitting still in between. */
export function jumping(t: number, stones: Stone[], soft = 0.26): DotPose {
  const next = stones.findIndex((s) => t < s.at);
  const from = stones[Math.max(0, (next < 0 ? stones.length : next) - 1)];
  const to = stones[next];
  if (to && t > to.at - to.time) {
    const p = seg(t, to.at - to.time, to.at);
    return { ...toss(p, from.x, from.y, to.x, to.y, to.hop), r: lerp(from.r, to.r, p) };
  }
  const sx = from.at ? squash(t - from.at, soft) : 1;
  return { x: from.x, y: from.y + from.r * (1 - 1 / sx), r: from.r, sx, sy: 1 / sx };
}

/** Repeatable randomness, so the drawings look the same on every visit. */
export function random(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const gauss = (rand: () => number) => Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand());
