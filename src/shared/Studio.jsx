import React,{useState,useRef,useEffect,useSyncExternalStore,useCallback} from 'react';
import Link from 'next/link';
import { contestHref } from '../contexts/contest/domain/routes.mjs';
import { formatContestDuration } from '../contexts/contest/domain/time.mjs';
import {fa} from './ui';
import { PlaylistPanel } from './PlaylistPanel';
import { playlist } from './playlist';
import { trackWaveforms } from './trackWaveforms';
import { useStarFlight } from './star-flight';
import { reducedMotion } from './motion';
const pieces=[
 ['brace','19%','33%','13%',2.4],['zero','76%','15%','10%',1.7],
 ['one','74%','68%','8%',2.3],['plus','15%','69%','10%',1.6],['angle','43%','83%','12%',2],
 ['slash','88%','42%','6%',1.5],['hash','37%','12%','7%',1.4],
];
export function Scene({starAnchor, starFlight}){
 const frame=useRef(null),[palette,setPalette]=useState(0);
 // The headline, its button and the music button take the sculpture's color (--art-* in studio.css).
 useEffect(()=>{document.documentElement.dataset.art=palette},[palette]);
 useEffect(()=>()=>{delete document.documentElement.dataset.art},[]);
 function move(e){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const b=e.currentTarget.getBoundingClientRect(),x=(e.clientX-b.left)/b.width-.5,y=(e.clientY-b.top)/b.height-.5;
  frame.current.style.setProperty('--mx',x.toFixed(3));frame.current.style.setProperty('--my',y.toFixed(3));
 }
 function reset(){frame.current.style.setProperty('--mx',0);frame.current.style.setProperty('--my',0)}
 return <button className="studio-scene" aria-label="مجسمهٔ تعاملی کد؛ برای تغییر رنگ کلیک کن" ref={frame} onPointerMove={move} onPointerLeave={reset} onClick={()=>setPalette(p=>(p+1)%4)} style={{'--art-hue':palette*85+'deg','--art-saturation':palette===0?1.35:2.2}} dir="ltr">
 <span className="orbital-grid"/><span className="orbit-line orbit-one"/><span className="orbit-line orbit-two"/><span className="orbit-line orbit-three"/>
 <span className="spark-dust" aria-hidden="true">{Array.from({length:43},(_,i)=><i key={i} style={{left:(i*37.3+7)%94+'%',top:(i*i*1.28+12)%87+'%',opacity:i%3===0?.68:.26}}/>)}</span>
 <span ref={starAnchor} className="sculpt sculpt-star">
  <img ref={starFlight} src="/art/star.webp" alt="" draggable="false"/>
 </span>
 {pieces.map(([name,x,y,w,s],i)=><span key={name} className={'sculpt sculpt-'+name} style={{left:x,top:y,width:w,'--depth':s,'--delay':(-i*1.3)+'s'}}><img src={'/art/'+name+'.webp'} alt="" draggable="false"/></span>)}
 </button>
}
const wavePath = "M0 10 C2.5 10 3 7 5 7 S8 13 10 13 S13 3 16 3 S20 16 23 16 S28 8 31 8 S35 12 38 12 S43 5 46 5 S49 10 54 10";
const doubleClickDelay = 320;
const playlistSheetQuery = "(hover: none) and (pointer: coarse)";
const musicCookieAge = 90 * 24 * 60 * 60;

function readPlayback(cookieName) {
  const entry = document.cookie.split(/;\s*/).find(cookie => cookie.startsWith(`${cookieName}=`));
  if (!entry) return null;
  try {
    const [source, seconds] = JSON.parse(decodeURIComponent(entry.slice(cookieName.length + 1)));
    const index = playlist.findIndex(track => track.source === source);
    if (index < 0 || !Number.isFinite(seconds) || seconds < 0) return null;
    const duration = trackWaveforms[source]?.duration;
    return { index, seconds: duration ? Math.min(seconds, Math.max(0, duration - 0.1)) : seconds };
  } catch {
    return null;
  }
}

