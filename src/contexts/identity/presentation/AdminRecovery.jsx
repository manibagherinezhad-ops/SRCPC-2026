"use client";
import React, { useState, useEffect, useCallback, useLayoutEffect, useRef, useMemo } from "react";
import { fa, time, api, download, Text, Verdict } from "../../../shared/ui";
import { Presence, Modal, SmoothDetails, useSoftReveal, reducedMotion } from "../../../shared/motion";
import { LANGUAGES } from '../../../shared/languages.mjs';
export function AdminRecovery({ token, invite = false, member = false }) {
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  return <main className="admin-recovery"><section className="card"><img className="brand-logo-image" src="/srcpc-logo.png" alt="SRCPC" /><h1>{member ? "تغییر رمز عبور" : invite ? "فعال‌سازی حساب مدیریت" : "بازیابی حساب مدیر"}</h1><p className="muted">{member ? "ایمیل ورود و رمز جدید را تعیین کن تا وارد حساب خودت شوی. این لینک یک‌بارمصرف است." : "ایمیل ورود و رمز جدید را تعیین کن تا وارد حساب مدیر شوی. این لینک یک‌بارمصرف است."}</p><form onSubmit={async (e) => {
    e.preventDefault();
    setError("");
    const fd = new FormData(e.currentTarget);
    if (fd.get("password") !== fd.get("confirmPassword")) {
      setError("رمز جدید و تکرارش یکسان نیستند.");
      return;
    }
    setBusy(true);
    try {
      await api(member ? "/api/auth/reset-member" : invite ? "/api/auth/activate-admin" : "/api/auth/recover-admin", { token, email: fd.get("email"), password: fd.get("password"), confirmPassword: fd.get("confirmPassword") });
      location.replace("/");
    } catch (e2) {
      setError(e2.message);
      setBusy(false);
    }
  }}><label>{member ? "ایمیل ورود" : "ایمیل ورود مدیر"}<input name="email" type="email" autoComplete="email" dir="ltr" required /></label><label>رمز جدید<input name="password" type="password" minLength={8} maxLength={128} autoComplete="new-password" required /></label><label>تکرار رمز جدید<input name="confirmPassword" type="password" minLength={8} maxLength={128} autoComplete="new-password" required /></label>{error && <p className="rules-warning" role="alert">{error}</p>}<button className="primary" disabled={busy}>{busy ? "در حال بازیابی…" : member ? "ثبت رمز و ورود به حساب" : "ثبت رمز و ورود به مدیریت"}</button></form></section></main>;
}
