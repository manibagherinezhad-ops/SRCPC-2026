"use client";
import { useState } from "react";
import { api } from "../../../shared/ui";
import { Modal } from "../../../shared/motion";

export function Auth({ me, teams, onDone, onClose, toast }) {
  const [busy, setBusy] = useState(false);
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState(me?.profile?.name ?? "");
  const [school, setSchool] = useState(me?.profile?.school ?? "");
  const teamName = teams.find((team) => team.id === me?.profile?.team_id)?.name;
  const title = me ? "حساب من" : "ورود به مسابقه";

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    try {
      if (me) {
        await api("/api/register", { name: me.admin ? name : me.profile.name, school });
      } else {
        await api("/api/auth/login", { email: identifier, password });
      }
      await onDone();
      onClose();
      toast(me ? "اطلاعات با موفقیت ذخیره شد." : "وارد مسابقه شدی.");
    } catch (error) {
      toast(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    try {
      if (me.mode === "chatgpt") {
        location.href = "/signout-with-chatgpt?return_to=/";
        return;
      }
      await api("/api/auth/logout", {});
      await onDone();
      onClose();
    } catch (error) {
      toast(error.message);
    }
  }

  return (
    <Modal title={title} onClose={onClose} className={me ? "account-dialog" : undefined}>
      <h2>{title}</h2>
      {!me && <p className="muted">با ایمیل یا کد ملی و رمز عبوری که مدیر مسابقه در اختیارت گذاشته وارد شو.</p>}
      <p className="rules-warning" role="note">هشدار: در صورت تقلب یا استفاده از هوش مصنوعی (AI)، مستقیماً و بدون بازگشت وجه از مسابقه حذف می‌شوید.</p>
      <form onSubmit={submit}>
        {me ? <>
          <label>نام کامل<input required minLength={2} maxLength={80} readOnly={!me.admin} value={me.admin ? name : me.profile.name} onChange={(event) => setName(event.target.value)} /></label>
          {teamName && <p>تیم <bdi>{teamName}</bdi></p>}
          <label>مدرسه / دانشگاه (اختیاری)<input value={school} onChange={(event) => setSchool(event.target.value)} /></label>
        </> : <>
          <label>ایمیل یا کد ملی<input type="text" required autoComplete="username" autoCapitalize="none" spellCheck={false} dir="ltr" value={identifier} onChange={(event) => setIdentifier(event.target.value)} /></label>
          <label>رمز عبور<input type="password" required minLength={8} maxLength={128} autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} /></label>
        </>}
        <button className="primary" disabled={busy}>{busy ? "لطفاً صبر کن…" : me ? "ذخیرهٔ مشخصات" : "ورود به مسابقه ↗"}</button>
      </form>
      {me && <button className="outline full-width" onClick={logout}>خروج از حساب</button>}
    </Modal>
  );
}
