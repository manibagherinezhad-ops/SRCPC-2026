// The hero star as a doorway. It is the same star as public/art/star.webp: it
// grows until we are through it, its rim opens into the logo's three colours,
// and what lies inside shows through a window of the same shape. Everything is
// a pure function of `e` (0: the star of the hero, 1: we are inside), so going
// out is the way in, backwards.
import { clamp, lerp, smooth } from "./timeline";

const GOLD = "#f6b91b", RED = "#e3193f", BLUE = "#2f9fff", INK = "#07060b";
// tip x, y, then the curve to the next tip (the outline of star.webp)
const TIPS = [[0.0643, 0.4577, -0.115, 0.115], [-0.4596, 0.0769, -0.14, -0.115], [-0.1003, -0.4525, 0.035, -0.155], [0.4472, -0.091, 0.115, 0.025]];
const INRADIUS = 0.235; // the largest circle inside the outline
const STEPS = 24;

const outline = TIPS.flatMap(([x, y, cx, cy], i) => {
  const [nx, ny] = TIPS[(i + 1) % 4];
  return Array.from({ length: STEPS }, (_, k) => {
    const t = k / STEPS, q = 1 - t;
    return [q * q * x + 2 * q * t * cx + t * t * nx, q * q * y + 2 * q * t * cy + t * t * ny];
  });
});

const shape = () => {
  const path = new Path2D();
  outline.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
  path.closePath();
  return path;
};

export function createPortal(canvas, { mobile }) {
  const g = canvas.getContext("2d"), star = shape();
  const home = { x: 0, y: 0, size: 200 };
  let W = 1, H = 1, dpr = 1, blank = true;

  function resize(w, h) {
    W = Math.max(1, w);
    H = Math.max(1, h);
    dpr = Math.min(mobile ? 1.5 : 2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    blank = true;
  }

  function clear() {
    if (blank) return;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, canvas.width, canvas.height);
    blank = true;
  }

  /** Place, size and turn at e; `hole` is the window's share of the star. */
  function at(e, pose) {
    const full = (Math.hypot(W, H) / 2) / (INRADIUS * 0.8) * 1.04;
    const grow = Math.pow(e, 1.35), centre = smooth(e, 0.1, 0.8);
    return {
      x: W / 2 + home.x * (1 - centre) + pose.x,
      y: H / 2 + home.y * (1 - centre) + pose.y,
      size: home.size * Math.pow(full / home.size, grow) * pose.scale,
      turn: pose.turn + smooth(e, 0, 0.92) * Math.PI / 2,
      hole: 0.8 * smooth(e, 0.08, 0.42),
    };
  }

  function layer(s, scale, color, size) {
    if (scale <= 0.002) return;
    g.save();
    g.scale(scale, scale);
    g.lineWidth = 0.014;
    g.strokeStyle = INK;
    if (color !== GOLD) { g.globalAlpha = 0.5 * clamp(size / 400); g.stroke(star); g.globalAlpha = 1; }
    g.fillStyle = color;
    g.fill(star);
    g.restore();
  }

  /** Draws the rim and returns the window as a CSS polygon ("" while it is shut). */
  function draw(e, pose) {
    blank = false;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    const s = at(e, pose);
    g.save();
    g.translate(s.x, s.y);
    g.rotate(s.turn);
    g.scale(s.size, s.size);
    layer(s, 1, GOLD, s.size);
    layer(s, 0.93 * smooth(e, 0.03, 0.34), RED, s.size);
    layer(s, 0.865 * smooth(e, 0.055, 0.38), BLUE, s.size);
    if (s.hole > 0.002) {
      g.globalCompositeOperation = "destination-out";
      g.scale(s.hole, s.hole);
      g.fill(star);
    }
    g.restore();
    if (s.hole <= 0.002) return "";
    // a hair wider than the hole, so no seam shows between the two
    const k = s.size * s.hole + 2, c = Math.cos(s.turn) * k, n = Math.sin(s.turn) * k;
    return "polygon(" + outline.map(([x, y]) => `${(s.x + x * c - y * n).toFixed(1)}px ${(s.y + x * n + y * c).toFixed(1)}px`).join(",") + ")";
  }

  return { resize, draw, clear, setHome(x, y, size) { home.x = x; home.y = y; home.size = size; } };
}

export const depth = (e) => lerp(1.22, 1, smooth(e, 0.1, 1)); // the picture inside comes nearer more slowly than the star
