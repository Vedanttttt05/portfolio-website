import { useEffect, useRef, type ReactNode } from "react";
import { lockScroll } from "../lib/scroll";

/** A whole screen of sky over the page. As a <dialog>, the browser looks after focus and the Esc key. */
export function Overlay({ open, onClose, label, children }: { open: boolean; onClose: () => void; label: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!open) return;
    const dialog = ref.current!;
    const unlock = lockScroll();
    dialog.showModal();
    return () => {
      dialog.close();
      unlock();
    };
  }, [open]);
  return (
    <dialog ref={ref} aria-label={label} onClose={() => open && onClose()} className="overlay">
      {open && (
        <div className="edge flex h-full flex-col">
          <div className="flex h-20 shrink-0 items-center justify-end">
            <button onClick={onClose} className="-mr-2 px-2 py-2 text-muted transition-colors hover:text-fg">
              Close
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}
