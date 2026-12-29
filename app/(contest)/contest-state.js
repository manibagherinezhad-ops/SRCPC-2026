import { headers } from "next/headers";
import { cache } from "react";
import { DEMO } from "../../src/demo/mode";
import { demoState } from "../../src/demo/server";

const backend = process.env.API_INTERNAL_URL || "http://127.0.0.1:3001";

export const readContestState = cache(async () => {
  if (DEMO) return demoState();
  const requestHeaders = await headers();
  try {
    const response = await fetch(backend + "/api/state", {
      headers: { cookie: requestHeaders.get("cookie") || "" },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
});
