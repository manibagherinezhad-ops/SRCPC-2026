import { useLayoutEffect } from "react";

const entranceDuration = 2350;
const dwellDuration = 5000;
const orbitDuration = 4350;
const startingScale = 0.24;
const orbitTurns = 3;

function motionPath(data) {
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", data);
  return { path, length: path.getTotalLength() };
}

function measurePaths(stage, headline, anchor) {
  const hero = stage.getBoundingClientRect();
  const title = headline.getBoundingClientRect();
  const star = anchor.getBoundingClientRect();
  const centerX = star.left + star.width / 2;
  const centerY = star.top + star.height / 2;
  const point = (x, y) => `${x * hero.width} ${y * hero.height}`;
  const start = `${title.left + title.width * 0.32 - centerX} ${title.bottom + Math.min(28, hero.height * 0.04) - centerY}`;
  const stacked = getComputedStyle(stage).display === "flex";

  // The desktop route follows the lower, right and upper arcs of the sketch.
  const lowerArc = stacked
    ? point(0.18, 0.17)
    : point(0.265, 0.415);
  const entrance = stacked
    ? `M ${start} C ${point(0.30, -0.30)} ${point(0.34, 0.10)} ${lowerArc}
       C ${point(0.12, 0.19)} ${point(0.05, 0.13)} 0 0`
    : `M ${start} C ${point(0.47, 0.25)} ${point(0.39, 0.434)} ${lowerArc}
       C ${point(0.155, 0.43)} ${point(0.052, 0.234)} 0 0`;
  const orbit = stacked
    ? `M 0 0
       C ${point(0.05, 0.12)} ${point(0.115, 0.185)} ${lowerArc}
       C ${point(0.30, 0.163)} ${point(0.414, 0.035)} ${point(0.38, -0.115)}
       C ${point(0.345, -0.275)} ${point(0.10, -0.38)} ${point(-0.012, -0.255)}
       C ${point(-0.09, -0.17)} ${point(-0.05, -0.063)} 0 0`
    : `M 0 0
       C ${point(0.056, 0.232)} ${point(0.16, 0.405)} ${lowerArc}
       C ${point(0.39, 0.455)} ${point(0.548, 0.25)} ${point(0.535, 0.064)}
       C ${point(0.527, -0.13)} ${point(0.48, -0.37)} ${point(0.34, -0.414)}
       C ${point(0.22, -0.48)} ${point(0.018, -0.33)} 0 0`;

  return { entrance: motionPath(entrance), orbit: motionPath(orbit) };
}

function ease(progress) {
  return progress * progress * (3 - 2 * progress);
}

export function useStarFlight(stageRef, headlineRef, anchorRef, flightRef) {
  useLayoutEffect(() => {
    const stage = stageRef.current;
    const headline = headlineRef.current;
    const anchor = anchorRef.current;
    const flight = flightRef.current;
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    let paths;
    let frame;
    let timer;
    let splashObserver;
    let startsAt;
    let phase = "entrance";
    let onScreen = true;

    function stop() {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      splashObserver?.disconnect();
    }

    function move({ path, length }, distance, scale, rotation = 0) {
      const { x, y } = path.getPointAtLength(distance * length);
      flight.style.transform = `translate3d(${x}px,${y}px,0) scale(${scale}) rotate(${rotation}deg)`;
    }

    function takeOff() {
      // no flying behind someone who is in the journey, or reading a problem further down
      if (!onScreen || stage.closest(".hero-gone")) {
        timer = setTimeout(takeOff, 1000);
        return;
      }
      phase = "orbit";
      startsAt = performance.now();
      frame = requestAnimationFrame(tick);
    }

    function tick(now) {
      const duration = phase === "entrance" ? entranceDuration : orbitDuration;
      const progress = Math.max(0, (now - startsAt) / duration);
      if (progress >= 1) {
        flight.style.transform = "none";
        timer = setTimeout(takeOff, dwellDuration);
        return;
      }

      const travel = ease(progress);
      const scale = phase === "entrance"
        ? startingScale + (1 - startingScale) * travel
        : 1 - (1 - startingScale) * Math.sin(Math.PI * travel);
      const orbiting = phase === "orbit";
      const distance = orbiting ? 1 - travel : travel;
      const rotation = orbiting ? orbitTurns * 360 * travel : 0;
      move(paths[phase], distance, scale, rotation);
      frame = requestAnimationFrame(tick);
    }

    function measure() {
      paths = measurePaths(stage, headline, anchor);
      if (phase === "entrance" && performance.now() < startsAt) {
        move(paths.entrance, 0, startingScale);
      }
    }

    function beginEntrance() {
      startsAt = performance.now();
      frame = requestAnimationFrame(tick);
    }

    function reset() {
      stop();
      flight.style.transform = "none";
      if (reducedMotion.matches) return;

      phase = "entrance";
      startsAt = Infinity;
      measure();

      const root = document.documentElement;
      if (!root.classList.contains("first-visit")) {
        beginEntrance();
        return;
      }
      splashObserver = new MutationObserver(() => {
        if (!root.classList.contains("first-visit")) {
          splashObserver.disconnect();
          beginEntrance();
        }
      });
      splashObserver.observe(root, { attributeFilter: ["class"] });
    }

    const seen = new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; });
    seen.observe(stage);
    const observer = new ResizeObserver(() => { if (!reducedMotion.matches) measure(); });
    observer.observe(stage);
    observer.observe(headline.parentElement);
    reducedMotion.addEventListener("change", reset);
    reset();

    return () => {
      stop();
      seen.disconnect();
      observer.disconnect();
      reducedMotion.removeEventListener("change", reset);
    };
  }, [stageRef, headlineRef, anchorRef, flightRef]);
}
