import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { fa, time } from "../../../shared/ui";
import { formatContestDuration } from "../../contest/domain/time.mjs";
import { labels } from "../../submissions/domain/verdicts.mjs";
import { dice, glow, paintComets, paintHorizon, passed, shower, waiting } from "../../submissions/presentation/SubmissionSky";
import { skySamples } from "../skySamples";
import { useContestSubmissions } from "./useContestSubmissions";

// The whole contest in one look: its time is the horizon, every submission a
// star over the minute it came in (the more tests passed, the higher), every
// team a small town on the planet that lights up while the team is online, and
// the judge a satellite. The numbers and lists below say the same in words.
const GOLD = "#ffc83d", RED = "#ff4160", BLUE = "#3faaff";
const STAR = ["....#....", "....#....", "...###...", "..#####..", "#########", "..#####..", "...###...", "....#....", "....#...."];
const SPARK = ["..#..", "..#..", "#####", "..#..", "..#.."];
const PLUS = [".#.", "###", ".#."];
const TOWNS = [
  ["....#......", "...###.....", "..#####.###", "..#o#o#.#o#", "..#####.###", "..#o#o#.#o#", "###########"],
  [".......#...", ".###..###..", ".#o#..#o#..", ".###.#####.", ".#o#.#o#o#.", ".###.#####.", "###########"],
  ["..#........", "..#...####.", ".###..#oo#.", ".#o#..####.", ".####.#oo#.", ".#o##.####.", "###########"],
];
const PROBE = ["bbbb...ww...bbbb", "bbbb..wwww..bbbb", "bbbbwwwggwwwbbbb", "bbbb..wwww..bbbb", "bbbb...ww...bbbb", ".......ww.......", "......wwww......"];
const INTRO = 2.4; // seconds for the sun to ride from the start to now
const TRIP = 10; // seconds the satellite is away after a click
const clockText = (n) => new Date(n).toLocaleTimeString("fa-IR", { timeZone: "Asia/Tehran", hour: "2-digit", minute: "2-digit" });

function art(ctx, rows, x, y, u, colors) {
  const left = Math.round(x - rows[0].length * u / 2), top = Math.round(y - rows.length * u / 2);
  rows.forEach((row, j) => [...row].forEach((c, i) => {
    if (!colors[c]) return;
    ctx.fillStyle = colors[c];
    ctx.fillRect(left + i * u, top + j * u, u, u);
  }));
}

// where everything stands on a stage of w by h
function arrange({ teams, rows, start, end, problemIds }, w, h) {
  const narrow = w < 900, crest = h - (narrow ? 236 : 238), sag = Math.min(74, w * .05), radius = (w / 2) ** 2 / (2 * sag);
  const cx = w / 2, cy = crest + radius, half = Math.asin((w / 2 - (narrow ? 26 : 72)) / radius);
  const at = (part, height) => {
    const a = half * (2 * part - 1);
    return [cx + (radius + height) * Math.sin(a), cy - (radius + height) * Math.cos(a)];
  };
  const when = (t) => Math.max(0, Math.min(1, (t - start) / (end - start)));
  const room = Math.min(1, (crest + sag * .5 - (narrow ? 262 : 234)) / 262), size = narrow ? 2 : 3;
  const stars = rows.map((s) => {
    const kind = passed(s) ? "right" : waiting(s) ? "wait" : "wrong", row = Math.max(0, problemIds.indexOf(s.problem_id)) / Math.max(1, problemIds.length - 1);
    const height = (kind === "right" ? 176 + 85 * row : kind === "wait" ? 176 : 34 + 126 * (s.passed ?? 0) / (s.total || 1)) * room, part = when(s.created_at);
    const [x, y] = at(part, height);
    return { s, kind, part, height, x, y };
  }).sort((a, b) => a.part - b.part);
  const lines = narrow ? 2 : 1, perLine = Math.ceil(teams.length / lines);
  const gap = at(1 / perLine, 0)[0] - at(0, 0)[0], u = Math.max(1, Math.min(5, Math.floor(gap / 13)));
  const towns = teams.map((team, i) => {
    const [x, y] = at((i % perLine + .5) / perLine, narrow ? -62 - 44 * Math.floor(i / perLine) : -98);
    return { team, x, y, art: TOWNS[i % 3] };
  });
  return { w, h, narrow, crest, radius, cx, cy, at, when, stars, towns, u, size, named: gap >= 62, gap, shine: Math.min(1, 36 / Math.max(1, stars.filter(({ kind }) => kind === "right").length)), probe: narrow ? [48, 214, 3] : [w * .15, 170, 5] };
}

