"use client";
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { api, fa, time } from "../../../shared/ui";
import { labels } from "../domain/verdicts.mjs";
import { sampleSource } from "../samples";

// A team's submissions as constellations. Every problem is a small planet on the
// horizon and every attempt a star on the way up from it, oldest at the bottom.
// The accepted one lights the big star at the top.
const GOLD = "#ffc83d", RED = "#ff4160", BLUE = "#3faaff", INK = "#f4f2fa";
// Shooting stars come as they like: alone, in twos and threes or a small shower,
// close together or one after another, from anywhere, to either side.
const between = (low, high) => low + Math.random() * (high - low);
export function shower(clock, w, h) {
  const luck = Math.random(), count = luck < .4 ? 1 : luck < .68 ? 2 : luck < .87 ? 3 : 4 + Math.floor(Math.random() * 2);
  const together = Math.random() < .5, side = Math.random() < .7 ? 1 : -1, fall = between(.26, .55);
  let from = clock;
  const comets = Array.from({ length: count }, (_, i) => {
    if (i) from += together ? between(.05, .3) : between(.6, 1.7);
    const x = between(-.08, .72) * w;
    return { from, x: side > 0 ? x : w - x, y: between(0, .42) * h, side, fall: fall + between(-.03, .03), long: Math.round(between(16, 40)), pace: between(420, 820), life: between(1.2, 2.1) };
  });
  return { comets, next: from + between(1.2, 6.5) };
}
// "land" is the planet that hides whatever falls behind it
export function paintComets(ctx, comets, clock, land) {
  for (const { from, x, y, side, fall, long, pace, life: span } of comets) {
    const age = clock - from;
    if (age < 0) continue;
    const life = Math.min(1, age * 5) * Math.min(1, (span - age) * 2.2);
    for (let i = 0; i < long; i++) {
      const way = age * pace - i * 9;
      if (way < 0) break;
      const size = i < 3 ? 6 : i < 9 ? 5 : i < 18 ? 4 : 3, yy = Math.round(y + way * fall), xx = Math.round(x + way * .92 * side);
      if (Math.hypot(xx - land.cx, yy - land.cy) < land.radius) continue;
      ctx.globalAlpha = life * (1 - i / long);
      ctx.fillStyle = i < 2 ? "#fff" : i < 12 ? "#e6efff" : "#9fc4ff";
      ctx.fillRect(xx, yy, size, size);
    }
  }
}
const RISE = 1.5; // seconds for the light to climb from a planet to its star
const STAR = ["....#....", "....#....", "...###...", "..#####..", "#########", "..#####..", "...###...", "....#....", "....#...."];
const PLUS = [".#.", "###", ".#."];
const LETTERS = {
  A: ".###. #...# #...# ##### #...# #...# #...#", B: "####. #...# #...# ####. #...# #...# ####.", C: ".#### #.... #.... #.... #.... #.... .####",
  D: "####. #...# #...# #...# #...# #...# ####.", E: "##### #.... #.... ####. #.... #.... #####", F: "##### #.... #.... ####. #.... #.... #....",
  G: ".#### #.... #.... #..## #...# #...# .####", H: "#...# #...# #...# ##### #...# #...# #...#", I: "##### ..#.. ..#.. ..#.. ..#.. ..#.. #####",
  J: "..### ...#. ...#. ...#. ...#. #..#. .##..",
};
// body, shade and light of a planet
const TONES = {
  done: ["#ffc83d", "#d98f12", "#ffe79a", GOLD], wait: ["#3f9df0", "#1e5f9f", "#a5d6ff", BLUE],
  tried: ["#b9b1c9", "#756c88", "#ece7f6", INK], none: ["#3b3548", "#28232f", "#4c455c", "#827a94"],
};
const CRATERS = ["-4,3", "4,-3", "5,2", "-1,-6", "2,6"];
export const passed = (s) => s.status === "accepted" || s.score === 100;
export const waiting = (s) => s.status === "queued" || s.status === "judging";
const ORDINALS = ["اول", "دوم", "سوم", "چهارم", "پنجم", "ششم", "هفتم", "هشتم", "نهم", "دهم"];
const nth = (n) => (ORDINALS[n - 1] ? `تلاش ${ORDINALS[n - 1]}` : `تلاش ${fa(n)}`);

