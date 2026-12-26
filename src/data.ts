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
  /** The strongest three */
  points: string[];
  /** The rest, for screens with room for it */
  more?: string[];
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
    tagline: "An npm library that sends email without losing it, and never blindly sends it twice. I killed it at 139 different steps, with 0 duplicates.",
    points: [
      "Every email is first saved in Postgres, in the same transaction as the order it belongs to. A background worker sends it from there.",
      "If a crash leaves the result unclear, it looks for a copy in the Sent folder over IMAP. If none turns up in 75 minutes, a person decides, not a retry.",
      "In the same eight test cases, plain Nodemailer with retries sent duplicates in three, and this library in none.",
    ],
    more: ["Several workers can share the queue, thanks to row locks (SKIP LOCKED) and leases. 362 tests cover it, and it held up on real Gmail too."],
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
    tagline: "Outreach finds small companies, scores how well each one fits, and helps you write to them personally. By default, nothing is sent until you approve it.",
    points: [
      "Ten sources feed one table without duplicates: 16,000+ companies from 8 cities so far, and every city I add brings more. It reads 24 sites at once.",
      "Every score is a list of rules, so it can be explained. A local LLM adds a verdict, which only counts if the company's own site backs it up.",
      "It checks that a mailbox exists before writing to it: 8 of 46 unconfirmed addresses bounced, and 0 of 19 confirmed ones.",
    ],
    more: ["Every rule is checked again right before each send, so a restart can't get around one. Sending runs on nodemailer-outbox, which began as a bug fix in here."],
    tech: ["Node.js", "TypeScript", "Fastify", "PostgreSQL", "Prisma ORM", "Zod", "Ollama", "DuckDB", "Cheerio", "SMTP/IMAP", "nodemailer-outbox", "Vitest", "GitHub Actions"],
    alsoUses: ["REST APIs", "Web scraping", "Job queues", "LLM integration", "JSON-schema output", "SQL"],
    links: [{ label: "GitHub", href: "https://github.com/Vedanttttt05/outreach-platform" }],
  },
  {
    id: "momentum",
    title: "Momentum",
    period: "Jun 2026 – now",
    tagline: "A monthly strategy for Indian stocks, tested on 20 years of prices and now run on paper every evening. It never places a real order.",
    points: [
      "The prices come from the stock exchange's own daily files since 2005. They include companies that were delisted later, so the backtest has no survivorship bias.",
      "The paper account books every order, fill and split exactly once. I killed a daily run 170 times, around each of its 85 database statements, and every restart ended with the same account.",
      "100 pairs of programs started at the same moment made 0 double orders. With the protection switched off, 8 pairs made 160.",
    ],
    more: ["When a price can't be trusted, it stops and says why instead of guessing. 651 tests run in CI."],
    tech: ["Node.js", "TypeScript", "PostgreSQL", "Prisma ORM", "Docker", "Vitest", "GitHub Actions", "Angel One SmartAPI", "Yahoo Finance API"],
    alsoUses: ["ETL pipelines", "SQL"],
    links: [],
  },
  {
    id: "outly",
    title: "Outly",
    period: "Jul 2026 – now",
    tagline: "My final-year major project: a social app for finding events nearby and chatting with the people going, on 30+ REST APIs.",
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
};

export const sections = [
  { id: "projects", label: "Projects" },
  { id: "experience", label: "Experience" },
  { id: "skills", label: "Skills" },
  { id: "contact", label: "Contact" },
];
