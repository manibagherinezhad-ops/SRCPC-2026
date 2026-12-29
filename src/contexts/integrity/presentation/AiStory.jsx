import React, { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

// «این کد را کی نوشته؟»: the 3D scroll story that opens from the start button.
// The story is a page of its own (public/story/ai); this is the window it opens in:
// it grows out of the button and closes back into it. At its end the three suspects stand as they do on
// the button, so the window shrinks until they are lying exactly on that picture.
const VERSION = "12"; // change it with public/story/ai, so no browser keeps an old copy
const GROW = 650, HOME = 1150;

export function AiStory({ from, onClose, onDone }) {
  const frame = useRef(null), box = useRef(null), closing = useRef(null);
  const [open, setOpen] = useState(false);
  const [home, setHome] = useState(null);

  useLayoutEffect(() => {
    const before = document.activeElement, root = document.documentElement, { overflow, background } = root.style;
    root.style.overflow = "hidden";
    root.style.background = "#070a12"; // the strip the scroll bar leaves at the edge
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setOpen(true)));
    box.current.focus();
    const leave = (then, time = GROW) => {
      if (closing.current) return;
      setOpen(false);
      closing.current = setTimeout(then, matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : time);
    };
    box.current.leave = () => leave(onClose);
    const goHome = (faces) => {
      const button = document.querySelector(".start-ai"), rect = button?.getBoundingClientRect();
      if (closing.current || !rect || !faces) return leave(onClose);
      const places = [...button.querySelectorAll(".start-ai-stage > span")].map((face) => { const box = face.getBoundingClientRect(); return [box.left + box.width / 2, box.top + box.height / 2]; });
      const scale = (places[2][0] - places[0][0]) / (faces[2][0] - faces[0][0]);
      setHome({
        clip: `inset(${rect.top}px ${root.clientWidth - rect.right}px ${innerHeight - rect.bottom}px ${rect.left}px)`,
        transform: `translate(${places[1][0] - faces[1][0] * scale}px, ${places[1][1] - faces[1][1] * scale}px) scale(${scale})`,
      });
      leave(onClose, HOME);
    };
    const hear = (event) => {
      if (event.origin !== location.origin || event.source !== frame.current?.contentWindow || event.data?.from !== "ai-story") return;
      if (event.data.kind === "ready") frame.current.contentWindow.focus(); // so the arrow keys scroll it
      if (event.data.kind === "home") goHome(event.data.faces);
      if (event.data.kind === "close") leave(onClose);
      if (event.data.kind === "done" || event.data.kind === "failed") leave(onDone);
    };
    const key = (event) => { if (event.key === "Escape") leave(onClose); };
    // a wheel turn that lands outside the frame belongs to the story, never to the page behind
    const wheel = (event) => {
      event.preventDefault();
      event.stopImmediatePropagation();
      frame.current?.contentWindow?.scrollBy(0, event.deltaY * (event.deltaMode === 1 ? 33 : 1));
    };
    window.addEventListener("message", hear);
    window.addEventListener("wheel", wheel, { capture: true, passive: false });
    window.addEventListener("keydown", key);
    return () => {
      cancelAnimationFrame(id);
      clearTimeout(closing.current);
      closing.current = null;
      Object.assign(root.style, { overflow, background });
      window.removeEventListener("message", hear);
      window.removeEventListener("wheel", wheel, { capture: true });
      window.removeEventListener("keydown", key);
      before?.focus?.({ preventScroll: true });
    };
  }, []);

  const start = `inset(${from.top}px ${from.right}px ${from.bottom}px ${from.left}px)`;
  return createPortal(
    <div ref={box} className={"ai-story" + (open ? " is-open" : home ? " is-home" : "")} style={{ clipPath: open ? "inset(0px 0px 0px 0px)" : home ? home.clip : start }} role="dialog" aria-modal="true" aria-label="مقایسه با هوش مصنوعی" tabIndex={-1}>
      <iframe ref={frame} src={`/story/ai/index.html?v=${VERSION}`} title="این کد را کی نوشته؟" style={home ? { transform: home.transform } : undefined} />
      <button type="button" className="ai-story-close" onClick={() => box.current.leave()}>
        <svg viewBox="0 0 7 7" width="14" height="14" shapeRendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M0 0h1v1H0zM1 1h1v1H1zM2 2h1v1H2zM3 3h1v1H3zM4 4h1v1H4zM5 5h1v1H5zM6 6h1v1H6zM6 0h1v1H6zM5 1h1v1H5zM4 2h1v1H4zM2 4h1v1H2zM1 5h1v1H1zM0 6h1v1H0z" /></svg>
        برگشت به مدیریت
      </button>
    </div>,
    document.body,
  );
}
