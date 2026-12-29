import { useEffect, useState } from "react";
import { api } from "../../../shared/ui";

const settled = (row) => row.status !== "queued" && row.status !== "judging";

// Every submission of the contest, without the codes. All pages are read once;
// after that only the newest ones, back to the last one whose result is known.
export function useContestSubmissions({ start, end, refreshToken }) {
  const [rows, setRows] = useState(null);

  useEffect(() => {
    let active = true, timer;
    const known = new Map();
    async function load() {
      if (!document.hidden) {
        try {
          const open = new Set([...known.values()].filter((row) => !settled(row)).map((row) => row.id));
          const first = known.size === 0;
          let offset = 0;
          do {
            const page = await api(`/api/admin/submissions?summary=1&offset=${offset}`);
            if (!active) return;
            const met = page.rows.some((row) => known.has(row.id));
            for (const row of page.rows) { known.set(row.id, row); open.delete(row.id); }
            offset = met && !open.size && !first ? null : page.next;
          } while (offset !== null);
          const inside = [...known.values()].filter((row) => !row.historical && !row.is_practice && row.created_at >= start && row.created_at <= end);
          setRows((old) => (JSON.stringify(old) === JSON.stringify(inside) ? old : inside));
        } catch {
          // the table under the sky reports connection problems; the next round tries again
        }
      }
      if (active) timer = setTimeout(load, 5000);
    }
    load();
    return () => { active = false; clearTimeout(timer); };
  }, [start, end, refreshToken]);

  return rows;
}
