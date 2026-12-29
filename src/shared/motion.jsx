import React, { useState, useEffect, useRef, useLayoutEffect } from "react";
import { createPortal } from "react-dom";
const ModalMotionContext = React.createContext(false);
export const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
export function Presence({ show, immediate = false, children }) {
  const [visible, setVisible] = useState(!!show);
  const saved = useRef(children);
  if (show) saved.current = children;
  useLayoutEffect(() => {
    if (show) {
      setVisible(true);
      return;
    }
    if (immediate || reducedMotion()) {
      setVisible(false);
      return;
    }
    const timer = setTimeout(() => setVisible(false), 190);
    return () => clearTimeout(timer);
  }, [show, immediate]);
  if (immediate || !show && !visible) return null;
  return <ModalMotionContext.Provider value={!show}><div className={"motion-presence" + (!show ? " is-exiting" : "")} inert={!show ? true : void 0}>{show ? children : saved.current}</div></ModalMotionContext.Provider>;
}
export function useSoftReveal(ref, motionKey) {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || reducedMotion()) return;
    const animation = el.animate([{ opacity: 0.35, transform: "translateY(7px)" }, { opacity: 1, transform: "translateY(0)" }], { duration: 220, easing: "cubic-bezier(.22,1,.36,1)" });
    return () => animation.cancel();
  }, [ref, motionKey]);
}
export function Modal({ title, children, onClose, className }) {
  const exiting = React.useContext(ModalMotionContext);
  const card = useRef(null), content = useRef(null), close = useRef(onClose);
  close.current = onClose;
  useLayoutEffect(() => {
    const el = card.current, inner = content.current;
    if (!el || !inner) return;
    const backdrop = el.parentElement;
    const viewport = window.visualViewport;
    const resize = () => {
      if (viewport?.scale === 1) {
        backdrop.style.setProperty("--dialog-height", `${viewport.height}px`);
        backdrop.style.setProperty("--dialog-top", `${viewport.offsetTop}px`);
      } else {
        backdrop.style.removeProperty("--dialog-height");
        backdrop.style.removeProperty("--dialog-top");
      }
      const css = getComputedStyle(el);
      const frame = getComputedStyle(backdrop);
      const available = backdrop.clientHeight - parseFloat(frame.paddingTop) - parseFloat(frame.paddingBottom);
      const contentHeight = inner.scrollHeight + parseFloat(css.paddingTop) + parseFloat(css.paddingBottom) + 2;
      el.style.height = `${Math.min(contentHeight, available)}px`;
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(inner);
    window.addEventListener("resize", resize);
    viewport?.addEventListener("resize", resize);
    viewport?.addEventListener("scroll", resize);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", resize);
      viewport?.removeEventListener("resize", resize);
      viewport?.removeEventListener("scroll", resize);
    };
  }, []);
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const escape = (e) => {
      if (e.key === "Escape") close.current();
    };
    document.addEventListener("keydown", escape);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", escape);
    };
  }, []);
  return createPortal(<div className={"react-backdrop" + (exiting ? " is-exiting" : "")} inert={exiting ? true : void 0} onMouseDown={(e) => {
    if (e.target === e.currentTarget) onClose();
  }}><section ref={card} className={className ? `react-dialog ${className}` : "react-dialog"} role="dialog" aria-modal="true" aria-label={title}><button className="close-dialog" onClick={onClose} aria-label="بستن">×</button><div className="dialog-content" ref={content}>{children}</div></section></div>, document.body);
}
export function SmoothDetails({ summary, children }) {
  const [open, setOpen] = useState(false);
  const id = React.useId();
  return <div className="smooth-details"><button className="details-toggle" type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen((x) => !x)}>{summary}<i aria-hidden="true" /></button><div id={id} className={"details-panel" + (open ? " open" : "")} inert={!open ? true : void 0}><div className="details-inner">{children}</div></div></div>;
}
