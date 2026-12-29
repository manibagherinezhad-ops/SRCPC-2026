"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../../../shared/ui";
export function useSubmissionResults({ profileId, isRegistered, closed, onError }) {
  const [history, setHistory] = useState([]), requestId = useRef(0);
  const refreshHistory = useCallback(async () => {
    const id = ++requestId.current;
    if (!isRegistered || closed) {
      setHistory([]);
      return;
    }
    try {
      const rows = await api("/api/submissions");
      if (id === requestId.current) setHistory((old) => JSON.stringify(old) === JSON.stringify(rows) ? old : rows);
    } catch (e) {
      if (id === requestId.current) onError(e.message);
    }
  }, [profileId, isRegistered, closed, onError]);
  const publishQueued = useCallback((row) => {
    requestId.current++;
    setHistory((rows) => [row, ...rows.filter((s) => s.id !== row.id)]);
  }, []);
  const pending = history.some((s) => s.status === "queued" || s.status === "judging");
  useEffect(() => {
    if (!pending || closed) return;
    let active = true, timer;
    async function poll() {
      if (!active) return;
      if (!document.hidden) await refreshHistory();
      if (active) timer = setTimeout(poll, 1e3);
    }
    timer = setTimeout(poll, 1e3);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [pending, closed, refreshHistory]);
  useEffect(() => () => {
    requestId.current++;
  }, [profileId]);
  return { history, refreshHistory, publishQueued };
}
