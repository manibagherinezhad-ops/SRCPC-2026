import { DEMO_LOCKED } from "./mode";
import { PROBLEMS, disguise } from "./problems";

// Stands in for the back end in the demo: the same answers, from a contest that
// never happened. Reading works; everything that changes or exports data is refused.
const MINUTE = 60_000;
const START = Date.parse("2026-12-10T09:00:00+03:30"), END = START + 180 * MINUTE;
const TEAMS = ["دنباله‌دار", "Null Island", "مدار صفر", "Byte Me Maybe", "کوتوله‌های سفید", "Segfault Society", "شب‌تاب", "Off By One", "افق رویداد", "Lazy Propagation", "گرانش", "Rubber Ducks"]
  .map((name, i) => ({ id: `demo-${i + 1}`, name }));
const MINE = TEAMS[2];
// How many problems each team solves, and who hands in what an AI wrote.
const SOLVED = [8, 7, 6, 6, 5, 5, 4, 4, 3, 2, 2, 1];
const COPIES = { "demo-2": ["E", "F", "H"], "demo-7": ["C", "D"], "demo-10": ["B"] };
// The easy ones first, though not every team agrees on which those are.
const ORDERS = [[0, 1, 6, 2, 3, 7, 5, 4], [1, 0, 2, 4, 7, 5, 6, 3], [0, 2, 1, 6, 5, 3, 7, 4]];
const PYTHON = new Set(["demo-4", "demo-9", "demo-12"]);

