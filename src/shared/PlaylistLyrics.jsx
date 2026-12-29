import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { reducedMotion } from "./motion";

function activeLine(lines, seconds) {
  const now = Math.floor(seconds * 1000 + 1e-6);
  let left = 0;
  let right = lines.length;
  while (left < right) {
    const middle = Math.floor((left + right) / 2);
    if (lines[middle][0] <= now) left = middle + 1;
    else right = middle;
  }
  return left - 1;
}

// Persian lyrics read from the right, in the site's own typeface.
const directionOf = (text) => /[\u0600-\u06ff]/.test(text) ? "rtl" : "ltr";

function SyncedLyrics({ lines, direction, mediaRef, playing, position, onSeek }) {
  const [playbackIndex, setPlaybackIndex] = useState(() => activeLine(lines, position));
  const index = playing ? playbackIndex : activeLine(lines, position);
  const list = useRef(null);
  const active = useRef(null);
  const hasPositioned = useRef(false);

  useEffect(() => {
    const media = mediaRef.current;
    if (!media || !playing) return;
    let frame;
    let previous = activeLine(lines, media.currentTime);
    setPlaybackIndex(previous);

    function tick() {
      const next = activeLine(lines, media.currentTime);
      if (next !== previous) {
        previous = next;
        setPlaybackIndex(next);
      }
      frame = requestAnimationFrame(tick);
    }

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [lines, mediaRef, playing]);

  useLayoutEffect(() => {
    const viewport = list.current;
    const line = active.current;
    const top = line
      ? line.offsetTop - viewport.clientHeight * 0.28
      : 0;
    viewport.scrollTo({ top, behavior: hasPositioned.current && !reducedMotion() ? "smooth" : "instant" });
    hasPositioned.current = true;
  }, [index]);

  return (
    <ol className="playlist-lyrics-list" ref={list} dir={direction} aria-label="متن زمان‌دار آهنگ">
      {lines.map(([start, text], line) => (
        <li key={start} ref={line === index ? active : null}
          style={{ "--distance": Math.min(4, Math.abs(line - index)) }} data-past={line < index ? "true" : undefined}>
          <button type="button" aria-current={line === index ? "true" : undefined}
            onClick={() => onSeek(start / 1000)}>{text}</button>
        </li>
      ))}
    </ol>
  );
}

export function PlaylistLyrics({ source, mediaRef, playing, position, onSeek }) {
  const [lyrics, setLyrics] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const url = source.replace("/media/tracks/", "/media/lyrics/").replace(/\.mp3$/, ".json");
    fetch(url, { signal: controller.signal, cache: "no-store" }).then(response => {
      if (response.status === 404) return {};
      if (!response.ok) throw new Error("Lyrics request failed");
      return response.json();
    }).then(data => {
      if (!controller.signal.aborted) setLyrics(data);
    }).catch(() => {
      if (!controller.signal.aborted) setFailed(true);
    });
    return () => controller.abort();
  }, [source]);

  const direction = directionOf((lyrics?.timed?.map(line => line[1]) ?? lyrics?.plain ?? []).join(" "));

  return (
    <section className="playlist-lyrics" data-direction={direction} aria-label="متن آهنگ">
      <div className="playlist-lyrics-decor" dir="ltr" aria-hidden="true">
        <span>{"{ }"}</span><span>{"</>"}</span><span>{"/* */"}</span>
      </div>
      {failed ? <p role="status">متن آهنگ بارگیری نشد.</p>
        : !lyrics ? <p role="status">در حال دریافت متن آهنگ…</p>
        : lyrics.timed?.length ? <SyncedLyrics lines={lyrics.timed} direction={direction} mediaRef={mediaRef} playing={playing} position={position} onSeek={onSeek} />
        : lyrics.plain?.length ? <>
          <p className="playlist-lyrics-note">متن بدون زمان‌بندی</p>
          <div className="playlist-lyrics-list playlist-lyrics-plain" dir={direction} tabIndex={0}>
            {lyrics.plain.map((text, index) => <p key={index}>{text}</p>)}
          </div>
        </>
        : <p role="status">متن این آهنگ هنوز در دسترس نیست.</p>}
    </section>
  );
}
