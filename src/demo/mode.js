// The demo runs without a server, on made-up data. It is on whenever no back end
// is configured (see next.config.mjs), so it can never sit on top of a real one.
export const DEMO = process.env.NEXT_PUBLIC_DEMO === "1";
export const DEMO_NOTE = "نسخهٔ نمایشی · تیم‌ها، ارسال‌ها و سؤال‌ها ساختگی‌اند و هیچ تغییری ذخیره نمی‌شود.";
export const DEMO_LOCKED = "این کار در نسخهٔ نمایشی غیرفعال است.";
