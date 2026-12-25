import { useEffect, useRef, useState } from "react";
import { addAnchor, addAnimated } from "../lib/dot";
import { motionOn, useMotionOn } from "../lib/motion";
import { cn } from "../lib/utils";
import { FONT, WEIGHT, type Colours, type DotPose, type Name, type Scene } from "../scenes/kit";

/** Plays this many times, then comes to rest as it began: the name with its full stop. */
const ROUNDS = 2;
/** As many pixels as a drawing gets. The heavy one settles for less, unless that would make it blurry, and for fewer frames. */
const PIXELS = { usual: 5_000_000, heavy: 1_500_000, most: 2_600_000 };
const HEAVY_PAUSE = 0.01;
/** How far the font reaches below the line, in em. */
const DESCENT = 0.2;

function readColours(): Colours {
  const css = getComputedStyle(document.documentElement);
  const get = (name: string) => css.getPropertyValue(name).trim();
  return {
    ink: get("--fg"),
    muted: get("--muted"),
    accent: get("--accent"),
    paper: get("--paper"),
    glow: get("--glow"),
    shade: get("--shade"),
    speck: get("--speck"),
    shadow: get("--shadow"),
  };
}

/** Where every letter of the name stands, seen from the corner of the canvas. */
function readName(name: HTMLElement, from: DOMRect): Name {
  const em = parseFloat(getComputedStyle(name).fontSize);
  const text = name.querySelector("[data-word]")!.firstChild as Text;
  const range = document.createRange();
  const letters = [...text.data].map((c, i) => {
    range.setStart(text, i);
    range.setEnd(text, i + 1);
    const r = range.getBoundingClientRect();
    return { c, x: r.left - from.left, w: r.width, base: r.bottom - from.top - DESCENT * em };
  });
  const s = name.querySelector("[data-stop]")!.getBoundingClientRect();
  return { em, letters, stop: { x: s.left + s.width / 2 - from.left, y: s.top + s.height / 2 - from.top, r: s.width / 2 } };
}

function density(w: number, h: number, heavy?: boolean) {
  const device = Math.min(2, window.devicePixelRatio || 1);
  if (!heavy) return Math.min(device, Math.sqrt(PIXELS.usual / (w * h)));
  return Math.min(device, Math.max(Math.min(1, Math.sqrt(PIXELS.most / (w * h))), Math.sqrt(PIXELS.heavy / (w * h))));
}

/** What's happening in the drawing. All lines share one spot, so it's always as tall as the longest. */
export function Captions({ scene, line }: { scene: Scene; line: number }) {
  const moving = useMotionOn();
  const lines = [...new Set(scene.captions.map(([, text]) => text))];
  if (!moving) return <p className="max-w-[44em] text-muted">{lines.join(" ")}</p>;
  return (
    <div className="lead grid max-w-[24em]">
      {lines.map((text) => (
        <p
          key={text}
          className={cn("[grid-area:1/1] transition-[opacity,visibility]", text === scene.captions[line][1] ? "delay-150 duration-400" : "invisible opacity-0 duration-150")}
        >
          {text}
        </p>
      ))}
    </div>
  );
}

