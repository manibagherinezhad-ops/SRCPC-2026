"use client";
import React from "react";
import { fa, time, Verdict } from "../../../shared/ui";
import { LANGUAGES } from '../../../shared/languages.mjs';
import { reducedMotion } from "../../../shared/motion";
import { ProblemStatement } from "./ProblemStatement";
export const ContestArena = React.memo(function ContestArena2({ state, p, sourceLimitBytes, sourceLimitLabel, problem, setProblem, best, problemMotion, tab, setTab, code, updateDraft, toast, submit, me, practice, upcoming, ended, sending, latest, verdictPanel }) {
  const canDownloadPdfs = me?.admin;
  const submissionUnavailable = ended || p.locked || p.hasTests === false;
  const submissionsClosedNotice = <p className="muted" role="status">
    {ended ? "مهلت ارسال کد به پایان رسیده است." : "ارسال پاسخ پس از آماده‌شدن تست‌کیس‌ها فعال می‌شود."}
  </p>;

  function chooseProblem(id) {
    setProblem(id);
    if (window.matchMedia("(max-width: 540px)").matches) {
      requestAnimationFrame(() => problemMotion.current?.scrollIntoView({
        block: "start", behavior: reducedMotion() ? "instant" : "smooth",
      }));
    }
  }
  return <section className="view-content contest-gallery">
    <p className="rules-warning" role="note">هشدار: در صورت تقلب یا استفاده از هوش مصنوعی (AI)، مستقیماً و بدون بازگشت وجه از مسابقه حذف می‌شوید.</p>
    <header className="gallery-heading">
      <h2>مسئله‌ها</h2>
      {canDownloadPdfs && state.contestPdfAvailable !== false && <a className="gallery-booklet" href="/assets/contest.pdf" target="_blank" rel="noreferrer">دریافت دفترچه</a>}
    </header>
    <nav id="problem-list" className="problem-gallery" aria-label="فهرست مسئله‌ها">
      {state.problems.map((question) => {
        const selected = problem === question.id;
        const score = best[question.id] || 0;
        return <button type="button" key={question.id} data-problem={question.id}
          className="problem-tile" aria-pressed={selected} aria-controls="selected-problem" aria-label={question.placeholder || question.locked ? `مسئلهٔ ${question.id}` : `مسئلهٔ ${question.id}، ${question.title}`}
          onClick={() => chooseProblem(question.id)}>
          <span className="tile-art" aria-hidden="true"><span>{question.id}</span></span>
          <span className="tile-caption">
            {question.locked || question.placeholder
              ? <span className="pixel-star" aria-hidden="true" />
              : <b>{question.title}</b>}
            {!question.locked && !question.placeholder && <span className="tile-score" aria-label={`امتیاز ${fa(score)} از ۱۰۰`}>{score === 100 ? "✓" : `${fa(score)}/۱۰۰`}</span>}
          </span>
        </button>;
      })}
    </nav>
    {(p.locked || p.placeholder) ? (
      <div className="problem-area problem-paper problem-placeholder" id="selected-problem" ref={problemMotion}>
        <span className="pixel-star" role="img" aria-label="صورت مسئله هنوز در دسترس نیست" />
      </div>
    ) : (
    <div className="problem-area problem-paper" id="selected-problem" ref={problemMotion}><div className="problem-head"><div className="problem-heading"><span className="letter-large">{p.id}</span><div><h2>{p.title}</h2></div></div><div className="problem-meta"><span>◷ {p.locked ? "******" : fa(p.time) + " ثانیه"}</span><span>▤ {p.locked ? "******" : "حافظهٔ اجرا " + fa(p.memory) + " مگابایت"}</span><span>حجم فایل کد تا {sourceLimitLabel}</span><span className="points">{p.locked ? "******" : "۱۰۰ امتیاز"}</span></div></div><div className="problem-tabs"><button className={"ptab " + (tab === "statement" ? "active" : "")} onClick={() => setTab("statement")}>صورت مسئله</button>{!submissionUnavailable && <button className={"ptab " + (tab === "submit" ? "active" : "")} onClick={() => setTab("submit")}>ارسال پاسخ</button>}{canDownloadPdfs && p.hasPdf !== false && <a href={"/assets/problem-" + p.id + ".pdf"} target="_blank" rel="noreferrer">PDF اصلی</a>}</div>{tab === "statement" ? (
      <ProblemStatement problem={p} toast={toast}>
        {submissionUnavailable ? submissionsClosedNotice : <button className="primary next-submit" onClick={() => setTab("submit")}>راه‌حلت را ارسال کن</button>}
      </ProblemStatement>
    ) : submissionUnavailable ? <section id="submit-panel">{submissionsClosedNotice}</section> : <section id="submit-panel"><div className="editor-title"><div><h3>راه‌حل تو</h3><p className="muted">کد کامل را وارد کن یا فایل برنامه را انتخاب کن. Java: کلاس Main بدون package؛ C#: متد Main؛ Go: بستهٔ main.</p></div><label>زبان<select value={code.language} onChange={(e) => updateDraft({ language: e.target.value })}>{LANGUAGES.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}</select></label></div><div className="editor-wrap"><div className="editor-top"><span dir="ltr">{LANGUAGES.find((l) => l.id === code.language)?.file || "solution.cpp"}</span><span>پیش‌نویس روی این دستگاه</span></div><textarea id="code" dir="ltr" spellCheck={false} aria-label="کد پاسخ" value={code.source} onChange={(e) => updateDraft({ source: e.target.value })} placeholder="// Write your solution here…" /></div><div className="upload-row"><label className="file-label">↥ انتخاب فایل کد <small>فایل کد · تا {sourceLimitLabel}</small><input type="file" aria-label="انتخاب فایل کد" accept=".cpp,.cc,.cxx,.py,.java,.cs,.js,.go,.rs" onChange={async (e) => {
    const f = e.target.files[0];
    e.target.value = "";
    if (!f) return;
    if (f.size > sourceLimitBytes) {
      toast(`حداکثر حجم فایل کد ${sourceLimitLabel} است.`);
      return;
    }
    const language = LANGUAGES.find((l) => l.extensions.includes(f.name.split(".").pop().toLowerCase()));
    if (!language) {
      toast("فایل کد با یکی از هفت زبان مجاز انتخاب کن.");
      return;
    }
    const text = await f.text();
    if (text.includes("\0")) {
      toast("فایل باید متن کد باشد.");
      return;
    }
    if (new TextEncoder().encode(text).length > sourceLimitBytes) {
      toast(`حداکثر حجم فایل کد ${sourceLimitLabel} است.`);
      return;
    }
    updateDraft({ source: text, language: language.id });
    toast("فایل آماده شد؛ دکمهٔ ثبت و ارسال را بزن.");
  }} /></label><span className="muted">{fa(new TextEncoder().encode(code.source).length)} بایت</span></div><div className="submit-bottom"><p>پذیرش کامل هر سؤال: ۱۰۰ امتیاز<br /><small>مهلت Python سه برابر زمان پایه است.</small></p><button className="primary" disabled={sending || !me?.admin && !practice && upcoming} onClick={submit}>{sending ? "در حال ثبت…" : "ثبت و ارسال کد"}</button></div>{latest && <div ref={verdictPanel} key={latest.id + ":" + latest.status} className={"last-result " + latest.status} role="status" aria-live="polite" aria-atomic="true"><Verdict s={latest} /> {latest.score !== null && fa(latest.score) + " از ۱۰۰"}<br />{latest.status === "queued" || latest.status === "judging" ? <small>{latest.status === "judging" ? "کد در حال اجرا روی تست‌هاست؛ نتیجه خودکار نمایش داده می‌شود." : state.judgeOnline ? "ارسال در صف بررسی است؛ نتیجه خودکار نمایش داده می‌شود." : "ارسال ذخیره شد؛ بررسی پس از اتصال داور شروع می‌شود."}</small> : <small>{time(latest.created_at)}</small>}{latest.message && <pre dir="ltr">{latest.message}</pre>}</div>}</section>}</div>
    )}
  </section>;
});
