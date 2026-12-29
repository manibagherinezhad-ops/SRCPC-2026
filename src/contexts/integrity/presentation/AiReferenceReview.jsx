import React, { useEffect, useRef, useState } from "react";
import { api, fa } from "../../../shared/ui";
import { Modal, Presence } from "../../../shared/motion";
import { TableScroll } from "../../../shared/TableScroll";
import { LANGUAGES } from "../../../shared/languages.mjs";
import { AiStory } from "./AiStory";
import { Suspects } from "./Suspects";
import { compareWithReferences, referenceKey } from "../application/referenceReview";

const PAGE_SIZE = 20;
const languageName = (id) => LANGUAGES.find((language) => language.id === id)?.label || id;

export function AiReferenceReview({ state }) {
  const controller = useRef(null);
  const [progress, setProgress] = useState(null);
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [detail, setDetail] = useState(null);
  const [story, setStory] = useState(null); // where on the screen the story opened from
  const ended = state.contest.state === "ended";
  const pageCount = Math.max(1, Math.ceil((report?.results.length ?? 0) / PAGE_SIZE));
  const teamName = (id) => state.teams.find((team) => team.id === id)?.name || id;

  useEffect(() => () => controller.current?.abort(), []);

  async function start() {
    if (!ended || controller.current) return;
    const request = new AbortController();
    controller.current = request;
    setError("");
    setReport(null);
    setPage(1);
    setProgress({ stage: "starting" });
    try {
      const result = await compareWithReferences(request.signal, (value) => {
        if (!request.signal.aborted) setProgress(value);
      });
      if (!request.signal.aborted) setReport(result);
    } catch (cause) {
      if (!request.signal.aborted) setError(cause.message);
    } finally {
      if (!request.signal.aborted) setProgress(null);
      controller.current = null;
    }
  }

  // the comparison runs while the story is being scrolled, and its result waits at the end
  function enter(event) {
    const box = event.currentTarget.getBoundingClientRect();
    setStory({ top: Math.max(0, box.top), right: Math.max(0, innerWidth - box.right), bottom: Math.max(0, innerHeight - box.bottom), left: Math.max(0, box.left) });
    start();
  }

  function showResult() {
    setStory(null);
    document.getElementById("ai-review")?.scrollIntoView({ block: "start" });
  }

  async function openComparison(row) {
    const reference = report.references.get(referenceKey(row.problem_id, row.language));
    const selected = { row, reference: reference.source };
    setDetail(selected);
    try {
      const submission = await api("/api/source/" + row.id);
      setDetail((current) => current === selected ? { ...selected, source: submission.source } : current);
    } catch (cause) {
      setDetail((current) => current === selected ? { ...selected, error: cause.message } : current);
    }
  }

  return (
    <div className="desk-panel ai-reference-review">
      <button type="button" className="start-ai" disabled={!ended} onClick={enter}>
        <Suspects />
        <span className="start-ai-words"><small>این کد را</small> <strong>کی نوشته؟</strong> <em>کد تیم‌ها روبه‌روی هوش مصنوعی</em></span>
        <i>شروع مقایسه <svg width="22" height="20" viewBox="0 0 11 10" shapeRendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M0 4h11v2H0zM1 3h2v4H1zM2 2h2v6H2zM3 1h2v2H3zM3 7h2v2H3zM4 0h2v2H4zM4 8h2v2H4z" /></svg></i>
      </button>
      {story && <AiStory from={story} onClose={() => setStory(null)} onDone={showResult} />}
      {!ended && <p className="muted">پس از پایان مسابقه فعال می‌شود.</p>}
      {progress && <p role="status">
        {progress.stage === "starting" && "در حال دریافت فهرست ارسال‌ها…"}
        {progress.stage === "references" && `کدهای مرجع · ${fa(progress.finished)} از ${fa(progress.total)}`}
        {progress.stage === "submissions" && `در حال مقایسهٔ ارسال‌ها · ${fa(progress.finished)} ارسال`}
      </p>}
      {error && <p role="alert">{error}</p>}
      {report && <>
        <p role="status">
          {report.results.length
            ? `${fa(report.results.filter((row) => row.score !== null).length)} از ${fa(report.results.length)} ارسال مقایسه شد.`
            : "ارسال مسابقه‌ای برای مقایسه ثبت نشده است."}
        </p>
        {report.failures.length > 0 && <details open>
          <summary>{fa(report.failures.length)} مرجع آماده نشد</summary>
          <ul>{report.failures.map((group) => (
            <li key={referenceKey(group.problem_id, group.language)}>
              {group.problem_id} · {languageName(group.language)} · {fa(group.count)} ارسال · {group.message}
            </li>
          ))}</ul>
        </details>}
        {report.results.length > 0 && <>
          <TableScroll label="نتایج مقایسه با پاسخ‌های AI">
            <table aria-label="نتایج مقایسه با پاسخ‌های AI">
              <thead><tr><th>تیم</th><th>سؤال</th><th>زبان</th><th>شباهت</th><th>بازبینی</th></tr></thead>
              <tbody>{report.results.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((row) => (
                <tr key={row.id}>
                  <td><bdi>{teamName(row.team_id)}</bdi></td>
                  <td>{row.problem_id}</td>
                  <td>{languageName(row.language)}</td>
                  <td>{row.score === null ? "مرجع آماده نیست" : fa(row.score) + "٪"}</td>
                  <td>{row.score !== null && (
                    <button type="button" className="copy-btn" onClick={() => openComparison(row)}>مشاهدهٔ دو کد</button>
                  )}</td>
                </tr>
              ))}</tbody>
            </table>
          </TableScroll>
          {pageCount > 1 && <div className="reference-review-pages" aria-label="صفحه‌های نتایج">
            <button type="button" className="outline" disabled={page === 1} onClick={() => setPage(page - 1)}>قبلی</button>
            <span>{fa(page)} از {fa(pageCount)}</span>
            <button type="button" className="outline" disabled={page === pageCount} onClick={() => setPage(page + 1)}>بعدی</button>
          </div>}
        </>}
      </>}
      <Presence show={!!detail}>
        {detail && <Modal title="مقایسهٔ کد تیم با مرجع AI" onClose={() => setDetail(null)}>
          <h3>سؤال {detail.row.problem_id} · {languageName(detail.row.language)}</h3>
          <div className="reference-code-columns">
            <section><h4>کد مرجع AI</h4><pre dir="ltr">{detail.reference}</pre></section>
            <section>
              <h4>کد تیم <bdi>{teamName(detail.row.team_id)}</bdi></h4>
              {detail.error ? <p role="alert">{detail.error}</p> : detail.source === undefined
                ? <p role="status">در حال بارگذاری کد تیم…</p>
                : <pre dir="ltr">{detail.source}</pre>}
            </section>
          </div>
        </Modal>}
      </Presence>
    </div>
  );
}
