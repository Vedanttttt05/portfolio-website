import { profile } from "../data";
import { scrollToId } from "../lib/scroll";
import { isMac } from "../lib/utils";
import { ArrowUp } from "./icons";

export function Footer({ onOpenPalette }: { onOpenPalette: () => void }) {
  return (
    <footer className="wrap flex flex-col gap-4 border-t border-line py-8 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
      <p>© {new Date().getFullYear()} {profile.name}</p>
      <button onClick={onOpenPalette} className="hidden items-center gap-2 transition-colors hover:text-fg sm:inline-flex">
        Press <kbd className="rounded border border-line px-1.5 py-0.5 font-mono text-[11px]">{isMac() ? "⌘ K" : "Ctrl K"}</kbd> to navigate
      </button>
      <button onClick={() => scrollToId("top")} className="group inline-flex items-center gap-1.5 self-start transition-colors hover:text-fg sm:self-auto">
        Back to top
        <ArrowUp width={15} height={15} className="transition-transform duration-300 group-hover:-translate-y-0.5" />
      </button>
    </footer>
  );
}
