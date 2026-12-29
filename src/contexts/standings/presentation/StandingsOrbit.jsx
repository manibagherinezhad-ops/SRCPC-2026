"use client";
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { fa } from "../../../shared/ui";

// The standings as a solar system: every orbit is a total score, the star in
// the middle is the full score. All teams turn together at one angular speed,
// so nobody runs into anybody else's name.
const TURN = 100; // seconds for one full round
const SPINS = 2, SPIN_TIME = 2.8; // a star that is pointed at: full rounds, and seconds for all of them
const GLYPH = ["....#....", "....#....", "...###...", "..#####..", "#########", "..#####..", "...###...", "....#....", "....#...."];
const STAR = "M0-1Q.2-.2 1 0Q.2.2 0 1Q-.2.2-1 0Q-.2-.2 0-1Z";
// Every second seat first, then back through the ones between, lowest score
// beside the highest: two big names on similar orbits would not fit together.
const slot = (index, count) => (index * 2 < count ? index * 2 : (count - index) * 2 - 1);
// The small stars around the system: [x, y, kind, phase, pace, tint], x and y from 0 to 1.
// Each new one takes the emptiest of a few spots, so they never clump or leave holes.
function scatter(count, ratio) {
  let seed = 7;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const sky = [];
  for (let i = 0; i < count; i++) {
    let best, room = -1;
    for (let j = 0; j < 6; j++) {
      const x = .015 + .97 * random(), y = .015 + .97 * random();
      const free = Math.min(9, ...sky.map((star) => Math.hypot((star[0] - x) * ratio, star[1] - y)));
      if (free > room) { room = free; best = [x, y]; }
    }
    sky.push([...best, i % 8 === 0 ? 2 : i % 3 === 0 ? 1 : 0, random() * Math.PI * 2, .5 + random(), i % 24 / 8]);
  }
  return sky;
}
const pointsOf = (scores) => (scores === undefined ? "—" : scores === 100 ? "✓" : fa(scores));

