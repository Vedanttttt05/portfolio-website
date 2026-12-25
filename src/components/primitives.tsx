import { useEffect, useImperativeHandle, useRef, useState, type ReactNode, type Ref } from "react";
import { cn } from "../lib/utils";

// The transition is only for hovering. Otherwise links would lag behind the text around them (see Ink)
export const link = "underline decoration-fg/25 decoration-1 underline-offset-[0.28em] hover:text-accent hover:decoration-accent hover:transition-colors hover:duration-300";

/** A plain link that opens elsewhere. */
export function Out({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  const web = href.startsWith("http");
  return (
    <a href={href} target={web ? "_blank" : undefined} rel={web ? "noreferrer" : undefined} className={cn(link, className)}>
      {children}
    </a>
  );
}

/** Text that starts out pale and takes on ink when you first get to it. Where the page rests on a project, that's low in the window. */
export function Ink({ ref: outer, className, children }: { ref?: Ref<HTMLDivElement>; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useImperativeHandle(outer, () => ref.current!);
  const [read, setRead] = useState(false);
  useEffect(() => {
    const seen = new IntersectionObserver(([e]) => e.isIntersecting && setRead(true), { rootMargin: "0px 0px -8% 0px" });
    seen.observe(ref.current!);
    return () => seen.disconnect();
  }, []);
  return (
    <div ref={ref} className={cn("transition-colors duration-1000", !read && "text-muted", className)}>
      {children}
    </div>
  );
}
