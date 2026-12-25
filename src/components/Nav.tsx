import { useEffect, useState } from "react";
import { motion, useMotionValueEvent, useScroll, useTransform } from "motion/react";
import { profile, projects, sections } from "../data";
import { useConfig } from "../lib/config";
import { useAt } from "../lib/dot";
import { KEYS, scrollToId } from "../lib/scroll";
import { skyAt } from "../lib/sky";
import { toggleTheme, useTheme } from "../lib/theme";
import { cn } from "../lib/utils";
import { Overlay } from "./Overlay";
import { Moon, Sun } from "./icons";

const quiet = "py-2 text-muted transition-colors duration-300 hover:text-fg";

export function Nav() {
  const { resumeUrl } = useConfig();
  const theme = useTheme();
  const at = useAt();
  const here = projects.some((p) => p.id === at) ? "projects" : at === "job" || at === "degree" ? "experience" : at;
  const [away, setAway] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);
  const { scrollY } = useScroll();
  const sky = useTransform(scrollY, (y) => skyAt(y + 40));

  useMotionValueEvent(scrollY, "change", (y) => setScrolled(y > 200));

  // Scrolling down sends it away and scrolling up brings it back. That goes by what the visitor
  // does and not by how the page moves, because it also springs back by itself (see lib/magnet.ts)
  useEffect(() => {
    const off = new AbortController();
    const options = { passive: true, signal: off.signal };
    let finger = 0;
    window.addEventListener("wheel", (e) => !e.ctrlKey && Math.abs(e.deltaY) > 2 && setAway(e.deltaY > 0), options);
    window.addEventListener("touchstart", (e) => (finger = e.touches[0].clientY), options);
    window.addEventListener(
      "touchmove",
      (e) => {
        const { clientY } = e.touches[0];
        if (Math.abs(finger - clientY) < 8) return;
        setAway(clientY < finger);
        finger = clientY;
      },
      options,
    );
    window.addEventListener("keydown", (e) => e.key in KEYS && setAway(KEYS[e.key]), options);
    return () => off.abort();
  }, []);

  const go = (id: string) => {
    setMenu(false);
    // Wait until the menu has let go of the page
    setTimeout(() => scrollToId(id), 60);
  };

  return (
    <>
      <header
        className={cn(
          "pointer-events-none fixed inset-x-0 top-0 z-50 text-[1.125rem] transition-transform duration-500 ease-out has-[:focus-visible]:translate-y-0",
          away && scrolled && "-translate-y-full",
        )}
      >
        {/* The page fades out under the menu instead of running into a bar. It's never quite gone, because drawing it for the first time would hold up the first scroll */}
        <motion.div
          aria-hidden
          style={{ backgroundColor: sky }}
          className={cn("absolute inset-0 transition-opacity duration-300 [mask-image:linear-gradient(#000_60%,transparent)]", !scrolled && "opacity-[0.01]")}
        />
        <nav aria-label="Main" className="edge pointer-events-auto relative flex h-20 items-center justify-between gap-8">
          {/* The name is in full view at the top of the page, so it's only needed here after that */}
          <button
            onClick={() => go("top")}
            aria-label={`${profile.name}, back to top`}
            tabIndex={scrolled ? 0 : -1}
            className={cn("transition-opacity duration-300", !scrolled && "pointer-events-none opacity-0")}
          >
            {profile.name}
          </button>
          <ul className="flex items-center gap-x-7">
            {sections.map((s) => (
              <li key={s.id} className="hidden md:block">
                <button onClick={() => go(s.id)} aria-current={here === s.id || undefined} className={cn(quiet, here === s.id && "text-fg")}>
                  {s.label}
                </button>
              </li>
            ))}
            {resumeUrl && (
              <li className="hidden md:block">
                <a href={resumeUrl} target="_blank" rel="noreferrer" className={quiet}>
                  Resume
                </a>
              </li>
            )}
            <li>
              <button
                onClick={(e) => toggleTheme({ x: e.clientX, y: e.clientY })}
                aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
                className="-m-2 block p-2 text-muted transition-colors duration-300 hover:text-fg"
              >
                {theme === "dark" ? <Moon /> : <Sun />}
              </button>
            </li>
            <li className="md:hidden">
              <button onClick={() => setMenu(true)} aria-haspopup="dialog" className="-mr-2 px-2 py-2">
                Menu
              </button>
            </li>
          </ul>
        </nav>
      </header>

      <Overlay open={menu} onClose={() => setMenu(false)} label="Menu">
        <ul className="flex grow flex-col justify-center gap-5 pb-16">
          {sections.map((s) => (
            <li key={s.id}>
              <button onClick={() => go(s.id)} className="grand">
                {s.label}
              </button>
              {s.id === "projects" && (
                <ul className="mt-1 grid w-max grid-cols-[auto_auto] gap-x-8">
                  {projects.map((p) => (
                    <li key={p.id}>
                      <button onClick={() => go(`project-${p.id}`)} aria-current={at === p.id || undefined} className={cn("py-1.5", at === p.id ? "text-fg" : "text-muted")}>
                        {p.title}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
          {resumeUrl && (
            <li>
              <a href={resumeUrl} target="_blank" rel="noreferrer" className="grand">
                Resume
              </a>
            </li>
          )}
        </ul>
      </Overlay>
    </>
  );
}
