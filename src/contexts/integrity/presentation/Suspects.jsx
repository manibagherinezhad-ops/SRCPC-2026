import React, { useEffect, useRef } from "react";

// The three suspects on the start button. Wherever the mouse goes on the page, their glasses go that way.
// With the mouse on «شروع مقایسه» each one lifts its own right hand and holds its glasses with thumb and index.
const NAMES = ["claude", "openai", "gemini"];
const REACH = 340; // the glasses are fully to one side when the mouse is this far
const POSES = 8; // pictures in a hand's strip, from open to closed
const GRIP = [-21.8, -11]; // the held corner of the glasses, in % of the face, from its middle
const HOLD = [71.7, 61.3], HAND = 49.6; // where that corner is in a hand's picture (%), and the picture's width (% of the face)

const clamp = (x) => Math.min(1, Math.max(0, x));
const ease = (x, a, b) => { const u = clamp((x - a) / (b - a)); return u * u * u * (u * (6 * u - 15) + 10); };
const curve = (a, b, c, t) => (1 - t) * (1 - t) * a + 2 * t * (1 - t) * b + t * t * c;

export function Suspects() {
  const stage = useRef(null);
  useEffect(() => {
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const button = stage.current.closest("button"), label = button.querySelector("i");
    const faces = [...stage.current.children].map((face, index) => ({ face, hand: face.children[1], glasses: face.children[2], size: [1, 1, .94][index], x: 0, y: 0, vx: 0, vy: 0, toX: 0, toY: 0, up: 0, wait: 0, held: 0 }));
    let frame = 0, last = 0, x = 0, y = 0, called = false;

    const aim = () => {
      for (const one of faces) {
        const box = one.face.getBoundingClientRect(), dx = x - box.left - box.width / 2, dy = y - box.top - box.height / 2;
        const far = Math.hypot(dx, dy) || 1, pull = Math.min(1, far / REACH);
        one.toX = dx / far * pull; one.toY = dy / far * pull;
      }
    };
    const place = (one) => {
      const lift = (1.25 * ease(one.held, .1, .3) - .6 * ease(one.held, .3, .53)) * ease(one.up, .8, 1);
      const left = one.x * 17, top = one.y * 21 - lift * 3, turn = one.x * one.y * 14 - lift * 5.7, skew = one.x * -3;
      one.glasses.style.transform = `translate(${left}%,${top}%) rotate(${turn}deg) skewY(${skew}deg)`;
      one.hand.style.visibility = one.up > .01 ? "visible" : "hidden";
      if (one.up <= .01) return;
      // the corner of the glasses as they stand now; the hand comes from behind the mark and ends on it
      const a = turn * Math.PI / 180, cy = GRIP[1] + GRIP[0] * Math.tan(skew * Math.PI / 180);
      const cornerX = left + GRIP[0] * Math.cos(a) - cy * Math.sin(a), cornerY = top + GRIP[0] * Math.sin(a) + cy * Math.cos(a);
      const way = ease(one.up, 0, .82), scale = one.size * (.35 + .65 * ease(one.up, 0, .35));
      const handX = curve(-27, -48, cornerX, way), handY = curve(27, 41, cornerY, way), pose = Math.round(ease(one.up, .66, 1) * (POSES - 1));
      one.hand.style.zIndex = way > .42 ? 2 : -1;
      one.hand.style.backgroundPositionX = `${pose / (POSES - 1) * 100}%`;
      one.hand.style.transform = `translate(${(50 + handX) / HAND * 100 - HOLD[0]}%,${(50 + handY) / HAND * 100 - HOLD[1]}%) rotate(${(way - 1) * 52}deg) scale(${scale})`;
    };
    const step = (now) => {
      const dt = Math.min(.034, (now - last) / 1000 || .016); last = now;
      let busy = false;
      faces.forEach((one, index) => {
        one.vx += ((one.toX - one.x) * 260 - one.vx * 27) * dt; one.vy += ((one.toY - one.y) * 260 - one.vy * 27) * dt;
        one.x += one.vx * dt; one.y += one.vy * dt;
        one.wait = called ? one.wait + dt : 0;
        one.up = called ? (one.wait > index * .09 ? Math.min(1, one.up + dt / .62) : one.up) : Math.max(0, one.up - dt / .45);
        one.held = one.up === 1 ? one.held + dt : called ? 0 : one.held;
        if (one.up === 0) one.held = 0;
        place(one);
        busy ||= Math.abs(one.toX - one.x) + Math.abs(one.toY - one.y) + (Math.abs(one.vx) + Math.abs(one.vy)) / 20 > .002 || (called ? one.held < .6 : one.up > 0);
      });
      frame = busy ? requestAnimationFrame(step) : 0;
    };
    const go = () => {
      if (still) { faces.forEach((one) => { one.up = called ? 1 : 0; place(one); }); return; }
      if (!frame) { last = performance.now(); frame = requestAnimationFrame(step); }
    };
    const call = (on) => { on &&= !button.disabled; if (on !== called) { called = on; go(); } };

    const move = (event) => {
      if (event.pointerType === "touch") return;
      x = event.clientX; y = event.clientY;
      call(label.contains(event.target));
      if (!still) { aim(); go(); }
    };
    const scroll = () => { if ((x || y) && !still) { aim(); go(); } };
    const focus = () => { if (button.matches(":focus-visible")) call(true); };
    const leave = () => call(false);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("scroll", scroll, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    button.addEventListener("focus", focus);
    button.addEventListener("blur", leave);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("scroll", scroll);
      document.documentElement.removeEventListener("pointerleave", leave);
      button.removeEventListener("focus", focus);
      button.removeEventListener("blur", leave);
    };
  }, []);
  return (
    <span ref={stage} className="start-ai-stage" aria-hidden="true">
      {NAMES.map((name) => (
        <span key={name}>
          <img src={`/story/ai/3d-${name}.webp`} alt="" />
          <b style={{ backgroundImage: `url(/story/ai/hand-${name}.webp)` }} />
          <img src="/story/ai/3d-glasses.webp" alt="" />
        </span>
      ))}
    </span>
  );
}