function subscribeToPlaylistLayout(notify) {
  const media = window.matchMedia(playlistSheetQuery);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
}

const prefersPlaylistSheet = () => window.matchMedia(playlistSheetQuery).matches;
const serverPrefersPlaylistSheet = () => false;

export function Sound({ accountId }) {
  const audio = useRef(null);
  const spare = useRef(null);
  const segue = useRef(null);
  const currentTrack = useRef(0);
  const savedPlayback = useRef(null);
  const playRequested = useRef(false);
  const controls = useRef(null);
  const trigger = useRef(null);
  const pendingClick = useRef(null);
  const closing = useRef(null);
  const [showPlaylist, setShowPlaylist] = useState(false);
  const [trackIndex, setTrackIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(null);
  const [error, setError] = useState("");
  const sheet = useSyncExternalStore(subscribeToPlaylistLayout, prefersPlaylistSheet, serverPrefersPlaylistSheet);
  const cookieName = `srcpc_music_${encodeURIComponent(accountId)}`;

  const rememberPlayback = useCallback((force = true, position = audio.current?.currentTime) => {
    if (!Number.isFinite(position)) return;
    const index = currentTrack.current;
    const seconds = Math.round(position * 10) / 10;
    const previous = savedPlayback.current;
    if (!previous && index === 0 && seconds === 0) return;
    if (previous?.index === index && Math.abs(seconds - previous.seconds) < (force ? 0.1 : 5)) return;
    const value = encodeURIComponent(JSON.stringify([playlist[index].source, seconds]));
    const secure = location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${cookieName}=${value}; Path=/; Max-Age=${musicCookieAge}; SameSite=Lax${secure}`;
    savedPlayback.current = { index, seconds };
  }, [cookieName]);

  useEffect(() => () => {
    clearTimeout(pendingClick.current);
    if (segue.current) cancelAnimationFrame(segue.current.frame);
    spare.current?.pause();
  }, []);

  function openPlaylist() {
    closing.current?.cancel();
    closing.current = null;
    setShowPlaylist(true);
  }

  function closePlaylist() {
    if (closing.current) return;
    const finish = () => {
      closing.current = null;
      if (!controls.current) return;
      const restoreFocus = controls.current.contains(document.activeElement);
      controls.current.querySelector(".playlist-anchor:modal")?.close();
      if (restoreFocus) trigger.current.focus({ preventScroll: true });
      setShowPlaylist(false);
    };
    const panel = controls.current.querySelector(".playlist-panel");
    if (!panel || reducedMotion()) { finish(); return; }
    closing.current = panel.animate({ opacity: 0, transform: `translateY(${sheet ? 18 : -8}px)` },
      { duration: 200, easing: "cubic-bezier(.4,0,1,1)", fill: "forwards" });
    closing.current.onfinish = finish;
  }

  useEffect(() => {
    if (!showPlaylist || sheet) return;
    function outside(event) {
      if (!controls.current.contains(event.target)) closePlaylist();
    }
    function escape(event) {
      if (event.key === "Escape" && !event.defaultPrevented) closePlaylist();
    }
    window.addEventListener("pointerdown", outside);
    window.addEventListener("keydown", escape);
    return () => {
      window.removeEventListener("pointerdown", outside);
      window.removeEventListener("keydown", escape);
    };
  }, [showPlaylist, sheet]);

  useEffect(() => {
    const player = audio.current;
    const saved = readPlayback(cookieName);
    if (saved) {
      const { index, seconds } = saved;
      savedPlayback.current = saved;
      currentTrack.current = index;
      if (index !== 0) player.src = playlist[index].source;
      player.currentTime = seconds;
      setTrackIndex(index);
      setPosition(seconds);
    }

    const save = () => rememberPlayback();
    const saveWhenHidden = () => { if (document.hidden) save(); };
    window.addEventListener("pagehide", save);
    document.addEventListener("visibilitychange", saveWhenHidden);
    return () => {
      window.removeEventListener("pagehide", save);
      document.removeEventListener("visibilitychange", saveWhenHidden);
      rememberPlayback(true, player.currentTime);
      player.pause();
    };
  }, [cookieName, rememberPlayback]);

  async function play(player) {
    playRequested.current = true;
    player.volume = 0.42;
    setError("");
    try {
      await player.play();
    } catch (cause) {
      if (cause.name !== "AbortError") {
        playRequested.current = false;
        setError("پخش موسیقی ممکن نشد. دوباره امتحان کن.");
      }
    }
  }

  function toggle() {
    const player = audio.current;
    if (player.paused) play(player);
    else {
      playRequested.current = false;
      player.pause();
    }
  }

  function seek(seconds) {
    audio.current.currentTime = seconds;
    setPosition(seconds);
    rememberPlayback();
  }

  // A track marked flowsInto (same album, no silence between) hands over to a
  // second, preloaded element on the frame it ends, so the next one starts
  // without the gap a src change would leave.
  function cancelSegue() {
    if (!segue.current) return;
    cancelAnimationFrame(segue.current.frame);
    segue.current = null;
  }

  function prepareSegue(player) {
    const from = currentTrack.current;
    const target = playlist[from].flowsInto;
    if (!target || player.paused || segue.current?.from === from) return;
    if (!(player.duration - player.currentTime < 15)) return;
    const to = playlist.findIndex(track => track.source === target);
    if (to < 0) return;
    const next = spare.current;
    next.preload = "auto";
    next.src = target;
    next.load();
    const pending = { from, to, frame: 0 };
    segue.current = pending;
    const watch = () => {
      if (segue.current !== pending) return;
      const current = audio.current;
      if (!current.paused && current.duration - current.currentTime <= 0.05) handOver();
      else pending.frame = requestAnimationFrame(watch);
    };
    pending.frame = requestAnimationFrame(watch);
  }

  function handOver() {
    const pending = segue.current;
    if (!pending) return false;
    cancelSegue();
    const previous = audio.current;
    const next = spare.current;
    audio.current = next;
    spare.current = previous;
    currentTrack.current = pending.to;
    setTrackIndex(pending.to);
    setPosition(0);
    setDuration(Number.isFinite(next.duration) && next.duration > 0 ? next.duration : null);
    next.currentTime = 0;
    play(next);
    previous.pause();
    rememberPlayback(true, 0);
    return true;
  }

  function selectTrack(index, shouldPlay = true) {
    cancelSegue();
    clearTimeout(pendingClick.current);
    pendingClick.current = null;
    const player = audio.current;
    const changed = index !== currentTrack.current;
    if (changed) {
      currentTrack.current = index;
      playRequested.current = shouldPlay;
      setPlaying(false);
      setPosition(0);
      setDuration(null);
      setTrackIndex(index);
      player.src = playlist[index].source;
      rememberPlayback(true, 0);
    }
    if (shouldPlay && (changed || player.paused)) play(player);
  }

  function stepTrack(direction, shouldPlay = !audio.current.paused) {
    selectTrack((currentTrack.current + direction + playlist.length) % playlist.length, shouldPlay);
  }

  // Delay a pointer click long enough to distinguish it from a second tap.
  function handleClick(event) {
    const openPlayer = sheet || event.nativeEvent.pointerType === "touch";
    const singleClick = openPlayer ? openPlaylist : toggle;
    if (event.detail === 0) {
      clearTimeout(pendingClick.current);
      pendingClick.current = null;
      singleClick();
      return;
    }
    if (pendingClick.current !== null) {
      clearTimeout(pendingClick.current);
      pendingClick.current = null;
      stepTrack(1, true);
      return;
    }
    pendingClick.current = setTimeout(() => {
      pendingClick.current = null;
      singleClick();
    }, doubleClickDelay);
  }

  // Both media elements share these; only the one playing now is listened to.
  const active = handler => event => { if (event.currentTarget === audio.current) handler(event); };
  const mediaEvents = {
    onPlay: active(() => { playRequested.current = true; setPlaying(true); }),
    onPause: active(event => {
      setPlaying(false);
      if (event.currentTarget.paused && !event.currentTarget.ended) playRequested.current = false;
      rememberPlayback();
    }),
    onTimeUpdate: active(event => {
      setPosition(event.currentTarget.currentTime);
      rememberPlayback(false);
      prepareSegue(event.currentTarget);
    }),
    onDurationChange: active(event => {
      const value = event.currentTarget.duration;
      setDuration(Number.isFinite(value) && value > 0 ? value : null);
    }),
    onEnded: active(() => { if (!handOver() && playRequested.current) stepTrack(1, true); }),
    onError: active(() => { playRequested.current = false; setPlaying(false); setError("فایل موسیقی بارگیری نشد."); }),
  };

  const label = sheet ? "باز کردن پلیر موسیقی" : playing ? "مکث موسیقی" : "پخش موسیقی";
  return <div className="sound-control" ref={controls}
    onPointerEnter={event => {
      if (!sheet && event.pointerType === "mouse") openPlaylist();
    }}
    onFocus={event => { if (!sheet && event.target.matches(":focus-visible")) openPlaylist(); }}>
    <audio ref={audio} src={playlist[0].source} preload="none" {...mediaEvents} />
    <audio ref={spare} preload="none" {...mediaEvents} />
    <button type="button" ref={trigger} className={`sound-switch${playing ? " is-playing" : ""}`}
      aria-label={label} aria-pressed={sheet ? undefined : playing} aria-haspopup="dialog" aria-expanded={showPlaylist}
      aria-controls={showPlaylist ? "sound-playlist" : undefined} onClick={handleClick}
      onKeyDown={event => {
        if (event.key === "ArrowDown") {
          event.preventDefault();
          openPlaylist();
          requestAnimationFrame(() => controls.current?.querySelector(".term-row[aria-current]")?.focus({ preventScroll: true }));
        }
      }}>
      <svg viewBox="0 0 26 20" fill="none" aria-hidden="true">
        <g className="sound-wave-track">
          <path d={wavePath} />
          <path d={wavePath} transform="translate(54 0)" />
        </g>
      </svg>
    </button>
    {showPlaylist && <PlaylistPanel sheet={sheet} tracks={playlist} trackIndex={trackIndex} playing={playing} mediaRef={audio}
      position={position} duration={duration} onSeek={seek}
      onToggle={toggle} onPrevious={() => stepTrack(-1)} onNext={() => stepTrack(1)}
      onSelect={index => selectTrack(index)} onClose={closePlaylist} error={error} />}
    {error && !showPlaylist && <div className="sound-track-error" role="status" dir="rtl">{error}</div>}
  </div>;
}

const splashDuration = 3000;

export function Splash({ skip = false }) {
  const [phase, setPhase] = useState("pending");

  useEffect(() => {
    const root = document.documentElement;
    if (skip) {
      setPhase("done");
      root.classList.remove("first-visit");
      try { localStorage.setItem("orbit:introduced", "1"); } catch {}
      return;
    }
    if (!root.classList.contains("first-visit")) {
      setPhase("done");
      return;
    }
    setPhase("running");
    const timer = setTimeout(() => {
      setPhase("done");
      root.classList.remove("first-visit");
      try {
        localStorage.setItem("orbit:introduced", "1");
      } catch {}
    }, splashDuration);
    return () => clearTimeout(timer);
  }, [skip]);

  return !skip && phase !== "done" ? (
    <div className="splash" data-phase={phase} role="status" aria-label="در حال بارگذاری"
      style={{ "--splash-duration": `${splashDuration}ms` }}>
      <img src="/art/brand-color.webp" alt="SRCPC" />
      <div className="pixel-progress" dir="ltr" aria-hidden="true">
        {Array.from({ length: 10 }, (_, index) => <i key={index} style={{ "--pixel-index": index }} />)}
      </div>
    </div>
  ) : null;
}
export function ContestTeaser() {
  return (
    <section className="contest-teaser" aria-labelledby="teaser-heading">
      <img src="/art/brand-color.webp" alt="SRCPC" />
      <h1 id="teaser-heading">آمادهٔ مسابقهٔ حضوری هستید؟</h1>
    </section>
  );
}

export function Hero({onEnter,teamHint,problemCount,clock,durationMinutes,ended,upcoming}){
 const stage = useRef(null);
 const headline = useRef(null);
 const starAnchor = useRef(null);
 const starFlight = useRef(null);
 useStarFlight(stage, headline, starAnchor, starFlight);
 return <section className="studio-hero" ref={stage}><div className="poster-copy">
 <div className="poster-kicker" dir="ltr"><i/> SRCPC <span>/</span> PROGRAMMING CONTEST</div>
 <h1>فکر کن. کد بزن.<br/><strong ref={headline}>چالش را حل کن.</strong></h1>
 <p>{Number.isInteger(problemCount) ? fa(problemCount) + " مسئله، " : ""}{formatContestDuration(durationMinutes)} و کلی ایده برای کشف کردن.<br/>میدان برای راه‌حل تو آماده است.</p>
 {clock && (
  <div className="hero-countdown" role="timer" aria-labelledby="hero-countdown-label">
   <span id="hero-countdown-label">{ended ? "مسابقه پایان یافت" : upcoming ? "تا شروع مسابقه" : "تا پایان مسابقه"}</span>
   <div className="hero-countdown-units" dir="ltr">
    {clock.map((value, index) => (
     <div key={index} className="hero-countdown-unit">
      <b>{value.toLocaleString("fa-IR", {minimumIntegerDigits:2, useGrouping:false})}</b>
      <small>{["ساعت","دقیقه","ثانیه"][index]}</small>
     </div>
    ))}
   </div>
  </div>
 )}
 <div className="hero-controls"><button className="enter-arena" onClick={onEnter}><span dir="ltr">&lt;/&gt;</span>ورود به میدان</button><Link className="see-scores" href={contestHref("standings", teamHint)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20V10h5v10m1 0V4h5v16m1 0v-7h5v7"/></svg>جدول امتیازها</Link></div>
 </div><Scene starAnchor={starAnchor} starFlight={starFlight}/></section>
}
export function RaceStrip({start,problemCount,durationMinutes}){
 const date=start?new Date(start).toLocaleDateString('fa-IR',{timeZone:'Asia/Tehran',day:'numeric',month:'long'}):'';
 const hours = Math.floor(durationMinutes / 60);
 const minutes = durationMinutes % 60;
 const duration = minutes ? `${fa(hours)}:${minutes.toLocaleString("fa-IR", { minimumIntegerDigits: 2 })}` : fa(hours);
 return <section className="race-strip" aria-label="مشخصات مسابقه">
 <div className="race-stat"><b>{Number.isInteger(problemCount) ? fa(problemCount) : "—"}</b><span>مسئله</span></div>
 <div className="race-stat"><b dir="ltr">{duration}</b><span>{minutes ? "ساعت و دقیقهٔ رقابت" : "ساعت رقابت"}</span></div>
 <div className="race-stat"><b>{fa(7)}</b><span>زبان برنامه‌نویسی</span></div>
 <div className="race-date"><b>{date}</b></div>
 </section>
}
const mainViews = [
  ["arena", "میدان مسابقه"],
  ["submissions", "ارسال‌های تیم"],
  ["standings", "جدول امتیازها"],
];

export function StudioNav({ view, teamHint, isAdmin }) {
  const views = isAdmin ? [...mainViews, ["admin", "مدیریت"]] : mainViews;
  return (
    <nav className="studio-nav" aria-label="منوی اصلی" dir="rtl">
      {views.map(([id, label]) => (
        <Link key={id} href={contestHref(id, teamHint)} data-view={id} prefetch={id === "admin" ? false : undefined}
          aria-current={view === id ? "page" : undefined}>
          <span className="studio-nav-icon" aria-hidden="true" />
          <span className="studio-nav-label">{label}</span>
        </Link>
      ))}
    </nav>
  );
}

export function Brand(){return <span className="studio-brand" dir="ltr"><img src="/art/brand-color.webp" alt="SRCPC"/></span>}
// Stepped contours follow the front faces of the supplied pixel wordmark.
const wordmark = [
  ["#ff4160", "M83 70H186V110H209V132H168V110H84V154H188V175H210V254H169V275H66V254H45V214H85V235H168V195H83V174H39V110H62V90H83Z"],
  ["#ffc83d", "M279 70H385V110H406V174H364V215H386V254H407V275H365V255H344V215H323V195H281V275H240V90H279ZM281 110V154H364V110Z"],
  ["#3faaff", "M480 70H582V110H604V143H563V110H480V235H563V198H604V254H583V275H459V254H439V90H480Z"],
  ["#ffc83d", "M674 70H777V110H798V174H757V195H675V275H634V90H674ZM675 110V154H757V110Z"],
  ["#ff4160", "M869 70H974V110H996V143H955V110H870V235H955V198H996V254H975V275H849V254H828V90H869Z"],
];
function MarkPaths({color}) {
 return <svg aria-hidden="true" viewBox="32 61 975 224">
  {wordmark.map(([fill,d])=><path key={d} d={d} fillRule="evenodd" vectorEffect="non-scaling-stroke" fill={color?fill:"none"}/>)}
 </svg>;
}
export function EndMark({hasHero}){
 const wrap=useRef(null);
 const [showScrollTop, setShowScrollTop] = useState(false);
 useEffect(() => {
  const hero = hasHero ? document.querySelector(".studio-hero") : null;
  function updateScrollTop() {
   setShowScrollTop(hero ? hero.getBoundingClientRect().bottom <= 0 : window.scrollY >= window.innerHeight);
  }
  const size = hero ? new ResizeObserver(updateScrollTop) : null;
  if (size) size.observe(hero);
  updateScrollTop();
  window.addEventListener("scroll", updateScrollTop, { passive: true });
  window.addEventListener("resize", updateScrollTop);
  return () => {
   size?.disconnect();
   window.removeEventListener("scroll", updateScrollTop);
   window.removeEventListener("resize", updateScrollTop);
  };
 }, [hasHero]);
 function update(e){const b=e.currentTarget.getBoundingClientRect();wrap.current.style.setProperty('--sx',(e.clientX-b.left)+'px');wrap.current.style.setProperty('--sy',(e.clientY-b.top)+'px');wrap.current.classList.add('glow')}
 return <footer className="studio-footer"><div className="footer-sentence"><p>هر مسئله، فرصتی برای متفاوت فکر کردن.</p></div>{showScrollTop && <button type="button" className="scroll-top" aria-label="بازگشت به بالا" onClick={()=>window.scrollTo({top:0,behavior:reducedMotion()||document.querySelector('.journey.is-on')?'instant':'smooth'})}>
  <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 20V5m-7 7 7-7 7 7"/></svg>
 </button>}
 <div className="wordmark" tabIndex="0" aria-label="نشان تعاملی SRCPC" ref={wrap} onPointerMove={update} onPointerDown={update} onPointerLeave={()=>wrap.current.classList.remove('glow')} onBlur={()=>wrap.current.classList.remove('glow')}><div className="mark-outline"><MarkPaths/></div><div className="mark-colors"><MarkPaths color/></div></div>
 <div className="footer-bottom"><span>تمامی حقوق وب‌سایت مسابقه SRCPC در باشگاه پژوهشگران جوان علوم و تحقیقات محفوظ است. ©۱۴۰۵</span><span>ساخته شده با ❤️ توسط تیم IT باشگاه پژوهشگران جوان علوم و تحقیقات</span></div></footer>
}
