import { education } from "../data";
import { DotSlot } from "./Dot";
import { Ink } from "./primitives";

/** The "most of a degree" (see Experience). */
export function Education() {
  return (
    <Ink className="mt-20 max-w-[38em] md:ml-[25.6%] lg:ml-[59.8%]">
      <h3 id="education" className="lead scroll-mt-[24vh]">
        {education.degree}, <span className="whitespace-nowrap">{education.school}</span>
        <DotSlot id="degree" size="0.24em" />
      </h3>
      <p className="mt-1 text-muted">{education.period}</p>
      <p className="mt-6">Coursework that turned out to be useful: {education.coursework.join(", ")}.</p>
    </Ink>
  );
}
