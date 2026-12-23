export const profile = {
  name: "Vedant Patil",
  role: "Backend Developer",
  location: "Navi Mumbai, India",
  timeZone: "Asia/Kolkata",
  email: "vvedantpatill@gmail.com",
  phone: "+91 80976 52484",
  phoneHref: "tel:+918097652484",
  github: "https://github.com/Vedanttttt05",
  githubHandle: "Vedanttttt05",
  linkedin: "https://www.linkedin.com/in/vedant-patill",
  linkedinHandle: "vedant-patill",
  summary:
    "Computer Engineering student (B.E. 2027) looking for a backend internship. I published an npm library for crash-safe email, built an outreach system with a local LLM and a 20-year market-data pipeline, and helped build a trading platform as an intern.",
};

export type Job = {
  role: string;
  company: string;
  legalName?: string;
  period: string;
  location: string;
  points: string[];
  tech: string[];
};

export const experience: Job[] = [
  {
    role: "Node.js Developer Intern",
    company: "Tradetook",
    legalName: "Petuk Ji",
    period: "May – Jul 2026",
    location: "Remote",
    points: [
      "Helped build a Node.js algorithmic trading platform, using REST APIs and WebSockets to stream data from 2 brokers.",
      "Developed an event-driven execution engine that automates the trade lifecycle for 4+ strategies, live and in backtests.",
      "Designed a plugin-based architecture with 10+ reusable modules for brokers, risk, persistence and monitoring.",
    ],
    tech: ["Node.js", "Express.js", "REST APIs", "WebSockets"],
  },
];

export type Project = {
  id: string;
  /** Set in giant letters, with the dot for a full stop. */
  title: string;
  /** The rest of its full name. */
  rest?: string;
  period: string;
  tagline: string;
  points: string[];
  /** Shown as the project's stack. */
  tech: string[];
  /** Skills it also demonstrates (matched under "What I use", not listed in the stack). */
  alsoUses?: string[];
  links: { label: string; href: string }[];
};

export const projects: Project[] = [
  {
    id: "outbox",
    title: "nodemailer-outbox",
    period: "Dec 2026",
    tagline: "An npm library that finds out whether an email went out before the crash, instead of blindly sending it again.",
    points: [
      "Prevents duplicate emails after crashes with a Postgres outbox and IMAP checks of the Sent folder.",
      "Worker leases and row locking (SKIP LOCKED) mean an email with an unclear result is never blindly resent.",
      "Tests kill the worker at 100+ different steps, with 0 duplicates. Crash recovery is confirmed on real Gmail, and 360+ tests run in CI.",
    ],
    tech: ["Node.js", "TypeScript", "PostgreSQL", "Nodemailer", "ImapFlow", "Vitest", "Docker", "GitHub Actions"],
    alsoUses: ["SQL", "Job queues", "npm"],
    links: [
      { label: "npm", href: "https://www.npmjs.com/package/nodemailer-outbox" },
      { label: "GitHub", href: "https://github.com/Vedanttttt05/nodemailer-outbox" },
    ],
  },
  {
    id: "outreach",
    title: "Outreach",
    rest: "Automation Platform",
    period: "Oct 2026 – now",
    tagline: "An automation platform that finds companies, works out who to write to, and drafts a personal email with an LLM that runs on your own machine.",
    points: [
      "Indexed 16,000+ companies across 8 cities from Overture Maps, OpenStreetMap and YC, then removed the duplicates.",
      "Crawls with 24 concurrent workers, per-host rate limits and robots.txt support, then grades contacts and checks MX records.",
      "Checks everything the local LLM writes with a JSON schema, Zod validation and grounding checks.",
      "Runs jobs in a 3-lane queue with cancellation and crash recovery, behind a Fastify API of about 30 routes.",
      "Guards against repeat sends with a unique database constraint, a bounce breaker and IMAP reply tracking. 470 tests run in CI.",
    ],
    tech: ["Node.js", "TypeScript", "Fastify", "PostgreSQL", "Prisma ORM", "Zod", "Ollama", "DuckDB", "Cheerio", "SMTP/IMAP", "Vitest", "GitHub Actions"],
    alsoUses: ["REST APIs", "Web scraping", "Job queues", "LLM integration", "JSON-schema output", "SQL"],
    links: [{ label: "GitHub", href: "https://github.com/Vedanttttt05/outreach-platform" }],
  },
  {
    id: "momentum",
    title: "Momentum",
    period: "Jun 2026 – now",
    tagline: "A market-data pipeline and backtesting engine covering 20 years of daily prices on India's National Stock Exchange.",
    points: [
      "ETL pipelines from Angel One, NSE archives and Yahoo Finance load daily prices for 3,000+ NSE stocks.",
      "Removed survivorship bias by rebuilding 1,022 delisted companies (2.29M candles), with split and bad-tick correction.",
      "The event-driven backtester uses point-in-time inputs, realistic fills, trading costs and walk-forward validation.",
      "An in-memory typed-array store cut replay from about 16 seconds to 0.3 seconds per day.",
    ],
    tech: ["Node.js", "TypeScript", "PostgreSQL", "Prisma ORM", "Docker", "Vitest", "Angel One SmartAPI", "Yahoo Finance API"],
    alsoUses: ["ETL pipelines", "SQL"],
    links: [],
  },
  {
    id: "outly",
    title: "Outly",
    period: "Jul 2026 – now",
    tagline: "My final-year major project: a social app for finding events nearby and chatting with the people going.",
    points: [
      "30+ REST APIs over 20+ PostgreSQL tables handle auth, events, friendships, chats and reviews.",
      "Chat and notifications arrive in real time over Socket.IO.",
      "Geospatial queries find nearby events that match your interests.",
    ],
    tech: ["Node.js", "Express.js", "PostgreSQL", "Prisma ORM", "Socket.IO", "Clerk", "React Native", "Expo"],
    alsoUses: ["REST APIs", "React"],
    links: [],
  },
];

