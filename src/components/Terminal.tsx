import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { motion } from "motion/react";
import { education, experience, profile, projects, sections, skillGroups, skillsIn } from "../data";
import { scrollToId } from "../lib/scroll";
import { toggleTheme } from "../lib/theme";
import { cycleAccent } from "../lib/accent";
import { getConfig } from "../lib/config";
import { motionOn } from "../lib/motion";
import { burst } from "../lib/utils";
import { Overlay } from "./Overlay";
import { link } from "./primitives";

type Line = { id: number; kind: "in" | "out"; body: ReactNode };

const HELP: [string, string][] = [
  ["about", "who I am"],
  ["experience", "where I've worked"],
  ["projects", "things I've built"],
  ["open <name>", "open a project"],
  ["skills", "my toolbox"],
  ["education", "where I study"],
  ["contact", "how to reach me"],
  ["resume", "open my résumé"],
  ["goto <section>", "scroll to a section"],
  ["theme", "toggle light / dark"],
  ["accent", "change the dot's colour"],
  ["joke", "backend humour"],
  ["coffee", "refuel"],
  ["clear", "clear the screen"],
];

const JOKES = [
  "Why did the API break up with the database? Too many unresolved promises.",
  "I'd tell you a UDP joke, but you might not get it.",
  "A SQL query walks into a bar, walks up to two tables and asks: “Can I JOIN you?”",
  "There are 10 kinds of people: those who understand binary and those who don't.",
  "It works on my machine. Ship the machine.",
  "Knock knock. Race condition. Who's there?",
  "I know a joke about duplicate emails. I know a joke about duplicate emails.",
  "Why do backend devs love nature? It has no front end.",
  "Cache invalidation, naming things, and off-by-one errors walk into a bar.",
  "My code doesn't have bugs. It has undocumented features with 200 OK responses.",
];

const COMMANDS = [
  "help", "about", "whoami", "experience", "projects", "open", "skills", "education", "contact",
  "goto", "theme", "accent", "joke", "coffee", "resume", "clear", "sudo hire-vedant",
];
/** Typed by itself when the terminal opens, to show how it works. */
const EXAMPLE = "whoami";
const SUGGESTIONS = ["help", "about", "projects", "resume", "joke", "accent", "contact"];
let jokeIndex = Math.floor(Math.random() * JOKES.length);

const Accent = ({ children }: { children: ReactNode }) => <span className="text-accent">{children}</span>;
const Muted = ({ children }: { children: ReactNode }) => <span className="text-muted">{children}</span>;
const Ext = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noreferrer" className={link}>
    {children}
  </a>
);

const places = [...sections, { id: "education", label: "Education" }];

type Tools = {
  clear: () => void;
  /** Close the terminal, then do something on the page. */
  leave: (then: () => void) => void;
};

