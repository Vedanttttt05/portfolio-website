import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { profile, projects, sections } from "../data";
import { lockScroll, scrollToId } from "../lib/scroll";
import { toggleTheme } from "../lib/theme";
import { copyText, openProject, toast } from "../lib/utils";
import { cycleAccent } from "../lib/accent";
import { ArrowUpRight, Copy, Folder, Github, Hash, Linkedin, FileText, Mail, Moon, Search, Sun } from "./icons";
import { openResume, useConfig } from "../lib/config";

type Item = { id: string; group: string; label: string; icon: ReactNode; run: () => void };

const items: Item[] = [
  { id: "nav-top", group: "Navigate", label: "Home", icon: <Hash />, run: () => scrollToId("top") },
  ...sections.map((s) => ({ id: `nav-${s.id}`, group: "Navigate", label: s.label, icon: <Hash />, run: () => scrollToId(s.id) })),
  ...projects.map((p) => ({ id: `proj-${p.id}`, group: "Projects", label: p.title, icon: <Folder />, run: () => openProject(p.id) })),
  { id: "act-theme", group: "Actions", label: "Toggle theme", icon: <Moon />, run: () => toggleTheme() },
  { id: "act-accent", group: "Actions", label: "Change accent colour", icon: <Sun />, run: () => toast(`Accent → ${cycleAccent()}`) },
  { id: "act-copy", group: "Actions", label: "Copy email", icon: <Copy />, run: () => copyText(profile.email, "Email copied to clipboard") },
  { id: "act-mail", group: "Actions", label: "Send an email", icon: <Mail />, run: () => (window.location.href = `mailto:${profile.email}`) },
  { id: "link-gh", group: "Links", label: "GitHub", icon: <Github />, run: () => window.open(profile.github, "_blank", "noopener") },
  { id: "link-li", group: "Links", label: "LinkedIn", icon: <Linkedin />, run: () => window.open(profile.linkedin, "_blank", "noopener") },
];

const resumeItem: Item = { id: "link-resume", group: "Links", label: "Resume", icon: <FileText />, run: openResume };

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const { resumeUrl } = useConfig();

  const results = useMemo(() => {
    const all = resumeUrl ? [...items, resumeItem] : items;
    const q = query.trim().toLowerCase();
    return q ? all.filter((i) => `${i.label} ${i.group}`.toLowerCase().includes(q)) : all;
  }, [query, resumeUrl]);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setIndex(0);
    const unlock = lockScroll();
    requestAnimationFrame(() => inputRef.current?.focus());
    return unlock;
  }, [open]);

  useEffect(() => setIndex(0), [query]);

  useEffect(() => {
    listRef.current?.querySelector(`[data-index="${index}"]`)?.scrollIntoView({ block: "nearest" });
  }, [index]);

  const select = (item: Item | undefined) => {
    if (!item) return;
    onClose();
    // let the scroll lock release before navigating
    setTimeout(item.run, 60);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setIndex((i) => (i + 1) % Math.max(results.length, 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setIndex((i) => (i - 1 + results.length) % Math.max(results.length, 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      select(results[index]);
    } else if (e.key === "Escape") {
      onClose();
    }
  };

  let lastGroup = "";

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[80] flex items-start justify-center px-4 pt-[12vh] sm:pt-[18vh]" role="dialog" aria-modal="true" aria-label="Command menu">
          <motion.div
            className="absolute inset-0 bg-black/30 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: -4 }}
            transition={{ type: "spring", stiffness: 500, damping: 36 }}
            className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-line bg-card shadow-[0_40px_100px_-30px_rgb(0_0_0/0.5)]"
            onKeyDown={onKeyDown}
          >
            <div className="flex items-center gap-3 border-b border-line px-4">
              <Search className="shrink-0 text-muted" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Type a command or search…"
                aria-label="Search commands"
                aria-activedescendant={results[index] ? `cmd-${results[index].id}` : undefined}
                aria-controls="cmd-list"
                role="combobox"
                aria-expanded="true"
                className="h-14 flex-1 bg-transparent text-base outline-none focus-visible:outline-none placeholder:text-muted sm:text-[15px]"
              />
              <kbd className="hidden rounded border border-line px-1.5 py-0.5 font-mono text-[10px] text-muted sm:block">ESC</kbd>
            </div>

            <div ref={listRef} id="cmd-list" role="listbox" data-lenis-prevent className="max-h-[min(360px,50vh)] overflow-y-auto overscroll-contain p-2">
              {results.length === 0 && <p className="px-3 py-8 text-center text-sm text-muted">No results for “{query}”</p>}
              {results.map((item, i) => {
                const header = item.group !== lastGroup;
                lastGroup = item.group;
                return (
                  <div key={item.id}>
                    {header && <p className="px-3 pb-1.5 pt-3 font-mono text-[10px] uppercase tracking-wider text-muted first:pt-1">{item.group}</p>}
                    <button
                      id={`cmd-${item.id}`}
                      data-index={i}
                      role="option"
                      aria-selected={i === index}
                      onMouseMove={() => setIndex(i)}
                      onClick={() => select(item)}
                      className="relative flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm"
                    >
                      {i === index && (
                        <motion.span
                          layoutId="cmd-active"
                          className="absolute inset-0 rounded-lg bg-fg/[0.06]"
                          transition={{ type: "spring", stiffness: 600, damping: 40 }}
                        />
                      )}
                      <span className="relative text-muted [&>svg]:size-4">{item.icon}</span>
                      <span className="relative flex-1">{item.label}</span>
                      {item.group === "Links" && <ArrowUpRight className="relative size-3.5 text-muted" />}
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center gap-4 border-t border-line px-4 py-2.5 font-mono text-[10px] text-muted">
              <span>↑↓ navigate</span>
              <span>↵ select</span>
              <span className="ml-auto">esc close</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