export type SkillGroup = {
  title: string;
  /** Shown for a skill that none of the projects here use. */
  note: string;
  /** A sentence, with each [skill] in brackets. */
  text: string;
};

const DAILY = "Part of my everyday toolkit.";

export const skillGroups: SkillGroup[] = [
  { title: "Languages", note: DAILY, text: "I write [TypeScript], [JavaScript], [Python] and [SQL]." },
  {
    title: "Backend and APIs",
    note: DAILY,
    text: "Servers run on [Node.js] with [Express.js] or [Fastify], and talk over [REST APIs], [WebSockets] and [Socket.IO]. [JWT] or [Clerk] checks who's there, [Zod] checks what they sent, and [MVC architecture] keeps it tidy.",
  },
  {
    title: "Databases",
    note: DAILY,
    text: "Data lives in [PostgreSQL] through [Prisma ORM], in [MongoDB] through [Mongoose], or in [DuckDB].",
  },
  {
    title: "Data and LLMs",
    note: DAILY,
    text: "In between are [ETL pipelines], [web scraping], [job queues] and [LLM integration], with [JSON-schema output] to keep the LLM in line.",
  },
  {
    title: "Testing and tools",
    note: DAILY,
    text: "I test with [Vitest] and [Postman], and ship with [Git], [GitHub Actions], [Docker] and [npm]. I can find my way around [React] and [React Native] too.",
  },
  {
    title: "AI tools",
    note: "For agentic coding, refactoring and writing tests.",
    text: "[Claude Code] and [GitHub Copilot] help with refactoring and tests. CI checks all three of us.",
  },
  {
    title: "Core CS",
    note: "From my Computer Engineering degree.",
    text: "And from the degree: [data structures and algorithms], [DBMS], [operating systems], [OOP] and [system design basics].",
  },
];

export const skillsIn = (group: SkillGroup) => [...group.text.matchAll(/\[(.+?)\]/g)].map((m) => m[1]);

export type Place = { label: string; target: string };

/** Where a given skill shows up, with the element id to scroll to. */
export function usedIn(skill: string): Place[] {
  const has = (list: string[] = []) => list.some((s) => s.toLowerCase() === skill.toLowerCase());
  return [
    ...projects.filter((p) => has(p.tech) || has(p.alsoUses)).map((p) => ({ label: p.title, target: `project-${p.id}` })),
    ...experience.filter((j) => has(j.tech)).map((j) => ({ label: j.company, target: "experience" })),
  ];
}

export const education = {
  degree: "B.E. in Computer Engineering",
  school: "Mumbai University",
  period: "Aug 2023 – May 2027",
  coursework: ["Data Structures", "Databases", "Operating Systems", "Software Engineering"],
  /** Each language in its own script. */
  languages: [
    { name: "English", native: "English", lang: "en" },
    { name: "Hindi", native: "हिन्दी", lang: "hi" },
    { name: "Marathi", native: "मराठी", lang: "mr" },
  ],
};

export const sections = [
  { id: "projects", label: "Projects" },
  { id: "experience", label: "Experience" },
  { id: "skills", label: "Skills" },
  { id: "contact", label: "Contact" },
];
