import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { profile } from "../data";
import { cycleAccent } from "../lib/accent";
import { useConfig } from "../lib/config";
import { borrow, hop, release, type Anchor } from "../lib/dot";
import { motionOn } from "../lib/motion";
import { EASE } from "../lib/utils";
import { DotSlot } from "./Dot";
import { Out } from "./primitives";

const rise = (delay: number) => ({
  initial: { opacity: 0, y: "0.12em" },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 1, ease: EASE, delay },
});

export function Hero() {
  const { resumeUrl } = useConfig();
  const [landings, setLandings] = useState(0);
  const [first, last] = profile.name.split(" ");

  // A small hop, as a hint that it's alive. Then it drops to the bottom edge and comes
  // back up, as a hint that there's more down there. Doing it again would be nagging
  const hinted = useRef(false);
  useEffect(() => {
    if (landings < 1 || hinted.current) return;
    const untouched = () => window.scrollY < 4 && motionOn() && !document.querySelector("dialog[open]");
    let floor: Anchor | null = null;
    const timers = [
      setTimeout(() => untouched() && hop(22), 4000),
      setTimeout(() => {
        const stop = document.querySelector("#top .stop");
        if (!untouched() || !stop) return;
        const box = stop.getBoundingClientRect();
        const x = box.left + box.width / 2;
        const r = box.width * 0.36;
        hinted.current = true;
        borrow((floor = { id: "floor", el: stop, pose: () => ({ x, y: window.innerHeight - r - 6, r }) }));
      }, 7500),
      setTimeout(() => floor && release(floor), 9300),
    ];
    return () => {
      timers.forEach(clearTimeout);
      if (floor) release(floor);
    };
  }, [landings]);

  return (
    <section id="top" className="edge flex min-h-[94svh] flex-col justify-center pt-24">
      {/* Across the whole page. On a phone, that takes two lines */}
      <h1 className="giant [--n:3.17] [font-stretch:110%] [line-height:0.86] [text-indent:-0.02em] md:whitespace-nowrap md:[--n:5.44]">
        <motion.span {...rise(0.05)} className="inline-block">
          {first}
        </motion.span>{" "}
        {/* The surname gives way when the full stop lands on its end */}
        <span key={landings} className="inline-block origin-[0%_80%]" style={{ animation: landings === 1 ? "dip 0.8s ease-out" : undefined }}>
          <motion.span {...(landings ? {} : rise(0.2))} className="inline-block">
            {last}
          </motion.span>
        </span>
        <DotSlot
          id="top"
          late
          onLand={() => setLandings((n) => n + 1)}
          onPress={{
            label: "Change the accent colour",
            run: () => {
              cycleAccent();
              hop(44);
            },
          }}
        />
      </h1>

      {/* Hangs from the surname */}
      <motion.div {...rise(0.45)} className="mt-8 md:mt-[4.5vh] md:ml-[62%]">
        <p className="lead max-w-[21em]">
          Backend developer in Navi{"\u00a0"}Mumbai, looking for an internship. I{"\u00a0"}build the parts you only notice when they break.
        </p>
        <ul className="mt-7 flex flex-wrap gap-x-7 gap-y-3">
          <li>
            <Out href={`mailto:${profile.email}`}>Email</Out>
          </li>
          {resumeUrl && (
            <li>
              <Out href={resumeUrl}>Resume</Out>
            </li>
          )}
          <li>
            <Out href={profile.github}>GitHub</Out>
          </li>
          <li>
            <Out href={profile.linkedin}>LinkedIn</Out>
          </li>
        </ul>
      </motion.div>
    </section>
  );
}
