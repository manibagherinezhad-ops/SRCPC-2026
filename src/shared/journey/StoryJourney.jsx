"use client";
// «سفر یک کد»: scrolling goes into the hero's star, through the whole story of
// one submission, and out of the same star again. The hero is rendered untouched
// as children. The story itself is a page of its own (public/story), pinned
// behind a star-shaped window; this component only holds the scroll.
import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { clamp, smooth } from "./timeline";
import { createPortal, depth } from "./starPortal";
import { createPresenter } from "./present";

const REDUCED = "(prefers-reduced-motion: reduce)";
const STORY_VERSION = "4407db90";  // changes with public/story, so no browser keeps an old copy
const STORY = 181.2;    // seconds of story, first picture to last (window.story.end)
// scroll lengths: the still hero, the way in and the way out in screens, the story in px per second
const WIDE = { hold: 0.12, door: 1.5, second: 130 };
const PHONE = { hold: 0.1, door: 1.2, second: 90 };

// Software rendering counts as "no": the still hero is the better page there.
let webgl = null;
function hasWebGL() {
  if (webgl !== null) return webgl;
  try {
    const gl = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
    webgl = !!gl;
    gl?.getExtension("WEBGL_lose_context")?.loseContext(); // browsers keep only a few contexts alive
  } catch {
    webgl = false;
  }
  return webgl;
}

