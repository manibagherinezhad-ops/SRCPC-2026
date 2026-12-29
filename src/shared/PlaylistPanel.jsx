import React, { memo, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { reducedMotion } from "./motion";
import { PlaylistLyrics } from "./PlaylistLyrics";
import { trackArtwork } from "./trackArtwork";
import { searchTracks } from "./trackSearch";
import { trackWaveforms } from "./trackWaveforms";
import { fa } from "./ui";

function coverFor(source) {
  return source.replace("/media/tracks/", "/media/covers/").replace(/\.mp3$/, ".webp");
}

// Terminal look: block characters for loudness.
const BLOCKS = "▁▂▃▄▅▆▇█";
const WAVE_CELLS = 40;
const clock = (seconds) => {
  const whole = Math.floor(seconds || 0);
  return `${String(Math.floor(whole / 60)).padStart(2, "0")}:${String(whole % 60).padStart(2, "0")}`;
};

const line = (character) => Array.from({ length: WAVE_CELLS }, (_, i) => <span key={i}>{character}</span>);
const lineAhead = line("─");
const linePlayed = line("━");
const FOLD_MS = 520; // keep in step with --fold in studio.css

// Both states stay in the DOM and their sizes ease between 0 and natural, so
// switching views can reverse halfway without a jump.
function Fold({ open, className = "", children }) {
  return <div className={`term-fold ${className}`} data-open={open} inert={!open}><div>{children}</div></div>;
}

function Reveal({ on, children }) {
  return <span className="term-reveal" data-on={on}><span>{children}</span></span>;
}

const Swap = ({ value, options }) => options.map(option => <Reveal key={option} on={option === value}>{option}</Reveal>);

// The new cover fades in over the old one once it has loaded.
function Cover({ src }) {
  const [layers, setLayers] = useState([src]);
  if (layers.at(-1) !== src) setLayers([layers.at(-1), src]);
  return (
    <span className="term-pixels">
      {layers.map(layer => <img key={layer} src={layer} alt="" draggable="false"
        onLoad={event => { event.currentTarget.dataset.ready = "true"; }} />)}
    </span>
  );
}

function timeLabel(seconds) {
  const whole = Math.floor(seconds);
  return [Math.floor(whole / 60), whole % 60].map(unit => fa(unit).padStart(2, "۰")).join(":");
}

function Marked({ text, ranges }) {
  if (!ranges?.length) return text;
  const parts = [];
  let marked = false;
  for (let i = 0; i < text.length; i++) {
    const on = ranges.some(([start, end]) => i >= start && i < end);
    if (on === marked && parts.length) parts[parts.length - 1].text += text[i];
    else parts.push({ on, text: text[i] });
    marked = on;
  }
  return parts.map((part, i) => part.on ? <mark key={i}>{part.text}</mark> : part.text);
}

// The block caret follows the text while typing at its end; anywhere else, and
// in Persian text, the browser's own caret is the accurate one.
function syncCaret(input) {
  const { value } = input;
  const atEnd = input.selectionStart === value.length && input.selectionEnd === value.length;
  input.dataset.block = Boolean(value && atEnd && !/[\u0600-\u06ff]/.test(value) && input.scrollWidth <= input.clientWidth);
}

// Memoized apart from the panel, which renders on every tick of the play position.
const Queue = memo(function Queue({ tracks, trackIndex, playing, sheet, finding, results, pick, select }) {
  const list = useRef(null);
  const previousSelection = useRef(null);
  const middle = Math.floor(tracks.length / 2);
  const first = (trackIndex + tracks.length - middle) % tracks.length;
  const rows = results ?? tracks.map((_, offset) => ({ index: (first + offset) % tracks.length }));
  const filtered = Boolean(results);

  useLayoutEffect(() => {
    const viewport = list.current;
    const rows = viewport.children;
    const previous = previousSelection.current;
    previousSelection.current = { trackIndex, sheet, filtered };
    if (filtered) return;
    const pitch = rows[1].offsetTop - rows[0].offsetTop;
    const center = rows[middle].offsetTop - rows[0].offsetTop + (rows[0].offsetHeight - viewport.clientHeight) / 2;

    if (previous?.sheet === sheet && !previous.filtered && previous.trackIndex !== trackIndex && !reducedMotion()) {
      // The circular list rotated. Keep the new row where it was before scrolling it to the middle.
      const previousFirst = (previous.trackIndex + tracks.length - middle) % tracks.length;
      const previousOffset = (trackIndex - previousFirst + tracks.length) % tracks.length;
      viewport.scrollTop += (middle - previousOffset) * pitch;
      viewport.scrollTo({ top: center, behavior: "smooth" });
    } else {
      viewport.scrollTop = center;
      if (previous?.filtered && !reducedMotion()) viewport.animate({ opacity: [0, 1] }, { duration: 260, easing: "ease" });
    }
  }, [trackIndex, sheet, filtered, tracks.length, middle]);

  useLayoutEffect(() => { if (results) list.current.scrollTop = 0; }, [results]);
  useEffect(() => {
    if (filtered) list.current.querySelector(".is-picked")?.scrollIntoView({ block: "nearest", behavior: reducedMotion() ? "auto" : "smooth" });
  }, [pick, filtered]);

  // On phones the list grows while searching. Keep the current song in the
  // middle as it resizes.
  useEffect(() => {
    if (!sheet || filtered) return;
    const viewport = list.current;
    const observer = new ResizeObserver(() => {
      const row = viewport.querySelector("[aria-current]");
      if (row) viewport.scrollTop = row.offsetTop - (viewport.clientHeight - row.offsetHeight) / 2;
    });
    observer.observe(viewport);
    const timer = setTimeout(() => observer.disconnect(), FOLD_MS + 200);
    return () => { clearTimeout(timer); observer.disconnect(); };
  }, [sheet, finding, filtered]);

  return (
    <ul className="term-rows" data-filtered={filtered} ref={list} dir="ltr" aria-label={filtered ? "نتیجهٔ جستجو" : "فهرست پخش"}>
      {filtered && !rows.length && <li className="term-none">
        <span aria-hidden="true"><i>✗</i> 0 matches</span>
        <p dir="rtl">آهنگی با این اسم پیدا نشد. اسم آهنگ یا خواننده را جور دیگری بنویس.</p>
      </li>}
      {rows.map(({ index, title, artist }, offset) => {
        const item = tracks[index];
        const selected = index === trackIndex;
        return (
          <li key={item.source} style={filtered ? { "--i": Math.min(offset, 7) } : undefined}>
            <button type="button" className={filtered && offset === pick ? "term-row is-picked" : "term-row"} aria-current={selected ? "true" : undefined}
              onClick={() => select.current(index)}>
              <span className="term-number" aria-hidden="true">{selected ? "▶" : String(index + 1).padStart(2, "0")}</span>
              <img src={coverFor(item.source)} alt="" width="36" height="36" loading="lazy" draggable="false" />
              <span className="term-row-text"><b><Marked text={item.title} ranges={title} /></b><span><Marked text={item.artist} ranges={artist} /></span></span>
              <span className={`playlist-track-indicator${playing ? " is-playing" : ""}`} aria-hidden="true"><i /><i /><i /></span>
              <span className="term-length">{clock(trackWaveforms[item.source]?.duration)}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
});

export function PlaylistPanel({
  tracks, trackIndex, playing, position, duration, onSelect, onClose, onSeek,
  onToggle, onPrevious, onNext, error, sheet, mediaRef,
}) {
  const anchor = useRef(null);
  const select = useRef(onSelect);
  const search = useRef(null);
  const headingId = useId();
  const [query, setQuery] = useState("");
  const [pick, setPick] = useState(0);
  const [searchFocused, setSearchFocused] = useState(false);
  const results = useMemo(() => searchTracks(tracks, query), [tracks, query]);
  const finding = searchFocused || Boolean(results);
  const [lyricsOpen, setLyricsOpen] = useState(false);
  const [lyricsMounted, setLyricsMounted] = useState(false);
  const track = tracks[trackIndex];
  const cover = coverFor(track.source);
  const artworkKey = track.source.slice(track.source.lastIndexOf("/") + 1, -4);
  const [highlight, shade] = trackArtwork[artworkKey] ?? [];
  const waveform = trackWaveforms[track.source];
  const length = duration ?? waveform?.duration ?? 0;
  const elapsed = Math.min(position, length);
  const progress = length ? elapsed / length : 0;
  const toggleLabel = playing ? "مکث" : "پخش";
  const fileName = `${artworkKey}.mp3`;
  const state = playing ? <span className="term-ok">✓ Accepted</span> : <span className="term-warn">⏸ paused</span>;
  const wave = useMemo(() => Array.from({ length: WAVE_CELLS }, (_, i) => {
    const bars = trackWaveforms[track.source]?.bars ?? [50];
    const value = bars[Math.min(bars.length - 1, Math.floor((i / WAVE_CELLS) * bars.length))];
    return <span key={i}>{BLOCKS[Math.min(7, Math.floor((value / 100) * 7.99))]}</span>;
  }), [track.source]);

  useEffect(() => {
    select.current = index => {
      onSelect(index);
      updateQuery("");
      search.current.blur();
    };
  });
  useLayoutEffect(() => syncCaret(search.current), [query]);

  function updateQuery(value) {
    setQuery(value);
    setPick(0);
  }

  function toggleLyrics() {
    updateQuery("");
    setLyricsOpen(open => !open);
  }

  function onSearchKey(event) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (results?.length) setPick((pick + (event.key === "ArrowDown" ? 1 : -1) + results.length) % results.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (results?.length) select.current(results[pick].index);
    } else if (event.key === "Escape") {
      // First clears, then leaves the field; only after that does it close the player.
      event.preventDefault();
      if (query) updateQuery("");
      else event.currentTarget.blur();
    }
  }

  // The on-screen keyboard covers the bottom of the sheet, so lift it.
  useEffect(() => {
    const visible = window.visualViewport;
    if (!sheet || !visible) return;
    const element = anchor.current;
    const lift = () => element.style.setProperty("--keyboard",
      `${visible.scale > 1.01 ? 0 : Math.max(0, Math.round(window.innerHeight - visible.height - visible.offsetTop))}px`);
    lift();
    visible.addEventListener("resize", lift);
    visible.addEventListener("scroll", lift);
    return () => {
      visible.removeEventListener("resize", lift);
      visible.removeEventListener("scroll", lift);
      element.style.removeProperty("--keyboard");
    };
  }, [sheet]);

  // Lyrics stay mounted until their fold has closed.
  useEffect(() => {
    const timer = setTimeout(() => setLyricsMounted(lyricsOpen), lyricsOpen ? 0 : FOLD_MS);
    return () => clearTimeout(timer);
  }, [lyricsOpen]);

  // While the player is open, the keys drawn on it (space, ← →, L) do what they
  // say and nothing else, whatever has focus: caught before the page, a focused
  // button, the seek slider or a field behind the player can use them.
  // The player's own search box still has to take text: L always types there,
  // and space does once there is something to search for.
  useEffect(() => {
    const actions = { Space: onToggle, ArrowLeft: onPrevious, ArrowRight: onNext, KeyL: toggleLyrics };
    function actionFor(event) {
      if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return null;
      if (event.target === search.current && (event.code === "KeyL" || (event.code === "Space" && event.target.value))) return null;
      return actions[event.code] ?? null;
    }
    function onActionKey(event) {
      const action = actionFor(event);
      if (!action) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (event.type === "keydown" && !event.repeat) action();
    }
    function onSlash(event) {
      if (event.key !== "/" || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.target.closest?.("input, textarea, select, [contenteditable='true']")) return;
      event.preventDefault();
      search.current.focus({ preventScroll: true });
    }
    // keyup too: some browsers press a focused button when space is let go
    window.addEventListener("keydown", onActionKey, true);
    window.addEventListener("keyup", onActionKey, true);
    window.addEventListener("keydown", onSlash);
    return () => {
      window.removeEventListener("keydown", onActionKey, true);
      window.removeEventListener("keyup", onActionKey, true);
      window.removeEventListener("keydown", onSlash);
    };
  }, [onToggle, onPrevious, onNext]);
  useLayoutEffect(() => {
    const element = anchor.current;
    if (sheet) {
      if (!element.matches(":modal")) {
        element.removeAttribute("open");
        // Otherwise the search field would take focus and raise the keyboard.
        element.querySelector(".playlist-close").setAttribute("autofocus", "");
        element.showModal();
      }
      return;
    }
    if (element.matches(":modal")) element.close();
    element.setAttribute("open", "");

    function place() {
      const margin = 12;
      const trigger = element.parentElement.getBoundingClientRect();
      const viewport = document.documentElement.clientWidth;
      const width = element.offsetWidth;
      const left = Math.max(margin, Math.min(trigger.left, viewport - width - margin));
      element.style.setProperty("--playlist-left", `${left}px`);
      element.style.setProperty("--playlist-top", `${Math.max(margin, trigger.bottom)}px`);
    }
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, { passive: true });
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place);
    };
  }, [sheet]);

  return (
    <dialog className="playlist-anchor" ref={anchor} id="sound-playlist" aria-labelledby={headingId} dir="rtl"
      onCancel={event => { event.preventDefault(); onClose(); }}
      onClick={event => { if (sheet && event.target === event.currentTarget) onClose(); }}>
      <div className="playlist-panel" data-lyrics={lyricsOpen} data-finding={finding}>
        <header className="playlist-header">
          <h2 id={headingId}>پلیر موسیقی</h2>
          <div className="term-find" dir="ltr" data-typed={Boolean(query)}
            style={{ "--track-highlight": highlight, "--track-shade": shade }}
            onPointerDown={event => {
              if (event.target.closest("input, button")) return;
              event.preventDefault();
              search.current.focus({ preventScroll: true });
            }}>
            <b aria-hidden="true">❯</b>
            <span className="term-find-box">
              <input ref={search} type="text" value={query} placeholder={sheet ? "find" : "find song, artist"}
                aria-label="جستجوی آهنگ یا خواننده" autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck="false" enterKeyHint="go"
                onChange={event => updateQuery(event.currentTarget.value)} onKeyDown={onSearchKey} onSelect={event => syncCaret(event.currentTarget)}
                onFocus={() => { setSearchFocused(true); setLyricsOpen(false); }} onBlur={() => setSearchFocused(false)} />
              <span className="term-find-caret" aria-hidden="true">{query}</span>
            </span>
            {results && <em data-empty={!results.length} aria-hidden="true">{results.length}/{tracks.length}</em>}
            {query ? <button type="button" aria-label="پاک کردن جستجو" title="پاک کردن (Esc)" onPointerDown={event => event.preventDefault()}
              onClick={() => { updateQuery(""); search.current.focus({ preventScroll: true }); }}>×</button>
              : <kbd aria-hidden="true">/</kbd>}
            <span className="term-find-status" role="status">
              {results && (results.length ? `${fa(results.length)} آهنگ پیدا شد. انتخاب: ${tracks[results[pick].index].title}` : "آهنگی پیدا نشد.")}
            </span>
          </div>
          <button type="button" className="playlist-close" aria-label="بستن پلیر" onClick={onClose}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>
          </button>
        </header>

        <div className="playlist-feature playlist-term" data-playing={playing}
          style={{ "--track-highlight": highlight, "--track-shade": shade, "--progress": progress }}>
          <div className="term-tabs" dir="ltr" aria-hidden="true">
            <i /><i /><i />
            <span className="term-tab">~/music — <Swap value={lyricsOpen ? "lyrics" : "srcpc-player"} options={["srcpc-player", "lyrics"]} /></span>
            <span className="term-shell">⌘ zsh</span>
          </div>
          <Fold open={!(sheet && finding)} className="term-main"><div className="term-body" dir="ltr">
            <div className="term-prompt" aria-hidden="true">
              <b>srcpc</b>@<u>arena</u>:~/music$ <span className="term-cmd"><Swap value={lyricsOpen ? "lyrics" : "play"} options={["play", "lyrics"]} /></span>{" "}
              <span className="term-str">{fileName}</span><span className="term-dim"><Reveal on={lyricsOpen}> --sync</Reveal></span>
            </div>
            <div className={lyricsOpen ? "term-now is-mini" : "term-now"}>
              <button type="button" className="term-cover" aria-expanded={lyricsOpen}
                aria-label={lyricsOpen ? "نمایش کاور آهنگ" : "نمایش متن آهنگ"}
                title={lyricsOpen ? "نمایش کاور آهنگ" : "نمایش متن آهنگ"}
                onClick={toggleLyrics}>
                <Cover src={cover} />
              </button>
              <div className="term-info">
                <div className="term-title" title={track.title}><bdi key={track.source} className="term-fresh">{track.title}</bdi></div>
                <div className="term-meta">
                  <div>
                    <span className="term-dim"><Reveal on={!lyricsOpen}>artist </Reveal></span>
                    <bdi key={track.source} className="term-fresh">{track.artist}</bdi>
                    <Reveal on={lyricsOpen}><span className="term-dim"> · </span>{state}</Reveal>
                  </div>
                  <Fold open={!lyricsOpen}>
                    <div><span className="term-dim">status </span>{state}</div>
                    <div><span className="term-dim">queue  </span>{String(trackIndex + 1).padStart(2, "0")}<span className="term-dim">/{tracks.length}</span></div>
                  </Fold>
                </div>
              </div>
            </div>

            <Fold open={lyricsOpen}>
              {(lyricsOpen || lyricsMounted) && <PlaylistLyrics key={track.source} source={track.source} mediaRef={mediaRef}
                playing={playing} position={position} onSeek={onSeek} />}
            </Fold>
            <Fold open={!lyricsOpen}>
              <div key={track.source} className="term-wave term-fresh" aria-hidden="true">
                <div>{wave}</div><div className="term-played">{wave}</div>
              </div>
            </Fold>

            <div className="playlist-timeline term-timeline">
              <div className="playlist-seek term-seek" data-playing={playing}>
                <div className="term-progress" aria-hidden="true">
                  <div>{lineAhead}</div>
                  <div className="term-played">{linePlayed}</div>
                  <i>█</i>
                </div>
                <input type="range" min="0" max={length} step="0.1" value={elapsed} disabled={!length}
                  aria-label="زمان پخش" aria-valuetext={`${timeLabel(elapsed)} از ${timeLabel(length)}`}
                  onChange={event => onSeek(Number(event.currentTarget.value))} />
              </div>
              <div className="term-times"><span>{clock(elapsed)}</span><span className="term-pct">{Math.round(progress * 100)}%</span><span>{clock(length)}</span></div>
            </div>

            <div className="term-keys" role="group" aria-label="کنترل پخش">
              <button type="button" aria-label="آهنگ قبلی" title="آهنگ قبلی (←)" onClick={onPrevious}><kbd>←</kbd>prev</button>
              <button type="button" className="term-key-main" aria-label={toggleLabel} title={`${toggleLabel} (space)`} onClick={onToggle}>
                <kbd>space</kbd><span><Swap value={playing ? "pause" : "play"} options={["play", "pause"]} /></span>
              </button>
              <button type="button" aria-label="آهنگ بعدی" title="آهنگ بعدی (→)" onClick={onNext}><kbd>→</kbd>next</button>
              <button type="button" aria-pressed={lyricsOpen} aria-label="متن آهنگ" title="متن آهنگ (L)"
                onClick={toggleLyrics}><kbd>L</kbd>lyrics</button>
            </div>
          </div></Fold>
          <Fold open={!lyricsOpen} className="term-queue">
            <div className="term-split" dir="ltr" aria-hidden="true"><span>queue</span><em>{results ? `${results.length} found` : `${trackIndex + 1}/${tracks.length}`}</em></div>
            <div className="term-prompt" dir="ltr" aria-hidden="true">
              {!(sheet && results) && <><b>srcpc</b>@<u>arena</u>:~/music</>}$ <span className="term-cmd">ls</span> <span className="term-str">queue/</span>
              {results && <span className="term-fresh"><span className="term-dim"> | </span><span className="term-cmd">grep</span> <span className="term-str">"<bdi>{query.trim()}</bdi>"</span></span>}
            </div>
            <Queue tracks={tracks} trackIndex={trackIndex} playing={playing} sheet={sheet}
              finding={finding} results={results} pick={pick} select={select} />
          </Fold>
          <div className="term-status" dir="ltr" aria-hidden="true">
            <span className="term-mode"><Swap value={lyricsOpen ? "LYRICS" : playing ? "PLAYING" : "PAUSED"} options={["PLAYING", "PAUSED", "LYRICS"]} /></span>
            <span className="term-file">{fileName}</span>
            <span className="term-fill" />
            <span className="term-pos">{tracks.length} tracks</span>
          </div>
        </div>

        {error && <p className="playlist-error" role="status">{error}</p>}
      </div>
    </dialog>
  );
}
