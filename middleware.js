import { NextResponse } from "next/server";
export function middleware(request) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64"), headers = new Headers(request.headers);
  const csp = "default-src 'self'; script-src 'self' 'nonce-" + nonce + "'" + (process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : "") + "; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; frame-ancestors 'self'; object-src 'none'; base-uri 'self'; form-action 'self'";
  headers.set("x-nonce", nonce);
  headers.set("content-security-policy", csp);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set("Content-Security-Policy", csp);
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "same-origin");
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("Permissions-Policy","camera=(), microphone=(), geolocation=()");
  if(request.nextUrl.protocol==="https:")response.headers.set("Strict-Transport-Security","max-age=15552000");
  return response;
}
export const config = { matcher: ["/((?!api|__admin|assets|django-static/|_next/static|_next/image|fonts|story/|favicon|.*\\.(?:png|svg|js)$).*)"] };
