import React, { useEffect, useState } from "react";
import { TableScroll } from "../../../shared/TableScroll";
import { api, time } from "../../../shared/ui";
import { Part } from "./Part";
import { Pixels } from "./Pixels";

export function FirstSolves({ problems, getTeamName, refreshToken, onRefresh }) {
  const [result, setResult] = useState(null);

  useEffect(() => {
    let active = true;
    api("/api/admin/first-solves").then(
      rows => { if (active) setResult({ refreshToken, rows }); },
      () => { if (active) setResult({ refreshToken, failed: true }); },
    );
    return () => { active = false; };
  }, [refreshToken]);

  const current = result?.refreshToken === refreshToken ? result : null;
  const byProblem = new Map(current?.rows?.map(row => [row.problemId, row]));

  return (
    <Part id="first-solves" title="اولین حل هر سؤال" note="اولین تیمی که هر سؤال را در زمان مسابقه کامل حل کرده است."
      action={<button type="button" className="outline" onClick={onRefresh} disabled={!current}>به‌روزرسانی</button>}>
      {!current && <p role="status" className="muted">در حال دریافت اولین حل‌ها…</p>}
      {current?.failed && <p role="status" className="desk-panel muted">این گزارش الان در دسترس نیست.</p>}
      {current?.rows && (
        <TableScroll className="table-card desk-firsts" labelledBy="first-solves-heading">
          <table aria-labelledby="first-solves-heading">
            <thead>
              <tr><th scope="col">سؤال</th><th scope="col">تیم</th><th scope="col">زمان ارسال</th></tr>
            </thead>
            <tbody>
              {problems.map(problem => {
                const solve = byProblem.get(problem.id);
                return (
                  <tr key={problem.id}>
                    <th scope="row" className="desk-letter"><Pixels name={problem.id} size={3} /> <bdi>{problem.title}</bdi></th>
                    <td>{solve ? <bdi>{getTeamName(solve.teamId)}</bdi> : <small>هنوز حل نشده</small>}</td>
                    <td>{solve ? <time dateTime={solve.submittedAt}>{time(solve.submittedAt)}</time> : "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </TableScroll>
      )}
    </Part>
  );
}
