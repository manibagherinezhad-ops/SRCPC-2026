// Scroll timeline for "Beyond the Code". Everything visual is a pure function
// of the (smoothed) scroll progress p in [0, 1], so reverse scrolling replays
// the exact same frames backwards.

export const PHASES = {
  hero: 0.2,      // 0.00 – 0.20  the original hero, untouched
  portal: 0.35,   // 0.20 – 0.35  the star opens into the tunnel mouth
  tunnel: 0.64,   // 0.35 – 0.64  travelling through the editions
  hall: 0.8,      // 0.64 – 0.80  out of the tunnel, down into the hall, behind the figure
  reveal: 0.91,   // 0.80 – 0.91  SRCPC 2026 — held long enough to take in
  release: 1,     // 0.91 – 1.00  dissolve into the page and unpin
};

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const range = (x, a, b) => clamp((x - a) / (b - a));
export const smooth = (x, a, b) => {
  const t = range(x, a, b);
  return t * t * (3 - 2 * t);
};
export const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeInCubic = (t) => t * t * t;
export const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

// The camera slows down at the middle of every edition (a "station") so its
// label and photographs can be read, then accelerates through the gap to
// the next one. Never fully stops: scrolling must always feel like travel.
function stationZ(t, stations) {
  const segments = stations.length - 1;
  const u = clamp(t) * segments;
  const i = Math.min(segments - 1, Math.floor(u));
  const f = u - i;
  const eased = 0.45 * f + 0.55 * (f * f * (3 - 2 * f));
  return lerp(stations[i], stations[i + 1], eased);
}

/** Camera z along the tunnel axis, up to the moment it leaves the tunnel. */
export function cameraZ(p, tunnel) {
  const far = 46;     // tunnel mouth appears about the size of the hero star
  const entry = 3.5;  // just in front of the first ring
  const exit = tunnel.endZ - 3;
  if (p <= PHASES.hero) return far;
  if (p <= PHASES.portal) return lerp(far, entry, easeInOutCubic(range(p, PHASES.hero, PHASES.portal)));
  if (p <= PHASES.tunnel) return stationZ(range(p, PHASES.portal, PHASES.tunnel), [entry, ...tunnel.chapters.map((c) => c.center), exit]);
  return exit;
}

/** Scroll progress at which the camera reaches the middle of chapter i. */
export function chapterProgress(i, count) {
  return PHASES.portal + (PHASES.tunnel - PHASES.portal) * (i + 1) / (count + 1);
}

/**
 * The chapter stop nearest to p.
 * align: the rings click into line around the stop (0..1)
 * memory: one photograph is out of the wall and in front of us (0..1)
 */
export function stopState(p, count) {
  let best = { index: -1, align: 0, memory: 0 };
  for (let i = 0; i < count; i++) {
    const c = chapterProgress(i, count);
    const align = smooth(p, c - 0.03, c - 0.012) * (1 - smooth(p, c + 0.012, c + 0.03));
    const memory = smooth(p, c - 0.02, c - 0.007) * (1 - smooth(p, c + 0.007, c + 0.02));
    if (align > best.align) best = { index: i, align, memory };
  }
  return best;
}

export function frameState(p) {
  const lit = (i) => smooth(p, 0.745 + i * 0.017, 0.775 + i * 0.017);
  return {
    // DOM hero
    copyOut: smooth(p, 0.2, 0.29),
    piecesOut: smooth(p, 0.205, 0.31),
    // backdrop: deep space spreads out of the star as a growing circle, and
    // dissolves back into the page colour at the very end
    spaceOpen: easeInCubic(range(p, 0.2, 0.31)),
    space: 1 - smooth(p, 0.97, 0.998),
    // WebGL layer
    canvas: smooth(p, 0.215, 0.3) * (1 - smooth(p, 0.955, 0.99)),
    // lens shift: tunnel starts centred on the hero star, ends centred on screen
    recentre: smooth(p, 0.305, 0.375),
    portalGlow: smooth(p, 0.22, 0.29) * (1 - smooth(p, 0.31, 0.37)),
    // final space
    hallMove: easeInOutCubic(range(p, PHASES.tunnel, PHASES.hall)),
    push: smooth(p, PHASES.hall, PHASES.reveal),
    hall: smooth(p, 0.6, 0.7),
    letters: [0, 1, 2, 3, 4].map(lit),
    year: smooth(p, 0.835, 0.87),
    glow: smooth(p, 0.72, 0.86),
  };
}

// The ceremony photographs, one after another beside the figure.
export const CEREMONY_WINDOW = [0.772, 0.846];
/** Which ceremony photo is presented at p, and how far it is in (0..1). */
export function ceremonyAt(p, count = 6) {
  const [p0, p1] = CEREMONY_WINDOW;
  const span = (p1 - p0) / count;
  const index = Math.floor((p - p0) / span);
  if (index < 0 || index >= count) return { index: -1, k: 0 };
  return { index, k: (p - p0 - index * span) / span };
}

// The hall's interface layer (DOM, over the scene).
export function hallUi(p) {
  return {
    intro: smooth(p, 0.67, 0.69) * (1 - smooth(p, 0.735, 0.75)),
    ceremony: smooth(p, 0.768, 0.778) * (1 - smooth(p, 0.842, 0.852)),
    reveal: smooth(p, 0.915, 0.922) * (1 - smooth(p, 0.932, 0.941)),
  };
}
