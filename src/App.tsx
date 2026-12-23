import { useEffect, useState } from "react";
import { MotionConfig } from "motion/react";
import { useMotionOn } from "./lib/motion";
import { initSmoothScroll, destroySmoothScroll } from "./lib/scroll";
import { followSky } from "./lib/sky";
import { burst, toast } from "./lib/utils";
import { Nav } from "./components/Nav";
import { Hero } from "./components/Hero";
import { Projects } from "./components/Projects";
import { Experience } from "./components/Experience";
import { Skills } from "./components/Skills";
import { Contact } from "./components/Contact";
import { Footer } from "./components/Footer";
import { Dot } from "./components/Dot";
import { Terminal } from "./components/Terminal";
import { Toaster } from "./components/Toaster";
import { Confetti } from "./components/Confetti";

const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];

export default function App() {
  const moving = useMotionOn();
  const [terminal, setTerminal] = useState(false);

  useEffect(() => {
    if (!moving) return;
    initSmoothScroll();
    return destroySmoothScroll;
  }, [moving]);

  useEffect(followSky, []);

  useEffect(() => {
    let progress = 0;
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setTerminal((o) => !o);
        return;
      }
      // ↑↑↓↓←→←→BA, a little party for the curious
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      progress = key === KONAMI[progress] ? progress + 1 : key === KONAMI[0] ? 1 : 0;
      if (progress === KONAMI.length) {
        progress = 0;
        const w = window.innerWidth;
        const h = window.innerHeight;
        [0.25, 0.5, 0.75].forEach((fx, i) => setTimeout(() => burst(w * fx, h * 0.4, 45), i * 180));
        toast("Konami code accepted. You clearly read the source.");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <MotionConfig reducedMotion={moving ? "never" : "always"}>
      <a href="#main" className="sr-only bg-[var(--paper)] px-4 py-2 focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100]">
        Skip to content
      </a>
      <Nav />
      <main id="main">
        <Hero />
        <Projects />
        <Experience />
        <Skills />
        <Contact />
      </main>
      <Footer onTerminal={() => setTerminal(true)} />
      <Dot />
      <Terminal open={terminal} onClose={() => setTerminal(false)} />
      <Toaster />
      <Confetti />
    </MotionConfig>
  );
}
