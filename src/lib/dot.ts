import { useSyncExternalStore } from "react";
import { clamp, lerp, smooth, squash, toss, type DotPose } from "../scenes/kit";
import { motionOn } from "./motion";

/**
 * There is one red full stop on this page. It belongs to whatever you're reading:
 * it ends a heading, plays a part in a project's animation, and hops on when you do.
 *
 * Places it can go are anchors. The anchor nearest the middle of the screen is
 * where the visitor is, and the dot is either sitting there or flying to it.
 */

export type Anchor = {
  id: string;
  el: Element;
  /** Where the dot belongs right now, in viewport coordinates. */
  pose: () => DotPose;
  /** Told when the dot has landed and when it leaves. */
  onHold?: (held: boolean) => void;
};

/** Something that draws itself every frame while it's on screen. */
export type Animated = { el: Element; frame: (dt: number) => void; leave: () => void };

const GRAVITY = 3200;
/** Above this scroll speed (px/s) the visitor is passing through, so the dot waits. */
const PASSING = 2400;
/** Below this one (px/s) the page has come to rest. */
const RESTING = 30;
/** The element's own size in px. It's scaled from this. */
export const DOT_SIZE = 40;

const anchors = new Set<Anchor>();
const animated = new Set<Animated>();
const listeners = new Set<() => void>();

let el: HTMLElement | null = null;
let raf = 0;
let last = 0;
let wait = 0;
let scrollTop = 0;
let scrollSpeed = 0;
/** Where the visitor is */
let base: Anchor | null = null;
/** Somewhere else the dot was called to */
let override: Anchor | null = null;
/** Where the dot is, or is heading */
let active: Anchor | null = null;
/** `x` and `y` are where it set off, on the screen, so it stays in view if the page scrolls on meanwhile. */
let flight: { t: number; time: number; x: number; y: number; r: number; hop: number; drop: boolean } | null = null;
let bounce: { v: number; t: number } | null = null;
let landed = { ago: 9, force: 0 };
/** In page coordinates, so scrolling never makes it lag behind. */
const pos = { x: 0, y: 0, r: 0 };

function add<T>(set: Set<T>, item: T) {
  set.add(item);
  return () => {
    set.delete(item);
  };
}

export const addAnimated = (a: Animated) => add(animated, a);

export function addAnchor(a: Anchor) {
  anchors.add(a);
  return () => {
    anchors.delete(a);
    if (override === a) override = null;
    if (base === a) base = null;
    if (active === a) active = null;
  };
}

/** Call the dot over, for example to a word that's being pointed at. It goes back once the visitor moves on. */
export const borrow = (a: Anchor) => {
  override = a;
};

/** Let it go back, unless something else has called it since. */
export const release = (a: Anchor) => {
  if (override === a) override = null;
};

/** A jump on the spot, `height` px high. */
export const hop = (height: number) => {
  if (!flight && motionOn()) bounce = { v: Math.sqrt(2 * GRAVITY * height), t: 0 };
};

function onScreen(a: Anchor) {
  const { y } = a.pose();
  return y > 0 && y < window.innerHeight;
}

function whereabouts(): Anchor | null {
  const vh = window.innerHeight;
  const max = document.documentElement.scrollHeight - vh;
  const places = [...anchors]
    .map((a) => {
      const r = a.el.getBoundingClientRect();
      return { a, y: r.top + r.height / 2, off: 0 };
    })
    .sort((p, q) => p.y - q.y);
  if (!places.length) return null;
  if (window.scrollY < 4) return places[0].a;
  if (window.scrollY > max - 4) return places[places.length - 1].a;

  for (const p of places) p.off = Math.abs(p.y - vh * 0.5);
  const nearest = (list: typeof places) => list.reduce((best, p) => (p.off < best.off ? p : best));
  // Only what's properly in view counts. Between two places, it stays with the last one,
  // unless the page comes to rest where only another one can be seen
  const inView = places.filter((p) => p.y > vh * 0.08 && p.y < vh * 0.84);
  if (!inView.length) {
    if (!base) return nearest(places).a;
    if (scrollSpeed > RESTING || onScreen(base)) return base;
    const seen = places.filter((p) => onScreen(p.a));
    return seen.length ? nearest(seen).a : base;
  }
  const best = nearest(inView);
  const now = inView.find((p) => p.a === base);
  return now && now.off < best.off + 30 ? now.a : best.a;
}

function setOff(next: Anchor, x: number, y: number, r: number) {
  const first = !active;
  active?.onHold?.(false);
  active = next;
  bounce = null;
  landed = { ago: 9, force: 0 };
  const { scrollY, innerHeight } = window;
  if (first) Object.assign(pos, { x, y: scrollY - 40, r });
  // Coming from far away, it enters at the edge of the screen instead of travelling unseen
  pos.y = clamp(pos.y, scrollY - 50, scrollY + innerHeight + 50);
  const distance = Math.hypot(x - pos.x, y - pos.y);
  flight = {
    ...pos,
    y: pos.y - scrollY,
    t: 0,
    time: first ? 0.6 : clamp(0.34 + distance / 1500, 0.38, 1),
    // From above the screen it just falls in
    hop: pos.y < scrollY ? 0 : Math.min(60, 14 + distance * 0.14),
    drop: first,
  };
}

