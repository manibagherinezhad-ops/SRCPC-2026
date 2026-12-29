"use client";
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { fa, api, download } from "../../../shared/ui";
import { Presence, Modal, useSoftReveal } from "../../../shared/motion";
import { contestDurationMinutes, formatContestDuration, tehranLocal } from "../../contest/domain/time.mjs";
import { AiReferenceReview } from "../../integrity/presentation/AiReferenceReview";
import { AdminSubmissions } from "./AdminSubmissions";
import { ContestSky } from "./ContestSky";
import { Drawer } from "./Drawer";
import { Part } from "./Part";
import { Pixels } from "./Pixels";
import { glideTo, usePartReveal, useSmoothWheel } from "./motion";

const PARTS = [
  ["overview", "نمای کلی"],
  ["schedule", "زمان مسابقه"],
  ["judge", "داور"],
  ["problems", "سؤال‌ها"],
  ["first-solves", "اولین حل‌ها"],
  ["submissions", "ارسال‌ها"],
  ["team-submissions", "ارسال‌های هر تیم"],
  ["ai-review", "مقایسه با هوش مصنوعی"],
  ["account", "حساب مدیر"],
];
const PROBLEM_FIELDS = [["title", "عنوان"], ["body", "متن سؤال"], ["input", "ورودی"], ["output", "خروجی"]];
const MODES = [["scheduled", "زمان‌بندی‌شده"], ["practice", "تمرین عمومی"]];
const fromTehran = (value) => Date.parse(value + ":00+03:30");

function PartNav() {
  const [current, setCurrent] = useState(PARTS[0][0]);
  const nav = useRef(null), mark = useRef(null);

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      const entered = entries.find((entry) => entry.isIntersecting);
      if (entered) setCurrent(entered.target.id);
    }, { rootMargin: "-20% 0px -75% 0px" });
    for (const [id] of PARTS) observer.observe(document.getElementById(id));
    return () => observer.disconnect();
  }, []);

  // One mark slides under the names; on narrow screens the row follows it.
  useLayoutEffect(() => {
    const place = () => {
      const link = nav.current.querySelector("[aria-current]");
      mark.current.style.width = link.offsetWidth + "px";
      mark.current.style.transform = `translateX(${link.offsetLeft}px)`;
      const row = nav.current.getBoundingClientRect(), spot = link.getBoundingClientRect();
      nav.current.scrollBy({ left: spot.left + spot.width / 2 - row.left - row.width / 2, behavior: "smooth" });
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(nav.current);
    for (const link of nav.current.querySelectorAll("a")) observer.observe(link);
    return () => observer.disconnect();
  }, [current]);

  function go(event, id) {
    event.preventDefault();
    glideTo(document.getElementById(id));
    window.history.replaceState(window.history.state, "", `#${id}`);
  }

  return (
    <nav ref={nav} className="desk-nav" aria-label="بخش‌های مدیریت">
      <i ref={mark} data-part={current} aria-hidden="true" />
      {PARTS.map(([id, label]) => (
        <a key={id} href={`#${id}`} onClick={(e) => go(e, id)} data-part={id} aria-current={current === id ? "location" : undefined}>{label}</a>
      ))}
    </nav>
  );
}

function TehranTime({ label, value, onChange }) {
  const moment = fromTehran(value);
  return (
    <label>
      {label}
      <input type="datetime-local" dir="ltr" required value={value} onChange={(e) => onChange(e.target.value)} />
      {!Number.isNaN(moment) && (
        <small>{new Date(moment).toLocaleDateString("fa-IR", { timeZone: "Asia/Tehran", weekday: "long", day: "numeric", month: "long" })}</small>
      )}
    </label>
  );
}

const clock = (n) => new Date(n).toLocaleTimeString("fa-IR", { timeZone: "Asia/Tehran", hour: "2-digit", minute: "2-digit" });
// The contest as a row of blocks, ten minutes each.
function ContestSpan({ start, end }) {
  const minutes = Math.round((end - start) / 60000);
  if (!(minutes > 0)) return null;
  const blocks = Math.min(48, Math.max(1, Math.round(minutes / 10)));
  return (
    <div className="desk-span">
      <b>{clock(start)}</b>
      <span style={{ "--blocks": blocks }}><em>{formatContestDuration(minutes)}</em></span>
      <b>{clock(end)}</b>
    </div>
  );
}

