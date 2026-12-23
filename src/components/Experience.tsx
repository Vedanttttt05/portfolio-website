import { experience } from "../data";
import { DotSlot } from "./Dot";
import { Education } from "./Education";
import { Ink } from "./primitives";

export function Experience() {
  return (
    <section id="experience" className="edge pt-[30vh]">
      <h2 className="grand md:whitespace-nowrap md:text-[length:calc((100cqw-2*var(--edge))/16.95)]">
        So far: one internship and most of a degree
        <DotSlot id="experience" />
      </h2>
      {/* Each half of the sentence is explained below its own words */}
      <div className="mt-[9vh] md:ml-[25.6%]">
        {experience.map((job) => (
          <Ink key={job.company} className="max-w-[38em]">
            <h3 className="lead">
              {job.role} at {job.company}
              {job.legalName && <span className="text-muted"> ({job.legalName})</span>}
            </h3>
            <p className="mt-1 text-muted">
              {job.period}, {job.location.toLowerCase()}
            </p>
            <ul className="mt-6 space-y-3">
              {job.points.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </Ink>
        ))}
      </div>
      <Education />
    </section>
  );
}