function respond(input: string, { clear, leave }: Tools): ReactNode {
  const [name = "", ...args] = input.trim().split(/\s+/);
  const arg = args.join(" ").toLowerCase();

  switch (name.toLowerCase()) {
    case "help":
      return (
        <div className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-0.5">
          {HELP.map(([c, d]) => (
            <div key={c} className="contents">
              <Accent>{c}</Accent>
              <Muted>{d}</Muted>
            </div>
          ))}
          <span className="col-span-2 mt-2 text-muted">psst, try <Accent>sudo hire-vedant</Accent></span>
        </div>
      );
    case "about":
    case "whoami":
      return (
        <p>
          <Accent>{profile.name}</Accent>, {profile.role.toLowerCase()} in {profile.location}. {profile.summary}
        </p>
      );
    case "experience":
      return experience.map((j) => (
        <div key={j.company}>
          <Accent>{j.role}</Accent> at {j.company} <Muted>({j.period})</Muted>
          <ul className="mt-1 text-muted">
            {j.points.map((p) => (
              <li key={p}>- {p}</li>
            ))}
          </ul>
        </div>
      ));
    case "projects":
    case "ls":
      return (
        <div>
          {projects.map((p) => (
            <div key={p.id}>
              <button onClick={() => leave(() => scrollToId(`project-${p.id}`))} className="text-accent hover:underline">
                {p.id}/
              </button>{" "}
              <Muted>{p.tagline}</Muted>
            </div>
          ))}
          <Muted>click one, or run `open &lt;name&gt;`</Muted>
        </div>
      );
    case "open":
    case "cat": {
      const p = projects.find((x) => x.id === arg || x.title.toLowerCase().includes(arg));
      if (!arg || !p) return <Muted>usage: open {projects.map((x) => x.id).join(" | ")}</Muted>;
      leave(() => scrollToId(`project-${p.id}`));
      return <Muted>opening {p.title}…</Muted>;
    }
    case "skills":
      return (
        <div className="grid grid-cols-[auto_1fr] gap-x-4">
          {skillGroups.map((g) => (
            <div key={g.title} className="contents">
              <Accent>{g.title.toLowerCase()}</Accent>
              <span>{skillsIn(g).join(", ")}</span>
            </div>
          ))}
        </div>
      );
    case "education":
      return (
        <p>
          <Accent>{education.degree}</Accent>, {education.school} <Muted>({education.period})</Muted>
        </p>
      );
    case "resume":
    case "cv": {
      const url = getConfig().resumeUrl;
      if (!url) return <Muted>résumé coming soon. ask me via `contact`.</Muted>;
      window.open(url, "_blank", "noopener");
      return (
        <span>
          opening résumé… <Muted>(blocked? </Muted>
          <Ext href={url}>click here</Ext>
          <Muted>)</Muted>
        </span>
      );
    }
    case "contact":
      return (
        <div className="grid grid-cols-[auto_1fr] gap-x-4">
          <Muted>email</Muted>
          <Ext href={`mailto:${profile.email}`}>{profile.email}</Ext>
          <Muted>github</Muted>
          <Ext href={profile.github}>{profile.githubHandle}</Ext>
          <Muted>linkedin</Muted>
          <Ext href={profile.linkedin}>{profile.linkedinHandle}</Ext>
        </div>
      );
    case "goto":
    case "cd": {
      const target = places.find((s) => s.id === arg);
      if (!target) return <Muted>usage: goto {places.map((s) => s.id).join(" | ")}</Muted>;
      leave(() => scrollToId(target.id));
      return <Muted>going to {target.label.toLowerCase()}…</Muted>;
    }
    case "theme":
      toggleTheme();
      return <Muted>theme toggled.</Muted>;
    case "accent": {
      const next = cycleAccent();
      return <span>accent set to <Accent>{next}</Accent>. run it again for another.</span>;
    }
    case "joke":
      jokeIndex = (jokeIndex + 1) % JOKES.length;
      return <span className="text-fg">{JOKES[jokeIndex]}</span>;
    case "coffee":
      return (
        <pre className="leading-tight text-accent">
          {"   ( (\n    ) )\n  ........\n  |      |]\n  \\      /\n   `----'"}
          <span className="block pt-1 font-sans text-muted">brewing… ☕ productivity +20%</span>
        </pre>
      );
    case "rm":
      return <span>nice try. this portfolio is <Accent>immutable</Accent>. 🔒</span>;
    case "exit":
      return <Muted>you can check out any time you like, but you can never leave.</Muted>;
    case "clear":
      clear();
      return null;
    case "sudo":
      if (arg === "hire-vedant" || arg === "hire vedant") {
        leave(() => {
          burst(window.innerWidth / 2, window.innerHeight / 2, 70);
          setTimeout(() => (window.location.href = `mailto:${profile.email}?subject=Let's%20work%20together`), 900);
        });
        return <span className="text-accent">permission granted. opening your mail app…</span>;
      }
      return <Muted>nice try.</Muted>;
    case "echo":
      return args.join(" ");
    case "date":
      return new Date().toString();
    default:
      return (
        <span>
          command not found: <Accent>{name}</Accent>. type <Accent>help</Accent>.
        </span>
      );
  }
}