// The satellite's round trip: up from its place, a loop in the open sky, once
// around the sun, down behind the planet, and home from the other side.
// Returns points with the distance travelled; "behind" ones are hidden by the planet.
function journey({ w, narrow, crest, cx, cy, radius, probe: [px, py] }, [sx, sy]) {
  const loop = narrow ? 38 : 66, ring = narrow ? 48 : 90, mx = w * .44, my = crest * (narrow ? .6 : .42);
  const land = (x) => cy - Math.sqrt(radius ** 2 - (Math.min(w, x) - cx) ** 2);
  const path = [];
  let far = 0;
  const add = (x, y, behind = false) => {
    const old = path.at(-1);
    if (old) far += old.gap ?? Math.hypot(x - old.x, y - old.y);
    path.push({ x, y, far, behind });
  };
  // from a to b, leaving along u and arriving along v
  const curve = (a, u, b, v, behind) => {
    for (let i = 0; i <= 60; i++) {
      const t = i / 60, r = 1 - t, [x, y] = [0, 1].map((n) => r ** 3 * a[n] + 3 * r * r * t * (a[n] + u[n]) + 3 * r * t * t * (b[n] - v[n]) + t ** 3 * b[n]);
      add(x, y, behind);
    }
  };
  // a full turn, or part of one, that starts at an angle
  const turn = (x, y, size, from, way, steps = 60) => {
    for (let i = 1; i < steps; i++) add(x + size * Math.cos(from + way * i * Math.PI / 30), y + size * Math.sin(from + way * i * Math.PI / 30));
  };
  const reach = Math.max(ring, Math.abs(sx - mx) * .5), exit = sx + ring * 2.1, rise = Math.min(px * .3, 60);
  if (narrow) { // no room for a wide bend: a small arch first, then down to the loop
    curve([px, py], [0, -8], [px, py - 24], [0, -8]);
    turn(px + 28, py - 24, 28, Math.PI, 1, 30);
    curve([px + 56, py - 24], [0, 80], [mx, my + loop], [50, 0]);
  } else curve([px, py], [0, -130], [mx, my + loop], [(mx - px) * .6, 0]);
  turn(mx, my, loop, Math.PI / 2, -1);
  curve([mx, my + loop], [reach, 0], [sx, sy - ring], [reach, 0]);
  turn(sx, sy, ring, -Math.PI / 2, 1);
  curve([sx, sy - ring], [ring * 1.3, 0], [exit, land(exit) + 70], [0, ring * 1.3], true);
  path.at(-1).gap = 60; // the part nobody sees, on the far side
  curve([rise, land(rise) + 70], [0, -120], [px, py], [0, narrow ? -90 : -130], true);
  return path;
}

// the place on the path after a distance, with the direction of flight
function along(path, far) {
  let low = 0, high = path.length - 1;
  while (high - low > 1) { const mid = (low + high) >> 1; if (path[mid].far <= far) low = mid; else high = mid; }
  const a = path[low], b = path[high], t = Math.min(1, (far - a.far) / (b.far - a.far || 1));
  if (a.gap) return null;
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, turn: Math.atan2(b.y - a.y, b.x - a.x) + Math.PI / 2, behind: a.behind };
}