/** Plays a scene on a canvas around a name, while the dot is there. */
export function useScene(id: string, scene: Scene) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const nameRef = useRef<HTMLHeadingElement>(null);
  const replay = useRef(() => {});
  /** Which caption is up */
  const [line, setLine] = useState(0);
  const [resting, setResting] = useState(false);
  /** Whether the name is in pieces */
  const [gone, setGone] = useState(false);
  /** Whether there's a drawing on the canvas yet */
  const [ready, setReady] = useState(false);
  /** Whether the dot is the full stop of the name right now */
  const [home, setHome] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    let state: unknown = null;
    let steps: ReturnType<Scene["setup"]> | null = null;
    let colours = readColours();
    let pose: DotPose = { x: 0, y: 0, r: 0 };
    let stop: DotPose = pose;
    let [w, h, scale, t, since, rounds, shownLine] = [0, 0, 1, 0, 0, 0, 0];
    let held = false;
    let rest = false;
    let apart = false;
    let stale = true;
    let alive = true;

    const draw = (at: number) => {
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.save();
      const found = scene.draw(ctx, at, state, colours);
      ctx.restore();
      return found;
    };
    const checkHome = () => setHome(held && Math.hypot(pose.x - stop.x, pose.y - stop.y) < stop.r);
    const paint = () => {
      if (!state) return;
      stale = false;
      pose = draw(t);
      checkHome();
      const now = scene.captions.findLastIndex(([from]) => t >= from);
      if (now !== shownLine) setLine((shownLine = now));
      const torn = !!scene.gone && t >= scene.gone[0] && t < scene.gone[1];
      if (torn !== apart) setGone((apart = torn));
    };

    const begin = () => {
      const box = canvas.getBoundingClientRect();
      [w, h] = [box.width, box.height];
      scale = density(w, h, scene.heavy);
      canvas.width = Math.round(w * scale);
      canvas.height = Math.round(h * scale);
      const name = readName(nameRef.current!, box);
      stop = name.stop;
      return scene.setup(w, h, name);
    };
    /** The next step of getting ready. True if it was the last. */
    const advance = () => {
      const { done, value } = (steps ??= begin()).next();
      if (!done) return false;
      [state, steps] = [value, null];
      paint();
      setReady(true);
      return true;
    };
    /** Finish getting ready, right now. */
    const build = () => {
      if (!canvas.clientWidth || !alive) return;
      while (!advance());
    };
    /** Something it was based on has changed. */
    const rebuild = () => {
      if (!w) return;
      steps = null;
      build();
    };

    const goTo = (time: number) => {
      t = time;
      rounds = 0;
      rest = false;
      stale = true;
      setResting(false);
    };
    replay.current = () => goTo(0);

    const frame = (dt: number) => {
      if (!state) build();
      since += dt;
      if (scene.heavy && since < HEAVY_PAUSE) return;
      const step = since;
      since = 0;
      if (!motionOn()) {
        if (t !== scene.still) goTo(scene.still);
      } else if (held && !rest) {
        t += step;
        if (t >= scene.duration) {
          rounds++;
          rest = rounds >= ROUNDS;
          t = rest ? 0 : t - scene.duration;
          if (rest) setResting(true);
        }
        stale = true;
      }
      if (stale) paint();
    };

    const stops = [
      addAnimated({
        el: canvas,
        frame,
        // Once out of sight, it's ready to be told from the beginning
        leave: () => {
          if (t !== 0 && motionOn()) goTo(0);
        },
      }),
      addAnchor({
        id,
        el: canvas,
        pose: () => {
          if (!state) build();
          const box = canvas.getBoundingClientRect();
          return { ...pose, x: box.left + pose.x, y: box.top + pose.y };
        },
        onHold: (h) => {
          held = h;
          checkHome();
        },
      }),
    ];

    // Get ready before it's needed, but after the page's opening, and with pauses so that scrolling stays smooth
    let queued = 0;
    let rehearsed = 0;
    const prepare = (wait: number) => {
      queued = window.setTimeout(() => requestAnimationFrame(next), wait);
    };
    const next = () => {
      if (!alive || !canvas.clientWidth) return;
      if (!state) advance();
      else if (rehearsed < scene.firsts.length && window.scrollY < 4 && motionOn()) {
        // Only while the visitor is still at the top. Nothing moves there, so nobody sees it hesitate
        draw(scene.firsts[rehearsed++]);
        stale = true;
      } else return paint();
      prepare(30);
    };
    prepare(2400);
    // The letters are different ones once the font is there
    document.fonts.load(`${WEIGHT} 40px ${FONT}`).then(rebuild);

    const sizes = new ResizeObserver(() => {
      if (canvas.clientWidth !== Math.round(w) || canvas.clientHeight !== Math.round(h)) rebuild();
    });
    sizes.observe(canvas);
    const theme = new MutationObserver(() => {
      colours = readColours();
      paint();
    });
    theme.observe(document.documentElement, { attributeFilter: ["data-theme", "data-accent"] });

    return () => {
      alive = false;
      clearTimeout(queued);
      stops.forEach((stop) => stop());
      sizes.disconnect();
      theme.disconnect();
    };
  }, [id, scene]);

  return { canvasRef, nameRef, line, resting, gone, ready, home, replay: () => replay.current() };
}
