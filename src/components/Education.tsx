import { education } from "../data";
import { Reveal, SectionHeading, Tag } from "./primitives";

export function Education() {
  return (
    <section id="education" className="wrap pt-28 sm:pt-40">
      <SectionHeading index="04 — Education" title="Learning" />
      <div className="mt-12 grid gap-4 md:grid-cols-[2fr_1fr]">
        <Reveal className="rounded-2xl border border-line bg-card p-6 sm:p-8">
          <p className="font-mono text-xs text-accent">{education.period}</p>
          <h3 className="mt-3 font-display text-3xl font-medium tracking-tight sm:text-4xl">{education.degree}</h3>
          <p className="mt-1 text-muted">{education.school}</p>
          <p className="mt-6 font-mono text-[11px] uppercase tracking-wider text-muted">Relevant coursework</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {education.coursework.map((c) => (
              <Tag key={c}>{c}</Tag>
            ))}
          </div>
        </Reveal>
        <Reveal delay={0.1} className="rounded-2xl border border-line bg-card p-6 sm:p-8">
          <p className="font-mono text-[11px] uppercase tracking-wider text-muted">Languages</p>
          <ul className="mt-4 space-y-2">
            {education.languages.map((l) => (
              <li key={l} className="font-display text-3xl italic tracking-tight">
                {l}
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}