function show(sx: number, sy: number, turn = "") {
  const k = (pos.r * 2) / DOT_SIZE;
  el!.style.opacity = "1";
  el!.style.transform = `translate(${pos.x - DOT_SIZE / 2}px, ${pos.y - DOT_SIZE / 2}px)${turn} scale(${k * sx}, ${k * sy})`;
}

function tick(now: number) {
  raf = requestAnimationFrame(tick);
  const dt = clamp((now - last) / 1000, 0.001, 0.05);
  last = now;
  const { scrollX, scrollY, innerHeight } = window;
  const scrolled = scrollY - scrollTop;
  // Smoothed over time. Capped, because a single jump, say by keyboard, isn't passing through
  scrollSpeed = lerp(scrollSpeed, Math.min(Math.abs(scrolled) / dt, PASSING * 3), 1 - Math.exp(-17 * dt));
  scrollTop = scrollY;

  const place = scrollSpeed > PASSING && base ? base : whereabouts();
  if (place !== base) {
    base = place;
    override = null;
    document.documentElement.dataset.at = place?.id ?? "";
    listeners.forEach((l) => l());
  }

  // Animations first, so that the dot always lands on this frame's drawing
  for (const a of animated) {
    const r = a.el.getBoundingClientRect();
    if (r.bottom > 0 && r.top < innerHeight) a.frame(dt);
    else a.leave();
  }

  const next = override ?? base;
  if (!el || !next || now < wait) return;
  const target = next.pose();
  const tx = target.x + scrollX;
  const ty = target.y + scrollY;

  if (!motionOn()) {
    if (next !== active || flight) {
      if (next !== active) active?.onHold?.(false);
      active = next;
      flight = bounce = null;
      next.onHold?.(true);
    }
    Object.assign(pos, { x: tx, y: ty, r: target.r });
    show(1, 1);
    return;
  }

  if (next !== active) setOff(next, tx, ty, target.r);
  const before = { ...pos };
  landed.ago += dt;

  if (flight) {
    flight.t += dt;
    const p = clamp(flight.t / flight.time);
    pos.x = flight.drop ? tx : lerp(flight.x, tx, lerp(p, smooth(p), 0.5));
    pos.y = toss(p, flight.x, flight.y + scrollY, tx, ty, flight.hop).y;
    pos.r = lerp(flight.r, target.r, smooth(p));
    const vx = (pos.x - before.x) / dt;
    const vy = (pos.y - before.y - scrolled) / dt;
    if (p === 1) {
      const speed = Math.abs(vy);
      bounce = { v: clamp(speed * (flight.drop ? 0.34 : 0.22), 130, flight.drop ? 480 : 300), t: 0 };
      landed = { ago: 0, force: clamp(speed / 5200, 0.12, 0.36) };
      flight = null;
      next.onHold?.(true);
    }
    // Speed pulls it out into a streak
    const pull = 1 + clamp((Math.hypot(vx, vy) - 500) / 3200, 0, 1.4);
    show(pull, 1 / Math.sqrt(pull), ` rotate(${Math.atan2(vy, vx)}rad)`);
    return;
  }

  Object.assign(pos, { x: tx, y: ty, r: target.r });
  let sx = target.sx ?? 1;
  let sy = target.sy ?? 1;
  if (bounce) {
    bounce.t += dt;
    if (bounce.t < (2 * bounce.v) / GRAVITY) pos.y -= bounce.v * bounce.t - (GRAVITY / 2) * bounce.t ** 2;
    else {
      landed = { ago: 0, force: clamp(bounce.v / 1600, 0.05, 0.3) };
      bounce = bounce.v > 150 ? { v: bounce.v * 0.4, t: 0 } : null;
    }
  }
  if (!bounce && landed.ago < 0.7) {
    const k = squash(landed.ago, landed.force);
    sx *= k;
    sy /= k;
    pos.y += pos.r * (1 - 1 / k);
  }
  show(sx, sy);
}

/** Start moving. `delay` (ms) leaves time for the page's own entrance. */
export function start(element: HTMLElement, delay = 0) {
  el = element;
  last = performance.now();
  wait = last + delay;
  scrollTop = window.scrollY;
  raf = requestAnimationFrame(tick);
}

export function stop() {
  cancelAnimationFrame(raf);
  active?.onHold?.(false);
  active = base = override = null;
  flight = bounce = null;
  el = null;
  delete document.documentElement.dataset.at;
  listeners.forEach((l) => l());
}

/** Id of the place the visitor is at. */
export const useAt = () =>
  useSyncExternalStore(
    (cb) => add(listeners, cb),
    () => base?.id ?? "",
  );
