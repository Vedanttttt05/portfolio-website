import { useEffect, useState } from "react";
import { MotionConfig } from "motion/react";
import { initSmoothScroll, destroySmoothScroll } from "./lib/scroll";
import { burst, toast } from "./lib/utils";
import { ScrollProgress } from "./components/ScrollProgress";
import { Nav } from "./components/Nav";
import { Hero } from "./components/Hero";
import { Experience } from "./components/Experience";
import { Projects } from "./components/Projects";
import { VelocityMarquee } from "./components/VelocityMarquee";
import { Skills } from "./components/Skills";
import { Education } from "./components/Education";
import { Contact } from "./components/Contact";
import { Footer } from "./components/Footer";
import { CommandPalette } from "./components/CommandPalette";
import { Toaster } from "./components/Toaster";
import { Confetti } from "./components/Confetti";
import { Cursor } from "./components/Cursor";

const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];

export default function App() {
  const [paletteOpen, setPaletteOpen] = useState(false);

  useEffect(() => {
    initSmoothScroll();
    return destroySmoothScroll;
  }, []);

  useEffect(() => {
    let progress = 0;
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((o) => !o);
        return;
      }
      // ↑↑↓↓←→←→BA — a little party for the curious
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      progress = key === KONAMI[progress] ? progress + 1 : key === KONAMI[0] ? 1 : 0;
      if (progress === KONAMI.length) {
        progress = 0;
        const w = window.innerWidth;
        const h = window.innerHeight;
        [0.25, 0.5, 0.75].forEach((fx, i) => setTimeout(() => burst(w * fx, h * 0.4, 45), i * 180));
        toast("🎉 Konami unlocked — you clearly read the source.");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <a
        href="#main"
        className="sr-only rounded-full bg-accent px-4 py-2 text-sm font-medium text-accent-fg focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100]"
      >
        Skip to content
      </a>
      <ScrollProgress />
      <Nav onOpenPalette={() => setPaletteOpen(true)} />
      <main id="main">
        <Hero />
        <Experience />
        <Projects />
        <VelocityMarquee />
        <Skills />
        <Education />
        <Contact />
      </main>
      <Footer onOpenPalette={() => setPaletteOpen(true)} />
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
      <Toaster />
      <Confetti />
      <Cursor />
    </MotionConfig>
  );
}
