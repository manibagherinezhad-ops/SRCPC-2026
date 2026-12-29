"use client";
import { blobatarUri } from "blobatar/uri";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Brand, ContestTeaser, EndMark, Hero, RaceStrip, Sound, Splash, StudioNav } from "./shared/Studio";
import { useSubmissionResults } from "./contexts/submissions/application/useSubmissionResults";
import React, { useState, useEffect, useCallback, useRef, useMemo, lazy, Suspense } from "react";
import { fa, api } from "./shared/ui";
import { DEMO, DEMO_LOCKED, DEMO_NOTE } from "./demo/mode";
import { Presence, useSoftReveal, reducedMotion } from "./shared/motion";
import { ThemeToggle } from "./shared/ThemeToggle";
import { Journey } from "./shared/journey/StoryJourney";
import { Auth } from "./contexts/identity/presentation/Auth";
const Admin=lazy(()=>import("./contexts/administration/presentation/Admin").then(m=>({default:m.Admin})));
import { ContestArena } from "./contexts/contest/presentation/ContestArena";
import { contestDurationMinutes } from "./contexts/contest/domain/time.mjs";
import { SubmissionHistory } from "./contexts/submissions/presentation/SubmissionHistory";
import { SubmissionSource } from "./contexts/submissions/presentation/SubmissionSource";
import { sampleSource, withSamples } from "./contexts/submissions/samples";
import { Standings } from "./contexts/standings/presentation/Standings";
import { hasFinalResults } from "./contexts/standings/finalResults";

