// loading: how much of the page has arrived, and pictures decoded off the main thread
(() => {
  if (!location.search.includes("embed")) try { history.scrollRestoration = "manual"; } catch {}
  const box = document.getElementById("load"); box.innerHTML = '<div class="ld"><i></i><b>۰٪</b><span>در حال چیدن مکعب‌ها…</span></div>';
  const css = document.createElement("style"); css.textContent = ".ld{display:grid;gap:14px;justify-items:center}.ld b{font:800 34px/1.2 Morabba;color:#ffcf83}.ld span{color:#c3c8d6}.ld i{width:min(320px,60vw);height:12px;background:linear-gradient(90deg,#ffb43a var(--p,0%),#1a2238 0);-webkit-mask:repeating-linear-gradient(90deg,#000 0 12px,transparent 12px 16px);mask:repeating-linear-gradient(90deg,#000 0 12px,transparent 12px 16px)}"; document.head.append(css);
  let all = 49, got = 0; const fa = (n) => String(n).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[d]);
  window.tick = (n = 1) => { got += n; const p = Math.min(99, Math.round((got / all) * 100)); box.querySelector("i").style.setProperty("--p", p + "%"); box.querySelector("b").textContent = fa(p) + "٪"; };
  window.pic = async (u) => { const i = new Image(); i.src = u; await i.decode(); tick(); return i; };
  // frames 1280 x 194, 16 to a sheet, redrawn once at the size the page needs, so nothing is decoded while scrolling
  window.strips = async (d, n) => { const w = Math.min(innerWidth < innerHeight ? 800 : 1280, Math.ceil(1084 * (window.UI?.mz || 1) * Math.min(devicePixelRatio, 1.5))), h = Math.round((w * 194) / 1280), s = await Promise.all([...Array(Math.ceil(n / 16))].map(async (_, k) => { const i = await pic(`w/s/${d}${k}.webp`), c = document.createElement("canvas"); c.width = w; c.height = h * 16; const x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(i, 0, 0, w, (i.naturalHeight / 194) * h); return c; })); return [...Array(n)].map((_, k) => [s[k >> 4], (k % 16) * h, w, h]); };
  window.frame = (c, f) => c.drawImage(f[0], 0, f[1], f[2], f[3], 0, 0, 1280, 194);
  // the miniature: 0 to 180 one by one, later stations with fewer steps; a missing step uses its nearest neighbour
  window.loadMini = async () => { const K = [...Array(181).keys(), 181,182,184,187,191,194,198,202,205,209,212,214,215,216,217,218,220,223,227,230,234,238,241,245,248,250,251,252,253,254,256,259,263,266,270,274,277,281,284,286,287,288,289,290,292,295,299,302,306,310,313,317,320,322,323,324], a = Array(325); (await strips("mini", K.length)).forEach((q, n) => { a[K[n]] = q; }); for (let k = 181, l = 180; k < 325; k++) { if (a[k]) { l = k; continue; } let n = k; while (n < 325 && !a[n]) n++; a[k] = n < 325 && n - k < k - l ? a[n] : a[l]; } return a; };
})();
