import { labels } from "../contexts/submissions/domain/verdicts.mjs";
import { DEMO } from "../demo/mode";
import React from "react";
export const fa = (n) => Number(n).toLocaleString("fa-IR");
export const time = (n) => new Date(n).toLocaleTimeString("fa-IR", { timeZone: "Asia/Tehran", hour: "2-digit", minute: "2-digit", second: "2-digit" });
function csrfToken(){
 return document.cookie.match(/(?:^|;\s*)csrftoken=([^;]+)/)?.[1];
}
export async function api(path,data){
 if(typeof path!=='string'||!path.startsWith('/api/')||new URL(path,location.origin).origin!==location.origin)throw new Error('مسیر درخواست معتبر نیست.');
 if(DEMO)return (await import('../demo/server')).demoApi(path,data);
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);
 try{
  const options={credentials:'same-origin',cache:'no-store',signal:controller.signal};
  if(data!==undefined){
   let token=csrfToken();
   if(!token){
    await fetch('/api/state',options);
    token=csrfToken();
   }
   options.method='POST';
   const text=typeof data==='string';
   options.body=text?data:JSON.stringify(data);
   options.headers={'content-type':text?'text/plain; charset=utf-8':'application/json'};
   if(token)options.headers['X-CSRFToken']=token;
  }
  const r=await fetch(path,options);
  if(!r.headers.get('content-type')?.includes('application/json'))throw new Error('پاسخ سرور معتبر نیست.');
  const value=await r.json();
  if(!r.ok)throw new Error(typeof value?.error==='string'?value.error:'درخواست انجام نشد.');
  return value;
 }catch(e){
  if(e.name==='AbortError')throw new Error('پاسخ سرور طول کشید؛ وضعیت ارسال را بررسی و دوباره تلاش کن.');
  throw e;
 }finally{clearTimeout(timer)}
}
export function download(data, name, type = "application/json") {
  const url = URL.createObjectURL(new Blob([typeof data === "string" ? data : JSON.stringify(data, null, 2)], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1e3);
}
export const Verdict = React.memo(({ s }) => <span key={s.status + ":" + s.score} className={"verdict " + s.status}>{labels[s.status] || s.status}</span>, (a, b) => a.s.status === b.s.status && a.s.score === b.s.score);
function TextContent({ value }) {
  return <div className="statement-text">{String(value || "").split("\n").map((line, i) => <div key={i} className={/^[0-9a-zA-Z]/.test(line) && /[≤≥∈=]/.test(line) ? "math-line" : ""}>{line || " "}</div>)}</div>;
}
export const Text = React.memo(TextContent);
