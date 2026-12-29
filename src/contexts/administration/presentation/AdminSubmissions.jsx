import React, { Fragment, useEffect, useState } from "react";
import { api, fa, time } from "../../../shared/ui";
import { labels } from "../../submissions/domain/verdicts.mjs";
import { TableScroll } from "../../../shared/TableScroll";
import { FirstSolves } from "./FirstSolves";
import { Drawer } from "./Drawer";
import { Part } from "./Part";
import { Pixels } from "./Pixels";

const outcome = (s) => (s.status === "accepted" ? "is-right" : s.status === "queued" || s.status === "judging" ? "is-waiting" : s.status === "manual_score" ? "" : "is-wrong");

function SubmissionsTable({ submissions, label, getTeamName, showSource, onRejudge, onGrade }) {
  return (
    <TableScroll className="table-card admin-submissions-table" label={label}>
      <table aria-label={label}>
        <thead>
          <tr>
            <th scope="col">{getTeamName ? "ارسال‌کننده و تیم" : "ارسال‌کننده"}</th>
            <th scope="col">سؤال</th>
            <th scope="col">زمان ارسال</th>
            <th scope="col">نتیجه</th>
            <th scope="col">امتیاز</th>
            <th scope="col">عملیات</th>
          </tr>
        </thead>
        <tbody>
          {submissions.map((s) => (
            <tr key={s.id}>
              <td>
                <bdi>{s.name}</bdi>
                {getTeamName && <><br /><small className="muted"><bdi>{getTeamName(s.team_id)}</bdi></small></>}
              </td>
              <td className="desk-letter"><Pixels name={s.problem_id} size={3} />{s.historical && <small className="muted"> دورهٔ قبل</small>}{!!s.is_practice && <small className="muted"> تمرینی</small>}</td>
              <td>
                <time dateTime={new Date(s.created_at).toISOString()}>
                  {new Date(s.created_at).toLocaleDateString("fa-IR", {
                    timeZone: "Asia/Tehran", year: "numeric", month: "2-digit", day: "2-digit",
                  })}
                   <span>{time(s.created_at)}</span>
                </time>
              </td>
              <td>
                <div className="submission-verdict">
                  <b className={outcome(s)}><Pixels name={outcome(s) === "is-wrong" ? "cross" : outcome(s) === "is-waiting" ? "clock" : "star"} size={2} />{labels[s.status] || s.status}</b>
                  {s.status !== "queued" && s.status !== "judging" && Number.isInteger(s.passed) && s.total > 0 && (
                    <small className="muted">{fa(s.passed)} از {fa(s.total)} تست</small>
                  )}
                </div>
              </td>
              <td>{s.score === null ? "—" : fa(s.score)}</td>
              <td>
                <div className="submission-actions">
                  <button className="copy-btn" onClick={() => showSource(s.id)}>دیدن کد</button>
                  {!s.historical && <button className="copy-btn" onClick={() => onRejudge(s.id)}>داوری مجدد</button>}
                  <button className="copy-btn" onClick={() => onGrade(s)}>ثبت امتیاز</button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </TableScroll>
  );
}

function PaginatedSubmissions({ teamId, label, refreshToken, ...tableProps }) {
  const [selection, setSelection] = useState({ page: 1, snapshot: null });
  const [listing, setListing] = useState(null);
  const current = listing?.selection === selection ? listing : null;
  const result = current?.result;

  useEffect(() => {
    const params = new URLSearchParams({ summary: "1", page: String(selection.page) });
    if (teamId !== undefined) params.set("team", teamId ?? "");
    if (selection.snapshot) params.set("snapshot", selection.snapshot);
    let active = true;
    let busy = false;

    async function load() {
      if (busy) return;
      busy = true;
      try {
        const result = await api(`/api/admin/submissions?${params}`);
        if (active) setListing({ selection, result, error: null });
      } catch (error) {
        if (active) setListing(previous => ({
          selection, error: error.message,
          result: previous?.selection === selection ? previous.result : null,
        }));
      } finally {
        busy = false;
      }
    }

    load();
    const timer = setInterval(() => {
      if (!document.hidden) load();
    }, 2e3);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [selection, teamId, refreshToken]);

  function goTo(page) {
    setSelection({ page, snapshot: page === 1 ? null : result.snapshot });
  }

  return (
    <>
      {current?.error && <p className="muted" role="status">{current.error}</p>}
      {!current && <p className="muted" role="status">در حال دریافت ارسال‌ها…</p>}
      {result && (result.rows.length ? (
        <SubmissionsTable submissions={result.rows} label={label} {...tableProps} />
      ) : (
        <p className="muted">هنوز ارسالی ثبت نشده است.</p>
      ))}
      {result && result.pageCount > 1 && (
        <nav className="admin-submission-pagination" aria-label={`صفحه‌بندی ${label}`}>
          <button type="button" className="outline" disabled={result.page <= 1} onClick={() => goTo(result.page - 1)}>صفحهٔ قبل</button>
          <span role="status">صفحهٔ {fa(result.page)} از {fa(result.pageCount)}</span>
          <button type="button" className="outline" disabled={result.page >= result.pageCount} onClick={() => goTo(result.page + 1)}>صفحهٔ بعد</button>
        </nav>
      )}
    </>
  );
}

export function AdminSubmissions({ teams, problems, refreshToken, onRefresh, showSource, onRejudge, onGrade }) {
  const [openTeam, setOpenTeam] = useState(null);
  const names = new Map();
  const occurrences = new Map();
  for (const { id, name } of teams) {
    names.set(id, name);
    occurrences.set(name, (occurrences.get(name) ?? 0) + 1);
  }
  const getTeamName = (id) => {
    if (id == null) return "بدون تیم";
    const name = names.get(id) ?? id;
    return occurrences.get(name) > 1 ? `${name} (${id})` : name;
  };
  const actions = { showSource, onRejudge, onGrade };

  return (
    <>
      <FirstSolves problems={problems} getTeamName={getTeamName} refreshToken={refreshToken} onRefresh={onRefresh} />
      <Part id="submissions" title="ارسال‌ها" note="همهٔ ارسال‌ها، از تازه به قدیم. ساعت‌ها به وقت تهران است."
        action={<button className="outline" onClick={onRefresh}>به‌روزرسانی</button>}>
        <PaginatedSubmissions label="همهٔ ارسال‌ها" getTeamName={getTeamName} refreshToken={refreshToken} {...actions} />
      </Part>
      <Part id="team-submissions" title="ارسال‌های هر تیم" note="روی هر تیم بزن تا کشوی ارسال‌هایش باز شود. کدهای تیم را هم از همان‌جا یک‌جا دانلود کن.">
        <div className="desk-tiles">
          {[...teams.map(team => team.id), null].map(id => {
            const key = id === null ? "without-team" : `team:${id}`;
            const expanded = openTeam === key;
            const name = getTeamName(id);
            return (
              <Fragment key={key}>
                <button type="button" className="desk-tile" aria-expanded={expanded} aria-controls={expanded ? `drawer-${key}` : undefined}
                  onClick={() => setOpenTeam(expanded ? null : key)}>
                  <span><bdi>{name}</bdi></span>
                </button>
                <Drawer id={`drawer-${key}`} open={expanded}>
                  <section className="desk-panel" aria-label={`ارسال‌های ${name}`}>
                    <header className="desk-drawer-head">
                      <h4>ارسال‌های <bdi>{name}</bdi></h4>
                      {id !== null && (
                        <a className="outline" href={`/api/admin/submissions/export?${new URLSearchParams({ team: id })}`} download>دانلود کدهای تیم</a>
                      )}
                    </header>
                    <PaginatedSubmissions teamId={id} label={name} refreshToken={refreshToken} {...actions} />
                  </section>
                </Drawer>
              </Fragment>
            );
          })}
        </div>
      </Part>
    </>
  );
}