function paintStar(ctx, plan, { kind, part, height, x, y }) {
  const { size } = plan;
  if (kind === "wait") return; // still moving, see draw()
  if (kind === "wrong") {
    glow(ctx, x, y, size * 7, RED, .4);
    art(ctx, SPARK, x, y, size, { "#": RED });
    return;
  }
  ctx.fillStyle = GOLD;
  for (let d = 26; d < height - 24; d += 12) {
    const [px, py] = plan.at(part, d);
    ctx.globalAlpha = .05 + .26 * d / height;
    ctx.fillRect(Math.round(px) - 1, Math.round(py) - 1, 2, 2);
  }
  ctx.globalAlpha = 1;
  glow(ctx, x, y, size * 16, GOLD, .42 * plan.shine);
  art(ctx, STAR, x, y, size, { "#": GOLD });
  art(ctx, PLUS, x, y, size, { "#": "#fff1c0" });
}

// everything that stands still is painted once, on its own canvas
function backdrop(plan, { presence, start, end, now }, dpr) {
  const { w, h, narrow, crest, cx, cy, radius, at, when } = plan;
  const canvas = document.createElement("canvas"), ctx = canvas.getContext("2d"), random = dice(23);
  canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
  ctx.scale(dpr, dpr);
  for (let i = 0; i < w * crest / 2600; i++) {
    const b = random(), x = random() * w, y = i % 3 ? crest * .62 - (x - w * .2) * .2 + (random() + random() + random() - 1.5) * crest * .5 : random() * crest;
    ctx.globalAlpha = .08 + .5 * b * b;
    ctx.fillStyle = i % 5 ? "#fff" : "#b9c8ff";
    ctx.fillRect(Math.round(x), Math.round(y), i % 9 ? 2 : 3, i % 9 ? 2 : 3);
  }
  ctx.globalAlpha = 1;
  paintHorizon(ctx, w, h, cx, cy, radius, narrow ? 140 : 210);

  // a dot for every five minutes, dim while it is still ahead
  const step = Math.max(3e5, (end - start) / 60), gone = when(now);
  for (let t = start; t <= end; t += step) {
    const [x, y] = at(when(t), -13);
    ctx.fillStyle = when(t) > gone ? "#57525f" : "#f4f2fa";
    ctx.fillRect(Math.round(x) - 1.5, Math.round(y) - 1.5, 3, 3);
  }
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  const HOUR = 36e5, marks = [];
  if (!narrow && end - start <= 9 * HOUR) for (let t = Math.ceil((start + HOUR / 2) / HOUR) * HOUR - HOUR / 2; t < end; t += HOUR) if (t - start > HOUR / 3 && end - t > HOUR / 3) marks.push(t); // Tehran is half an hour off UTC
  for (const t of marks) {
    const [x, y] = at(when(t), -13), [tx, ty] = at(when(t), -36);
    ctx.fillStyle = when(t) > gone ? "#57525f" : "#f4f2fa";
    ctx.fillRect(Math.round(x) - 1.5, Math.round(y) - 4, 3, 10);
    ctx.fillStyle = "#cfc9dc"; ctx.font = "700 14px YekanBakh, Tahoma";
    ctx.fillText(clockText(t), tx, ty);
  }
  ctx.fillStyle = "#cfc9dc"; ctx.font = `900 ${narrow ? 14 : 19}px YekanBakh, Tahoma`;
  for (const t of [start, end]) ctx.fillText(clockText(t), ...at(when(t), narrow ? -30 : -36));

  for (const { team, x, y, art: rows } of plan.towns) {
    const online = presence?.sessionsByTeam[team.id] > 0;
    if (online) glow(ctx, x, y + plan.u, plan.u * 13, GOLD, .34);
    art(ctx, rows, x, y, plan.u, online ? { "#": "#8d7bb8", o: "#ffe08a" } : { "#": "#312c3b", o: "#1a1720" });
    if (!plan.named) continue;
    ctx.fillStyle = online ? "#fff" : "#8b8497"; ctx.font = `700 ${plan.u > 4 ? 15 : 13}px YekanBakh, Tahoma`;
    ctx.fillText(team.name, x, y + plan.u * 3.5 + 19, plan.gap - 6);
  }
  return canvas;
}

