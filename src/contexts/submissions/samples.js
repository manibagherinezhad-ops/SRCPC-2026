import { DEMO } from "../../demo/mode";

// Sample submissions for showing the team page to an audience. They exist only
// in the development server and only for the super admin, are never sent to or
// stored on the server, and give way as soon as a problem has a real submission.
const PLAN = {
  B: ["wrong_answer", "accepted"],
  C: ["wrong_answer", "time_limit", "accepted"],
  D: ["judging"], // stays in the judge
  E: ["accepted"],
  F: ["wrong_answer", "runtime_error", "wrong_answer"],
  G: ["compile_error", "accepted"],
  I: ["wrong_answer", "wrong_answer", "time_limit", "accepted"],
}; // H stays empty on purpose
const LANGUAGES = { B: "cpp17", C: "python3", D: "cpp17", E: "cpp17", F: "java17", G: "cpp17", I: "cpp17" };
const SOURCES = {
  cpp17: "// sample code\n#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n  int n;\n  cin >> n;\n  vector<long long> a(n);\n  for (auto &x : a) cin >> x;\n  sort(a.begin(), a.end());\n  cout << a.back() - a.front() << '\\n';\n}\n",
  python3: "# sample code\nn = int(input())\na = list(map(int, input().split()))\nbest = 0\nfor i in range(1, n):\n    best = max(best, a[i] - a[i - 1])\nprint(best)\n",
  java17: "// sample code\nimport java.util.*;\n\npublic class Main {\n  public static void main(String[] args) {\n    Scanner in = new Scanner(System.in);\n    int n = in.nextInt();\n    long sum = 0;\n    for (int i = 0; i < n; i++) sum += in.nextLong();\n    System.out.println(sum);\n  }\n}\n",
};

export function withSamples(history, me, problemIds, start) {
  if (DEMO || process.env.NODE_ENV !== "development" || !me?.superAdmin || !me.profile) return history;
  const real = new Set(history.filter((s) => !s.historical).map((s) => s.problem_id));
  const samples = problemIds.filter((id) => PLAN[id] && !real.has(id)).flatMap((id, i) => PLAN[id].map((status, j) => ({
    id: `sample-${id}-${j + 1}`, problem_id: id, status, score: status === "judging" ? null : status === "accepted" ? 100 : 0, language: LANGUAGES[id],
    submitted_by: me.profile.name, created_at: start + ((i * 31 + j * 17 + 12) * 60 + (i * 13 + j * 29) % 60) * 1000, is_practice: false, sample: true,
  })));
  return [...history, ...samples.reverse()];
}

export function sampleSource(id) {
  const problem = /^sample-(\w+)-/.exec(id)?.[1];
  return problem ? { source: SOURCES[LANGUAGES[problem]], language: LANGUAGES[problem], problem } : null;
}
