import { useEffect, useState } from "react";

/**
 * Runtime site settings, read from `public/config.json` when the page loads.
 * Because it's fetched rather than bundled, the deployed file can be edited
 * without rebuilding the site.
 */
export type SiteConfig = {
  /** Absolute URL (e.g. Google Drive) or a path inside `public/` (e.g. "resume.pdf"). Empty hides the resume buttons. */
  resumeUrl: string;
};

const defaults: SiteConfig = { resumeUrl: "" };
const base = import.meta.env.BASE_URL;

let current: SiteConfig = defaults;
let pending: Promise<SiteConfig> | null = null;

/** Resolve paths like "resume.pdf" against the deploy base (works on sub-path hosts like GitHub Pages). */
function resolve(url: string) {
  if (!url) return "";
  if (/^(https?:|mailto:|\/\/)/i.test(url)) return url;
  return base + url.replace(/^\//, "");
}

export function loadConfig() {
  pending ??= fetch(`${base}config.json`, { cache: "no-cache" })
    .then((r) => (r.ok ? r.json() : {}))
    .catch(() => ({}))
    .then((json: Partial<SiteConfig>) => {
      current = { ...defaults, ...json, resumeUrl: resolve(json.resumeUrl ?? "") };
      return current;
    });
  return pending;
}

export const getConfig = () => current;

export function useConfig() {
  const [config, setConfig] = useState(current);
  useEffect(() => {
    let alive = true;
    loadConfig().then((c) => alive && setConfig(c));
    return () => {
      alive = false;
    };
  }, []);
  return config;
}

export function openResume() {
  const url = getConfig().resumeUrl;
  if (url) window.open(url, "_blank", "noopener");
}
