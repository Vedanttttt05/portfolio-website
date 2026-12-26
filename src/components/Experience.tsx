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
      {/* Hangs from the "one" in the heading */}
      <div className="mt-[9vh] space-y-14 md:ml-[25.6%]">
        {experience.map((job) => (
          <Ink key={job.company} className="max-w-[38em]">
            <h3 className="lead">
              {job.role} at {job.company}
              {job.legalName && <span className="text-muted"> ({job.legalName})</span>}
              <DotSlot id="job" size="0.24em" />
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
        <Education />
      </div>
    </section>
  );
}
