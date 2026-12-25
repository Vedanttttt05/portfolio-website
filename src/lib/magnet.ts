import type Lenis from "lenis";
import type { VirtualScrollData } from "lenis";
import { clamp } from "../scenes/kit";

/**
 * The projects are magnetic. The page is drawn to the one nearby and rests where its
 * words and its animation are all in view. A gentle scroll only stretches it a little
 * and it springs back. A firm one gets away, and a very fast one isn't held at all.
 * Nobody gets stuck, because every try makes the next one easier.
 *
 * This is for the wheel and the trackpad. Touch screens can do it by themselves (see
 * lib/scroll.ts), and keys, links and the scrollbar go exactly where they're told.
 *
 * Forces are in px of scrolling. One notch of an ordinary mouse wheel is about 100, or 125
 * where Windows shows everything at 125%.
 */

/** What it takes to get away: more than three notches. Raise it for a stronger magnet. */
const GRIP = 380;
/** The same for the rest of the push that led here */
const CATCH = 500;
/** How much of the earlier tries counts */
const TRIED = 0.75;
/** More than this within about a quarter of a second isn't held */
const FAST = 550;
/** How far it reaches, as a part of the window's height */
const REACH = 0.22;
/** The page never gives way by more than this */
const GIVE = 64;
/** A push is over once there's been nothing for this long (ms) */
const PAUSE = 140;
/** What to leave free above a project, for the menu bar, and below it (px) */
export const TOP = 72;
export const BOTTOM = 20;

/** Where the page can rest. That's a single spot, unless the project is taller than the window. */
type Place = { el: Element; from: number; to: number };

let hold: {
  el: Element;
  /** Where the page rests */
  at: number;
  /** Where it was last sent. If it isn't there, something else has moved it. */
  sent: number;
  /** How far away it was caught, minus what has been scrolled since */
  way: number;
  /** The push that led here is still going on */
  arriving: boolean;
  /** The push so far, downwards or upwards (negative) */
  push: number;
  /** The same, but it wears off within moments. The page stretches by it. */
  strain: number;
  /** All earlier pushes in the same direction */
  tried: number;
} | null = null;

let timer = 0;
let last = 0;
/** How much was scrolled in about the last 60 and 250 ms */
let now = 0;
let lately = 0;
/** The most that `now` has been, wearing off slowly */
let peak = 0;

/** Where the page can rest on something that reaches from `top` to `bottom` in the window. */
function span(top: number, bottom: number) {
  const { scrollY, innerHeight } = window;
  const from = top + scrollY - TOP;
  const to = bottom + scrollY + BOTTOM - innerHeight;
  const middle = Math.round((from + to) / 2);
  return from < to ? { from, to } : { from: middle, to: middle };
}

function places(): Place[] {
  return Array.from(document.querySelectorAll("[data-hold]"), (el) => {
    const box = el.getBoundingClientRect();
    return { el, ...span(box.top, box.bottom) };
  });
}

/** The nearest scroll position that shows as much of it as fits, or with `end` the one that shows its end. */
export function resting(top: number, bottom: number, end = false) {
  const { from, to } = span(top, bottom);
  return end ? to : clamp(window.scrollY, from, to);
}

const reach = () => REACH * window.innerHeight;
const nearby = (all: Place[], y: number, distance: number) => all.find((p) => y > p.from - distance && y < p.to + distance);

/** Where the page comes to rest if it's let go at `y`. */
export function drawn(y: number) {
  const place = nearby(places(), y, reach());
  return place ? clamp(y, place.from, place.to) : y;
}

export function letGo() {
  clearTimeout(timer);
  hold = null;
}

function send(lenis: Lenis, y: number, lerp: number) {
  if (hold) hold.sent = y;
  lenis.scrollTo(y, { lerp, programmatic: false });
}

const start = (el: Element, at: number, way = 0) => ({ el, at, sent: at, way, arriving: !!way, push: 0, strain: 0, tried: 0 });

