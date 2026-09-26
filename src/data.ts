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
    "Backend developer specializing in Node.js, TypeScript, Express.js, PostgreSQL and MongoDB — building scalable APIs, data pipelines and algorithmic trading systems.",
};

export const rotatingWords = ["scalable APIs", "data pipelines", "trading systems", "real-time apps"];

export type Job = {
  role: string;
  company: string;
  period?: string;
  location: string;
  points: string[];
  tech: string[];
};

export const experience: Job[] = [
  {
    role: "Node.js Developer Intern",
    company: "Petuk Ji",
    period: "May — Jul 2026",
    location: "Remote",
    points: [
      "Built a Node.js algorithmic trading platform with REST APIs and WebSockets, processing real-time market data across 2 broker integrations.",
      "Developed an event-driven execution engine with automated trade lifecycle management, supporting 4+ configurable strategies for live trading and backtesting.",
      "Created 10+ reusable backend modules for broker abstraction, technical analysis, risk management, state persistence and trade monitoring.",
      "Designed a plugin-based architecture that made adding brokers and strategies simple, improving scalability while minimizing code changes.",
    ],
    tech: ["Node.js", "Express.js", "REST APIs", "WebSockets"],
  },
];

export type Project = {
  id: string;
  title: string;
  kind: string;
  period?: string;
  tagline: string;
  metrics: { value: string; label: string }[];
  points: string[];
  tech: string[];
  link?: { label: string; href: string };
};

export const projects: Project[] = [
  {
    id: "momentum",
    title: "Momentum Research Platform",
    kind: "Quant research",
    period: "Jun 2026 — Present",
    tagline: "A TypeScript monorepo for market-data ingestion, signal research and portfolio backtesting.",
    metrics: [
      { value: "2.2M+", label: "OHLCV rows" },
      { value: "1,800+", label: "stocks" },
      { value: "20+", label: "indicators" },
    ],
    points: [
      "Built automated market data pipelines using Yahoo Finance and Angel One SmartAPI, maintaining 2.2M+ OHLCV records across 1,800+ stocks.",
      "Designed a scalable PostgreSQL database with Prisma ORM to efficiently store and query historical market data.",
      "Engineered a quantitative research engine with 20+ technical indicators, RS & industry ranking, market regime analysis, breakout screening and signal scoring.",
      "Developed a configurable backtesting engine supporting portfolio simulation, position sizing, transaction costs, slippage and performance reporting.",
      "Architected a modular monorepo with reusable packages for data ingestion, indicators, ranking, strategy evaluation and risk management.",
      "Optimized signal generation with single-pass computations, lookup maps and reusable indicator libraries to process 2.2M+ price records efficiently.",
    ],
    tech: ["TypeScript", "Node.js", "PostgreSQL", "Prisma", "Yahoo Finance API", "Angel One SmartAPI"],
  },
  {
    id: "outly",
    title: "Outly",
    kind: "Social platform",
    period: "Jul 2026 — Present",
    tagline: "Location-based social networking — discover, join and chat around events near you.",
    metrics: [
      { value: "20+", label: "DB tables" },
      { value: "30+", label: "REST APIs" },
      { value: "Live", label: "chat & alerts" },
    ],
    points: [
      "Built a location-based social platform with 20+ PostgreSQL tables for users, events, friendships, chats, reviews, invitations and notifications.",
      "Developed 30+ REST APIs using Node.js, Express.js and Prisma for authentication, event management, participation and social interactions.",
      "Implemented real-time chat, attendance tracking and notifications using Socket.IO for event-based interactions.",
      "Engineered geospatial event discovery using PostgreSQL location data and Maps APIs to surface nearby activities by location, category and interests.",
    ],
    tech: ["Node.js", "Express.js", "PostgreSQL", "Prisma", "Socket.IO", "Clerk", "React Native", "Expo"],
  },
  {
    id: "media",
    title: "Media Service Backend",
    kind: "Backend service",

    tagline: "A video-platform backend for uploads, engagement, playlists and subscriptions.",
    metrics: [
      { value: "20+", label: "REST APIs" },
      { value: "8+", label: "schemas" },
      { value: "JWT", label: "auth" },
    ],
    points: [
      "Developed 20+ RESTful APIs for authentication, media uploads, likes, comments, playlists and subscriptions.",
      "Implemented JWT authentication with access and refresh tokens, enabling secure sessions and role-based API access.",
      "Designed 8+ normalized MongoDB schemas with ownership-based access control.",
      "Integrated Cloudinary for scalable image and video storage with secure uploads and optimized delivery.",
      "Built centralized error handling and reusable async middleware, reducing duplicate code across 20+ endpoints.",
      "Structured the service with MVC architecture — reusable controllers, middleware and utilities.",
    ],
    tech: ["Node.js", "Express.js", "MongoDB", "JWT", "Cloudinary"],
    link: { label: "View on GitHub", href: "https://github.com/Vedanttttt05" },
  },
];

export const projectFilters = ["All", "Node.js", "TypeScript", "PostgreSQL", "MongoDB", "Prisma", "Socket.IO"];

export type SkillGroup = { title: string; note: string; items: string[] };

export const skillGroups: SkillGroup[] = [
  { title: "Languages", note: "Part of my everyday toolkit.", items: ["TypeScript", "JavaScript", "Python"] },
  {
    title: "Backend",
    note: "Part of my everyday toolkit.",
    items: ["Node.js", "Express.js", "REST APIs", "WebSockets", "Socket.IO", "JWT"],
  },
  { title: "Data", note: "Part of my everyday toolkit.", items: ["PostgreSQL", "MongoDB", "Prisma", "Mongoose"] },
  { title: "Tools", note: "Part of my everyday toolkit.", items: ["Git", "GitHub", "Postman", "Cloudinary", "Clerk"] },
  {
    title: "Core CS",
    note: "Foundations from my Computer Engineering degree.",
    items: ["Data Structures & Algorithms", "DBMS", "Operating Systems", "OOP", "System Design"],
  },
];

/** Where a given skill shows up across experience and projects. */
export function usedIn(skill: string): string[] {
  return [
    ...experience.filter((j) => j.tech.includes(skill)).map((j) => `${j.company} internship`),
    ...projects.filter((p) => p.tech.includes(skill)).map((p) => p.title),
  ];
}

export const education = {
  degree: "B.E. in Computer Engineering",
  school: "Mumbai University",
  period: "Aug 2023 — May 2027",
  coursework: ["Data Structures", "Databases", "Operating Systems", "Software Engineering"],
  languages: ["English", "Hindi", "Marathi"],
};

export const sections = [
  { id: "experience", label: "Experience" },
  { id: "projects", label: "Projects" },
  { id: "skills", label: "Skills" },
  { id: "education", label: "Education" },
  { id: "contact", label: "Contact" },
];
