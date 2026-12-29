import { api } from "../../../shared/ui";
import { fingerprint, similarityPercent } from "../domain/similarity.mjs";

const endpoint = "/api/admin/ai-reference";
export const referenceKey = (problem, language) => problem + "|" + language;

async function getReference(group, signal) {
  for (let attempt = 0; attempt < 120; attempt++) {
    signal.throwIfAborted();
    const result = await api(endpoint, { problem: group.problem_id, language: group.language });
    if (result.status === "ready") {
      const hashes = fingerprint(result.source, group.language);
      if (hashes.size) return { source: result.source, hashes };
    }
    if (result.status !== "pending") {
      throw new Error(result.error || "سرویس AI کد مرجع قابل مقایسه تولید نکرد.");
    }
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }
  throw new Error("تولید پاسخ مرجع هنوز کامل نشده است.");
}

export async function compareWithReferences(signal, onProgress) {
  const plan = await api(endpoint);
  signal.throwIfAborted();
  const references = new Map();
  const failures = [];
  const results = [];
  if (!plan.groups.length) return { references, failures, results };
  if (!plan.configured) throw new Error("کلید سرویس AI هنوز در بک‌اند تنظیم نشده است.");

  const groups = [...plan.groups].reverse();
  const total = groups.length;
  let finished = 0;
  onProgress({ stage: "references", finished, total });
  async function prepareReferences() {
    while (groups.length) {
      signal.throwIfAborted();
      const group = groups.pop();
      const key = referenceKey(group.problem_id, group.language);
      try {
        references.set(key, await getReference(group, signal));
      } catch (error) {
        signal.throwIfAborted();
        failures.push({ ...group, message: error.message });
      }
      onProgress({ stage: "references", finished: ++finished, total });
    }
  }
  await Promise.all(Array.from({ length: Math.min(3, total) }, prepareReferences));

  let next = null;
  do {
    signal.throwIfAborted();
    const query = next ? "?" + new URLSearchParams({ after: next }) : "";
    const response = await api(endpoint + "/submissions" + query);
    for (const { id, team_id, problem_id, language, source } of response.rows) {
      const reference = references.get(referenceKey(problem_id, language));
      const score = reference ? similarityPercent(reference.hashes, fingerprint(source, language)) : null;
      results.push({ id, team_id, problem_id, language, score });
    }
    onProgress({ stage: "submissions", finished: results.length });
    next = response.next;
  } while (next !== null);
  results.sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
  return { references, failures, results };
}
