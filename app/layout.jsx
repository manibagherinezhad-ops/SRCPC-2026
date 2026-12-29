import { headers } from "next/headers";
import "../src/style.css";
import "../src/studio.css";
import "../src/journey.css";
import "../src/orbit.css";
import "../src/sky.css";
import "../src/desk.css";
export const metadata = { title: "SRCPC 2026", description: "مسابقهٔ برنامه‌نویسی SRCPC", icons: { icon: { url: "/favicon.png", type: "image/png", sizes: "64x64" } } };
export default async function Layout({ children }) {
  const nonce = (await headers()).get("x-nonce") || void 0;
  return <html lang="fa" dir="rtl" data-scroll-behavior="smooth" suppressHydrationWarning><head><script nonce={nonce} src="/theme.js" /></head><body>{children}</body></html>;
}