function constellations(problemIds, history) {
  return problemIds.map((id) => {
    const all = history.filter((s) => s.problem_id === id).sort((a, b) => a.created_at - b.created_at).map((s, index) => ({ s, nth: index + 1 }));
    const first = all.findIndex(({ s }) => passed(s));
    const path = first < 0 ? all : all.slice(0, first + 1), after = first < 0 ? [] : all.slice(first + 1);
    const mood = first >= 0 ? "done" : all.some(({ s }) => waiting(s)) ? "wait" : all.length ? "tried" : "none";
    return { id, path, after, mood };
  });
}

export function dice(seed) {
  return () => (seed = seed * 16807 % 2147483647) / 2147483647;
}

// a smooth line through the points, cut into even steps
function trail(points, gap) {
  const knots = [points[0], ...points, points.at(-1)], dots = [];
  let last = points[0], run = 0;
  for (let i = 1; i < knots.length - 2; i++) {
    for (let t = .02; t <= 1; t += .02) {
      const at = (k) => .5 * (2 * knots[i][k] + (knots[i + 1][k] - knots[i - 1][k]) * t
        + (2 * knots[i - 1][k] - 5 * knots[i][k] + 4 * knots[i + 1][k] - knots[i + 2][k]) * t * t
        + (3 * knots[i][k] - knots[i - 1][k] - 3 * knots[i + 1][k] + knots[i + 2][k]) * t ** 3);
      const spot = [at(0), at(1)];
      run += Math.hypot(spot[0] - last[0], spot[1] - last[1]);
      last = spot;
      if (run >= gap) { run -= gap; dots.push(spot); }
    }
  }
  return dots;
}

// where everything stands on a stage of w by h
function arrange(sky, w, h) {
  const count = sky.length, k = Math.min(1.12, Math.max(.62, h / 784)), top = 452 * k;
  let x = w * .4, radius = 1, half = 0;
  for (let i = 0; i < 6; i++) {
    radius = x * x / (2 * Math.min(59 * k, x * .08)); // narrow screens get a flatter horizon
    half = Math.asin(x / radius);
    x = w * .428 * radius / (radius + top);
  }
  const cx = w / 2, cy = h - 146 * k + radius;
  const at = (angle, height) => [cx + (radius + height) * Math.sin(angle), cy - (radius + height) * Math.cos(angle)];
  const room = count > 1 ? 2 * x / (count - 1) : w / 2, q = Math.min(k, room / 112); // size of the pixel things
  const lift = 42 * q + 4, big = Math.max(2.4, 9 * q);
  const problems = sky.map((problem, i) => {
    const angle = count > 1 ? half * (2 * i / (count - 1) - 1) : 0;
    const { path, after, mood } = problem, n = path.length, done = mood === "done";
    const step = done ? (top - lift) / n : Math.min(118 * k, (top - lift) / (n + 1));
    const small = Math.max(2, Math.min(4 * q, step / 9));
    const points = [at(angle, lift)], stars = [];
    path.forEach(({ s, nth: turn }, j) => {
      const ok = passed(s), sway = ok ? 0 : (j % 2 ? -1 : 1) * (24 + (i * 7 + j * 5) % 12) * q;
      const [px, py] = at(angle, lift + (j + 1) * step);
      points.push([px + sway, py]);
      stars.push({ s, turn, x: px + sway, y: py, kind: ok ? "done" : waiting(s) ? "wait" : "miss", u: ok ? big : waiting(s) ? small * 1.25 : small });
    });
    const peak = at(angle, top);
    // whatever was sent after the accepted one circles the big star
    after.forEach(({ s, nth: turn }, j) => {
      const ring = 58 + 26 * Math.floor(j / 8), a = (j % 8) / 8 * Math.PI * 2 + .4;
      stars.push({ s, turn, x: peak[0] + ring * q * Math.cos(a), y: peak[1] + ring * q * Math.sin(a), kind: passed(s) ? "again" : waiting(s) ? "wait" : "miss", u: Math.max(2, 2.6 * q), moon: true });
    });
    return { ...problem, angle, peak, stars, dots: n ? trail(points, Math.max(7, 12 * q)) : [], end: points.at(-1), planet: at(angle, 4 * q), name: at(angle, -60 * q) };
  });
  return { w, h, k, q, cx, cy, radius, big, problems };
}

