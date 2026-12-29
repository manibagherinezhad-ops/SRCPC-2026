export function tehranLocal(n) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tehran", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(n).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}

export function contestDurationMinutes(contest) {
  return contest?.durationMinutes ?? Math.round((contest?.durationHours ?? 3) * 60);
}

export function formatContestDuration(minutes) {
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  const units = [];
  if (hours) units.push(`${hours.toLocaleString("fa-IR")} ساعت`);
  if (remainder || !hours) units.push(`${remainder.toLocaleString("fa-IR")} دقیقه`);
  return units.join(" و ");
}