function dice(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildSubmissions() {
  const random = dice(2026), list = [];
  TEAMS.forEach((team, index) => {
    const tried = ORDERS[index % ORDERS.length].slice(0, SOLVED[index] + 1);
    let clock = 4 + index * .7 + random() * 4;
    const step = (166 - clock) / tried.length;
    tried.forEach((n, place) => {
      const problem = PROBLEMS[n], solved = place < SOLVED[index], python = PYTHON.has(team.id) && !!problem.py;
      const copied = !!COPIES[team.id]?.includes(problem.id);
      const failures = copied ? 0 : solved ? Math.floor(random() * 2.4) : 1 + Math.floor(random() * 2);
      for (let k = 0; k < failures + (solved ? 1 : 0); k++) {
        const right = solved && k === failures;
        const status = right ? "accepted" : !python && problem.slow && k === 0 ? "time_limit" : random() < .16 ? "compile_error" : "wrong_answer";
        const own = python ? problem.teamPy : problem.team;
        const source = copied ? disguise(python ? problem.py : problem.cpp)
          : right ? own
            : status === "time_limit" ? problem.slow
              : status === "compile_error" ? (python ? own.replace(")", "") : own.replace(";\n}", "\n}"))
                : python ? own.replace(/print\((.*)\)/, "print($1, 0)") : own.replace(...problem.wrong);
        const minute = clock + step * (k + 1) / (failures + 2) + random() * 2;
        list.push({
          id: "", user_id: `${team.id}-member`, team_id: team.id, problem_id: problem.id,
          name: `عضو نمونهٔ ${(1 + (n + index) % 3).toLocaleString("fa-IR")}`,
          language: python ? "python3" : "cpp17", status, score: right ? 100 : 0, source,
          total: problem.testCount, passed: right ? problem.testCount : status === "compile_error" ? 0 : 1 + Math.floor(random() * (problem.testCount - 2)),
          runtime_ms: 20 + Math.floor(random() * 300), memory_kb: 3000 + Math.floor(random() * 9000), is_practice: false,
          created_at: Math.round(START + Math.min(179, minute) * MINUTE),
          message: status === "compile_error" ? (python ? "SyntaxError: '(' was never closed" : "error: expected ';' before '}' token") : "",
        });
      }
      clock += step;
    });
  });
  list.sort((a, b) => a.created_at - b.created_at);
  list.forEach((row, i) => { row.id = `demo-${String(i + 1).padStart(3, "0")}`; row.submitted_by = row.name; row.updated_at = row.created_at + 4000; });
  return list.reverse(); // newest first, like the server
}

const SUBMISSIONS = buildSubmissions();
const summary = ({ source, ...row }) => row;
const reference = (problem, language) => PROBLEMS.find(({ id }) => id === problem)?.[language === "python3" ? "py" : "cpp"];

export function demoState() {
  return {
    teams: TEAMS, serverNow: Date.now(), closed: false,
    contest: { start: START, end: END, lobbyStart: null, teaser: false, standingsFreezeAt: null, durationHours: 3, mode: "scheduled", state: "ended", teamPractice: false, timezone: "Asia/Tehran" },
    judgeOnline: true, judgeConfigured: true, contestPdfAvailable: false, problemSet: "demo", testVersion: "demo",
    me: { id: "demo-visitor", email: "demo@example.com", mode: "email", admin: true, superAdmin: true, profile: { id: "demo-visitor", name: "بازدیدکننده", email: "demo@example.com", school: "", team_id: MINE.id } },
    problems: PROBLEMS.map(({ id, title, body, input, output, samples, testCount }) => ({
      id, title, body, input, output, samples, testCount, note: "", time: 1, memory: 256, points: 100, hasPdf: false, hasTests: true, sourceLimitBytes: 2 * 1024 * 1024,
    })),
    presence: { activeTeams: 9, sessionsByTeam: Object.fromEntries(TEAMS.filter((_, i) => i % 4 !== 3).map(({ id }) => [id, 1])) },
  };
}

function standings() {
  return TEAMS.map(({ id, name }) => {
    const scores = {};
    for (const row of SUBMISSIONS) if (row.team_id === id) scores[row.problem_id] = Math.max(scores[row.problem_id] ?? 0, row.score);
    return { id, name, scores, total: Object.values(scores).reduce((sum, score) => sum + score, 0) };
  }).sort((a, b) => b.total - a.total);
}

function firstSolves() {
  const first = new Map();
  for (const row of [...SUBMISSIONS].reverse()) {
    if (row.status === "accepted" && !first.has(row.problem_id)) first.set(row.problem_id, { problemId: row.problem_id, teamId: row.team_id, submittedAt: new Date(row.created_at).toISOString() });
  }
  return [...first.values()];
}

function listing(query) {
  if (query.get("summary") !== "1") throw new Error(DEMO_LOCKED); // the full export, codes included
  if (!query.has("page")) return { rows: SUBMISSIONS.map(summary), next: null };
  const rows = query.has("team") ? SUBMISSIONS.filter((row) => row.team_id === (query.get("team") || null)) : SUBMISSIONS;
  const pageCount = Math.max(1, Math.ceil(rows.length / 10)), page = Math.min(pageCount, Math.max(1, Number(query.get("page")) || 1));
  return { rows: rows.slice(page * 10 - 10, page * 10).map(summary), page, pageCount, snapshot: new Date(END).toISOString() };
}

function reviewGroups() {
  const groups = new Map();
  for (const { problem_id, language } of SUBMISSIONS) {
    const key = problem_id + "|" + language, group = groups.get(key) ?? { problem_id, language, count: 0 };
    group.count++;
    groups.set(key, group);
  }
  return [...groups.values()].sort((a, b) => a.problem_id.localeCompare(b.problem_id));
}

export async function demoApi(path, data) {
  const { pathname, searchParams } = new URL(path, "http://demo.invalid"), route = pathname.slice("/api/".length);
  if (route === "admin/ai-reference" && data) { // asks for the AI's answer; changes nothing
    await new Promise((resolve) => setTimeout(resolve, 350));
    return { status: "ready", source: reference(data.problem, data.language) };
  }
  if (data !== undefined) throw new Error(DEMO_LOCKED);
  if (route === "state") return demoState();
  if (route === "submissions") return SUBMISSIONS.filter((row) => row.team_id === MINE.id).map(summary);
  if (route === "standings") return standings();
  if (route.startsWith("source/")) {
    const row = SUBMISSIONS.find(({ id }) => id === route.slice("source/".length));
    if (!row) throw new Error("پیدا نشد.");
    return { source: row.source, language: row.language, problem: row.problem_id };
  }
  if (route === "admin/submissions") return listing(searchParams);
  if (route === "admin/first-solves") return firstSolves();
  if (route === "admin/ai-reference") return { groups: reviewGroups(), configured: true };
  if (route === "admin/ai-reference/submissions") return { rows: SUBMISSIONS, next: null };
  throw new Error(DEMO_LOCKED);
}
