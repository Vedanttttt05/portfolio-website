import { education } from "../data";
import { DotSlot } from "./Dot";
import { Ink } from "./primitives";

/** The "most of a degree" (see Experience), on a single line where there's room for it. */
export function Education() {
  return (
    <Ink>
      <h3 id="education" className="lead scroll-mt-[24vh] lg:whitespace-nowrap">
        {education.degree}, <span className="whitespace-nowrap">{education.school}</span>{" "}
        <span className="whitespace-nowrap text-muted">
          ({education.period})
          <span className="text-fg">
            <DotSlot id="degree" size="0.24em" />
          </span>
        </span>
      </h3>
    </Ink>
  );
}