export function StandingsOrbit({ ranking, problemIds, myTeamId }) {
  const stage = useRef(null), canvas = useRef(null), labels = useRef(new Map()), world = useRef(null);
  const [selected, setSelected] = useState(null);
  const full = Math.max(1, problemIds.length) * 100;
  const started = ranking.some((team) => team.total > 0); // before the first point there are no ranks
  const chosen = ranking.find((team) => team.id === selected);

  // what the drawing loop reads
  // rank sets the size and tier the colour; both follow the order unless the team brings its own
  const teams = ranking.map((team, index) => ({
    id: team.id, total: team.total, rank: team.rank ?? index + 1, tier: team.tier ?? team.rank ?? index + 1,
    place: team.place ?? slot(index, ranking.length) / ranking.length,
    mine: team.id === myTeamId,
  })).map((team) => ({ ...team, top: team.total > 0 && team.rank <= 3, lit: team.total > 0 && team.tier <= 3 }));
  const scene = useRef(null);
  useLayoutEffect(() => {
    scene.current = { teams, full, started };
    world.current?.wake();
  });

  useEffect(() => {
    const el = stage.current, ctx = canvas.current.getContext("2d");
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const shown = new Map(); // score and place each team is drawn at, easing towards the real ones
    const spins = new Map(); // seconds since each spinning star was touched
    let touched = null;
    let w = 0, h = 0, small = false, size = 1, colors = {}, angle = 0, speed = 1, held = false, visible = true, frame = 0, last = 0, sky = [], clock = 0;

    function measure() {
      const box = el.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
      w = box.width; h = box.height; small = w < 720;
      size = small ? 1 : Math.min(1, Math.max(.7, h / 760)); // short screens get smaller stars and names
      el.style.setProperty("--orbit-size", size.toFixed(3));
      canvas.current.width = Math.round(w * dpr);
      canvas.current.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      sky = scatter(small ? 45 : 120, w / h);
      const css = getComputedStyle(el), get = (name) => css.getPropertyValue(name).trim();
      colors = { ink: get("--ink"), quiet: get("--quiet"), sun: get("--orbit-sun"), top: [1, 2, 3].map((n) => get(`--orbit-${n}`)) };
    }

    const sun = () => (small ? Math.min(w * .15, 60) : Math.min(108, h * .145));
    // half axes of the orbit for a score, 0 at the rim and the full score beside the star
    function orbit(score) {
      const t = Math.min(1, Math.max(0, score / scene.current.full));
      const rx = small ? w / 2 - 30 : Math.min(w / 2 - 70, 720), ry = h / 2 - (small ? 40 : 52), s = sun();
      const ix = Math.min(rx * .5, s * (small ? 1.5 : 1.9)), iy = Math.min(ry * .6, s * (small ? 1.45 : 1.2));
      return [rx + (ix - rx) * t, ry + (iy - ry) * t];
    }

    function glyph(x, y, u, color) {
      ctx.fillStyle = color;
      const left = Math.round(x - 4.5 * u), top = Math.round(y - 4.5 * u);
      ctx.beginPath(); // one shape, or fractional screen scales show seams between the rows
      GLYPH.forEach((line, j) => {
        const from = line.indexOf("#"), to = line.lastIndexOf("#") + 1;
        ctx.rect(left + from * u, top + j * u, (to - from) * u, u);
      });
      ctx.fill();
    }

    // it starts softly, turns at a medium pace and comes to rest slowly, so the eye
    // can follow the points; a slow browser gets a short smear between frames.
    const soften = (t) => 1 - (1 - t) ** 2.4 * (1 + 2.4 * t); // a gentle start, a long calm end
    const turned = (time) => SPINS * Math.PI * 2 * soften(Math.min(1, time / SPIN_TIME));
    function spinning(x, y, u, color, from, to) {
      const steps = Math.min(8, Math.max(1, Math.ceil((to - from) / .2)));
      ctx.globalAlpha = steps === 1 ? 1 : Math.min(1, 2 / steps);
      for (let i = 1; i <= steps; i++) {
        ctx.save();
        ctx.translate(x, y); ctx.rotate(from + (to - from) * i / steps);
        glyph(0, 0, u, color);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    }

    function draw(dt) {
      const { teams: list, full: whole, started: begun } = scene.current, cx = w / 2, cy = h / 2 - (small ? 8 : 14);
      let moving = false;
      ctx.clearRect(0, 0, w, h);
      if (!still.matches) clock += dt;
      for (const [sx, sy, kind, phase, pace, tint] of sky) {
        const x = Math.round(sx * w), y = Math.round(sy * h), shine = (.5 + .5 * Math.sin(clock * pace * 1.5 + phase)) ** 2;
        ctx.fillStyle = kind === 2 ? colors.top[tint] : colors.ink;
        ctx.globalAlpha = kind === 2 ? .3 + .6 * shine : .2 + .55 * shine;
        if (kind < 2) ctx.fillRect(x, y, kind + 2, kind + 2);
        else {
          const arm = shine > .45 ? 4 : 2; // the bright ones open and close in whole pixels
          ctx.fillRect(x - arm, y, arm * 2 + 2, 2); ctx.fillRect(x, y - arm, 2, arm * 2 + 2);
        }
      }
      const ring = (score, color, alpha, width) => {
        const [rx, ry] = orbit(score);
        ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineWidth = width;
        ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
      };
      for (let score = 0; score <= whole; score += 100) ring(score, colors.ink, .09 + .13 * score / whole, 1.25);
      // the scale: which score an orbit stands for
      if (!small) {
        ctx.font = "600 13px YekanBakh, Tahoma"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = colors.quiet;
        for (let score = 0; score < whole; score += 200) {
          const y = cy - orbit(score)[1], text = fa(score);
          ctx.globalAlpha = 1; ctx.clearRect(cx - 24, y - 9, 48, 18); ctx.fillText(text, cx, y);
        }
      }
      ctx.save();
      ctx.globalAlpha = 1; ctx.translate(cx, cy); ctx.rotate(-11 * Math.PI / 180); ctx.scale(sun(), sun());
      ctx.fillStyle = colors.sun; ctx.fill(new Path2D(STAR));
      ctx.restore();

      const alive = new Set();
      for (const team of list) {
        alive.add(team.id);
        const was = shown.get(team.id) ?? { score: team.total, place: team.place };
        const climb = team.total - was.score;
        const shift = team.place - was.place - Math.round(team.place - was.place); // the short way round
        const near = still.matches || (Math.abs(climb) < .5 && Math.abs(shift) < .0005);
        const ease = near ? 1 : 1 - Math.exp(-dt * 1.6);
        const score = was.score + climb * ease, place = was.place + shift * ease;
        if (!near) moving = true;
        shown.set(team.id, { score, place });
        const [rx, ry] = orbit(score), at = angle + place * Math.PI * 2;
        const color = team.lit ? colors.top[team.tier - 1] : team.total || !begun ? colors.ink : colors.quiet;
        if (team.mine) ring(score, color, .6, 2);
        const u = small ? (team.top ? 3 : 2) : Math.max(2, Math.round((team.top ? (team.rank > 1 ? 6 : 7) : team.total || !begun ? 4 : 3) * size));
        // the way it has come, in fading pixels
        const count = team.total ? Math.round((small ? 6 : 9) + 16 * team.total / whole) : 0;
        ctx.fillStyle = color;
        for (let i = 1, back = at, gap = u * 4.5 + 8; i <= count; i++) {
          back -= gap / Math.hypot(rx * Math.sin(back), ry * Math.cos(back));
          gap = small ? 9 : 14;
          const q = small ? 3 : i % 2 ? 6 : 5;
          ctx.globalAlpha = .75 * (1 - i / (count + 1));
          ctx.fillRect(cx + rx * Math.cos(back) - q / 2, cy + ry * Math.sin(back) - q / 2, q, q);
        }
        const x = cx + rx * Math.cos(at), y = cy + ry * Math.sin(at);
        ctx.globalAlpha = 1;
        const label = labels.current.get(team.id), time = spins.get(team.id);
        if (time === undefined) glyph(x, y, u, color);
        else {
          spinning(x, y, u, color, turned(time + dt / 2), turned(time + dt));
          if (time + dt < SPIN_TIME) spins.set(team.id, time + dt); else spins.delete(team.id);
          moving = true;
        }
        if (label) label.style.setProperty("--star", `${u * 9 + 6}px`);
        if (label) label.style.transform = `translate(${x.toFixed(2)}px, ${(y + u * 4.5 + 3).toFixed(2)}px) translateX(-50%)`;
      }
      for (const id of shown.keys()) if (!alive.has(id)) shown.delete(id);
      return moving;
    }

    function tick(now) {
      frame = 0;
      const dt = Math.min(.1, (now - last) / 1000 || 0);
      last = now;
      const goal = held || still.matches ? 0 : 1;
      speed += (goal - speed) * (1 - Math.exp(-dt * 5));
      if (goal === 0 && speed < .01) speed = 0;
      angle = (angle + dt * speed * Math.PI * 2 / TURN) % (Math.PI * 2);
      const moving = draw(dt);
      if (visible && (!still.matches || speed > 0 || moving)) frame = requestAnimationFrame(tick);
    }
    function wake() {
      if (frame || !visible || !w) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
    world.current = { wake };

    // a team can be pointed at or reached with the keyboard: the sky waits for it
    const hold = (event) => {
      const id = event.target.closest?.(".orbit-team")?.dataset.team ?? null;
      if (id && id !== touched && !still.matches && !spins.has(id)) spins.set(id, 0);
      touched = id; held = !!id; wake();
    };
    const release = () => { touched = null; held = false; wake(); };
    const refit = () => { measure(); wake(); };
    if (still.matches) speed = 0;
    measure();
    wake();
    document.fonts?.ready.then(refit);
    el.addEventListener("pointerover", hold);
    el.addEventListener("pointerleave", release);
    el.addEventListener("focusin", hold);
    el.addEventListener("focusout", release);
    still.addEventListener("change", wake);
    const fit = new ResizeObserver(refit);
    fit.observe(el);
    const theme = new MutationObserver(refit);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    const sight = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; wake(); });
    sight.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      world.current = null;
      el.removeEventListener("pointerover", hold);
      el.removeEventListener("pointerleave", release);
      el.removeEventListener("focusin", hold);
      el.removeEventListener("focusout", release);
      still.removeEventListener("change", wake);
      fit.disconnect(); theme.disconnect(); sight.disconnect();
    };
  }, []);

  return (
    <div ref={stage} className="orbit-stage">
      <canvas ref={canvas} aria-hidden="true" />
      {ranking.map((team, index) => {
        const { top, lit, mine, rank, tier } = teams[index];
        return (
          <button type="button" key={team.id} data-team={team.id} ref={(node) => { node ? labels.current.set(team.id, node) : labels.current.delete(team.id); }}
            className={"orbit-team" + (top ? " is-top" : "") + (lit ? ` orbit-rank-${tier}` : "") + (team.total || !started ? "" : " is-zero")}
            aria-pressed={selected === team.id} aria-label={`${started ? `رتبهٔ ${fa(rank)}، ` : ""}${team.name}، ${fa(team.total)} امتیاز`}
            onClick={() => setSelected((id) => (id === team.id ? null : team.id))}>
            <b>{fa(team.total)}</b>
            <span>{started && `${fa(rank)}. `}<bdi>{team.name}</bdi>{mine ? " (تو)" : ""}</span>
          </button>
        );
      })}
      {chosen?.scores && (
        <div className="orbit-card" role="status">
          <b><bdi>{chosen.name}</bdi></b>
          <ul>
            {problemIds.map((id) => (
              <li key={id} className={chosen.scores[id] === 100 ? "is-solved" : chosen.scores[id] === undefined ? "is-empty" : ""}>
                <span>{id}</span>{pointsOf(chosen.scores[id])}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
