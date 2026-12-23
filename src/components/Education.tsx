import { Fragment } from "react";
import { education } from "../data";
import { Ink } from "./primitives";

/** The "most of a degree" (see Experience). */
export function Education() {
  const { languages } = education;
  return (
    <Ink className="mt-20 max-w-[38em] md:ml-[25.6%] lg:ml-[59.8%]">
      <h3 id="education" className="lead scroll-mt-[24vh]">
        {education.degree}, <span className="whitespace-nowrap">{education.school}</span>
      </h3>
      <p className="mt-1 text-muted">{education.period}</p>
      <p className="mt-6">Coursework that turned out to be useful: {education.coursework.join(", ")}.</p>
      <p className="mt-3">
        I can explain a race condition in{" "}
        {languages.map((l, i) => (
          <Fragment key={l.name}>
            {i > 0 && (i === languages.length - 1 ? " and " : ", ")}
            <span lang={l.lang} title={l.name}>
              {l.native}
            </span>
          </Fragment>
        ))}
        .
      </p>
    </Ink>
  );
}
