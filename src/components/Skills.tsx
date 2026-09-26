import { useEffect, useReducer, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { AnimatePresence, LayoutGroup, animate, motion, useMotionValue, type AnimationPlaybackControls } from "motion/react";
import { skillGroups, usedIn } from "../data";
import { EASE, cn, useMediaQuery } from "../lib/utils";
import { Reveal, SectionHeading } from "./primitives";

type Skill = { name: string; group: string; note: string };
type Pt = { x: number; y: number };

const skills: Skill[] = skillGroups.flatMap((g) => g.items.map((name) => ({ name, group: g.title, note: g.note })));

const groupColor: Record<string, string> = {
  Languages: "var(--c-terracotta)",
  Backend: "var(--c-sage)",
  Data: "var(--c-ochre)",
  Tools: "var(--c-clay)",
  "Core CS": "var(--muted)",
};


const spring = { type: "spring", stiffness: 260, damping: 26 } as const;
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

function ChipBody({ skill }: { skill: Skill }) {
  return (
    <>
      <span className="size-1.5 shrink-0 rounded-full" style={{ background: groupColor[skill.group] }} />
      {skill.name}
    </>
  );
}

const chipClass = (active: boolean) =>
  cn(
    "inline-flex items-center gap-2 whitespace-nowrap rounded-full border px-3 py-1.5 text-sm",
    active ? "border-accent bg-accent text-accent-fg" : "border-line bg-card text-fg hover:border-fg/30",
  );

/** A chip you can grab, drag and toss around the playground. */
function PlayChip({
  skill,
  start,
  boxRef,
  active,
  onSelect,
}: {
  skill: Skill;
  start: Pt;
  boxRef: React.RefObject<HTMLDivElement | null>;
  active: boolean;
  onSelect: () => void;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const left = useMotionValue(start.x);
  const top = useMotionValue(start.y);
  // Re-render after motion-value moves so the layout snapshot stays accurate for the "tidy up" animation
  const [, remeasure] = useReducer((n: number) => n + 1, 0);
  const [dragging, setDragging] = useState(false);
  const tilt = useRef((Math.random() - 0.5) * 12).current;
  const anims = useRef<AnimationPlaybackControls[]>([]);
  const drag = useRef<{ sx: number; sy: number; ox: number; oy: number; lx: number; ly: number; lt: number; vx: number; vy: number; moved: boolean } | null>(null);
  const justDragged = useRef(false);
  const mounted = useRef(false);

  const stop = () => {
    anims.current.forEach((a) => a.stop());
    anims.current = [];
  };

  const settle = (a: AnimationPlaybackControls, b: AnimationPlaybackControls) => {
    anims.current = [a, b];
    Promise.all([a.finished, b.finished]).then(remeasure, () => {});
  };

  // Shuffle: glide to the new spot
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    stop();
    settle(animate(left, start.x, spring), animate(top, start.y, spring));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [start.x, start.y]);

  const bounds = () => {
    const box = boxRef.current!;
    const el = ref.current!;
    return { maxX: box.clientWidth - el.offsetWidth, maxY: box.clientHeight - el.offsetHeight };
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    stop();
    const now = performance.now();
    drag.current = { sx: e.clientX, sy: e.clientY, ox: left.get(), oy: top.get(), lx: e.clientX, ly: e.clientY, lt: now, vx: 0, vy: 0, moved: false };
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d) return;
    if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 4) {
      d.moved = true;
      setDragging(true);
      onSelect();
    }
    if (!d.moved) return;
    const b = bounds();
    left.set(clamp(d.ox + e.clientX - d.sx, 0, b.maxX));
    top.set(clamp(d.oy + e.clientY - d.sy, 0, b.maxY));
    const now = performance.now();
    const dt = now - d.lt;
    if (dt > 0) {
      d.vx = ((e.clientX - d.lx) / dt) * 1000;
      d.vy = ((e.clientY - d.ly) / dt) * 1000;
    }
    d.lx = e.clientX;
    d.ly = e.clientY;
    d.lt = now;
  };

  const onPointerUp = () => {
    const d = drag.current;
    drag.current = null;
    if (!d?.moved) return;
    justDragged.current = true;
    setTimeout(() => (justDragged.current = false), 0);
    setDragging(false);
    const b = bounds();
    // stale velocity (pointer held still before release) shouldn't fling
    const fresh = performance.now() - d.lt < 80;
    const inertia = (v: number, max: number) =>
      ({
        type: "inertia",
        velocity: fresh ? clamp(v, -3000, 3000) : 0,
        power: 0.35,
        timeConstant: 320,
        min: 0,
        max,
        bounceStiffness: 350,
        bounceDamping: 14,
        restDelta: 0.5,
      }) as const;
    settle(animate(left, left.get(), inertia(d.vx, b.maxX)), animate(top, top.get(), inertia(d.vy, b.maxY)));
  };

  return (
    <motion.button
      ref={ref}
      layoutId={`skill-${skill.name}`}
      transition={spring}
      style={{ left, top, position: "absolute", zIndex: dragging ? 20 : active ? 10 : 1 }}
      animate={{ rotate: dragging ? 0 : tilt, scale: dragging ? 1.12 : 1 }}
      whileHover={{ scale: 1.06 }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onClick={() => !justDragged.current && onSelect()}
      aria-pressed={active}
      data-cursor={dragging ? undefined : "grab"}
      className={cn(chipClass(active), "touch-none select-none shadow-[0_6px_16px_-10px_rgb(0_0_0/0.35)]", dragging ? "cursor-grabbing" : "cursor-grab")}
    >
      <ChipBody skill={skill} />
    </motion.button>
  );
}

