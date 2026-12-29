"use client";
import React, { useEffect, useState, lazy, Suspense } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import App from "./App";
import { contestView } from "./contexts/contest/domain/routes.mjs";
const AdminRecovery=lazy(()=>import("./contexts/identity/presentation/AdminRecovery").then(m=>({default:m.AdminRecovery})));
export default function Root({ initialState = null }) {
  const [hydrated, setHydrated] = useState(false), [recovery, setRecovery] = useState(null);
  const view = contestView(usePathname());
  const hint = useSearchParams()?.get("team");
  useEffect(() => {
    const read = () => {
      const p = new URLSearchParams(location.hash.slice(1)), invite = p.get("adminInvite"), member = p.get("memberReset"), token = member || invite || p.get("adminRecovery");
      if (token) {
        history.replaceState(null, "", location.pathname + location.search);
        setRecovery({ token, invite: !!invite, member: !!member });
      }
    };
    read();
    setHydrated(true);
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);
  return recovery ? <Suspense fallback={<main><p role="status">در حال بارگذاری حساب…</p></main>}><AdminRecovery {...recovery} /></Suspense> : <App initialState={initialState} teamHint={hint} hydrated={hydrated} view={view} />;
}
