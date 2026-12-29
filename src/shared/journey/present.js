// Presenting «سفر یک کد»: with P on, one turn of the wheel (or one key) plays the
// story at its own pace up to the next title and waits there. It only moves the
// page's scroll, so everything else about the journey stays as it is.
const TITLES = [ // seconds of story at which each title stands on screen
  4.6,    // همه‌چیز از چند خط کد
  12,     // یک مکعب
  25.4,   // اتاق ایزوله
  41.6,   // ۲۸ تست
  46.97,  // پاسخ غلط
  52.6,   // سر همان خط
  57.8,   // یک نویسه
  63.4,   // دوباره، تست ۱۷
  67.4,   // تست ۱۷ سبز شد
  80.8,   // the flying rug, then «هر ۲۸ تست سبز شد»
  97.2,   // یک پله بالاتر
  107.4,  // یک آدم بود
  176,    // the whole ceremony by itself, then SRCPC، خط بعدی را تو بنویس
];
// [from this second of story, how fast it plays]. In the ceremony each of the six
// photographs stands whole for two seconds before the next one is built.
const PACE = [[-Infinity, 1], [126.5, 1.45], [152.6, 2.4], [157.2, 1]];
const DOOR = 2.6;    // seconds through the star, in or out
const RAMP = 0.7;    // seconds to pick up speed, and to come to rest
const QUIET = 180;   // ms without a wheel event: the next one is a new turn of the wheel
const KEY = "srcpc-present";
const NEXT = ["ArrowDown", "PageDown", "ArrowRight", "Space"], BACK = ["ArrowUp", "PageUp", "ArrowLeft"];

/** Share of the way after `t` of `T` seconds: even speed, with a soft start and a soft stop. */
function eased(t, T) {
  const r = Math.min(RAMP, T / 3), v = 1 / (T - r);
  if (t < r) return (v * t * t) / (2 * r);
  if (t > T - r) return 1 - (v * (T - t) ** 2) / (2 * r);
  return v * (t - r / 2);
}

/** The clock of the journey <-> the seconds it takes to play up to there. */
const LEGS = [];
for (const [from, rate] of PACE) {
  const c = from === -Infinity ? 0 : DOOR + from, last = LEGS.at(-1);
  LEGS.push({ c, rate, s: last ? last.s + (c - last.c) / last.rate : 0 });
}
function toSeconds(c) {
  const leg = LEGS.findLast((l) => l.c <= c) ?? LEGS[0];
  return leg.s + (c - leg.c) / leg.rate;
}
function fromSeconds(s) {
  const leg = LEGS.findLast((l) => l.s <= s) ?? LEGS[0];
  return leg.c + (s - leg.s) * leg.rate;
}

function typing(target) {
  return !!target?.closest?.("input,textarea,select,[contenteditable],.cm-editor,dialog,[role=dialog]");
}
function scrollsItself(target) {
  for (let el = target; el && el !== document.body && el !== document.documentElement; el = el.parentElement)
    if (el.scrollHeight > el.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(el).overflowY)) return true;
  return false;
}

/**
 * place():  { top, hold, door, second, length } in page pixels; length is the story in seconds
 * ready():  the story has loaded
 * told(on): the mode was switched by the presenter
 */
export function createPresenter({ place, ready, told }) {
  let on = false, move = null, frame = 0, lastWheel = 0, held = false;
  try { on = localStorage.getItem(KEY) === "1"; } catch { /* no storage: off until P */ }

  // the whole journey on one clock: the star, the story, the star again
  const end = () => place().length + DOOR * 2;
  const stops = () => [0, ...TITLES.map((s) => DOOR + s), end()];
  function toY(c) {
    const { top, hold, door, second, length } = place();
    if (c <= 0) return top;
    if (c < DOOR) return top + (c / DOOR) * (hold + door);
    if (c <= DOOR + length) return top + hold + door + (c - DOOR) * second;
    return top + hold + door + length * second + ((c - DOOR - length) / DOOR) * door;
  }
  function toClock(y) {
    const { top, hold, door, second, length } = place();
    const at = y - top, story = at - hold - door;
    if (story <= 0) return Math.max(0, at / (hold + door)) * DOOR;
    if (story <= length * second) return DOOR + story / second;
    return DOOR + length + ((story - length * second) / door) * DOOR;
  }

  /** Where a movement is after `t` of its seconds. */
  function along({ from, to, T }, t) {
    const a = toSeconds(from), b = toSeconds(to);
    return fromSeconds(a + (b - a) * eased(t, T));
  }
  function halt() {
    cancelAnimationFrame(frame);
    move = null;
  }
  function run(now) {
    if (!move) return;
    // something else moved the page (a link, the scrollbar): let it
    if (Math.abs(scrollY - move.y) > 3) return halt();
    const dt = Math.min(0.1, (now - move.last) / 1000);
    move.last = now;
    const t = Math.min(move.T, move.t + dt), c = along(move, t);
    // the story is still loading: wait in the star
    if (ready() || c < DOOR) {
      move.t = t;
      window.scrollTo({ top: toY(c), behavior: "instant" });
      move.y = scrollY;
    }
    if (move.t >= move.T) return halt();
    frame = requestAnimationFrame(run);
  }
  function step(way) {
    if (move && Math.sign(move.to - move.from) === way) return; // already on its way there
    const c = move ? along(move, move.t) : toClock(scrollY);
    halt();
    const all = stops(), to = way > 0 ? all.find((s) => s > c + 0.2) : all.findLast((s) => s < c - 0.2);
    if (to === undefined) return;
    const far = Math.abs(toSeconds(to) - toSeconds(c));
    // forward the story keeps its own pace; back is a quick rewind
    const T = way > 0 ? far + Math.min(RAMP, far / 2) : Math.min(2.4, 0.8 + far * 0.12);
    move = { from: c, to, T, t: 0, y: scrollY, last: performance.now() };
    frame = requestAnimationFrame(run);
  }

  /** Is this turn ours? Below the journey, and past its last stop, the page scrolls as always. */
  function ours(way) {
    if (move) return true;
    const c = toClock(scrollY), last = end();
    return way > 0 ? c < last - 0.2 : c > 0.2 && c < last + 0.05;
  }

  function onWheel(event) {
    if (!on || event.ctrlKey || !event.deltaY || scrollsItself(event.target) || typing(event.target)) return;
    const way = Math.sign(event.deltaY), now = performance.now(), fresh = now - lastWheel > QUIET;
    lastWheel = now;
    if (fresh) held = false;
    // the tail of the turn that brought us here must not run on past the last stop
    if (!ours(way)) { if (held) event.preventDefault(); return; }
    event.preventDefault();
    held = true;
    if (fresh) step(way);
  }
  function onKey(event) {
    if (event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey || typing(event.target)) return;
    if (event.code === "KeyP" && !event.shiftKey) {
      if (event.repeat) return;
      on = !on;
      halt();
      try { localStorage.setItem(KEY, on ? "1" : "0"); } catch { /* it still works for this visit */ }
      told(on);
      return;
    }
    if (!on) return;
    const space = event.code === "Space";
    if (space && event.target?.closest?.("button,a,summary")) return; // Space presses what has the focus
    const way = NEXT.includes(event.code) ? (space && event.shiftKey ? -1 : 1) : BACK.includes(event.code) ? -1 : 0;
    if (!way || !ours(way)) return;
    event.preventDefault();
    if (!event.repeat) step(way);
  }

  window.addEventListener("wheel", onWheel, { passive: false });
  window.addEventListener("keydown", onKey);
  return {
    resting: () => on && !move,
    stop() {
      halt();
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
    },
  };
}
