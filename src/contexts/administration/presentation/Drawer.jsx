import React, { useLayoutEffect, useRef, useState } from "react";
import { reducedMotion } from "../../../shared/motion";

const CLOSE_TIME = 420;

// A box that slides open to the exact height of its content, follows it when
// the content grows, and keeps the content in place while it slides shut.
export function Drawer({ id, open, className = "", children }) {
  const box = useRef(null), inner = useRef(null);
  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);

  useLayoutEffect(() => {
    if (!mounted) return;
    const outer = box.current;
    if (!open) {
      outer.style.height = "0px";
      const timer = setTimeout(() => setMounted(false), reducedMotion() ? 0 : CLOSE_TIME);
      return () => clearTimeout(timer);
    }
    outer.getBoundingClientRect(); // start from the closed height
    const observer = new ResizeObserver(() => { outer.style.height = inner.current.offsetHeight + "px"; });
    observer.observe(inner.current);
    return () => observer.disconnect();
  }, [open, mounted]);

  if (!mounted) return null;
  return (
    <div id={id} ref={box} className={`desk-drawer ${open ? "is-open" : ""} ${className}`} inert={!open}>
      <div ref={inner}>{children}</div>
    </div>
  );
}