/** What gets hold of a page at `y` that's about to move by `d`. */
function grab(all: Place[], y: number, d: number) {
  const here = nearby(all, y, 40);
  if (here) return start(here.el, clamp(y, here.from, here.to));
  if (lately > FAST) return null;
  const ahead = all
    .map((p) => ({ el: p.el, at: d > 0 ? p.from : p.to }))
    .filter(({ at }) => (at - y) * d > 0 && Math.abs(at - y) < Math.abs(d) + reach())
    .sort((p, q) => Math.abs(p.at - y) - Math.abs(q.at - y))[0];
  return ahead ? start(ahead.el, ahead.at, ahead.at - y) : null;
}

/** Called for every turn of the wheel. False means that it has been dealt with. */
export function magnet(lenis: Lenis, { deltaX, deltaY, event }: VirtualScrollData) {
  if (event.type !== "wheel" || event.ctrlKey || lenis.isStopped || Math.abs(deltaX) >= Math.abs(deltaY)) return true;
  const gap = event.timeStamp - last;
  last = event.timeStamp;
  now = now * Math.exp(-gap / 60) + Math.abs(deltaY);
  lately = lately * Math.exp(-gap / 250) + Math.abs(deltaY);
  peak = gap > PAUSE ? now : Math.max(now, now + (peak - now) * Math.exp(-gap / 400));
  clearTimeout(timer);
  timer = window.setTimeout(settle, PAUSE, lenis);

  const all = places();
  if (hold && Math.abs(lenis.targetScroll - hold.sent) > 2) hold = null;
  hold ??= grab(all, lenis.targetScroll, deltaY);
  const place = all.find((p) => p.el === hold?.el);
  if (!hold || !place) return true;
  if (event.cancelable) event.preventDefault();

  let d = deltaY;
  // First of all it has to get there
  if (hold.way * d > 0) {
    const used = Math.abs(d) < Math.abs(hold.way) ? d : hold.way;
    hold.way -= used;
    d -= used;
  } else hold.way = 0;
  // A tall one can be looked at from top to bottom
  const at = clamp(hold.at + d, Math.min(place.from, hold.at), Math.max(place.to, hold.at));
  d -= at - hold.at;
  hold.at = at;

  // The rest pulls at it
  if (d * (hold.push || hold.tried) <= 0) hold.push = hold.strain = hold.tried = 0;
  hold.strain *= Math.exp(-gap / 250);
  // Only fingers push. Once they've left the trackpad it just coasts on, slower and slower
  if (now > 0.8 * peak) {
    hold.push += d;
    hold.strain += d;
  }
  if (Math.abs(hold.push + hold.tried * TRIED) > (hold.arriving ? CATCH : GRIP) || (d && hold.arriving && lately > FAST)) {
    // It's off, and out of reach at once
    const away = hold.at + Math.sign(d) * Math.max(Math.abs(hold.push), reach() * 1.1);
    hold = null;
    send(lenis, away, 0.1);
    return false;
  }
  send(lenis, hold.at + Math.sign(hold.strain) * GIVE * (1 - Math.exp(-Math.abs(hold.strain) / 170)), hold.way || hold.arriving ? 0.08 : 0.16);
  return false;
}

/** The push is over: back to rest, or to one that's nearby. */
function settle(lenis: Lenis) {
  const all = places();
  const y = lenis.targetScroll;
  if (hold && Math.abs(y - hold.sent) > 2) hold = null;
  const place = hold ? all.find((p) => p.el === hold!.el) : nearby(all, y, reach());
  if (!place) return;
  hold ??= start(place.el, y);
  hold.at = clamp(hold.at, place.from, place.to);
  hold.tried += hold.push;
  hold.push = hold.strain = hold.way = 0;
  hold.arriving = false;
  send(lenis, hold.at, 0.09);
}