function useNow(serverNow) {
  const [now, setNow] = useState(serverNow);
  useEffect(() => {
    const offset = serverNow - Date.now();
    setNow(serverNow);
    const timer = setInterval(() => setNow(Date.now() + offset), 1e4);
    return () => clearInterval(timer);
  }, [serverNow]);
  return now;
}

function Headline({ now, start, end, mode }) {
  if (now >= end) return <p>مسابقه <b>تمام شده</b> است</p>;
  if (now < start) return <p>{mode === "practice" ? "زمان تمرین است و " : ""}<b>{formatContestDuration(Math.ceil((start - now) / 6e4))}</b> تا شروع مسابقه مانده</p>;
  return <p><b>{formatContestDuration(Math.ceil((end - now) / 6e4))}</b> تا پایان مسابقه مانده</p>;
}

export function ContestSky({ state, judgeOnline, refreshToken, showSource, children }) {
  const { start, end, mode } = state.contest;
  const stage = useRef(null), canvas = useRef(null), world = useRef(null), scene = useRef(null);
  const [tip, setTip] = useState(null);
  const real = useContestSubmissions({ start, end, refreshToken });
  const realNow = useNow(state.serverNow);
  const samples = useMemo(() => skySamples(state), [state.me?.superAdmin, state.teams, state.problems, start, end]);
  const [chosen, setChosen] = useState(null); // true: samples, false: the real thing
  const sampled = !!samples && (chosen ?? real?.length === 0);
  const now = sampled ? samples.now : realNow, rows = sampled ? samples.rows : real ?? [], presence = sampled ? samples.presence : state.presence;
  const problemIds = state.problems.map(({ id }) => id), teams = state.teams;
  const key = JSON.stringify([sampled, start, end, Math.floor(now / 6e4), teams, presence?.sessionsByTeam, rows.map((s) => [s.id, s.status, s.passed, s.score])]);

  useLayoutEffect(() => { scene.current = { teams, rows, presence, start, end, now, problemIds, judgeOnline }; });
  useLayoutEffect(() => { world.current?.rebuild(); }, [key]);
  useLayoutEffect(() => { world.current?.wake(); }, [judgeOnline]);
  useLayoutEffect(() => { world.current?.replay(); setTip(null); }, [sampled, real === null]);

  useEffect(() => {
    const el = stage.current, ctx = canvas.current.getContext("2d"), still = matchMedia("(prefers-reduced-motion: reduce)");
    let plan = null, ground = null, dpr = 1, clock = 0, intro = 0, lit = 0, frame = 0, last = 0, visible = true, pointed = null, twinkles = [], comets = [], next = 3, trip = null, landed = -9;

    // stars join the still picture as the sun passes their minute
    function light(upTo) {
      const paper = ground.getContext("2d");
      while (lit < plan.stars.length && plan.stars[lit].part <= upTo) paintStar(paper, plan, plan.stars[lit++]);
    }
    const sunAt = () => {
      const t = still.matches ? 1 : Math.min(1, intro / INTRO);
      return plan.when(scene.current.now) * (1 - (1 - t) ** 3);
    };
    function rebuild() {
      // the body, not the window: a drawer or story that locks the scroll must not widen the sky
      const w = document.body.clientWidth, side = (w - el.parentElement.clientWidth) / 2;
      el.style.width = w + "px";
      el.style.marginInline = -side + "px";
      const h = el.clientHeight;
      if (!w || !h) return;
      dpr = Math.min(2, devicePixelRatio || 1);
      canvas.current.width = Math.round(w * dpr); canvas.current.height = Math.round(h * dpr);
      plan = arrange(scene.current, w, h);
      ground = backdrop(plan, scene.current, dpr);
      lit = 0;
      const spots = dice(31);
      twinkles = Array.from({ length: Math.round(w / 30) }, () => [Math.round(spots() * w), Math.round(spots() * plan.crest), spots() * 6.28, .6 + spots()]);
      wake();
    }
    function draw(dt) {
      const { w, h, at, narrow } = plan, calm = still.matches, sun = sunAt();
      intro += dt;
      light(intro >= INTRO || calm ? 1 : sun);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, canvas.current.width, canvas.current.height);
      ctx.drawImage(ground, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = "#fff";
      for (const [x, y, phase, pace] of twinkles) {
        ctx.globalAlpha = .7 * (.5 + .5 * Math.sin(clock * pace * 2 + phase)) ** 2;
        ctx.fillRect(x, y, 2, 2);
      }
      if (!calm) {
        if (clock > next) ({ next, comets } = ((more) => ({ next: more.next, comets: [...comets, ...more.comets] }))(shower(clock, w, h)));
        comets = comets.filter((comet) => clock - comet.from < comet.life);
        paintComets(ctx, comets, clock, plan);
      }
      ctx.globalAlpha = 1;
      for (const { kind, part, x, y } of plan.stars) {
        if (kind !== "wait" || part > sun + .001 && intro < INTRO) continue;
        const beat = calm ? .5 : clock / 1.6 % 1;
        glow(ctx, x, y, 34, BLUE, .5);
        ctx.fillStyle = BLUE; ctx.globalAlpha = .9 * (1 - beat);
        for (let i = 0; i < 12; i++) ctx.fillRect(Math.round(x + (10 + 20 * beat) * Math.cos(i * Math.PI / 6)) - 1, Math.round(y + (10 + 20 * beat) * Math.sin(i * Math.PI / 6)) - 1, 3, 3);
        ctx.globalAlpha = 1;
        art(ctx, SPARK, x, y, plan.size, { "#": "#9fd3ff" });
      }

      const on = scene.current.judgeOnline, [px, base, pu] = plan.probe, bob = calm ? 0 : 4 * Math.sin(clock * .9), py = base + bob;
      const colors = on ? { b: "#3f9df0", w: "#ece7f6", g: "#3ecb84" } : { b: "#3b3548", w: "#6d667d", g: RED };
      if (trip && clock - trip.from >= TRIP) { trip = null; landed = clock; }
      if (!trip) {
        const settle = calm ? 1 : Math.min(1, (clock - landed) / .7); // the beam comes back after a trip
        if (on) {
          const land = plan.cy - Math.sqrt(plan.radius ** 2 - (px - plan.cx) ** 2), length = land - py;
          ctx.fillStyle = BLUE;
          for (let d = pu * 7 + (calm ? 0 : clock * 26 % 13); d < length * settle - 6; d += 13) {
            ctx.globalAlpha = .6 - .45 * d / length;
            ctx.fillRect(px - 2, Math.round(py + d), 4, 4);
          }
          ctx.globalAlpha = 1;
          glow(ctx, px, py, pu * 18, BLUE, .4);
        }
        art(ctx, PROBE, px, py, pu, colors);
      }

      if (scene.current.now >= scene.current.start) {
        const [sx, sy] = at(sun, 2), breath = calm ? 1 : 1 + .06 * Math.sin(clock * 1.7), u = narrow ? 4 : 6;
        glow(ctx, sx, sy, u * 20 * breath, "#ffd76a", .75);
        art(ctx, STAR, sx, sy, u, { "#": "#ffe08a" });
        art(ctx, SPARK, sx, sy, u, { "#": "#fff" });
        if (scene.current.now < scene.current.end) {
          const text = `الان ${clockText(scene.current.now)}`, x = Math.min(w - 70, Math.max(70, sx));
          ctx.font = `900 ${narrow ? 17 : 22}px YekanBakh, Tahoma`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
          ctx.strokeStyle = "#15101a"; ctx.lineWidth = 9; ctx.lineJoin = "round"; ctx.fillStyle = "#fff";
          ctx.strokeText(text, x, sy - u * 8.6); ctx.fillText(text, x, sy - u * 8.6);
        }
      }
      if (trip) fly(colors, bob);
      if (pointed) {
        ctx.fillStyle = "#fff";
        for (let i = 0; i < 16; i++) ctx.fillRect(Math.round(pointed.x + 21 * Math.cos(i * Math.PI / 8 + clock * .5)) - 1, Math.round(pointed.y + 21 * Math.sin(i * Math.PI / 8 + clock * .5)) - 1, 3, 3);
      }
    }
    function fly(colors, bob) {
      const { path, from } = trip, t = (clock - from) / TRIP, all = path.at(-1).far, pu = plan.probe[2];
      const far = all * t * t * (3 - 2 * t), pace = 4 * t * (1 - t); // soft start, soft landing
      const hidden = ({ x, y, behind }) => behind && Math.hypot(x - plan.cx, y - plan.cy) < plan.radius;
      for (let i = 34; i > 0; i--) {
        const d = far - pu * 3 - i * 9 * pace, spot = d > 0 && along(path, d);
        if (!spot || hidden(spot)) continue;
        const size = i < 8 ? pu + 1 : i < 20 ? pu : pu - 1, drift = i / 5 * Math.sin(i * 2.4 + clock * 9);
        ctx.globalAlpha = .85 * pace * (1 - i / 35);
        ctx.fillStyle = i < 5 ? "#fff" : i < 14 ? "#9fd3ff" : BLUE;
        ctx.fillRect(Math.round(spot.x + drift - size / 2), Math.round(spot.y + bob + drift - size / 2), size, size);
      }
      ctx.globalAlpha = 1;
      const spot = along(path, far);
      if (!spot) return;
      ctx.save();
      if (spot.behind) {
        ctx.beginPath();
        ctx.rect(0, 0, plan.w, plan.h);
        ctx.arc(plan.cx, plan.cy, plan.radius, 0, 2 * Math.PI);
        ctx.clip("evenodd");
      }
      ctx.translate(spot.x, spot.y + bob);
      glow(ctx, 0, 0, pu * 16, BLUE, .4 * pace);
      ctx.rotate(spot.turn);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(trip.sprite(colors), -8 * pu, -3.5 * pu, 16 * pu, 7 * pu);
      ctx.restore();
    }
    // turned pixel by pixel the satellite would show seams, so it flies as one small picture
    function picture() {
      let made = null, look = "";
      return (colors) => {
        if (look !== colors.b) {
          look = colors.b;
          made = document.createElement("canvas"); made.width = 128; made.height = 56;
          art(made.getContext("2d"), PROBE, 64, 28, 8, colors);
        }
        return made;
      };
    }
    function travel() {
      if (trip || !plan || still.matches) return;
      const { now, start } = scene.current;
      trip = { from: clock, path: journey(plan, plan.at(now >= start ? plan.when(now) : .7, 2)), sprite: picture() };
      wake();
    }
    function tick(time) {
      frame = 0;
      const dt = Math.min(.1, (time - last) / 1000 || 0);
      last = time;
      if (!still.matches) clock += dt;
      draw(dt);
      if (visible && !still.matches) frame = requestAnimationFrame(tick);
    }
    function wake() {
      if (frame || !visible || !plan) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
    const replay = () => { intro = 0; pointed = null; trip = null; if (plan) rebuild(); };
    world.current = { rebuild, wake, replay, travel };

    function point(event) {
      const box = canvas.current.getBoundingClientRect(), x = event.clientX - box.left, y = event.clientY - box.top;
      let near = null, best = 20;
      if (event.type !== "pointerleave" && plan) for (const star of plan.stars) {
        const far = Math.hypot(star.x - x, star.y - y);
        if (far < best) { best = far; near = star; }
      }
      if (near === pointed) return;
      pointed = near;
      canvas.current.style.cursor = near && !near.s.sample ? "pointer" : "";
      setTip(near && { s: near.s, x: Math.max(120, Math.min(plan.w - 120, near.x)), y: near.y });
      wake();
    }
    const open = (event) => { point(event); if (pointed && !pointed.s.sample) scene.current.showSource?.(pointed.s.id); };
    const surface = canvas.current;
    surface.addEventListener("pointermove", point);
    surface.addEventListener("pointerleave", point);
    surface.addEventListener("click", open);
    rebuild();
    document.fonts?.ready.then(() => world.current && rebuild());
    let size = "";
    const fit = new ResizeObserver(() => {
      const now = `${document.body.clientWidth} ${el.clientHeight}`;
      if (now === size) return;
      size = now;
      pointed = null; trip = null; setTip(null);
      rebuild();
    });
    fit.observe(el); fit.observe(el.parentElement);
    const watch = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; wake(); });
    watch.observe(el);
    still.addEventListener("change", rebuild);
    return () => {
      world.current = null;
      cancelAnimationFrame(frame);
      fit.disconnect(); watch.disconnect();
      still.removeEventListener("change", rebuild);
      surface.removeEventListener("pointermove", point);
      surface.removeEventListener("pointerleave", point);
      surface.removeEventListener("click", open);
    };
  }, []);
  useLayoutEffect(() => { scene.current.showSource = showSource; });

  return (
    <section ref={stage} className="desk-sky" id="overview" aria-label="نمای کلی مسابقه">
      <canvas ref={canvas} aria-hidden="true" />
      <div className="desk-sky-top">
        <div>
          <h2>مدیریت مسابقه</h2>
          <Headline now={now} start={start} end={end} mode={mode} />
          {presence && <p>{presence.activeTeams ? <><i>{fa(presence.activeTeams)}</i> تیم از {fa(teams.length)} تیم آنلاین است</> : "الان هیچ تیمی آنلاین نیست"}</p>}
        </div>
        {children}
      </div>
      <button type="button" className="desk-sky-probe" aria-label="فرستادن ماهواره به یک سفر کوتاه" onClick={() => world.current?.travel()} />
      <p className="desk-sky-judge"><b>{judgeOnline ? "داور متصل است" : "داور متصل نیست"}</b>{judgeOnline ? "ارسال‌ها همان لحظه داوری می‌شوند" : "ارسال‌ها در صف می‌مانند"}</p>
      {tip && (
        <div className="desk-sky-tip" style={{ left: tip.x, top: tip.y }}>
          <b className={passed(tip.s) ? "is-right" : waiting(tip.s) ? "is-waiting" : "is-wrong"}>{labels[tip.s.status] || tip.s.status}</b>
          <bdi>{teams.find(({ id }) => id === tip.s.team_id)?.name ?? "بدون تیم"}</bdi>، سؤال {tip.s.problem_id}
          <small>{time(tip.s.created_at)}{!waiting(tip.s) && tip.s.total > 0 && `، ${fa(tip.s.passed)} از ${fa(tip.s.total)} تست`}</small>
        </div>
      )}
      <div className="desk-sky-foot">
        <ul><li className="is-right">پذیرفته</li><li className="is-wrong">نادرست؛ هرچه بالاتر، تست‌های درست بیشتر</li><li className="is-waiting">در حال داوری</li></ul>
        {samples && <button type="button" onClick={() => setChosen(!sampled)}>{sampled ? "نمایش نمونه است؛ دیدن وضعیت واقعی" : "دیدن نمایش نمونه"}</button>}
      </div>
    </section>
  );
}
