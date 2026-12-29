"use client";
import React from "react";
import { fa, time, Verdict } from "../../../shared/ui";
import { TableScroll } from "../../../shared/TableScroll";
import { SubmissionSky } from "./SubmissionSky";

export const SubmissionHistory = React.memo(function SubmissionHistory({ history, problemIds, refreshHistory, showSource }) {
  const current = history.filter(s => !s.historical);
  const solved = new Set(current.filter(s => s.status === "accepted" || s.score === 100).map(s => s.problem_id)).size;
  return (
    <section className="view-content" aria-labelledby="history-heading">
      <SubmissionSky history={current} problemIds={problemIds} showSource={showSource}>
        <div>
          <h2 id="history-heading">ارسال‌های تیم</h2>
          <p>{current.length ? <><b>{fa(solved)}</b> از {fa(problemIds.length)} مسئله حل شد</> : "هنوز پاسخی ثبت نشده است."}</p>
        </div>
        <button className="outline" onClick={refreshHistory}>↻ به‌روزرسانی</button>
      </SubmissionSky>
      {!!history.length && (
        <div className={"sky-table" + (current.length === history.length ? " is-spare" : "")}>
          <TableScroll className="table-card paper-table" labelledBy="history-heading">
            <table>
              <thead>
                <tr>
                  <th scope="col">مسئله</th>
                  <th scope="col">زبان</th>
                  <th scope="col">وضعیت</th>
                  <th scope="col">امتیاز</th>
                  <th scope="col">ارسال‌کننده</th>
                  <th scope="col" aria-label="مشاهدهٔ کد" />
                </tr>
              </thead>
              <tbody>
                {history.map(s => (
                  <tr key={s.id}>
                    <th scope="row">{s.problem_id}{s.historical && " · دورهٔ قبلی"}{!!s.is_practice && " · تمرینی"}{s.sample && " · نمونه"}</th>
                    <td>{s.language}</td>
                    <td><Verdict s={s} /></td>
                    <td>{s.score === null ? "—" : fa(s.score)}</td>
                    <td><bdi>{s.submitted_by}</bdi><br /><small>{time(s.created_at)}</small></td>
                    <td><button className="copy-btn" onClick={() => showSource(s.id)}>مشاهدهٔ کد ↗</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableScroll>
        </div>
      )}
    </section>
  );
});