function Session({ onClose }: { onClose: () => void }) {
  const [lines, setLines] = useState<Line[]>([
    { id: 0, kind: "out", body: <Muted>Type a command, or pick one below.</Muted> },
  ]);
  const [input, setInput] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [cursor, setCursor] = useState(-1);
  const nextId = useRef(1);
  const bodyRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  /** What has been typed as an example so far. Null as soon as the line belongs to the visitor. */
  const example = useRef<string | null>("");
  const close = useRef(onClose);
  close.current = onClose;

  const run = useCallback((raw: string) => {
    const cmd = raw.trim();
    if (!cmd) return;
    let cleared = false;
    const out = respond(cmd, {
      clear: () => (cleared = true),
      leave: (then) => {
        close.current();
        // Wait until the page can scroll again
        setTimeout(then, 60);
      },
    });
    if (cleared) {
      setLines([]);
    } else {
      setLines((ls) => [
        ...ls,
        { id: nextId.current++, kind: "in", body: cmd },
        ...(out ? [{ id: nextId.current++, kind: "out" as const, body: out }] : []),
      ]);
    }
    setHistory((h) => [...h, cmd]);
    setCursor(-1);
  }, []);

  // Type out a first command so visitors see how it works
  useEffect(() => {
    const type = (i: number) => {
      if (example.current === null) return;
      example.current = EXAMPLE.slice(0, i);
      setInput(example.current);
    };
    const enter = () => {
      if (example.current === null) return;
      example.current = null;
      setInput("");
      run(EXAMPLE);
    };
    if (!motionOn()) return enter();
    const timers = [...EXAMPLE].map((_, i) => window.setTimeout(() => type(i + 1), 585 + i * 85));
    timers.push(window.setTimeout(enter, 900 + EXAMPLE.length * 85));
    return () => timers.forEach(clearTimeout);
  }, [run]);

  useEffect(() => {
    const el = bodyRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [lines]);

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      // Otherwise it would also press whatever has the focus once the terminal has closed
      e.preventDefault();
      run(example.current === null ? input : EXAMPLE);
      example.current = null;
      setInput("");
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!history.length) return;
      const next = cursor === -1 ? history.length - 1 : Math.max(0, cursor - 1);
      setCursor(next);
      setInput(history[next]);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (cursor === -1) return;
      const next = cursor + 1;
      if (next >= history.length) {
        setCursor(-1);
        setInput("");
      } else {
        setCursor(next);
        setInput(history[next]);
      }
    } else if (e.key === "Tab") {
      const match = COMMANDS.find((c) => input && c.startsWith(input.toLowerCase()));
      if (match) {
        e.preventDefault();
        example.current = null;
        setInput(match + (["open", "goto"].includes(match) ? " " : ""));
      }
    } else if (e.key === "l" && e.ctrlKey) {
      e.preventDefault();
      setLines([]);
    }
  };

  return (
    <>
      <div
        ref={bodyRef}
        data-lenis-prevent
        onClick={(e) => {
          if ((e.target as HTMLElement).closest("a,button") || window.getSelection()?.toString()) return;
          inputRef.current?.focus({ preventScroll: true });
        }}
        className="no-scrollbar min-h-0 grow cursor-text overflow-y-auto overscroll-contain pt-6 font-mono text-[0.9rem] leading-relaxed [mask-image:linear-gradient(transparent,#000_1.5rem)]"
      >
        {lines.map((l) => (
          <motion.div
            key={l.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.25 }}
            className={l.kind === "in" ? "mt-5 first:mt-0" : "mt-1 max-w-[52rem] break-words"}
          >
            {l.kind === "in" ? (
              <>
                <Accent>$</Accent> {l.body}
              </>
            ) : (
              l.body
            )}
          </motion.div>
        ))}

        <label className="mt-5 flex items-center gap-2 first:mt-0">
          <Accent>$</Accent>
          <input
            ref={(el) => {
              inputRef.current = el;
              // Tells the dialog where to put the focus
              el?.setAttribute("autofocus", "");
            }}
            value={input}
            onChange={(e) => {
              // The first key replaces the example
              const { value } = e.target;
              const shown = example.current;
              example.current = null;
              setInput(shown && value.startsWith(shown) ? value.slice(shown.length) : value);
            }}
            onKeyDown={onKeyDown}
            aria-label="Terminal command"
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="send"
            className="min-w-0 flex-1 bg-transparent text-base text-fg caret-accent outline-none focus-visible:outline-none sm:text-[0.9rem]"
          />
        </label>
      </div>

      <ul className="flex shrink-0 flex-wrap gap-x-7 gap-y-1 py-7 font-mono text-[0.9rem] text-muted">
        {SUGGESTIONS.map((s) => (
          <li key={s}>
            <button
              onClick={() => {
                if (example.current !== null) setInput("");
                example.current = null;
                run(s);
              }}
              className="py-1.5 transition-colors hover:text-accent"
            >
              {s}
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

/** Opened from the footer or with Ctrl K. */
export function Terminal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Overlay open={open} onClose={onClose} label="Terminal">
      <Session onClose={onClose} />
    </Overlay>
  );
}
