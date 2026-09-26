import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { profile } from "../data";
import { EASE, burstFrom, copyText } from "../lib/utils";
import { Magnetic, Reveal, btn } from "./primitives";
import { ArrowUpRight, Copy, FileText } from "./icons";
import { useConfig } from "../lib/config";

function LocalTime() {
  const fmt = () =>
    new Date().toLocaleTimeString("en-US", { timeZone: profile.timeZone, hour: "numeric", minute: "2-digit" });
  const [time, setTime] = useState(fmt);
  useEffect(() => {
    const id = setInterval(() => setTime(fmt()), 15_000);
    return () => clearInterval(id);
  }, []);
  return <span className="tabular-nums">{time} IST</span>;
}

const links = [
  { label: "Email", value: profile.email, href: `mailto:${profile.email}` },
  { label: "GitHub", value: profile.githubHandle, href: profile.github },
  { label: "LinkedIn", value: profile.linkedinHandle, href: profile.linkedin },
  { label: "Phone", value: profile.phone, href: profile.phoneHref },
];

export function Contact() {
  const { resumeUrl } = useConfig();
  const words = ["Let's", "build", "something"];
  return (
    <section id="contact" className="wrap pb-16 pt-28 sm:pt-40">
      <p className="font-mono text-xs tracking-wider text-accent">05 — Contact</p>
      <h2 className="mt-5 font-display text-[clamp(3rem,10vw,7rem)] font-medium leading-[0.95] tracking-[-0.035em]">
        {words.map((w, i) => (
          <span key={w} className="mr-[0.22em] inline-block overflow-hidden pb-[0.06em] align-bottom">
            <motion.span
              className="inline-block"
              initial={{ y: "105%" }}
              whileInView={{ y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.9, ease: EASE, delay: i * 0.08 }}
            >
              {w}
            </motion.span>
          </span>
        ))}
        <span className="inline-block overflow-hidden pb-[0.06em] align-bottom">
          <motion.span
            className="inline-block italic text-accent"
            initial={{ y: "105%" }}
            whileInView={{ y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.9, ease: EASE, delay: 0.24 }}
          >
            reliable<span className="text-fg">.</span>
          </motion.span>
        </span>
      </h2>

      <Reveal delay={0.2}>
        <p className="mt-8 max-w-lg text-muted sm:text-lg">
          I'm looking for backend engineering roles. Whether it's an API, a data pipeline or a trading system — my inbox is open.
        </p>
        <div className="mt-10 flex flex-wrap items-center gap-3">
          <Magnetic strength={0.3}>
            <a href={`mailto:${profile.email}`} className={`${btn.primary} h-14 px-7 text-base`}>
              <span className="inline-block origin-[70%_70%] transition-transform duration-300 group-hover:rotate-[20deg]">👋</span>
              Say hello
              <ArrowUpRight width={18} height={18} className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </a>
          </Magnetic>
          <button onClick={(e) => { burstFrom(e.currentTarget, 26); copyText(profile.email, "Email copied — talk soon!"); }} className={`${btn.ghost} h-14 px-6`}>
            <Copy width={16} height={16} />
            Copy email
          </button>
          {resumeUrl && (
            <a href={resumeUrl} target="_blank" rel="noreferrer" data-cursor="résumé" className={`${btn.ghost} h-14 px-6`}>
              <FileText width={16} height={16} />
              Resume
            </a>
          )}
        </div>
      </Reveal>

      <Reveal delay={0.1} className="mt-20 grid border-t border-line sm:grid-cols-2 lg:grid-cols-4">
        {links.map((l) => (
          <a
            key={l.label}
            href={l.href}
            target={l.href.startsWith("http") ? "_blank" : undefined}
            rel="noreferrer"
            className="group flex items-center justify-between gap-4 border-b border-line py-5 sm:pr-6 lg:border-b-0"
          >
            <span className="min-w-0">
              <span className="block font-mono text-[11px] uppercase tracking-wider text-muted">{l.label}</span>
              <span className="mt-1 block truncate font-medium transition-colors group-hover:text-accent">{l.value}</span>
            </span>
            <ArrowUpRight className="shrink-0 text-muted transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent" />
          </a>
        ))}
      </Reveal>

      <Reveal className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-2 font-mono text-xs text-muted">
        <span>{profile.location}</span>
        <span>
          Local time · <LocalTime />
        </span>
      </Reveal>
    </section>
  );
}
