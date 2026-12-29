import { useEffect } from "react";
import { reducedMotion } from "../../../shared/motion";

const NAV_HEIGHT = 58;
const ease = (t) => (t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
let frame = 0;
let target = null; // where the wheel is heading, null while the page rests

function moveTo(y) {
  window.scrollTo({ top: y, behavior: "instant" });
}
function stop() {
  cancelAnimationFrame(frame);
  target = null;
}

// Travels to a part in one eased move; longer ways take a little longer.
export function glideTo(element) {
  stop();
  const from = window.scrollY;
  const limit = document.documentElement.scrollHeight - window.innerHeight;
  const to = Math.max(0, Math.min(limit, from + element.getBoundingClientRect().top - NAV_HEIGHT));
  if (reducedMotion()) return moveTo(to);
  const duration = Math.min(1100, 520 + Math.abs(to - from) * .16);
  let started;
  const step = (now) => {
    started ??= now;
    const t = Math.min(1, (now - started) / duration);
    moveTo(from + (to - from) * ease(t));
    if (t < 1) frame = requestAnimationFrame(step);
  };
  frame = requestAnimationFrame(step);
}

function scrollsInside(event) {
  for (const node of event.composedPath()) {
    if (node === document.body || !(node instanceof Element)) return false;
    if (node.closest(".react-backdrop,.playlist-anchor,.sound-control")) return true;
    if (node.scrollHeight > node.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(node).overflowY)) return true;
  }
  return false;
}

// The mouse wheel eases to its place instead of jumping. Touch, keyboard, the
// scroll bar and anything that scrolls by itself keep the browser's own movement.
export function useSmoothWheel() {
  useEffect(() => {
    if (reducedMotion()) return;
    let position = 0, last = 0;
    function step(now) {
      const away = target - position;
      position += away * (1 - Math.exp(-Math.min(50, now - last) / 95));
      last = now;
      if (Math.abs(target - position) < .5) {
        moveTo(target);
        target = null;
        return;
      }
      moveTo(position);
      frame = requestAnimationFrame(step);
    }
    function onWheel(event) {
      if (event.ctrlKey || event.shiftKey || event.defaultPrevented || !event.deltaY || scrollsInside(event)) return;
      event.preventDefault();
      const delta = event.deltaY * (event.deltaMode === 1 ? 33 : event.deltaMode === 2 ? window.innerHeight : 1);
      const limit = document.documentElement.scrollHeight - window.innerHeight;
      const moving = target !== null;
      if (!moving) {
        cancelAnimationFrame(frame);
        position = target = window.scrollY;
        last = performance.now();
      }
      target = Math.max(0, Math.min(limit, target + delta));
      if (!moving) frame = requestAnimationFrame(step);
    }
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("pointerdown", stop);
    window.addEventListener("keydown", stop);
    return () => {
      stop();
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("pointerdown", stop);
      window.removeEventListener("keydown", stop);
    };
  }, []);
}

// Each part rises softly the first time it comes into view.
export function usePartReveal() {
  useEffect(() => {
    if (reducedMotion()) return;
    const observer = new IntersectionObserver((entries) => {
      for (const { isIntersecting, target: body } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(body);
        body.animate(
          [{ opacity: 0, transform: "translateY(26px)" }, { opacity: 1, transform: "none" }],
          { duration: 620, easing: "cubic-bezier(.22,1,.36,1)" },
        );
      }
    });
    for (const body of document.querySelectorAll(".desk-part-body")) observer.observe(body);
    return () => observer.disconnect();
  }, []);
}
