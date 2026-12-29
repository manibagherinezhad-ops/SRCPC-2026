"use client";
import React, { useLayoutEffect, useMemo, useRef } from "react";
import { download, fa, time } from "../../../shared/ui";
import { LANGUAGES } from "../../../shared/languages.mjs";
import { Modal } from "../../../shared/motion";
import { labels } from "../domain/verdicts.mjs";
import { dice, glow, paintHorizon, paintLetter, paintPlanet, paintRing, passed, waiting } from "./SubmissionSky";

const WORDS = new Set(("alignas auto bool boolean break byte case catch char class const constexpr continue def default defer del do double elif else enum except explicit extends extern False final finally float fn for foreach from func function global go goto if impl implements import in inline int interface is lambda let long loop map match mod mut namespace new nil None not null nullptr operator or and override package pass private protected pub public range ref return self short signed sizeof static string String struct super switch template this throw throws trait True true false try type typedef typename union unsafe unsigned use using usize i32 i64 u32 u64 var virtual void where while with yield async await").split(" "));
const PIECES = /(\/\*[\s\S]*?\*\/|\/\/[^\n]*)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|\b(0[xXbB][\da-fA-F]+|\d[\d_]*(?:\.\d+)?(?:[eE][+-]?\d+)?)[a-zA-Z]*\b|([A-Za-z_]\w*)|(#[^\n]*)/g;

// colours for the code: enough to read it by, in any of the contest's languages
function paint(source, language) {
  if (source.length > 60000) return source;
  const out = [];
  let from = 0;
  for (const piece of source.matchAll(PIECES)) {
    const [text, comment, string, number, word, hash] = piece;
    const kind = comment || hash && language === "python3" ? "note" : hash ? "head" : string ? "quote" : number ? "number"
      : word && WORDS.has(word) ? "word" : word && source[piece.index + text.length] === "(" ? "call" : "";
    if (!kind) continue;
    if (piece.index > from) out.push(source.slice(from, piece.index));
    out.push(<span className={"code-" + kind} key={piece.index}>{text}</span>);
    from = piece.index + text.length;
  }
  out.push(source.slice(from));
  return out;
}

function sized(canvas, draw) {
  const w = canvas.clientWidth, h = canvas.clientHeight, dpr = Math.min(2, devicePixelRatio || 1), ctx = canvas.getContext("2d");
  if (!w || !h) return;
  canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
  ctx.scale(dpr, dpr);
  draw(ctx, w, h);
}

// The code window: the same night sky, with the planet of the code's own problem.
export function SubmissionSource({ source, submission, onClose }) {
  const sky = useRef(null), planet = useRef(null);
  const text = source.source, language = LANGUAGES.find((l) => l.id === source.language);
  const mood = !submission ? "tried" : passed(submission) ? "done" : waiting(submission) ? "wait" : "tried";
  const code = useMemo(() => paint(text, source.language), [text, source.language]);
  const numbers = useMemo(() => text.replace(/\n$/, "").split("\n").map((_, i) => i + 1).join("\n"), [text]);

  useLayoutEffect(() => {
    const paintSky = () => sized(sky.current, (ctx, w, h) => {
      const random = dice(17), radius = w * 1.9;
      for (let i = 0; i < w * h / 3000; i++) {
        const b = random();
        ctx.globalAlpha = .1 + .5 * b * b; ctx.fillStyle = i % 5 ? "#fff" : "#b9c8ff";
        ctx.fillRect(Math.round(random() * w), Math.round(random() * h), i % 7 ? 2 : 3, i % 7 ? 2 : 3);
      }
      ctx.globalAlpha = 1;
      paintHorizon(ctx, w, h, w / 2, h - 62 + radius, radius, 130);
    });
    const observer = new ResizeObserver(paintSky);
    observer.observe(sky.current);
    paintSky();
    return () => observer.disconnect();
  }, []);
  useLayoutEffect(() => {
    sized(planet.current, (ctx, w) => {
      const q = .78;
      if (mood !== "tried") glow(ctx, w / 2, 42, 54, mood === "done" ? "#ffc83d" : "#3faaff", .5);
      ctx.translate(w / 2, 42);
      paintPlanet(ctx, mood, 4.6 * q);
      if (mood === "done") { ctx.save(); ctx.rotate(-.24); paintRing(ctx, q, 0); ctx.restore(); }
      ctx.translate(0, 53);
      paintLetter(ctx, source.problem, mood, .72);
    });
  }, [mood, source.problem]);

  return (
    <Modal title="کد ارسال‌شده" className="code-dialog" onClose={onClose}>
      <div className="code-sky">
        <canvas ref={sky} className="code-stars" aria-hidden="true" />
        <div className="code-head-line">
          <canvas ref={planet} className="code-planet" aria-hidden="true" />
          <div>
            <h3>کد ارسال‌شده</h3>
            <p>
              {submission && <b className={"is-" + mood}>{labels[submission.status] || submission.status}</b>}
              <span>مسئلهٔ <bdi>{source.problem}</bdi></span>
              <bdi>{language?.label || source.language}</bdi>
              {submission && <span>ساعت {time(submission.created_at)}</span>}
            </p>
          </div>
        </div>
        <div className="code-window" dir="ltr" tabIndex={0} role="region" aria-label={`کد، ${fa(numbers.split("\n").length)} خط`}>
          <pre className="code-lines" aria-hidden="true">{numbers}</pre>
          <pre className="code-text">{code}</pre>
        </div>
        <div className="code-foot">
          <button type="button" onClick={() => download(text, source.problem + "." + (language?.extensions[0] || "txt"), "text/plain")}>↓ دریافت فایل کد</button>
        </div>
      </div>
    </Modal>
  );
}
