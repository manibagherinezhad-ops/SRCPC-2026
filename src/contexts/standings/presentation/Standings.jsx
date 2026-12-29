"use client";
import React from "react";
import { fa } from "../../../shared/ui";
import { TableScroll } from "../../../shared/TableScroll";
import { FINAL_RESULTS } from "../finalResults";
import { StandingsOrbit } from "./StandingsOrbit";

export const Standings = React.memo(function Standings({ ranking: live, me, problemIds, frozen, final }) {
  const published = final && live.length > 0 && !live.some(team => team.total > 0);
  const ranking = published ? FINAL_RESULTS : live;
  const columns = published ? [] : problemIds; // the published table has totals only
  return (
    <section className="view-content standings-view" aria-labelledby="standings-heading">
      {frozen && <p className="rules-warning" role="status">نتایج فریز شده‌اند. نتایج نهایی پس از پایان مسابقه اعلام می‌شوند.</p>}
      <div className="orbit-frame">
        <h2 id="standings-heading">جدول امتیازها</h2>
        <StandingsOrbit ranking={ranking} problemIds={problemIds} myTeamId={me?.profile?.team_id} />
      </div>
      <div className="orbit-table">
        <TableScroll className={"table-card paper-table" + (published ? " is-totals" : "")} labelledBy="standings-heading">
          <table>
            <thead>
              <tr>
                <th scope="col">رتبه</th>
                <th scope="col">تیم</th>
                {columns.map(id => <th scope="col" key={id}>{id}</th>)}
                <th scope="col" className="total-score">مجموع</th>
              </tr>
            </thead>
            <tbody>
              {ranking.map((team, index) => (
                <tr key={team.id}>
                  <td>{fa(team.rank ?? index + 1)}</td>
                  <th scope="row"><bdi>{team.name}{team.id === me?.profile?.team_id ? " (تو)" : ""}</bdi></th>
                  {columns.map(id => (
                    <td key={id}>{team.scores[id] === 100 ? "✓" : team.scores[id] === undefined ? "—" : fa(team.scores[id])}</td>
                  ))}
                  <td className="total-score"><b>{fa(team.total)}</b></td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableScroll>
      </div>
      <p className="orbit-note">{published ? "نتایج نهایی مسابقه. تیم‌های هم‌امتیاز رتبهٔ مشترک دارند." : "امتیازهای تمرینی در رتبه‌بندی حساب نمی‌شوند."}</p>
    </section>
  );
});
