import { DEMO } from "../../demo/mode";
import { dice } from "../submissions/presentation/SubmissionSky";

// A made-up contest for showing the planet to an audience: ten teams online,
// 165 minutes in. It exists only in the development server and only for the
// super admin, and is never sent to or stored on the server.
export function skySamples({ me, teams, problems, contest }) {
  if (DEMO || process.env.NODE_ENV !== "development" || !me?.superAdmin || !teams.length || !problems.length) return null;
  const random = dice(77), minute = (contest.end - contest.start) / 240, now = contest.start + 165 * minute;
  const rows = Array.from({ length: 54 }, (_, i) => {
    const problem = problems[(i * 7 + 3) % problems.length], total = problem.testCount || 20;
    const waiting = i > 51, right = !waiting && (i % 5 === 2 || i % 7 === 4);
    return {
      id: `sample-sky-${i}`, sample: true, team_id: teams[(i * 5 + 2) % teams.length].id, problem_id: problem.id, total,
      created_at: waiting ? now - (54 - i) * 3 * minute : contest.start + (7 + i * 2.85 + random() * 3) * minute,
      status: waiting ? "judging" : right ? "accepted" : "wrong_answer", passed: right ? total : Math.floor(random() * total),
    };
  });
  const online = teams.filter((_, i) => i % 8 !== 1 && i !== 11);
  return { now, rows, presence: { activeTeams: online.length, sessionsByTeam: Object.fromEntries(online.map(({ id }) => [id, 1])) } };
}
