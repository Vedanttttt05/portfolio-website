import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { motion } from "motion/react";
import { education, experience, profile, projects, sections, skillGroups } from "../data";
import { scrollToId } from "../lib/scroll";
import { toggleTheme } from "../lib/theme";
import { cycleAccent } from "../lib/accent";
import { getConfig } from "../lib/config";
import { burst, openProject } from "../lib/utils";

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
  ["accent", "try a new colour"],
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
  "Why do backend devs love nature? It has no front end.",
  "Cache invalidation, naming things, and off-by-one errors walk into a bar.",
  "My code doesn't have bugs. It has undocumented features with 200 OK responses.",
];

const COMMANDS = [
  "help", "about", "whoami", "experience", "projects", "open", "skills", "education", "contact",
  "goto", "theme", "accent", "joke", "coffee", "resume", "clear", "sudo hire-vedant",
];
const SUGGESTIONS = ["help", "about", "projects", "resume", "joke", "accent", "contact"];
let jokeIndex = Math.floor(Math.random() * JOKES.length);

const Accent = ({ children }: { children: ReactNode }) => <span className="text-accent">{children}</span>;
const Muted = ({ children }: { children: ReactNode }) => <span className="text-muted">{children}</span>;
const Ext = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noreferrer" className="underline decoration-line underline-offset-4 hover:text-accent hover:decoration-accent">
    {children}
  </a>
);

function respond(input: string, clear: () => void): ReactNode {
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
          <span className="col-span-2 mt-2 text-muted">psst — try <Accent>sudo hire-vedant</Accent></span>
        </div>
      );
    case "about":
    case "whoami":
      return (
        <p>
          <Accent>{profile.name}</Accent> — {profile.role.toLowerCase()} based in {profile.location}. I work with Node.js,
          TypeScript, Express.js, PostgreSQL and MongoDB, building scalable APIs, data pipelines and algorithmic trading
          systems.
        </p>
      );
    case "experience":
      return experience.map((j) => (
        <div key={j.company}>
          <Accent>{j.role}</Accent> @ {j.company} <Muted>· {j.period}</Muted>
          <ul className="mt-1 text-muted">
            {j.points.slice(0, 2).map((p) => (
              <li key={p}>– {p}</li>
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
              <button onClick={() => openProject(p.id)} className="text-accent hover:underline">
                {p.id}/
              </button>{" "}
              <Muted>— {p.tagline}</Muted>
            </div>
          ))}
          <Muted>click one, or run `open &lt;name&gt;`</Muted>
        </div>
      );
    case "open":
    case "cat": {
      const p = projects.find((x) => x.id === arg || x.title.toLowerCase().includes(arg));
      if (!arg || !p) return <Muted>usage: open {projects.map((x) => x.id).join(" | ")}</Muted>;
      openProject(p.id);
      return <Muted>opening {p.title}…</Muted>;
    }
    case "skills":
      return (
        <div className="grid grid-cols-[auto_1fr] gap-x-4">
          {skillGroups.map((g) => (
            <div key={g.title} className="contents">
              <Accent>{g.title.toLowerCase()}</Accent>
              <span>{g.items.join(", ")}</span>
            </div>
          ))}
        </div>
      );
    case "education":
      return (
        <p>
          <Accent>{education.degree}</Accent> — {education.school} <Muted>· {education.period}</Muted>
        </p>
      );
    case "resume":
    case "cv": {
      const url = getConfig().resumeUrl;
      if (!url) return <Muted>résumé coming soon — ask me via `contact`.</Muted>;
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
      const target = sections.find((s) => s.id === arg);
      if (!target) return <Muted>usage: goto {sections.map((s) => s.id).join(" | ")}</Muted>;
      setTimeout(() => scrollToId(target.id), 150);
      return <Muted>→ {target.label}</Muted>;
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
        burst(window.innerWidth / 2, window.innerHeight / 2, 70);
        setTimeout(() => (window.location.href = `mailto:${profile.email}?subject=Let's%20work%20together`), 900);
        return <span className="text-sage">✔ permission granted. opening mail client…</span>;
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

export function Terminal() {
  const [lines, setLines] = useState<Line[]>([
    { id: 0, kind: "out", body: <Muted>Welcome! Type a command or tap one below.</Muted> },
  ]);
  const [input, setInput] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [cursor, setCursor] = useState(-1);
  const nextId = useRef(1);
  const bodyRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const touched = useRef(false);

  const run = useCallback((raw: string) => {
    const cmd = raw.trim();
    if (!cmd) return;
    let cleared = false;
    const out = respond(cmd, () => (cleared = true));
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
    const cmd = "whoami";
    const timers: number[] = [];
    for (let i = 1; i <= cmd.length; i++) {
      timers.push(window.setTimeout(() => !touched.current && setInput(cmd.slice(0, i)), 1600 + i * 85));
    }
    timers.push(
      window.setTimeout(() => {
        if (touched.current) return;
        run(cmd);
        setInput("");
      }, 1600 + cmd.length * 85 + 400),
    );
    return () => timers.forEach(clearTimeout);
  }, [run]);

  useEffect(() => {
    const el = bodyRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [lines]);

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    touched.current = true;
    if (e.key === "Enter") {
      run(input);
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
        setInput(match + (["open", "goto"].includes(match) ? " " : ""));
      }
    } else if (e.key === "l" && e.ctrlKey) {
      e.preventDefault();
      setLines([]);
    }
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-card shadow-[0_30px_80px_-30px_rgb(0_0_0/0.35)]">
      <div className="flex items-center gap-2 border-b border-line px-4 py-3">
        <span className="size-2.5 rounded-full bg-terracotta" />
        <span className="size-2.5 rounded-full bg-ochre" />
        <span className="size-2.5 rounded-full bg-sage" />
        <span className="ml-3 truncate font-mono text-[11px] text-muted">vedant@portfolio: ~</span>
      </div>

      <div
        ref={bodyRef}
        data-lenis-prevent
        onClick={(e) => {
          if ((e.target as HTMLElement).closest("a,button") || window.getSelection()?.toString()) return;
          inputRef.current?.focus({ preventScroll: true });
        }}
        className="no-scrollbar h-[300px] cursor-text overflow-y-auto overscroll-contain p-4 font-mono text-[12.5px] leading-relaxed sm:h-[360px] sm:p-5 sm:text-[13px]"
      >
        {lines.map((l) => (
          <motion.div
            key={l.id}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className={l.kind === "in" ? "mt-3 first:mt-0" : "mt-1 break-words"}
          >
            {l.kind === "in" ? (
              <>
                <Accent>➜</Accent> <Muted>~</Muted> {l.body}
              </>
            ) : (
              l.body
            )}
          </motion.div>
        ))}

        <label className="mt-3 flex items-center gap-2 first:mt-0">
          <Accent>➜</Accent>
          <Muted>~</Muted>
          <input
            ref={inputRef}
            value={input}
            onChange={(e) => {
              touched.current = true;
              setInput(e.target.value);
            }}
            onKeyDown={onKeyDown}
            aria-label="Terminal command"
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="send"
            className="min-w-0 flex-1 bg-transparent text-base text-fg caret-accent outline-none focus-visible:outline-none sm:text-[13px]"
          />
        </label>
      </div>

      <div className="no-scrollbar flex gap-1.5 overflow-x-auto border-t border-line px-3 py-2.5">
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            onClick={() => {
              touched.current = true;
              run(s);
            }}
            className="shrink-0 rounded-md border border-line px-2.5 py-1 font-mono text-[11px] text-muted transition-colors hover:border-accent/50 hover:text-accent"
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}