/** paused: a contest is running, so the page is the plain hero and the arena. */
export function Journey({ children, paused = false, toast }) {
  const root = useRef(null);
  const stage = useRef(null);
  const starCanvas = useRef(null);
  const view = useRef(null);
  const frameRef = useRef(null);
  const keep = useRef(null); // what must not move on screen while the journey opens or closes
  const [enabled, setEnabled] = useState(false);
  const [load, setLoad] = useState(false);
  const meter = load && new URLSearchParams(location.search).has("meter"); // /?meter shows the speed on this machine

  const isOn = useRef(false);
  const turn = useCallback((on) => {
    if (isOn.current === on) return;
    isOn.current = on;
    const next = root.current?.nextElementSibling;
    const top = next?.getBoundingClientRect().top;
    // already reading below the hero: stay there. Inside the journey: back to the hero.
    keep.current = top < innerHeight / 2 ? { next, top } : !on && scrollY > 0 ? { next: null } : null;
    setEnabled(on);
  }, []);

  useLayoutEffect(() => {
    const kept = keep.current;
    keep.current = null;
    if (!kept) return;
    if (kept.next) window.scrollBy({ top: kept.next.getBoundingClientRect().top - kept.top, behavior: "instant" });
    else window.scrollTo({ top: 0, behavior: "instant" });
  }, [enabled]);

  useEffect(() => {
    const motion = matchMedia(REDUCED);
    const decide = () => turn(!paused && !motion.matches && hasWebGL());
    decide();
    motion.addEventListener("change", decide);
    return () => motion.removeEventListener("change", decide);
  }, [paused, turn]);

  // the story is heavy: let the hero arrive first, or start with the first scroll
  useEffect(() => {
    if (!enabled) { setLoad(false); return; }
    const go = () => setLoad(true);
    const timer = setTimeout(go, 1200);
    window.addEventListener("scroll", go, { once: true, passive: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener("scroll", go);
    };
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    const el = root.current;
    const mobile = matchMedia("(max-width: 720px), (hover: none) and (pointer: coarse)").matches;
    const phone = matchMedia("(max-width: 720px)");
    const portal = createPortal(starCanvas.current, { mobile });
    const star = el.querySelector(".sculpt-star");
    const starImage = star?.querySelector("img");
    const pieces = [...el.querySelectorAll(".sculpt:not(.sculpt-star)")];
    const lengths = () => (phone.matches ? PHONE : WIDE);
    let target = { door: 0, story: 0 }, door = 0, angle = 0, grip = 0, last = performance.now(), frame = 0, visible = true, away = null, active = null;

    const story = () => frameRef.current?.contentWindow?.story; // there once it has loaded

    function measure() {
      if (!stage.current) return;
      el.style.setProperty("--journey-vw", document.documentElement.clientWidth + "px");
      const { hold, door: way, second } = lengths();
      el.style.setProperty("--journey-length", `calc(${(hold + way * 2) * 100}svh + ${Math.round(STORY * second)}px)`);
      const box = starCanvas.current.getBoundingClientRect();
      portal.resize(box.width, box.height);
      if (!star) return;
      const s = star.getBoundingClientRect(), x = s.left + s.width / 2, y = s.top + s.height / 2;
      portal.setHome(x - box.left - box.width / 2, y - box.top - box.height / 2, s.width);
      // code pieces fly outward, away from the star (while travelling they
      // are already moving: keep their last resting measurement)
      if (el.classList.contains("is-travelling")) return;
      for (const piece of pieces) {
        const r = piece.getBoundingClientRect();
        piece.style.setProperty("--fly-x", (r.left + r.width / 2 - x) * 2.4 + "px");
        piece.style.setProperty("--fly-y", (r.top + r.height / 2 - y) * 2.4 + "px");
      }
    }

    // scroll -> how far through the door we are, and the moment of the story
    function read() {
      const { hold, door: way, second } = lengths(), h = stage.current.offsetHeight;
      let at = -el.getBoundingClientRect().top - hold * h;
      if (at <= way * h) return { door: clamp(at / (way * h)), story: 0 };
      at -= way * h;
      if (at <= STORY * second) return { door: 1, story: at / second };
      at -= STORY * second;
      return { door: 1 - clamp(at / (way * h)), story: STORY };
    }

    // P: the story goes on title by title, for whoever is telling it (present.js)
    const presenter = createPresenter({
      place() {
        const { hold, door: way, second } = lengths(), h = stage.current.offsetHeight;
        return { top: el.getBoundingClientRect().top + scrollY, hold: hold * h, door: way * h, second, length: STORY };
      },
      ready: () => !!story(),
      told: (on) => toast?.(on ? "حالت ارائه روشن شد." : "حالت ارائه خاموش شد."),
    });
    // While it waits on a title the picture breathes a little, as if the mouse were moving.
    // The story draws at full sharpness meanwhile (held).
    const mouse = { x: 0, y: 0 };
    let breath = 0;
    function breathe(film, dt, now) {
      const calm = presenter.resting() && door >= 1;
      film.held(calm);
      if (!calm && breath === 0) return;
      breath = clamp(breath + (calm ? dt : -dt * 2) / 1.5);
      film.mouse(mouse.x + 0.45 * breath * Math.sin(now / 1900), mouse.y + 0.35 * breath * Math.sin(now / 2700));
    }

    // The hero star has a flight of its own (star-flight.js). Scrolling in picks
    // it up wherever that flight has taken it, and scrolling out sets it down
    // there again: `grip` eases between the two.
    const pose = { x: 0, y: 0, scale: 1, turn: 0 };
    function hold(dt) {
      const before = grip;
      grip = !dt ? Number(door > 0) : door > 0 ? Math.min(1, grip + dt / 0.6) : Math.max(0, grip - dt / 0.6);
      if (grip === 0 || grip === 1 || !starImage) {
        pose.x = pose.y = pose.turn = angle = 0;
        pose.scale = 1;
        return;
      }
      const m = new DOMMatrixReadOnly(getComputedStyle(starImage).transform), turned = Math.atan2(m.b, m.a);
      // follow the image's spin the short way round, without jumps
      angle = before === 0 ? turned : angle + Math.atan2(Math.sin(turned - angle), Math.cos(turned - angle));
      const left = 1 - grip * grip * (3 - 2 * grip);
      pose.x = m.e * left;
      pose.y = m.f * left;
      pose.scale = 1 + (Math.hypot(m.a, m.b) - 1) * left;
      pose.turn = angle * left;
    }

    function apply(dt) {
      hold(dt);
      const s = el.style, inside = door >= 1;
      const out = smooth(door, 0.02, 0.5);
      s.setProperty("--copy-out", smooth(door, 0, 0.34).toFixed(4));
      s.setProperty("--pieces-out", out.toFixed(4));
      el.classList.toggle("is-travelling", door > 0);
      el.classList.toggle("hero-gone", door > 0.75); // out of the tab order too
      el.classList.toggle("star-away", grip > 0);
      const win = view.current;
      if (grip === 0 && door === 0) portal.clear();
      else if (inside) portal.clear();
      const polygon = inside ? "none" : grip > 0 ? portal.draw(door, pose) : "";
      win.style.visibility = polygon ? "visible" : "hidden";
      if (polygon) win.style.clipPath = polygon;
      win.style.setProperty("--depth", depth(door).toFixed(4));
    }

    function tick(now) {
      frame = visible ? requestAnimationFrame(tick) : 0;
      const dt = Math.min(0.1, (now - last) / 1000), film = story();
      last = now;
      // The story follows the scroll in its own time. The door stays open until it has caught up,
      // so we always come out of the star's gold, and always back into the first picture.
      const late = film && target.door < 1 && door > 0.97 && Math.abs(film.now() - Math.min(target.story, film.end)) > 0.6;
      const goal = late ? 1 : target.door;
      const before = door;
      door += (goal - door) * (1 - Math.exp(-dt * 7));
      if (Math.abs(goal - door) < 0.0004) door = goal;
      if (before !== door || (grip > 0 && grip < 1) || away === null || (door === 0 && grip > 0)) { away = door; apply(dt); }
      if (film) {
        const on = door > 0;
        if (film !== active?.film || active.on !== on) { film.on(on); active = { film, on }; }
        if (on) film.goal(target.story);
        if (on) breathe(film, dt, now);
      }
      if (door === goal && !late && (grip === 0 || grip === 1) && (door === 0 || target.door < 1)) { cancelAnimationFrame(frame); frame = 0; }
    }
    function wake() {
      if (frame || !visible) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }

    // Reloading in the middle of the story starts at the star again; below it the browser keeps the place.
    const rememberPlace = () => {
      const box = el.getBoundingClientRect();
      history.scrollRestoration = box.top < 0 && box.bottom > innerHeight ? "manual" : "auto";
    };

    // The story always begins at its first picture. Until it has loaded, scrolling waits in
    // front of the first wall; a place the browser remembered from an earlier visit goes back to the star.
    const opened = performance.now();
    let lastY = 0;
    function waitForStory() {
      const y = scrollY, before = lastY;
      lastY = y;
      if (story() || performance.now() - opened > 45000) return; // never lock the page if it fails to load
      const { hold, door: way } = lengths(), h = stage.current.offsetHeight, box = el.getBoundingClientRect();
      const first = Math.round(box.top + y + (hold + way) * h);
      if (y <= first + 1 || box.bottom <= h) return; // not there yet, or already below the journey
      lastY = y - before > h * 2 ? 0 : first;
      window.scrollTo({ top: lastY, behavior: "instant" });
    }

    const onScroll = () => {
      if (!stage.current) return;
      waitForStory();
      rememberPlace();
      const next = read();
      const jump = next.door === 0 && target.door === 1 || next.door === 1 && target.door === 0;
      target = next;
      if (jump) { door = next.door; away = null; } // a jump, not a journey
      wake();
    };
    const onMove = (event) => {
      if (event.pointerType === "touch" || door < 1) return;
      mouse.x = (event.clientX / innerWidth) * 2 - 1;
      mouse.y = 1 - (event.clientY / innerHeight) * 2;
      story()?.mouse(mouse.x, mouse.y);
    };
    const onSize = () => { measure(); away = null; onScroll(); };

    measure();
    waitForStory();
    target = read();
    door = target.door;
    apply(0);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointermove", onMove, { passive: true });
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) { onScroll(); return; }
      cancelAnimationFrame(frame);
      frame = 0;
      story()?.on(false);
      active = null;
    });
    io.observe(el);
    const ro = new ResizeObserver(onSize);
    ro.observe(stage.current);
    const hero = el.querySelector(".studio-hero");
    if (hero) ro.observe(hero);
    wake();

    return () => {
      cancelAnimationFrame(frame);
      presenter.stop();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onMove);
      io.disconnect();
      ro.disconnect();
      el.classList.remove("star-away", "is-travelling", "hero-gone");
      history.scrollRestoration = "auto";
      for (const name of ["--copy-out", "--pieces-out", "--journey-length"]) el.style.removeProperty(name);
    };
  }, [enabled, toast]);

  return (
    <section ref={root} className={"journey" + (enabled ? " is-on is-story" : "")} aria-label="سفر یک کد">
      <div ref={stage} className="journey-stage">
        <div className="journey-hero">{children}</div>
        {enabled && (
          <div ref={view} className="journey-window" aria-hidden="true">
            {load && <iframe ref={frameRef} src={`/story/index.html?embed=1&nav=mini&on=0&part=a&v=${STORY_VERSION}${meter ? "&meter=1" : ""}`} title="سفر یک کد" tabIndex={-1} />}
          </div>
        )}
        {enabled && <canvas ref={starCanvas} className="journey-star" aria-hidden="true" />}
      </div>
    </section>
  );
}
