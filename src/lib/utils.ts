export const cn = (...classes: (string | false | null | undefined)[]) => classes.filter(Boolean).join(" ");

export const EASE = [0.22, 1, 0.36, 1] as const;

export function toast(message: string) {
  window.dispatchEvent(new CustomEvent("app:toast", { detail: message }));
}

export async function copyText(text: string, message: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast(message);
  } catch {
    toast(text);
  }
}

/** Fire a burst of confetti from a viewport point (see components/Confetti). */
export function burst(x: number, y: number, count = 18) {
  window.dispatchEvent(new CustomEvent("app:burst", { detail: { x, y, count } }));
}
