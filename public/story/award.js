/* The ceremony's words. One idea: the dots of every Persian title are cubes; on scroll they leap out of the word and fill the next two rows of the pixel cup. */
window.AWARD = (() => {
  const GOLD = "#ffc23a", COP = "#ff8a45", BLU = "#4ea8ff", RED = "#ff5a6c", INK = "#fff8ea";
  const A = [
    { tag: "و حالا", big: ["مراسم جوایز"], sub: "شش قاب از روز اهدای جوایز", c: GOLD },
    { tag: "مقام نخست", big: ["قهرمانی"], team: "PAMARA", sub: "تیم", c: GOLD },
    { tag: "سکوی افتخار", big: ["مقام سوم"], team: "IDK", sub: "تیم", c: COP },
    { tag: "تقدیر از", big: ["فرهاد", "سعیدی‌نژاد"], key: ["{", "}"], sub: "از بنیان‌گذاران مسابقه", c: BLU },
    { tag: "تقدیر از", big: ["کامیار", "نخعی"], key: ["{", "}"], sub: "از بنیان‌گذاران مسابقه", c: BLU },
    { tag: "به افتخار", big: ["میهمانان", "ویژه"], sub: "دکتر سرائی تبریزی، دکتر رستمی مال خلیفه، دکتر لطفی", c: RED },
    { tag: "یک قاب", big: ["در کنار", "استادان"], key: ["&"], sub: "در جمع شرکت‌کنندگان", c: GOLD },
    { tag: "پایان این کد، شروع کد تو", big: ["خط بعدی را تو بنویس"], sub: "", c: GOLD, end: 1 },
  ];
  const CUP = ["..#########..", "#############", "#.#########.#", "#.#########.#", "#############", "..#########..", "...#######...", "....#####....", "......#......", "......#......", "....#####....", "...#######..."];
  const mix = (h, k) => { const v = parseInt(h.slice(1), 16); return "rgb(" + [v >> 16, (v >> 8) & 255, v & 255].map((q) => Math.round(k < 1 ? q * k : q + (255 - q) * (k - 1))).join() + ")"; };
  const rr = (x, a, b, w, h, r) => { x.beginPath(); x.roundRect(a, b, w, h, r); x.fill(); };
  /** One key cube seen a little from above: side, face, lit top edge. */
  const cube = (x, cx, cy, w, h, c, { d = 0.24, glow = 0, rot = 0 } = {}) => {
    x.save(); x.translate(cx, cy); x.rotate(rot); const z = Math.min(w, h), r = z * 0.18;
    if (glow) { x.shadowColor = c; x.shadowBlur = glow * (window.AWS || 1); } x.fillStyle = mix(c, 0.42); rr(x, -w / 2, -h / 2 + z * d, w, h, r); x.shadowBlur = 0;
    const g = x.createLinearGradient(0, -h / 2, 0, h / 2); g.addColorStop(0, mix(c, 1.45)); g.addColorStop(0.35, mix(c, 1.08)); g.addColorStop(1, mix(c, 0.86)); x.fillStyle = g; rr(x, -w / 2, -h / 2, w, h, r);
    x.fillStyle = "rgba(255,255,255,.5)"; rr(x, -w / 2 + r, -h / 2 + z * 0.05, w - 2 * r, z * 0.07, z * 0.03); x.restore();
  };
  /** Letters without their dots, and the place of every dot. */
  const split = (t, px) => {
    const K = 2, c = document.createElement("canvas"), x = c.getContext("2d", { willReadFrequently: true }), f = `800 ${px}px Morabba`; x.font = f; x.wordSpacing = "0.08em"; const w = Math.ceil(x.measureText(t).width), W = (w + 40) * K, H = Math.ceil(px * 1.9) * K; c.width = W; c.height = H; x.scale(K, K); x.font = f; x.wordSpacing = "0.08em"; x.direction = "rtl"; x.textAlign = "right"; x.fillStyle = "#fff"; const base = px * 1.15; x.fillText(t, w + 20, base);
    const im = x.getImageData(0, 0, W, H), d = im.data, seen = new Uint8Array(W * H), dots = [], lim = px * 0.36 * K;
    for (let s = 0; s < W * H; s++) { if (seen[s] || d[s * 4 + 3] < 40) continue; const st = [s], all = []; seen[s] = 1; let x0 = W, x1 = 0, y0 = H, y1 = 0; while (st.length) { const p = st.pop(), a = p % W, b = (p / W) | 0; all.push(p); x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, b); y1 = Math.max(y1, b); for (const q of [p - 1, p + 1, p - W, p + W]) if (q >= 0 && q < W * H && !seen[q] && d[q * 4 + 3] >= 40) { seen[q] = 1; st.push(q); } }
      const bw = x1 - x0 + 1, bh = y1 - y0 + 1; if (bh < lim * 0.75 && bw < lim * 1.3 && all.length > bw * bh * 0.6) { const n = Math.round(bw / bh) || 1, one = px * 0.165, mx = (x0 + bw / 2) / K, my = (y0 + bh / 2) / K; if (bh > px * 0.22 * K) for (const [i, j] of [[0, -1], [-1, 1], [1, 1]]) dots.push({ x: mx + i * one * 0.54, y: my + j * one * 0.54, w: one, h: one }); else for (let i = 0; i < n; i++) dots.push({ x: (x0 + (bw * (i + 0.5)) / n) / K, y: (y0 + bh / 2) / K, w: bw / n / K, h: bh / K }); for (const p of all) for (const q of [p, p - 1, p + 1, p - W, p + W]) if (d[q * 4 + 3] !== undefined) d[q * 4 + 3] = 0; } }
    x.putImageData(im, 0, 0); return { c, dots, w, W: W / K, H: H / K, base };
  };
  const tint = (s, fill) => { const c = document.createElement("canvas"); c.width = s.c.width; c.height = s.c.height; const x = c.getContext("2d"); x.drawImage(s.c, 0, 0); x.globalCompositeOperation = "source-in"; x.fillStyle = fill(x, c.height); x.fillRect(0, 0, c.width, c.height); return c; };
  const memo = new Map(), keep = (key, f) => { if (!memo.has(key)) memo.set(key, f()); return memo.get(key); }; let cv = null, last = "";
  const draw = (n, k, en = 1) => {
    const uk = window.UIK || 1, D = Math.min(devicePixelRatio, 1.5), W1 = innerWidth / uk, H1 = innerHeight / uk; if (!cv) { cv = document.createElement("canvas"); cv.style.cssText = "position:fixed;inset:0;width:100%;height:100%;z-index:3;pointer-events:none;translate:0 calc(var(--lift,0px)*-1)"; document.body.append(cv); } const key = [n, k.toFixed(3), en.toFixed(3), innerWidth, innerHeight].join(); if (key === last) return; last = key; cv.style.display = "block"; if (cv.width !== Math.round(innerWidth * D) || cv.height !== Math.round(innerHeight * D)) { cv.width = Math.round(innerWidth * D); cv.height = Math.round(innerHeight * D); } else { const q = cv.getContext("2d"); q.setTransform(1, 0, 0, 1, 0, 0); q.globalAlpha = 1; q.clearRect(0, 0, cv.width, cv.height); }
    const x = cv.getContext("2d"), s = A[n], R = W1 - 88, B = H1 - 66, u = 12.5, cw = 13 * u, cup = [R - cw, B - 12 * u + 2]; window.AWS = D * uk; x.setTransform(uk * D, 0, 0, uk * D, 0, 0); const tall = W1 < H1;
    // a quiet dark corner behind the words
    x.save(); if (s.end) { x.globalAlpha = en; x.translate(W1 / 2, H1 - 70); x.scale(1.5, 0.42); } else { x.globalAlpha = n ? 1 : en; x.translate(W1 - 300, H1 - 80); x.scale(1, 0.62); } const g = x.createRadialGradient(0, 0, 0, 0, 0, 700); g.addColorStop(0, "#04060df5"); g.addColorStop(0.5, "#04060dd8"); g.addColorStop(1, "#04060d00"); x.fillStyle = g; x.fillRect(-800, -800, 1600, 1600); x.restore();
    // the cup: two rows for every photo
    const rows = n * 2; x.globalAlpha = n ? 1 : en; if (!s.end) CUP.forEach((l, j) => { for (let i = 0; i < 13; i++) if (l[i] === "#") { const lv = 11 - j, on = lv < rows, cur = on && lv >= rows - 2, cx = cup[0] + (i + 0.5) * u, cy = cup[1] + (j + 0.5) * u; cube(x, cx, cy, u - 1.4, u - 1.4, on ? (cur ? s.c : "#e79a22") : "#1f2b52", { d: 0.16, glow: cur ? 10 : 0 }); } });
    x.globalAlpha = 1; // the words
    let X = cup[0] - 34; const two = s.big.length > 1, maxW = s.end ? Math.min(900, W1 - 220) : 540; let px = two ? 100 : s.end ? 112 : 136; const m = document.createElement("canvas").getContext("2d"); m.font = `800 ${px}px Morabba`; px = Math.floor(px * Math.min(1, maxW / Math.max(...s.big.map((t) => m.measureText(t).width)))); if (s.end) { m.font = `800 ${px}px Morabba`; m.wordSpacing = "0.08em"; X = W1 / 2 + (m.measureText(s.big[0]).width + 150) / 2; } const lh = px * 1.15, subY = B - 4, b0 = subY - (s.end ? 22 : 74) - (two ? lh : 0), fly = [];
    x.direction = "rtl"; x.textAlign = "right"; x.wordSpacing = "0.16em"; const fade = (1 - Math.min(1, Math.max(0, k * 1.4 - 0.35))) * en, rise = (1 - en) * (1 - en) * 46;
    s.big.forEach((t, li) => { const q = keep("s" + t + px, () => split(t, px)), ox = X - q.w - 20, oy = b0 + li * lh - q.base + rise * (1 + li), ex = Math.round(px * 0.075), side = keep("a" + t + px + s.c, () => tint(q, () => mix(s.c, 0.5))), face = keep("b" + t + px + s.c, () => tint(q, (c, h) => { const e = c.createLinearGradient(0, h * 0.2, 0, h * 0.72); e.addColorStop(0, "#ffffff"); e.addColorStop(0.55, INK); e.addColorStop(1, mix(s.c, 1.55)); return e; }));
      x.globalAlpha = fade; x.save(); x.shadowColor = s.c + "66"; x.shadowBlur = 40 * D * uk; x.drawImage(side, ox, oy + ex, q.W, q.H); x.restore(); for (let e = ex; e > 0; e--) x.drawImage(side, ox, oy + e, q.W, q.H); x.drawImage(face, ox, oy, q.W, q.H); x.globalAlpha = 1;
      q.dots.forEach((d) => fly.push({ x: ox + d.x, y: oy + d.y, z: Math.max(d.w, d.h) * 1.04, w: d.w, h: d.h })); });
    // dots: at rest they are cubes in the word; on scroll they jump into the cup
    fly.sort((a, b) => b.x - a.x).forEach((d, i) => { const e = k ? Math.min(1, Math.max(0, k * 1.5 - i * 0.2)) : 0, slot = [cup[0] + (3.5 + (i * 2.3) % 6.5) * u, cup[1] + (11 - rows) * u], q = e * e * (3 - 2 * e), cx = d.x + (slot[0] - d.x) * q, cy = d.y + (slot[1] - d.y) * q - Math.sin(q * Math.PI) * 190, z = Math.max(0.01, (d.z + (u - d.z) * q) * Math.min(1, Math.max(0, en * 1.9 - 0.25 - i * 0.07)));
      if (e > 0 && e < 1) for (let t = 5; t; t--) { const v = Math.max(0, q - t * 0.035), a = d.x + (slot[0] - d.x) * v, b = d.y + (slot[1] - d.y) * v - Math.sin(v * Math.PI) * 190; x.globalAlpha = 0.32 - t * 0.05; x.fillStyle = s.c; rr(x, a - z * 0.32, b - z * 0.32, z * 0.64, z * 0.64, 3); } x.globalAlpha = 1; if (z > 0.5 && e < 1) cube(x, cx, cy, z, z, s.c, { glow: 22, rot: e * 5 * (i % 2 ? 1 : -1) * (e < 1 ? 1 : 0) }); });
    // label: a pixel ribbon in the photo's colour
    x.globalAlpha = fade; x.font = "800 29px Morabba"; const tw = x.measureText(s.tag).width + 38; if (s.end) { const w = m.measureText(s.big[0]).width, z = 104, a = X - w - 98, b = b0 - px * 0.33; cube(x, a, b, z, z, "#f6efe2", { d: 0.14, glow: 0 }); x.strokeStyle = "#1a1208"; x.lineWidth = 10; x.lineJoin = "round"; x.lineCap = "round"; x.beginPath(); x.moveTo(a + 25, b - 22); x.lineTo(a + 25, b + 6); x.lineTo(a - 24, b + 6); x.moveTo(a - 8, b - 10); x.lineTo(a - 25, b + 6); x.lineTo(a - 8, b + 22); x.stroke(); X = W1 / 2 + tw / 2; } const ty = b0 - px * (two ? 1.12 : 1.02) - 34, th = 46, p = 6, rib = (dy, c) => { x.fillStyle = c; x.fillRect(X - tw + p, ty + dy, tw - 2 * p, th); x.fillRect(X - tw, ty + dy + p, tw, th - 2 * p); }; rib(7, mix(s.c, 0.42)); rib(0, s.c); x.fillStyle = "rgba(255,255,255,.4)"; x.fillRect(X - tw + p, ty, tw - 2 * p, 3); x.fillStyle = "#130b05"; x.fillText(s.tag, X - 19, ty + 33);
    // last line
    let cx = X; const keys = s.team ? [...s.team] : s.key || [], z = 42, kw = keys.length * (z + 5) - 5, word = () => { let f = s.sub.length > 40 ? 25 : 31; x.font = `500 ${f}px Morabba`; const w = x.measureText(s.sub).width; x.fillStyle = "#e9ebf4"; x.fillText(s.sub, cx, subY - 6); cx -= w + 15; }, tiles = () => { keys.forEach((q, i) => { const a = cx - kw + i * (z + 5) + z / 2, b = subY - 17; cube(x, a, b, z, z, s.team ? s.c : "#f3ecdf", { d: 0.15 }); x.save(); x.direction = "ltr"; x.textAlign = "center"; x.font = "700 25px Mono"; x.fillStyle = "#1a1208"; x.fillText(q, a, b + 9); x.restore(); }); if (kw > 0) cx -= kw + 15; };
    if (s.team) { word(); tiles(); } else { tiles(); word(); } x.globalAlpha = 1;
  }; draw.off = () => { if (cv && last) { cv.style.display = "none"; last = ""; } }; draw.warm = () => { A.forEach((_, i) => draw(i, 0, 0.5)); draw.off(); }; return draw;
})();
