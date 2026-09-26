import { useEffect, useState } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "motion/react";
import { profile, sections } from "../data";
import { lockScroll, scrollToId } from "../lib/scroll";
import { toggleTheme, useTheme } from "../lib/theme";
import { EASE, cn, isMac, useActiveSection } from "../lib/utils";
import { useConfig } from "../lib/config";
import { ArrowUpRight, Github, Linkedin, Moon, Search, Sun } from "./icons";

const ids = sections.map((s) => s.id);

export function Nav({ onOpenPalette }: { onOpenPalette: () => void }) {
  const { resumeUrl } = useConfig();
  const active = useActiveSection(ids);
  const theme = useTheme();
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const { scrollY } = useScroll();

  useMotionValueEvent(scrollY, "change", (y) => {
    const prev = scrollY.getPrevious() ?? 0;
    setHidden(y > prev && y > 200);
    setScrolled(y > 16);
  });

  useEffect(() => {
    if (!menuOpen) return;
    const unlock = lockScroll();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      unlock();
      window.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const go = (id: string) => {
    setMenuOpen(false);
    // wait a tick so the scroll lock is released first
    setTimeout(() => scrollToId(id), 40);
  };

  return (
    <>
      <motion.header
        initial={{ y: -80, opacity: 0 }}
        animate={{ y: hidden && !menuOpen ? -100 : 0, opacity: 1 }}
        transition={{ duration: 0.5, ease: EASE }}
        className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-4 sm:pt-4"
      >
        <nav
          aria-label="Primary"
          className={cn(
            "mx-auto flex h-14 max-w-5xl items-center justify-between gap-2 rounded-full border pl-5 pr-2 transition-[background-color,border-color,box-shadow] duration-500",
            scrolled || menuOpen
              ? "border-line bg-bg/75 shadow-[0_8px_30px_-12px_rgb(0_0_0/0.15)] backdrop-blur-xl"
              : "border-transparent bg-transparent",
          )}
        >
          <button onClick={() => go("top")} className="font-mono text-sm font-medium tracking-tight" aria-label="Back to top">
            vedant<span className="text-accent">.</span>patil
          </button>

          <ul className="hidden items-center md:flex">
            {sections.map((s) => (
              <li key={s.id}>
                <button
                  onClick={() => go(s.id)}
                  className={cn(
                    "relative rounded-full px-3.5 py-2 text-sm transition-colors",
                    active === s.id ? "text-fg" : "text-muted hover:text-fg",
                  )}
                  aria-current={active === s.id ? "true" : undefined}
                >
                  {active === s.id && (
                    <motion.span
                      layoutId="nav-active"
                      className="absolute inset-0 -z-10 rounded-full bg-fg/[0.06]"
                      transition={{ type: "spring", stiffness: 400, damping: 34 }}
                    />
                  )}
                  {s.label}
                </button>
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-1">
            {resumeUrl && (
              <a
                href={resumeUrl}
                target="_blank"
                rel="noreferrer"
                data-cursor="résumé"
                className="group mr-1 hidden h-9 items-center gap-1.5 rounded-full bg-fg px-3.5 text-xs font-medium text-bg transition-colors hover:bg-accent hover:text-accent-fg sm:inline-flex"
              >
                Resume
                <ArrowUpRight width={13} height={13} className="transition-transform duration-300 group-hover:-translate-y-px group-hover:translate-x-px" />
              </a>
            )}
            <button
              onClick={onOpenPalette}
              className="hidden h-9 items-center gap-2 rounded-full border border-line px-3 text-xs text-muted transition-colors hover:border-fg/25 hover:text-fg lg:inline-flex"
              aria-label="Open command menu"
            >
              <Search width={14} height={14} />
              <kbd className="font-mono">{isMac() ? "⌘K" : "Ctrl K"}</kbd>
            </button>
            <button
              onClick={onOpenPalette}
              className="grid size-9 place-items-center rounded-full text-muted transition-colors hover:text-fg lg:hidden"
              aria-label="Open command menu"
            >
              <Search width={17} height={17} />
            </button>
            <button
              onClick={(e) => toggleTheme({ x: e.clientX, y: e.clientY })}
              className="relative grid size-9 place-items-center overflow-hidden rounded-full text-muted transition-colors hover:text-fg"
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
            >
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={theme}
                  initial={{ y: 20, rotate: -90, opacity: 0 }}
                  animate={{ y: 0, rotate: 0, opacity: 1 }}
                  exit={{ y: -20, rotate: 90, opacity: 0 }}
                  transition={{ duration: 0.35, ease: EASE }}
                >
                  {theme === "dark" ? <Moon width={17} height={17} /> : <Sun width={17} height={17} />}
                </motion.span>
              </AnimatePresence>
            </button>
            <button
              onClick={() => setMenuOpen((o) => !o)}
              className="relative grid size-9 place-items-center rounded-full md:hidden"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
            >
              <motion.span
                className="absolute h-[1.5px] w-4 rounded bg-fg"
                animate={menuOpen ? { rotate: 45, y: 0 } : { rotate: 0, y: -3 }}
                transition={{ duration: 0.3, ease: EASE }}
              />
              <motion.span
                className="absolute h-[1.5px] w-4 rounded bg-fg"
                animate={menuOpen ? { rotate: -45, y: 0 } : { rotate: 0, y: 3 }}
                transition={{ duration: 0.3, ease: EASE }}
              />
            </button>
          </div>
        </nav>
      </motion.header>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            id="mobile-menu"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.25 } }}
            className="fixed inset-0 z-40 flex flex-col bg-bg/95 px-6 pb-10 pt-28 backdrop-blur-xl md:hidden"
          >
            <ul className="flex flex-col gap-1">
              {sections.map((s, i) => (
                <motion.li
                  key={s.id}
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, ease: EASE, delay: 0.05 + i * 0.05 }}
                >
                  <button
                    onClick={() => go(s.id)}
                    className="flex w-full items-baseline gap-4 py-2 text-left text-4xl font-semibold tracking-tight"
                  >
                    <span className="font-mono text-xs font-normal text-accent">0{i + 1}</span>
                    <span className={active === s.id ? "text-fg" : "text-fg/80"}>{s.label}</span>
                  </button>
                </motion.li>
              ))}
            </ul>
            {resumeUrl && (
              <motion.a
                href={resumeUrl}
                target="_blank"
                rel="noreferrer"
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, ease: EASE, delay: 0.05 + sections.length * 0.05 }}
                className="mt-8 inline-flex h-12 items-center justify-center gap-2 self-start rounded-full bg-fg px-6 text-base font-medium text-bg"
              >
                View resume
                <ArrowUpRight width={16} height={16} />
              </motion.a>
            )}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.35 }}
              className="mt-auto flex items-center gap-3 border-t border-line pt-6 text-sm text-muted"
            >
              <a href={profile.github} target="_blank" rel="noreferrer" className="grid size-10 place-items-center rounded-full border border-line" aria-label="GitHub">
                <Github />
              </a>
              <a href={profile.linkedin} target="_blank" rel="noreferrer" className="grid size-10 place-items-center rounded-full border border-line" aria-label="LinkedIn">
                <Linkedin />
              </a>
              <a href={`mailto:${profile.email}`} className="ml-auto truncate">
                {profile.email}
              </a>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
