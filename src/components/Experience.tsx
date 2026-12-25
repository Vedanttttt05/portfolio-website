import { experience, type Job } from "../data";
import { tradetook } from "../scenes/tradetook";
import { DotSlot, StandIn } from "./Dot";
import { Education } from "./Education";
import { Ink, link } from "./primitives";
import { Captions, useScene } from "./Stage";

/** The job title's full stop is the one that trades, on the live price above it. */
function JobView({ job }: { job: Job }) {
  const { canvasRef, nameRef, line, resting, home, replay } = useScene("job", tradetook);
  return (
    <>
      {/* From one edge of the page to the other */}
      <div className="relative -mx-[var(--edge)] mt-[3vh] h-[clamp(9.5rem,25svh,17rem)]">
        <canvas ref={canvasRef} role="img" aria-label={tradetook.story} className="pointer-events-none absolute inset-0 size-full" />
      </div>
      <div className="mt-[3vh] md:ml-[25.6%] lg:ml-0 lg:grid lg:grid-cols-[25.6%_1fr]">
        <div aria-hidden className="mb-8 text-muted lg:mb-0 lg:pr-[14%]">
          <Captions scene={tradetook} line={line} />
        </div>
        <Ink className="max-w-[38em]">
          <h3 ref={nameRef} className="lead">
            <span data-word>{`${job.role} at ${job.company}`}</span>
            {job.legalName && <span className="text-muted"> ({job.legalName})</span>}
            <span className="whitespace-nowrap">
              <span className="text-[0px]">.</span>
              <span data-stop aria-hidden className="stop" style={{ width: "0.24em", height: "0.24em" }}>
                <StandIn shown={!home} small />
              </span>
            </span>
          </h3>
          <p className="mt-1 text-muted">
            {job.period}, {job.location.toLowerCase()}
            <button onClick={replay} className={`${link} ml-6 ${resting ? "" : "invisible"}`}>
              Play again
            </button>
          </p>
          <ul className="mt-6 space-y-3">
            {job.points.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </Ink>
      </div>
    </>
  );
}

export function Experience() {
  return (
    // With this much space above, the menu leads to where the drawing is in the middle of the window, so it plays
    <section id="experience" className="edge pt-[24vh]">
      <h2 className="grand md:whitespace-nowrap md:text-[length:calc((100cqw-2*var(--edge))/16.95)]">
        So far: one internship and most of a degree
        <DotSlot id="experience" />
      </h2>
      {/* Each half of the sentence is explained below its own words, and the dot goes from one to the other */}
      {experience.map((job) => (
        <JobView key={job.company} job={job} />
      ))}
      <Education />
    </section>
  );
}