export default function App({ initialState = null, teamHint = null, hydrated = false, view = "arena" }) {
  const router = useRouter();
  const stateRequest=useRef(0);
  const problemMotion = useRef(null), revealSubmission = useRef(null), verdictPanel = useRef(null);
  const [state, setState] = useState(initialState), [error, setError] = useState(""), [now, setNow] = useState(() => initialState?.serverNow || 0), [offset, setOffset] = useState(0), [problem, setProblem] = useState("A"), [tab, setTab] = useState("statement"), [ranking, setRanking] = useState(null), [auth, setAuth] = useState(false), [source, setSource] = useState(null), [toastText, setToast] = useState(""), [sending, setSending] = useState(false), [drafts, setDrafts] = useState({});
  const toast = useCallback((s) => setToast(String(s)), []);
  const refresh = useCallback(async () => {
    const request=++stateRequest.current;
    const before = Date.now();
    try {
      const data = await api("/api/state");
      if(request!==stateRequest.current)return data;
      const receivedAt = Date.now();
      setNow(receivedAt);
      setOffset(data.serverNow - (before + receivedAt) / 2);
      setState(data);
      setError("");
      return data;
    } catch (e) {
      if(request===stateRequest.current)setError(e.message);
      throw e;
    }
  }, []);
  useEffect(() => {
    refresh().catch(() => {
    });
    const t = setInterval(() => {
      if (!document.hidden) refresh().catch(() => {
      });
    }, 8e3);
    return () => clearInterval(t);
  }, [refresh]);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1e3);
    const f = () => {
      setNow(Date.now());
      if (!document.hidden) refresh().catch(() => {
      });
    };
    document.addEventListener("visibilitychange", f);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", f);
    };
  }, [refresh]);
  useEffect(() => {
    if (!toastText) return;
    const t = setTimeout(() => setToast(""), 5500);
    return () => clearTimeout(t);
  }, [toastText]);
  useEffect(() => {
    if (!DEMO) return;
    // download links go straight to the server, past api(); in the demo there is none
    const stop = (event) => {
      if (!event.target.closest?.('a[href^="/api/"], a[href^="/__admin/"]')) return;
      event.preventDefault();
      toast(DEMO_LOCKED);
    };
    document.addEventListener("click", stop, true);
    return () => document.removeEventListener("click", stop, true);
  }, [toast]);
  const me = state?.me;
  const visibleMe = teamHint && me?.profile?.team_id !== teamHint ? null : me?.profile || me?.mode === "email" ? me : null;
  const accountId = visibleMe?.id;
  const avatar = useMemo(() => accountId
    ? blobatarUri(`srcpc:${accountId}`, { background: "circle", size: 26 })
    : null, [accountId]);
  const c = state?.contest;
  const deadline = c?.end ?? 0;
  const durationMinutes = contestDurationMinutes(c);
  const ended = !!c && (c.state === "ended" || now + offset >= deadline);
  const closed = !!state && !me?.admin && (state.closed || ended);
  const teaser = !!c?.teaser && !me?.admin;
  // The super admin can still submit after the contest; those runs count as practice.
  const submissionsEnded = ended && !visibleMe?.superAdmin;
  const practice = ended ? !submissionsEnded : (!!c?.teamPractice || now + offset >= c?.start && c?.mode === "practice");
  const upcoming = !!c && now + offset < c.start;
  const standingsFrozen = Boolean(!me?.admin && c?.standingsFreezeAt && now + offset >= c.standingsFreezeAt);
  const standingsKey = `${me?.id ?? "guest"}:${standingsFrozen ? "frozen" : "live"}`;
  const p = state?.problems.find((p2) => p2.id === problem);
  const problemSet = state?.problemSet || "";
  const sourceLimitBytes = p?.sourceLimitBytes ?? 64 * 1024;
  const sourceLimitLabel = sourceLimitBytes % (1024 * 1024) === 0
    ? `${fa(sourceLimitBytes / (1024 * 1024))} مگابایت`
    : `${fa(sourceLimitBytes / 1024)} کیلوبایت`;
  useSoftReveal(problemMotion, view + "|" + problem + "|" + tab);
  useEffect(() => {
    if (closed) {
      setAuth(false);
      setSource(null);
    }
  }, [closed]);
  useEffect(() => {
    if (teamHint && state && !visibleMe && !closed) setAuth(true);
  }, [!!state, visibleMe?.id, closed, teamHint]);
  useEffect(() => {
    if (view === "admin" && state && !visibleMe?.admin) router.replace("/");
  }, [view, state, visibleMe?.admin, router]);
  useEffect(() => {
    const serverTime = Date.now() + offset;
    const timers = [c?.lobbyStart, c?.start, c?.standingsFreezeAt, deadline]
      .map(boundary => boundary - serverTime)
      .filter(delay => delay > 0 && delay <= 2_147_483_597)
      .map(delay => setTimeout(() => {
        setNow(Date.now());
        refresh().catch(() => {});
      }, Math.ceil(delay) + 50));
    return () => timers.forEach(clearTimeout);
  }, [c?.lobbyStart, c?.start, c?.standingsFreezeAt, deadline, offset, refresh]);
  const { history, refreshHistory, publishQueued } = useSubmissionResults({ profileId: me?.id, isRegistered: !!me?.profile, closed, onError: toast });
  useEffect(() => {
    refreshHistory();
  }, [state?.serverNow, view, refreshHistory, closed]);
  useEffect(() => {
    if (view !== "standings" || closed) return;
    let active = true;
    api("/api/standings").then(rows => {
      if (active) setRanking({ key: standingsKey, rows });
    }).catch(error => {
      if (active) toast(error.message);
    });
    return () => { active = false; };
  }, [state?.serverNow, view, closed, standingsKey, toast]);
  function key(id = problem) {
    return "srcpc:react:" + (problemSet ? problemSet + ":" : "") + (me?.id || "guest") + ":" + id;
  }
  function draft() {
    const k = key();
    if (drafts[k]) return drafts[k];
    try {
      if (!hydrated) return { source: "", language: "cpp17" };
      return JSON.parse(localStorage.getItem(k) || (!problemSet && localStorage.getItem("srcpc:draft:" + (me?.id || "guest") + ":" + problem)) || '{"source":"","language":"cpp17"}');
    } catch {
      return { source: "", language: "cpp17" };
    }
  }
  const updateDraft = useCallback(function updateDraft2(changes) {
    const k = key(), d = { ...draft(), ...changes };
    setDrafts((x) => ({ ...x, [k]: d }));
    try {
      localStorage.setItem(k, JSON.stringify(d));
    } catch {
      toast("ذخیرهٔ محلی پیش‌نویس ممکن نیست.");
    }
  }, [me?.id, problem, problemSet, drafts, toast]);
  const code = useMemo(() => draft(), [me?.id, problem, problemSet, drafts, hydrated]);
  const shownHistory = useMemo(() => withSamples(history, me, state?.problems.map((x) => x.id) ?? [], c?.start), [history, me, state?.problems, c?.start]);
  const showSource = useCallback(async function showSource2(id) {
    try {
      setSource({ ...(sampleSource(id) ?? await api("/api/source/" + id)), id });
    } catch (e) {
      toast(e.message);
    }
  }, [toast]);
  const submit = useCallback(async function submit2() {
    if (submissionsEnded || (!visibleMe?.superAdmin && deadline && Date.now() + offset >= deadline)) {
      setNow(Date.now());
      return;
    }
    if (p?.hasTests === false) {
      toast("تست‌کیس‌های این سؤال هنوز آماده نیستند.");
      return;
    }
    if (!visibleMe?.profile) {
      setAuth(true);
      return;
    }
    if (new TextEncoder().encode(code.source).length > sourceLimitBytes) {
      toast(`حداکثر حجم فایل کد ${sourceLimitLabel} است.`);
      return;
    }
    setSending(true);
    try {
      const query = new URLSearchParams({ problem, language: code.language });
      const result = await api(`/api/submit?${query}`, code.source);
      revealSubmission.current = result.id;
      publishQueued({ id: result.id, problem_id: problem, language: code.language, status: result.status || "queued", score: null, created_at: Date.now() + offset, is_practice: practice ? 1 : 0, submitted_by: visibleMe.profile.name, message: "" });
      toast("ارسال ثبت شد؛ نتیجهٔ بررسی همین‌جا خودکار نمایش داده می‌شود.");
      refreshHistory();
    } catch (e) {
      toast(e.message);
    } finally {
      setSending(false);
    }
  }, [submissionsEnded, deadline, visibleMe, p?.hasTests, problem, code, offset, practice, sourceLimitBytes, sourceLimitLabel, refreshHistory, publishQueued, toast]);
  const best = useMemo(() => {
    const scores = {};
    for (const s of history) if (!s.historical && !!s.is_practice === practice) scores[s.problem_id] = Math.max(scores[s.problem_id] || 0, s.score || 0);
    return scores;
  }, [history, practice]);
  const latest = history.find((s) => !s.historical && s.problem_id === problem && !!s.is_practice === practice);
  useEffect(() => {
    if (latest?.id && revealSubmission.current === latest.id && verdictPanel.current) {
      verdictPanel.current.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "nearest" });
      revealSubmission.current = null;
    }
  }, [latest?.id, tab]);
  const sec = c ? Math.max(0, Math.ceil(((upcoming ? c.start : deadline) - (now + offset)) / 1e3)) : 0;
  const running = !!c && !upcoming && !ended;
  const enterArena = () => {
    // nobody should be flown through the whole journey to reach the problems
    const jump = reducedMotion() || !!document.querySelector(".journey.is-on");
    document.getElementById("arena-start")?.scrollIntoView({ behavior: jump ? "instant" : "smooth" });
  };
  const clock = [Math.floor(sec / 3600), Math.floor(sec / 60) % 60, sec % 60];
  const teamName = state?.teams.find((t) => t.id === me?.profile?.team_id)?.name;
  return (
    <>
      <Splash skip={teaser} />
      <header className={teaser ? "teaser-bar" : "studio-bar"}>
        <div className="header-actions">
          <button className="account" dir={visibleMe ? "ltr" : "rtl"} onClick={() => setAuth(true)}>
            <span className="avatar" aria-hidden="true">
              {avatar ? <img className="account-avatar-art" src={avatar} width="26" height="26" alt="" /> : (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                  <circle cx="12" cy="8" r="3.25" />
                  <path d="M5 20a7 7 0 0 1 14 0" />
                </svg>
              )}
            </span>
            <span dir="auto">{visibleMe?.profile?.name || "ورود"}</span>
          </button>
          {!teaser && <ThemeToggle />}
          {!teaser && !DEMO && visibleMe?.admin && <Sound key={visibleMe.id} accountId={visibleMe.id} />}
        </div>
        {!teaser && !closed && <StudioNav view={view} teamHint={teamHint} isAdmin={visibleMe?.admin} />}
        {!teaser && <Link className="brand" href="/" aria-label="صفحهٔ اصلی SRCPC"><Brand /></Link>}
      </header>
      <main className={teaser ? "teaser-main" : undefined}>
        {teaser ? <ContestTeaser /> : closed ? (
          <section id="end-screen" aria-labelledby="contest-ended-heading">
            <img className="end-logo" src="/art/brand-color.webp" alt="SRCPC" />
            <h1 id="contest-ended-heading">آفرین، خسته نباشید!</h1>
            <p>مسابقه به پایان رسید. ممنون که در SRCPC شرکت کردید.</p>
          </section>
        ) : (
          <>
            {view === "arena" && (
              <>
                <Journey paused={running} toast={toast}>
                  <Hero
                    problemCount={state?.problems.length}
                    clock={c ? clock : null}
                    durationMinutes={durationMinutes}
                    ended={ended}
                    upcoming={upcoming}
                    onEnter={enterArena}
                    teamHint={teamHint}
                  />
                </Journey>
                <RaceStrip start={c?.start} problemCount={state?.problems.length} durationMinutes={durationMinutes} />
              </>
            )}
            <div id="arena-start" />
            <div className={"service-banner " + (error ? "error" : state?.judgeOnline ? "ready" : "")}>
              {DEMO ? DEMO_NOTE : error || (!state ? "در حال اتصال به سرور…" : `${teamName ? "تیم " + teamName + " · " : ""}${practice ? "تمرین فعال · " : ""}${state.judgeConfigured === false ? "ارسال و داوری پس از آماده‌شدن سؤال‌ها و تست‌کیس‌ها فعال می‌شود." : state.judgeOnline ? "داور متصل است؛ نتیجه پس از بررسی نمایش داده می‌شود." : "داور متصل نیست؛ کدها ذخیره می‌شوند و تا اتصال داور در صف می‌مانند."}`)}
            </div>
            {state && view === "arena" && p && (
              <ContestArena
                state={state} p={p} sourceLimitBytes={sourceLimitBytes} sourceLimitLabel={sourceLimitLabel}
                problem={problem} setProblem={setProblem} best={best} problemMotion={problemMotion} tab={tab} setTab={setTab}
                code={code} updateDraft={updateDraft} toast={toast} submit={submit} me={me}
                practice={practice} upcoming={upcoming} ended={submissionsEnded} sending={sending} latest={latest} verdictPanel={verdictPanel}
              />
            )}
            {state && view === "submissions" && <SubmissionHistory history={shownHistory} problemIds={state.problems.map(problem => problem.id)} refreshHistory={refreshHistory} showSource={showSource} />}
            {state && view === "standings" && (
              <Standings ranking={ranking?.key === standingsKey ? ranking.rows : []} me={me} final={ended && hasFinalResults(c?.start)}
                frozen={standingsFrozen} problemIds={state.problems.map(problem => problem.id)} />
            )}
            {state && view === "admin" && visibleMe?.admin && (
              <section className="view-content administration-view">
                <Suspense fallback={<p className="muted" role="status">در حال بارگذاری مدیریت…</p>}>
                  <Admin state={state} refresh={refresh} toast={toast} showSource={showSource} />
                </Suspense>
              </section>
            )}
          </>
        )}
        {!teaser && <EndMark hasHero={!closed && view === "arena"} />}
      </main>
      <Presence show={!!(auth && state)}>
        {state && <Auth me={visibleMe} teams={state.teams} toast={toast} onClose={() => setAuth(false)} onDone={refresh} />}
      </Presence>
      <Presence show={!!(source && !closed)} immediate={closed}>
        {source && (
          <SubmissionSource source={source} submission={shownHistory.find(s => s.id === source.id)} onClose={() => setSource(null)} />
        )}
      </Presence>
      <div id="toast" className={toastText ? "show" : ""} role="status">{toastText}</div>
    </>
  );
}