function pixels(ctx, rows, x, y, u, color) {
  const left = x - rows[0].length * u / 2, top = y - rows.length * u / 2;
  ctx.fillStyle = color;
  ctx.beginPath(); // one shape, or fractional screen scales show seams between the rows
  rows.forEach((line, j) => {
    for (let i = 0; i < line.length; i++) {
      if (line[i] !== "#") continue;
      let end = i;
      while (line[end + 1] === "#") end++;
      ctx.rect(left + i * u, top + j * u, (end - i + 1) * u, u + .3);
      i = end;
    }
  });
  ctx.fill();
}
export function glow(ctx, x, y, r, color, strength) {
  const light = ctx.createRadialGradient(x, y, 0, x, y, r), hex = (a) => color + Math.round(a * 255).toString(16).padStart(2, "0");
  light.addColorStop(0, hex(strength)); light.addColorStop(.45, hex(strength * .28)); light.addColorStop(1, hex(0));
  ctx.fillStyle = light;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
const shining = (ctx, x, y, u, color, heart) => {
  const px = Math.round(x - 4.5 * u) + 4.5 * u, py = Math.round(y - 4.5 * u) + 4.5 * u;
  pixels(ctx, STAR, px, py, u, color);
  pixels(ctx, PLUS, px, py, u, heart);
};

// a planet around 0,0 in pixels of size u, and the letter under it
export function paintPlanet(ctx, mood, u) {
  const tone = TONES[mood];
  for (let y = -7; y <= 7; y++) for (let x = -7; x <= 7; x++) {
    const d = x * x + y * y, sun = (x + 3) ** 2 + (y + 3) ** 2;
    if (d > 54) continue;
    ctx.fillStyle = CRATERS.includes(`${x},${y}`) || sun > 58 ? tone[1] : sun < 14 && d > 26 ? tone[2] : tone[0];
    ctx.fillRect((x - .5) * u, (y - .5) * u, u + .7, u + .7);
  }
}
// the ring of a solved problem's planet
export function paintRing(ctx, q, turn) {
  ctx.fillStyle = "#fff0bd";
  for (let i = 0; i < 40; i++) {
    const a = i / 40 * Math.PI * 2 + turn, x = 54 * q * Math.cos(a), y = 13 * q * Math.sin(a);
    if (y < 0 && Math.abs(x) < 34 * q) continue;
    const s = Math.max(2, 4.4 * q);
    ctx.fillRect(x - s / 2, y - s / 2, s, s);
  }
}
export function paintLetter(ctx, id, mood, q) {
  const color = TONES[mood][3];
  if (LETTERS[id]) { pixels(ctx, LETTERS[id].split(" "), 0, 0, Math.max(2, 4.6 * q), color); return; }
  ctx.fillStyle = color; ctx.font = `900 ${Math.max(14, 34 * q)}px YekanBakh, Tahoma`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(id, 0, 0);
}
export function paintHorizon(ctx, w, h, cx, cy, radius, depth) {
  // the air over the horizon, in the colours of the logo
  const rim = ctx.createLinearGradient(0, 0, w, 0);
  [[0, BLUE], [.3, "#7f8cff"], [.52, RED], [.8, GOLD], [1, GOLD]].forEach(([at, color]) => rim.addColorStop(at, color));
  const air = document.createElement("canvas"), mist = air.getContext("2d");
  air.width = Math.ceil(w / 2); air.height = Math.ceil(h / 2);
  mist.scale(.5, .5);
  const fade = mist.createRadialGradient(cx, cy, radius, cx, cy, radius + depth);
  [[0, .5], [.155, .19], [.48, .05], [1, 0]].forEach(([at, a]) => fade.addColorStop(at, `rgba(255,255,255,${a})`));
  mist.fillStyle = fade; mist.fillRect(0, 0, w, h);
  mist.globalCompositeOperation = "source-in";
  mist.fillStyle = rim; mist.fillRect(0, 0, w, h);
  ctx.drawImage(air, 0, 0, w, h);
  const land = ctx.createLinearGradient(0, cy - radius, 0, h);
  land.addColorStop(0, "#1b1724"); land.addColorStop(1, "#0c0b10");
  ctx.beginPath(); ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = land; ctx.fill();
  ctx.strokeStyle = rim; ctx.lineWidth = 3; ctx.stroke();
}

// everything that never moves is painted once, on its own canvas
function backdrop(plan, dpr) {
  const { w, h, k, q, cx, cy, radius, problems } = plan;
  const canvas = document.createElement("canvas"), ctx = canvas.getContext("2d"), random = dice(11);
  canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
  ctx.scale(dpr, dpr);
  for (let i = 0; i < w * h / 3200; i++) { // dust, most of it in a milky band
    const x = random() * w, y = i % 3 ? h * .58 - (x - w * .2) * .26 + (random() + random() + random() - 1.5) * h * .24 : random() * h, b = random();
    if (y < 112 && x > w * .7) continue; // the title stands there
    ctx.globalAlpha = .1 + .5 * b * b;
    ctx.fillStyle = i % 5 ? "#fff" : "#b9c8ff";
    ctx.fillRect(Math.round(x), Math.round(y), i % 7 ? 2 : 3, i % 7 ? 2 : 3);
  }
  ctx.globalAlpha = 1;
  paintHorizon(ctx, w, h, cx, cy, radius, 230 * k);

  for (const { id, mood, angle, planet, name, peak, end, dots, path } of problems) {
    const tone = TONES[mood];
    if (mood !== "done") { // the way that is still ahead
      const from = path.length ? end : planet, far = Math.hypot(peak[0] - from[0], peak[1] - from[1]);
      ctx.fillStyle = "#fff"; ctx.globalAlpha = .2;
      for (let d = path.length ? 26 * k : 56 * q; d < far - 24 * q; d += 22 * k) ctx.fillRect(Math.round(from[0] + (peak[0] - from[0]) * d / far - 1.5), Math.round(from[1] + (peak[1] - from[1]) * d / far - 1.5), 3, 3);
      ctx.globalAlpha = 1;
      pixels(ctx, STAR, Math.round(peak[0]), Math.round(peak[1]), Math.max(1.6, 4 * q), "#302d36");
    }
    if (mood === "tried" || mood === "wait") dots.forEach(([x, y], j) => {
      ctx.globalAlpha = .15 + .4 * j / dots.length;
      ctx.fillStyle = tone[3];
      const s = Math.max(3, 5 * q);
      ctx.fillRect(Math.round(x - s / 2), Math.round(y - s / 2), s, s);
    });
    ctx.globalAlpha = 1;
    if (mood === "done" || mood === "wait") glow(ctx, planet[0], planet[1], 80 * q, tone[3], .5);
    ctx.save();
    ctx.translate(planet[0], planet[1]); ctx.rotate(angle);
    paintPlanet(ctx, mood, 4.6 * q);
    ctx.restore();
    ctx.save();
    ctx.translate(name[0], name[1]); ctx.rotate(angle);
    paintLetter(ctx, id, mood, q);
    ctx.restore();
  }
  return canvas;
}

function firstLines(source) {
  const lines = String(source || "").replace(/\t/g, "  ").split("\n").filter((line) => line.trim() && !/^\s*(#include|#define|using |import |from \w+ import|package |\/\/|#!)/.test(line));
  return lines.slice(0, 4).join("\n");
}

export function SubmissionSky({ history, problemIds, showSource, children }) {
  const stage = useRef(null), canvas = useRef(null), marks = useRef(new Map()), world = useRef(null);
  const [selected, setSelected] = useState(null), [place, setPlace] = useState(null), [code, setCode] = useState({});
  const sky = constellations(problemIds, history);
  const stars = sky.flatMap(({ id, path, after }) => [...path, ...after].map((star) => ({ ...star, problem: id })));
  const chosen = stars.find(({ s }) => s.id === selected);
  const key = JSON.stringify([problemIds, history.map((s) => [s.id, s.problem_id, s.status, s.score])]);
  const scene = useRef(null);
  useLayoutEffect(() => { scene.current = { sky, selected }; });
  useLayoutEffect(() => { world.current?.rebuild(); }, [key]);
  useLayoutEffect(() => { world.current?.wake(); setPlace(selected ? world.current?.beside(selected) : null); }, [selected, key]);

  useEffect(() => {
    if (!selected) return;
    let active = true;
    Promise.resolve(sampleSource(selected) ?? api("/api/source/" + selected)).then((row) => { if (active) setCode({ id: selected, text: firstLines(row.source) }); }, () => {});
    const close = (event) => { if (event.key === "Escape") setSelected(null); };
    addEventListener("keydown", close);
    return () => { active = false; removeEventListener("keydown", close); };
  }, [selected]);

  useEffect(() => {
    const el = stage.current, ctx = canvas.current.getContext("2d");
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const lit = new Map(); // how far the light has climbed for each solved problem, in seconds
    let plan = null, ground = null, dpr = 1, clock = 0, frame = 0, last = 0, visible = true, pointed = null, twinkles = [], comets = [], next = 1.2;

    function rebuild() {
      const width = document.documentElement.clientWidth, side = (width - el.parentElement.clientWidth) / 2;
      el.style.width = width + "px";
      el.style.marginInline = -side + "px";
      const w = width, h = el.clientHeight;
      if (!w || !h) return;
      dpr = Math.min(2, devicePixelRatio || 1);
      canvas.current.width = Math.round(w * dpr); canvas.current.height = Math.round(h * dpr);
      plan = arrange(scene.current.sky, w, h);
      ground = backdrop(plan, dpr);
      const spots = dice(23);
      twinkles = Array.from({ length: Math.round(w / 26) }, () => [Math.round(spots() * w), Math.round(spots() * h * .8), spots() * 6.28, .6 + spots(), spots() < .2 ? 3 : 2]);
      let order = 0;
      for (const { id, mood } of plan.problems) {
        if (mood !== "done") lit.delete(id);
        else if (!lit.has(id)) lit.set(id, still.matches ? RISE : -.12 * order++);
      }
      for (const { stars: list } of plan.problems) for (const star of list) {
        const mark = marks.current.get(star.s.id);
        if (!mark) continue;
        const size = Math.max(24, star.u * 9 + 6);
        mark.style.width = mark.style.height = size + "px";
        mark.style.transform = `translate(${(star.x - size / 2).toFixed(1)}px, ${(star.y - size / 2).toFixed(1)}px)`;
      }
      wake();
    }
    // the card goes to the side of the star that has room
    function beside(id) {
      const star = plan?.problems.flatMap((problem) => problem.stars).find((one) => one.s.id === id);
      if (!star) return null;
      const width = 268, away = star.u * 4.5 + 34, right = star.x + away + width < plan.w - 16;
      return { left: Math.max(12, right ? star.x + away : star.x - away - width), top: Math.min(plan.h - 262, Math.max(100, star.y - 100)) };
    }

    function ringOf(x, y, r, color, alpha, turn) {
      const n = Math.max(8, Math.round(r / 2.1));
      ctx.fillStyle = color; ctx.globalAlpha = alpha;
      for (let i = 0; i < n; i++) {
        const a = i / n * Math.PI * 2 + turn;
        ctx.fillRect(Math.round(x + r * Math.cos(a) - 2), Math.round(y + r * Math.sin(a) - 2), 4, 4);
      }
    }

    function draw(dt) {
      const { w, h, q, problems } = plan, calm = still.matches;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, canvas.current.width, canvas.current.height);
      ctx.drawImage(ground, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = "#fff";
      for (const [x, y, phase, pace, size] of twinkles) {
        if (Math.hypot(x - plan.cx, y - plan.cy) < plan.radius + 4 || (y < 112 && x > w * .7)) continue;
        ctx.globalAlpha = .75 * (.5 + .5 * Math.sin(clock * pace * 2 + phase)) ** 2;
        ctx.fillRect(x, y, size, size);
      }
      if (!calm) {
        if (clock > next) {
          const more = shower(clock, w, h);
          comets.push(...more.comets);
          next = more.next;
        }
        comets = comets.filter((comet) => clock - comet.from < comet.life);
        paintComets(ctx, comets, clock, plan);
      }
      for (const { id, mood, dots, stars: list, planet, angle, peak } of problems) {
        let reach = 1, bloom = 1;
        if (mood === "done") {
          const spent = calm ? RISE * 2 : (lit.get(id) ?? 0) + dt;
          lit.set(id, spent);
          reach = Math.min(1, Math.max(0, spent / RISE)); reach = 1 - (1 - reach) ** 2;
          bloom = Math.min(1, Math.max(0, (spent - RISE * .85) / .45));
          const size = Math.max(3, 5 * q), head = reach * dots.length;
          ctx.fillStyle = GOLD;
          dots.forEach(([x, y], i) => {
            const near = reach < 1 ? Math.max(0, 1 - Math.abs(head - i) / 7) : 0;
            ctx.globalAlpha = i > head ? .1 : Math.min(1, .25 + .7 * i / dots.length + near);
            const s = size + (near > .5 ? 2 : 0);
            ctx.fillRect(Math.round(x - s / 2), Math.round(y - s / 2), s, s);
          });
          // its ring turns slowly
          ctx.save();
          ctx.globalAlpha = Math.max(.25, bloom);
          ctx.translate(planet[0], planet[1]); ctx.rotate(angle - .24);
          paintRing(ctx, q, clock * .12);
          ctx.restore();
        }
        for (const star of list) {
          const { x, y, u, kind } = star;
          ctx.globalAlpha = 1;
          if (kind === "done") {
            if (bloom < 1) pixels(ctx, STAR, Math.round(peak[0]), Math.round(peak[1]), Math.max(1.6, 4 * q), "#302d36");
            if (bloom <= 0) continue;
            const swell = bloom < 1 ? .5 + .65 * Math.sin(bloom * Math.PI * .6) / Math.sin(Math.PI * .6) * .77 : 1, breath = calm ? 1 : .92 + .08 * Math.sin(clock * 1.3 + x);
            ctx.globalAlpha = bloom;
            glow(ctx, x, y, 128 * q * (1 + .5 * (1 - bloom)), GOLD, .5 * breath);
            shining(ctx, x, y, u * swell, GOLD, "#fff3c9");
            const wink = calm ? 1 : .5 + .5 * Math.sin(clock * 2.1 + x);
            ctx.globalAlpha = bloom * (.35 + .6 * wink);
            pixels(ctx, PLUS, Math.round(x + 52 * q), Math.round(y - 40 * q), 3 * q, "#ffe08a");
            ctx.globalAlpha = bloom * (.85 - .5 * wink);
            pixels(ctx, PLUS, Math.round(x - 47 * q), Math.round(y + 43 * q), 2.4 * q, "#ffe08a");
          } else if (kind === "wait") {
            glow(ctx, x, y, 90 * q, BLUE, .6);
            for (let i = 0; i < 3; i++) {
              const f = calm ? (i + 1) / 4 : (clock / 2.4 + i / 3) % 1;
              ringOf(x, y, (20 + 54 * f) * Math.max(.6, q), BLUE, .9 * (1 - f), i);
            }
            ctx.globalAlpha = 1;
            shining(ctx, x, y, u, BLUE, "#dff0ff");
          } else if (kind === "again") shining(ctx, x, y, u, GOLD, "#fff3c9");
          else {
            glow(ctx, x, y, u * 10, RED, .42);
            shining(ctx, x, y, u, RED, "#ffc2cc");
          }
          if (star.s.id === scene.current.selected || star.s.id === pointed) ringOf(x, y, u * 4.5 + 13, "#fff", 1, calm ? 0 : clock * .4);
        }
      }
      ctx.globalAlpha = 1;
    }

    function tick(now) {
      frame = 0;
      const dt = Math.min(.1, (now - last) / 1000 || 0);
      last = now;
      if (!still.matches) clock += dt;
      draw(dt);
      if (visible && !still.matches) frame = requestAnimationFrame(tick);
    }
    function wake() {
      if (frame || !visible || !plan) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
    world.current = { rebuild, wake, beside };

    const point = (event) => { pointed = event.type === "pointerleave" || event.type === "focusout" ? null : event.target.closest?.(".sky-star")?.dataset.id ?? null; wake(); };
    const events = ["pointerover", "pointerleave", "focusin", "focusout"];
    events.forEach((name) => el.addEventListener(name, point));
    rebuild();
    document.fonts?.ready.then(rebuild);
    still.addEventListener("change", rebuild);
    const refit = () => { rebuild(); setSelected(null); };
    let size = "";
    const fit = new ResizeObserver(() => {
      const seen = `${document.documentElement.clientWidth},${el.clientHeight}`;
      if (size && size !== seen) refit();
      size = seen;
    });
    fit.observe(el); fit.observe(el.parentElement);
    const sight = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; wake(); });
    sight.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      world.current = null;
      events.forEach((name) => el.removeEventListener(name, point));
      still.removeEventListener("change", rebuild);
      fit.disconnect(); sight.disconnect();
    };
  }, []);

  return (
    <div ref={stage} className="sky-stage" onClick={(event) => { if (event.target === canvas.current) setSelected(null); }}>
      <canvas ref={canvas} aria-hidden="true" />
      <div className="sky-title">{children}</div>
      {stars.map(({ s, problem, nth: turn }) => (
        <button type="button" key={s.id} data-id={s.id} className="sky-star" aria-pressed={selected === s.id}
          ref={(node) => { node ? marks.current.set(s.id, node) : marks.current.delete(s.id); }}
          aria-label={`مسئلهٔ ${problem}، ${nth(turn)}، ${labels[s.status] || s.status}`}
          onClick={() => setSelected((id) => (id === s.id ? null : s.id))} />
      ))}
      {chosen && place && (
        <div className="sky-card" role="status" style={place}>
          <b className={passed(chosen.s) ? "is-done" : waiting(chosen.s) ? "is-waiting" : ""}>{labels[chosen.s.status] || chosen.s.status}</b>
          <p>مسئلهٔ <bdi>{chosen.problem}</bdi>، {nth(chosen.nth)}{chosen.s.sample ? "، نمونه" : chosen.s.is_practice ? "، تمرینی" : ""}</p>
          <p><bdi>{chosen.s.submitted_by}</bdi>، <bdi>{chosen.s.language}</bdi>، ساعت {time(chosen.s.created_at)}</p>
          <pre dir="ltr">{code.id === selected ? code.text : ""}</pre>
          <button type="button" onClick={() => showSource(selected)}>مشاهدهٔ کد</button>
        </div>
      )}
    </div>
  );
}
