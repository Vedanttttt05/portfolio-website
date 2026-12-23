import { useEffect, useState } from "react";
import { profile } from "../data";
import { useConfig } from "../lib/config";
import { copyText } from "../lib/utils";
import { DotSlot } from "./Dot";
import { Ink, Out, link } from "./primitives";

/** The time where I live, and what that means for you. */
function LocalTime() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 10_000);
    return () => clearInterval(id);
  }, []);
  const time = now.toLocaleString("en-GB", { timeZone: profile.timeZone, hour: "numeric", minute: "2-digit", hour12: true });
  const hour = Number(now.toLocaleString("en-GB", { timeZone: profile.timeZone, hour: "2-digit", hourCycle: "h23" }));
  const remark =
    hour < 6 || hour >= 23
      ? "I'm asleep, but email isn't."
      : hour < 12
        ? "The chai is on."
        : hour < 18
          ? "A good time to write, as is any other."
          : "Still at the keyboard, probably.";
  return (
    <p className="text-muted">
      It's {time} in Navi Mumbai. {remark}
    </p>
  );
}

export function Contact() {
  const { resumeUrl } = useConfig();
  const [user, host] = profile.email.split("@");
  const [domain, tld] = host.split(".");
  return (
    <section id="contact" className="edge flex min-h-svh flex-col justify-center pb-[8vh] pt-[30vh]">
      <Ink>
        {/* This and the text below hang from the p in the address */}
        <h2 className="lead max-w-[20em] md:ml-[33%]">
          Got a backend that needs an intern? <span className="md:block">I{"\u00a0"}graduate in May{"\u00a0"}2027.</span>
        </h2>
        {/* As wide as the name at the top of the page */}
        <p className="giant mt-[5vh] [--n:5.05] [line-height:1] [text-indent:-0.01em] md:whitespace-nowrap md:[--n:9.76]">
          <a href={`mailto:${profile.email}`} className="hover:text-accent hover:transition-colors hover:duration-300">
            {user}
            <wbr className="md:hidden" />@{domain}
            <DotSlot id="contact" />
            {tld}
          </a>
        </p>
        <div className="mt-[5vh] md:ml-[33%]">
          <LocalTime />
          <ul className="mt-5 flex flex-wrap gap-x-7 gap-y-3">
            <li>
              <button onClick={() => copyText(profile.email, "Address copied. Talk soon!")} className={link}>
                Copy address
              </button>
            </li>
            {resumeUrl && (
              <li>
                <Out href={resumeUrl}>Resume</Out>
              </li>
            )}
            <li>
              <Out href={profile.github}>GitHub</Out>
            </li>
            <li>
              <Out href={profile.linkedin}>LinkedIn</Out>
            </li>
            <li>
              <Out href={profile.phoneHref}>{profile.phone}</Out>
            </li>
          </ul>
        </div>
      </Ink>
    </section>
  );
}