export const Admin = React.memo(function Admin2({ state, refresh, toast, showSource }) {
  const [config, setConfig] = useState({ start: tehranLocal(state.contest.start), end: tehranLocal(state.contest.end), mode: state.contest.mode });
  const [edit, setEdit] = useState({ ...state.problems[0] });
  const [tick, setTick] = useState(0);
  const [grade, setGrade] = useState(null);
  const [accountOpen, setAccountOpen] = useState(false);
  const problemForm = useRef(null);
  useSoftReveal(problemForm, edit.id);
  useSmoothWheel();
  usePartReveal();

  async function doAction(path, data, message) {
    try {
      await api(path, data);
      toast(message);
      setTick((x) => x + 1);
      await refresh();
    } catch (e) {
      toast(e.message);
    }
  }
  async function exportAll() {
    try {
      const all = [];
      let offset = 0;
      do {
        const page = await api("/api/admin/submissions?offset=" + offset);
        all.push(...page.rows);
        offset = page.next;
      } while (offset !== null);
      download({ exportedAt: new Date().toISOString(), submissions: all }, "SRCPC-submissions.json");
    } catch (e) {
      toast(e.message);
    }
  }
  async function backup() {
    try {
      const meta = await api("/api/admin/backup");
      const tables = {};
      for (const name of meta.tables) {
        tables[name] = [];
        let offset = 0;
        do {
          const page = await api("/api/admin/backup?table=" + name + "&offset=" + offset);
          tables[name].push(...page.rows);
          offset = page.next;
        } while (offset !== null);
      }
      download({ ...meta, tables }, "SRCPC-private-backup.json");
      toast("نسخهٔ پشتیبان دریافت شد؛ فایل را محرمانه نگه دار.");
    } catch (e) {
      toast(e.message);
    }
  }
  function saveSchedule(e) {
    e.preventDefault();
    doAction("/api/admin/config", { start: fromTehran(config.start), end: fromTehran(config.end), mode: config.mode }, "زمان‌بندی ذخیره شد.");
  }
  async function copyJudgeConnection() {
    try {
      await navigator.clipboard.writeText(JSON.stringify(await api("/api/admin/judge-connection")));
      toast("تنظیمات محرمانهٔ داور کپی شد.");
    } catch (e) {
      toast(e.message);
    }
  }
  async function saveAccount(e) {
    e.preventDefault();
    const form = e.currentTarget, fd = new FormData(form);
    try {
      await api("/api/auth/set-password", {
        email: fd.get("email"), currentPassword: fd.get("currentPassword"), password: fd.get("password"),
      });
      form.reset();
      await refresh();
      toast("ورود ایمیلی مدیر فعال شد.");
    } catch (e2) {
      toast(e2.message);
    }
  }

  const judgeReady = state.judgeConfigured !== false;
  const judgeOnline = judgeReady && state.judgeOnline;

  return (
    <>
      <ContestSky state={state} judgeOnline={judgeOnline} refreshToken={tick} showSource={showSource}>
        <div className="desk-actions">
          <button className="outline" onClick={exportAll}>دانلود همهٔ ارسال‌ها</button>
          <button className="outline" onClick={backup}>دانلود نسخهٔ پشتیبان</button>
        </div>
      </ContestSky>
      <PartNav />

      <Part id="schedule" title="زمان مسابقه"
        note={`ساعت‌ها به وقت تهران است. با پایان مسابقه یا پس از ${formatContestDuration(contestDurationMinutes(state.contest))}، دسترسی شرکت‌کننده‌ها بسته می‌شود.`}>
        <form className="desk-panel desk-form" onSubmit={saveSchedule}>
          <ContestSpan start={fromTehran(config.start)} end={fromTehran(config.end)} />
          <div className="desk-fields">
            <TehranTime label="شروع" value={config.start} onChange={(start) => setConfig({ ...config, start })} />
            <TehranTime label="پایان" value={config.end} onChange={(end) => setConfig({ ...config, end })} />
            <fieldset className="desk-switch">
              <legend>حالت</legend>
              <div>
                {MODES.map(([mode, label]) => (
                  <label key={mode}>
                    <input type="radio" name="mode" value={mode} checked={config.mode === mode} onChange={() => setConfig({ ...config, mode })} />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          </div>
          <button className="primary">ذخیرهٔ زمان‌بندی</button>
        </form>
      </Part>

      <Part id="judge" title="داور" note="برنامه‌ای که کد تیم‌ها را اجرا می‌کند و با تست‌ها می‌سنجد.">
        <div className="desk-panel desk-judge">
          <p className={`desk-status ${judgeOnline ? "is-online" : "is-waiting"}`}>
            <b>{!judgeReady ? "در انتظار تست‌ها" : judgeOnline ? "داور متصل است" : "داور متصل نیست"}</b>
            <span>{!judgeReady ? "تست‌های سؤال‌ها هنوز آماده نیستند." : judgeOnline ? "ارسال‌ها همان لحظه داوری می‌شوند." : "ارسال‌ها ثبت می‌شوند و تا وصل شدن داور در صف می‌مانند."}</span>
          </p>
          <div className="desk-actions">
            <a className="outline" href="/__admin/runner.zip" download="SRCPC-Judge.zip">دانلود برنامهٔ داور</a>
            <button className="outline" disabled={!judgeReady} onClick={copyJudgeConnection}>کپی تنظیمات اتصال</button>
          </div>
        </div>
      </Part>

      <Part id="problems" title="سؤال‌ها" note="یک سؤال را انتخاب کن تا صورتش را ویرایش کنی. عدد کنار هر سؤال، تعداد تست‌های آن است.">
        <div className="desk-panel desk-problems">
          <ul>
            {state.problems.map((problem) => (
              <li key={problem.id}>
                <button type="button" aria-pressed={edit.id === problem.id} onClick={() => setEdit({ ...problem })}>
                  <Pixels name={problem.id} size={3} /><span>{problem.title}</span><small>{fa(problem.testCount)} تست</small>
                </button>
              </li>
            ))}
          </ul>
          <form ref={problemForm} className="desk-form" onSubmit={(e) => {
            e.preventDefault();
            doAction("/api/admin/problem", edit, "سؤال ذخیره شد.");
          }}>
            {PROBLEM_FIELDS.map(([key, label]) => (
              <label key={key}>
                {label}
                {key === "title"
                  ? <input value={edit[key]} onChange={(e) => setEdit({ ...edit, [key]: e.target.value })} />
                  : <textarea rows={key === "body" ? 9 : 2} value={edit[key]} onChange={(e) => setEdit({ ...edit, [key]: e.target.value })} />}
              </label>
            ))}
            <button className="primary">ذخیرهٔ سؤال {edit.id}</button>
          </form>
        </div>
      </Part>

      <AdminSubmissions
        teams={state.teams}
        problems={state.problems}
        refreshToken={tick}
        onRefresh={() => setTick((x) => x + 1)}
        showSource={showSource}
        onRejudge={(id) => doAction("/api/admin/rejudge", { id }, "ارسال دوباره در صف قرار گرفت.")}
        onGrade={setGrade}
      />

      <Part id="ai-review" title="مقایسه با هوش مصنوعی"
        note="هوش مصنوعی هر سؤال را به زبان‌هایی که تیم‌ها استفاده کرده‌اند حل می‌کند و شباهت هر ارسال با آن پاسخ به درصد نشان داده می‌شود. تصمیم نهایی با مدیر است.">
        <AiReferenceReview state={state} />
      </Part>

      <Part id="account" title="حساب مدیر" note="ایمیل و رمزی که با آن وارد این صفحه می‌شوی.">
        <button type="button" className="desk-tile" aria-expanded={accountOpen} aria-controls={accountOpen ? "account-drawer" : undefined}
          onClick={() => setAccountOpen(!accountOpen)}><span>تغییر ایمیل یا رمز</span></button>
        <Drawer id="account-drawer" open={accountOpen}>
          <form className="desk-panel desk-form" onSubmit={saveAccount}>
            <div className="desk-fields">
              <label>ایمیل<input type="email" name="email" required autoComplete="email" dir="ltr" defaultValue={state.me.email} /></label>
              <label>رمز فعلی<input type="password" name="currentPassword" dir="ltr" required maxLength={128} autoComplete="current-password" /></label>
              <label>رمز جدید<input type="password" name="password" dir="ltr" required minLength={8} maxLength={128} autoComplete="new-password" /><small>دست‌کم ۸ نویسه</small></label>
            </div>
            <button className="primary">ذخیرهٔ ایمیل و رمز</button>
          </form>
        </Drawer>
      </Part>

      <Presence show={!!grade}>
        {grade && (
          <Modal title="ثبت امتیاز مدیر" className="account-dialog desk-dialog" onClose={() => setGrade(null)}>
            <h3>ثبت امتیاز</h3>
            <form onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              doAction("/api/admin/grade", { id: grade.id, score: Number(f.get("score")), reason: f.get("reason") }, "امتیاز و دلیل تغییر ثبت شد.");
              setGrade(null);
            }}>
              <label>امتیاز از ۱۰۰<input name="score" type="number" min="0" max="100" required /></label>
              <label>دلیل تغییر<input name="reason" minLength={3} required /></label>
              <button className="primary">ثبت امتیاز</button>
            </form>
          </Modal>
        )}
      </Presence>
    </>
  );
});