export function Skills() {
  const [mode, setMode] = useState<"sorted" | "play">("sorted");
  const [positions, setPositions] = useState<Record<string, Pt>>({});
  const [active, setActive] = useState<Skill | null>(null);
  const areaRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const sizes = useRef(new Map<string, { w: number; h: number }>());
  const narrow = useMediaQuery("(max-width: 639px)");
  const BOX_H = narrow ? 620 : 440;

  const measure = (name: string) => (el: HTMLElement | null) => {
    if (el) sizes.current.set(name, { w: el.offsetWidth, h: el.offsetHeight });
  };

  /**
   * Scatter without overlaps: shuffle the chips, pack them into rows, then
   * spread each row's spare width randomly between chips and jitter vertically.
   */
  const scatter = () => {
    const PAD = 10;
    const GAP = 10;
    const W = (areaRef.current?.clientWidth ?? 600) - 2 - PAD * 2;
    const items = [...skills]
      .sort(() => Math.random() - 0.5)
      .map((s) => ({ s, ...(sizes.current.get(s.name) ?? { w: 110, h: 34 }) }));

    const rows: (typeof items)[] = [];
    let row: typeof items = [];
    let rowW = 0;
    for (const it of items) {
      if (row.length && rowW + GAP + it.w > W) {
        rows.push(row);
        row = [];
        rowW = 0;
      }
      rowW += (row.length ? GAP : 0) + it.w;
      row.push(it);
    }
    if (row.length) rows.push(row);

    const rowH = (BOX_H - PAD * 2) / rows.length;
    const next: Record<string, Pt> = {};
    rows.forEach((r, ri) => {
      const slack = Math.max(0, W - r.reduce((sum, it) => sum + it.w, 0) - GAP * (r.length - 1));
      const weights = Array.from({ length: r.length + 1 }, () => Math.random());
      const total = weights.reduce((a, b) => a + b, 0);
      let x = PAD + (slack * weights[0]) / total;
      r.forEach((it, i) => {
        const y = PAD + ri * rowH + Math.random() * Math.max(0, rowH - it.h);
        next[it.s.name] = { x, y };
        x += it.w + GAP + (slack * weights[i + 1]) / total;
      });
    });
    setPositions(next);
  };

  const toggle = (m: "sorted" | "play") => {
    if (m === mode) return;
    if (m === "play") scatter();
    setMode(m);
  };

  // Keep chips inside the box if the window is resized in playground mode
  useEffect(() => {
    if (mode !== "play") return;
    const onResize = () => scatter();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  const select = (s: Skill) => setActive((cur) => (cur?.name === s.name && mode === "sorted" ? null : s));
  const places = active ? usedIn(active.name) : [];

  return (
    <section id="skills" className="wrap pt-28 sm:pt-40">
      <SectionHeading index="03 — Skills" title="Toolbox" sub="Pick a skill to see where I've used it — or switch to the playground and throw them around." />

      <Reveal className="mt-10 flex flex-wrap items-center gap-3">
        <div role="group" aria-label="Skills view" className="isolate inline-flex rounded-full border border-line bg-card p-1">
          {(
            [
              ["sorted", "Sorted"],
              ["play", "Playground"],
            ] as const
          ).map(([m, label]) => (
            <button
              key={m}
              onClick={() => toggle(m)}
              aria-pressed={mode === m}
              className={cn("relative rounded-full px-4 py-1.5 text-sm transition-colors", mode === m ? "text-bg" : "text-muted hover:text-fg")}
            >
              {mode === m && <motion.span layoutId="skills-mode" className="absolute inset-0 -z-10 rounded-full bg-fg" transition={{ type: "spring", stiffness: 400, damping: 34 }} />}
              {label}
            </button>
          ))}
        </div>
        <AnimatePresence>
          {mode === "play" && (
            <motion.button
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -8 }}
              whileTap={{ rotate: -20, scale: 0.9 }}
              onClick={scatter}
              className="rounded-full border border-line px-4 py-2 text-sm text-muted transition-colors hover:border-fg/30 hover:text-fg"
            >
              ⟳ Shuffle
            </motion.button>
          )}
        </AnimatePresence>
        <div className="ml-auto hidden flex-wrap gap-x-4 gap-y-1 text-xs text-muted md:flex">
          {skillGroups.map((g) => (
            <span key={g.title} className="inline-flex items-center gap-1.5">
              <span className="size-1.5 rounded-full" style={{ background: groupColor[g.title] }} />
              {g.title}
            </span>
          ))}
        </div>
      </Reveal>

      <div ref={areaRef} className="mt-5">
        <LayoutGroup id="skills">
          {mode === "sorted" ? (
            <div className="grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
              {skillGroups.map((g, i) => (
                <div key={g.title} className={cn("bg-bg p-6", i === skillGroups.length - 1 && "sm:col-span-2")}>
                  <h3 className="font-mono text-[11px] uppercase tracking-wider text-muted">{g.title}</h3>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {g.items.map((name) => {
                      const s = skills.find((k) => k.name === name)!;
                      const isActive = active?.name === name;
                      return (
                        <motion.button
                          key={name}
                          ref={measure(name)}
                          layoutId={`skill-${name}`}
                          transition={spring}
                          whileHover={{ y: -2 }}
                          whileTap={{ scale: 0.94 }}
                          onMouseEnter={() => setActive(s)}
                          onFocus={() => setActive(s)}
                          onClick={() => select(s)}
                          aria-pressed={isActive}
                          className={chipClass(isActive)}
                        >
                          <ChipBody skill={s} />
                        </motion.button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div
              ref={boxRef}
              className="relative overflow-hidden rounded-2xl border border-dashed border-fg/20 bg-card/40"
              style={{ height: BOX_H }}
            >
              <p aria-hidden className="pointer-events-none absolute inset-0 grid place-items-center text-center font-display text-5xl italic text-fg/[0.07] sm:text-7xl">
                drag · toss · play
              </p>
              {skills.map((s) => (
                <PlayChip
                  key={s.name}
                  skill={s}
                  start={positions[s.name] ?? { x: 8, y: 8 }}
                  boxRef={boxRef}
                  active={active?.name === s.name}
                  onSelect={() => setActive(s)}
                />
              ))}
            </div>
          )}
        </LayoutGroup>
      </div>

      <div className="mt-4 flex min-h-16 items-center rounded-2xl border border-line bg-card px-5 py-4" aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          <motion.p
            key={active?.name ?? "idle"}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.25, ease: EASE }}
            className="text-sm leading-relaxed"
          >
            {!active && <span className="text-muted">↑ Pick a skill.</span>}
            {active && (
              <>
                <span className="font-display text-base italic text-accent">{active.name}</span>
                <span className="text-muted"> → </span>
                {places.length ? (
                  <span>
                    <span className="text-muted">used in </span>
                    {places.join(", ")}
                  </span>
                ) : (
                  <span className="text-muted">{active.note}</span>
                )}
              </>
            )}
          </motion.p>
        </AnimatePresence>
      </div>
    </section>
  );
}
